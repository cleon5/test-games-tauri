/** Reglas del boceto. El movimiento es el de la app; tendedero, oficio, torre y nube son nuevos. */
import { DESKS_X, FLOOR, H, PLACES, TOP, topAt, View } from "../../../../games/monos/src/layout.ts";
import { Sheet } from "../../../../games/monos/src/sheet.ts";
import { LANES, perchOf, World, type Box, type Bubble, type Walker } from "../../../../games/monos/src/world.ts";
import { easy, fits, FILLER, FRAMES, isTheme, SHORT, wordsFor, type Frame, type Theme } from "./frases.ts";
import { TAPE } from "./palabras.gen.ts";

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const NAMES = ("Marcelo Casilda Eusebio Purita Ramón Remedios Anselmo Dolores Fulgencio Encarna Baltasar Rosaura Nicanor Milagros Leandro Consuelo Hilario Angustias Teófilo Piedad " +
  "Saturnino Visitación Cosme Amparo Gumersindo Socorro Plácido Virtudes Isidoro Martirio").split(" ");
export const GOLD = ["#ffd166", "#fff0b0", "#d9a441"], INKY = ["#5a6be0", "#8c98e6", "#3b48a8"], PAPER = ["#f6edd6", "#bfe6b4", "#f3e6c4"], FEATHERS = ["#5cc46a", "#e2574c", "#ffd166", "#3f7fa8"];

export type Id = "escritura" | "cafe" | "tinta" | "mono";
export const WARES: Record<Id, { name: string; effect: string }> = {
  escritura: { name: "Clases", effect: "Escriben mejor" }, cafe: { name: "Café", effect: "+25 % de velocidad" },
  tinta: { name: "Tinta china", effect: "+10 % por palabra" }, mono: { name: "Contratar mono", effect: "+1 mono" },
};
const COST: Record<Id, [number, number]> = { escritura: [150, 6], cafe: [50, 1.5], tinta: [100, 1.25], mono: [10, 1.15] };

/** Junto a la tetera, donde trabaja el camarero. */
export const JOB_X = PLACES.cafe.x + 47;
export const LINE_Y = TOP - 74;
export const BRANCH_Y = TOP - 61;
/** Lo que sube cada mono de la torre sobre el de abajo. */
const STEP = 20;
export const TALL = 4;
// Las palabras vuelan un poco más juntas, para no llegar al cordel.
(LANES as unknown as number[]).splice(0, 3, TOP - 12, TOP - 26, TOP - 40);

export interface Hung { word: string; from: { x: number; y: number }; age: number; order: number }
export interface Line { frame: Frame; hung: (Hung | null)[]; phase: "in" | "open" | "read" | "done" | "out"; t: number; lit: number; kept: boolean }
export type Task = "cuelga" | "cambia" | "lee" | "guarda" | "platano" | "oficio" | "torre" | "nube" | "nombre" | "baja";

export class Juego {
  view = new View();
  world: World;
  sheet = new Sheet();
  start: boolean;
  ink = 0;
  level: Record<Id, number>;
  names: Record<number, string> = {};
  kept: { text: string; words: string[] }[] = [];
  line!: Line;
  reader: { index: number; text: string } | null = null;
  bananas = 4;
  carry: { x: number; y: number } | null = null;
  rope = 0;
  pull = 0;
  /** Vaivén de la campanilla al sonar y del cordel al colgar algo. */
  ring = 0;
  shake = 0;
  bump = 0;
  job: number | null = null;
  trayIn = 6;
  tower: { base: number; up: number[] } | null = null;
  mango = { x: 0, ripe: 1 };
  cloud: { x: number; t: number; drops: { x: number; y: number; vy: number }[]; next: number } | null = null;
  bucket: { x: number; full: number; held: boolean } | null = null;
  order: { theme: Theme; got: number; left: number } | null = null;
  balls: { x: number; y: number; vx: number; vy: number; t: number; spin: number }[] = [];
  /** De 0 a 1: rama, cordel y horquilla asoman por detrás del tronco. */
  up = 0;
  /** Segundos que sigue despierta aunque el ratón esté lejos. */
  wake = 0;
  done = new Set<Task>();
  onTask: (task: Task) => void = () => {};
  streak = 0;
  private streakLeft = 0;
  private bubbleIn = 0.6;
  private refill = 0;
  private visitIn = 26;
  private lastVisit = "cloud";
  private seen: Frame[] = [];
  private orders = 0;
  private tape = { at: 0, from: 0, due: 0 };

  constructor(start: boolean) {
    this.start = start;
    this.level = start ? { escritura: 0, cafe: 0, tinta: 0, mono: 0 } : { escritura: 4, cafe: 6, tinta: 5, mono: 11 };
    this.ink = start ? 0 : 640;
    this.world = new World(1 + this.level.mono, Math.random);
    this.next();
    if (!start) this.kept.push({ text: "Hay que besar antes de leer", words: ["besar", "leer"] }, { text: "Se vende burro molido, poco uso", words: ["molido"] });
  }

  task(task: Task) { if (!this.done.has(task)) { this.done.add(task); this.onTask(task); } }
  nameOf = (i: number) => this.names[i] ?? NAMES[(i * 7) % NAMES.length]!;
  cost = (id: Id) => Math.ceil(COST[id][0] * COST[id][1] ** this.level[id]);
  get rate() { return this.world.monkeys.length * (1 + 0.25 * this.level.cafe) * (1 + 0.1 * this.level.tinta) * (0.35 + this.level.escritura * 0.5); }
  pay(n: number) { const ink = Math.max(1, Math.round(n)); this.ink += ink; return ink; }

  // --- El tendedero ---
  private next() {
    const fresh = FRAMES.filter((f) => (!this.start || easy(f)) && !this.seen.includes(f));
    const frame = pick(fresh.length ? fresh : FRAMES.filter((f) => !this.start || easy(f)));
    this.seen = [...this.seen, frame].slice(this.start ? -4 : -15);
    this.line = { frame, hung: frame.gaps.map(() => null), phase: "in", t: 0, lit: -1, kept: false };
  }
  /** En qué hueco iría una palabra: el primero vacío donde encaje o, si no hay, el que lleva más tiempo ocupado. */
  gapFor(word: string): number | null {
    const { frame, hung, phase } = this.line;
    if ((phase !== "open" && phase !== "in") || hung.some((h) => h?.word === word)) return null;
    const good = frame.gaps.map((gap, i) => ({ i, ok: fits(word, gap) })).filter((g) => g.ok).map((g) => g.i);
    if (!good.length) return null;
    return good.find((i) => !hung[i]) ?? good.sort((a, b) => hung[a]!.order - hung[b]!.order)[0]!;
  }
  get ready() { return this.line.phase === "open" && this.line.hung.every(Boolean); }
  get phrase() { const { frame, hung } = this.line; return frame.parts.map((p, i) => p + (i < frame.gaps.length ? hung[i]?.word ?? "…" : "")).join("").replace(/^(¡?)(\p{L})/u, (_, a, b) => a + b.toUpperCase()); }
  hang(word: string, x: number, y: number) {
    const gap = this.gapFor(word);
    if (gap === null) return;
    const old = this.line.hung[gap];
    if (old) { this.task("cambia"); this.world.burst(x + this.view.cam, y, PAPER, 5); }
    this.line.hung[gap] = { word, from: { x, y }, age: 0, order: ++this.orders };
    this.shake = 1;
    this.task("cuelga");
  }
  drop(gap: number) { if (this.line.phase === "open") { this.line.hung[gap] = null; this.shake = 0.7; } }
  /** La campanilla: con la frase completa, un mono se pone a leer. */
  bell(x: number) {
    this.ring = 1;
    if (!this.ready) return this.line.phase === "open" && this.say("Faltan palabras", x, LINE_Y + 46, "#f7c9bb");
    const { view, world } = this, mid = view.width * 0.42 + view.cam;
    const able = world.monkeys.filter((m) => m.mode === "desk" && m.x - view.cam > 30 && m.x - view.cam < view.width - 30 && m.index !== this.tower?.base);
    const reader = able.sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid))[0];
    if (!reader) return;
    reader.asleep = false;
    this.reader = { index: reader.index, text: this.phrase };
    Object.assign(this.line, { phase: "read", t: -0.7, lit: -1 });
    world.note("¡Ejem!", reader.x, TOP - 8, "#ffffff", true);
    this.task("lee");
  }
  private readStep(dt: number) {
    const { line, world, view } = this;
    line.t += dt;
    const parts = line.frame.gaps.length * 2 + 1;
    const time = (i: number) => 0.22 + (i % 2 ? line.hung[(i - 1) / 2]!.word : line.frame.parts[i / 2]!).length * 0.05;
    if (line.phase === "in" && line.t > 0.5) Object.assign(line, { phase: "open", t: 0 });
    else if (line.phase === "read") {
      let left = line.t;
      line.lit = -1;
      for (let i = 0; i < parts && left > 0; i++) { line.lit = i; left -= time(i); }
      if (left > 0.15) this.applaud();
    } else if (line.phase === "done") {
      if (line.kept ? line.t > 0.7 : line.t > 9) Object.assign(line, { phase: "out", t: 0 });
    } else if (line.phase === "out" && line.t > 0.45) this.next();
    void world; void view;
  }
  private applaud() {
    const { line, world, view } = this, words = line.hung.map((h) => h!.word);
    const letters = words.reduce((s, w) => s + w.length, 0) / words.length, ink = this.pay(this.rate * 14 * words.length * (letters / 6)), at = this.reader ? world.monkeys[this.reader.index] : undefined;
    Object.assign(line, { phase: "done", t: 0, lit: -1 });
    const near = world.monkeys.filter((m) => m !== at && m.mode === "desk" && !m.asleep && m.x > view.cam && m.x < view.cam + view.width);
    const x = view.cam + view.width * 0.42;
    if (letters < 5.5 && at && near.length > 2) {
      for (const m of near.slice(0, 7)) for (let k = 0; k < 2; k++) { const T = between(0.7, 1); this.balls.push({ x: m.x, y: FLOOR - 40, vx: (at.x + between(-8, 8) - m.x) / T, vy: -between(150, 190), t: -k * 0.35 - Math.random() * 0.3, spin: between(-9, 9) }); }
      world.note("¡Buuu!", (near[0]?.x ?? x) + 10, TOP - 10, "#ffffff", true);
    } else {
      near.forEach((m, i) => { m.hop = 0.5; if (i % 2 === 0) world.note(letters > 7.5 ? pick(["¡Bravo!", "¡Otra!", "¡Olé!"]) : pick(["¡Ja, ja!", "¡Jo, jo!", "¡Ji, ji!"]), m.x, TOP - 6 - (i % 4) * 5, "#ffffff"); });
      if (letters > 7.5) world.burst(x, LINE_Y + 12, FEATHERS, 40);
    }
    world.note(`+${ink}`, x, LINE_Y + 40, GOLD[0], true);
    this.reader = null;
  }
  keep() {
    if (this.line.phase !== "done" || this.line.kept) return;
    this.line.kept = true;
    this.line.t = 0;
    this.kept.push({ text: this.phrase, words: this.line.hung.map((h) => h!.word) });
    this.bump = 1;
    this.task("guarda");
  }

  // --- Lo que ya había ---
  say(text: string, x: number, y: number, color = GOLD[0]!, big = false) { this.world.note(text, x + this.view.cam, y, color, big); }
  catch(b: Bubble, thrown: boolean) {
    const { world, view } = this;
    world.takeBubble(b);
    this.streak = this.streakLeft > 0 ? Math.min(5, this.streak + 1) : 1;
    this.streakLeft = 4;
    const ink = this.pay(this.rate * 0.5 * this.streak * (thrown ? 2 : 1)), gold = b.text.length >= 8;
    world.burst(b.x, b.y, gold ? GOLD : PAPER, gold ? 16 : 8);
    world.note(`+${ink}`, b.x, b.y - 6, gold ? GOLD[0] : "#ffffff", this.streak > 2);
    this.hang(b.text, b.x - view.cam, b.y);
    const { order } = this;
    if (order && world.parrot && fits(b.text, order.theme)) {
      if (++order.got < 3) return this.say("¡Esa!", world.parrot.x, TOP - 68, "#9df0a8", true);
      this.order = null;
      this.bananas = Math.min(5, this.bananas + 2);
      world.burst(world.parrot.x + view.cam, TOP - 14, FEATHERS, 34);
      this.say(`+${this.pay(this.rate * 40)} y 2 plátanos`, world.parrot.x, TOP - 58, GOLD[0], true);
      world.dismissParrot("¡Justo lo que quería!");
    }
  }
  buy(id: Id) {
    const place = PLACES[id], x = place.x + place.w / 2;
    if (this.ink < this.cost(id)) return this.world.note("Falta tinta", x, TOP + 24, "#f7c9bb");
    this.ink -= this.cost(id);
    this.level[id]++;
    if (id === "mono") return;
    this.world.burst(x, FLOOR - 34, id === "tinta" ? INKY : GOLD, 18);
    this.world.hooray();
  }
  poke(m: Walker) {
    m.hop = 0.5;
    if (this.tower && (this.tower.base === m.index || this.tower.up.includes(m.index))) return this.topple();
    if (m.asleep) { m.asleep = false; this.world.note(`¡Despierta! +${this.pay(this.rate * 6)}`, m.x, TOP - 8, "#ffffff"); }
  }

  // --- Plátanos ---
  /** `vx`, `vy`: con qué impulso sale de la mano. Sin impulso ni recorrido, va al mono más cercano. */
  throwBanana(x: number, y: number, vx: number, vy: number, tap: boolean) {
    const { world, view } = this;
    this.bananas--;
    if (tap) {
      const near = world.monkeys.filter((m) => m.mode === "desk" && m.frenzy <= 0 && m.x > view.cam + 20 && m.x < view.cam + view.width - 20).sort((a, b) => Math.abs(a.x - view.cam - x) - Math.abs(b.x - view.cam - x))[0];
      vy = -170;
      const fall = (-vy + Math.sqrt(vy * vy + 840 * (FLOOR - y))) / 420;
      vx = near ? (near.x + between(-10, 10) - view.cam - x) / fall : 120;
    } else this.task("platano");
    world.fruit.push(Object.assign({ x: x + view.cam, y: Math.min(y, FLOOR - 4), vy: Math.max(-330, Math.min(300, vy || -1)), age: 0 }, { vx: Math.max(-700, Math.min(700, vx)) }));
  }

  // --- Soltar un mono: lanzarlo, darle oficio o apilarlo ---
  dropSpot(): { type: "job" } | { type: "tower"; base: Walker; x: number; y: number } | null {
    const { world, view, tower } = this, m = world.monkeys[world.held ?? -1];
    if (!m) return null;
    const x = view.mouse.x + view.cam, y = view.mouse.y;
    if (this.job === null && Math.abs(x - JOB_X + 8) < 30 && y > TOP - 22) return { type: "job" };
    const base = world.monkeys.filter((o) => o !== m && o.mode === "desk" && Math.abs(o.x - x) < 20).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (!base || (tower && tower.base !== base.index)) return null;
    const high = tower?.up.length ?? 0, feet = FLOOR - 6 - STEP * (high + 1);
    return high < TALL - 1 && y > feet - 62 && y < FLOOR - 18 ? { type: "tower", base, x: base.x, y: feet } : null;
  }
  release(vx: number, vy: number) {
    const { world } = this, spot = Math.hypot(vx, vy) < 170 ? this.dropSpot() : null, m = world.monkeys[world.held ?? -1];
    if (!spot || !m) return world.release(vx, vy);
    world.held = null;
    if (spot.type === "job") {
      this.job = m.index;
      Object.assign(m, { mode: "job", x: JOB_X, y: FLOOR, t: 0, vx: 0 });
      this.trayIn = 3;
      world.burst(JOB_X, FLOOR - 30, GOLD, 16);
      world.note(`${this.nameOf(m.index)}, a la tetera`, JOB_X + 20, TOP - 24, GOLD[0], true);
      return this.task("oficio");
    }
    this.tower ??= { base: spot.base.index, up: [] };
    this.tower.up.push(m.index);
    Object.assign(m, { mode: "tower", x: spot.x, y: spot.y, t: 0, vx: 0 });
    world.burst(m.x, spot.y, PAPER, 5);
    if (this.tower.up.length === TALL - 1 && this.mango.ripe >= 1 && Math.abs(spot.x - this.view.cam - this.mango.x) < 34) {
      this.mango.ripe = -0.6;
      world.burst(spot.x, LINE_Y + 12, GOLD, 40);
      world.note(`¡Mango! +${this.pay(this.rate * 60)}`, spot.x - 20, LINE_Y + 30, GOLD[0], true);
      this.task("torre");
      setTimeout(() => this.topple(), 900);
    }
  }
  /** Al agarrar uno que está ocupado en algo, deja el puesto o se cae lo que tenga encima. */
  leave(index: number) {
    if (this.job === index) this.job = null;
    const { tower } = this;
    if (!tower) return;
    const at = tower.base === index ? 0 : tower.up.indexOf(index);
    if (at < 0) return;
    const above = tower.base === index ? tower.up : tower.up.slice(at + 1);
    tower.up = tower.up.filter((i) => i !== index && !above.includes(i));
    for (const i of above) Object.assign(this.world.monkeys[i]!, { mode: "fly", thrown: false, t: 0, vx: between(-60, 60), vy: -40 });
    if (!tower.up.length) this.tower = null;
  }
  topple() {
    const { tower, world } = this;
    if (!tower) return;
    this.tower = null;
    tower.up.forEach((i, k) => Object.assign(world.monkeys[i]!, { mode: "fly", thrown: true, t: 0, vx: (k % 2 ? 1 : -1) * between(90, 260), vy: -between(120, 260) }));
  }

  // --- Visitas: nunca dos a la vez ---
  zone() { const { width } = this.view; return { from: perchOf(width) - 34, to: this.mango.x - 26 }; }
  callCloud() {
    if (this.world.parrot || this.cloud) return;
    const { from, to } = this.zone();
    this.cloud = { x: (from + to) / 2, t: 0, drops: [], next: 1.4 };
    this.bucket = { x: from - 6, full: 0, held: false };
  }
  callParrot() {
    if (this.world.parrot || this.cloud) return;
    this.world.callParrot(this.view);
    this.order = { theme: pick(["animal", "comida", "color", "insulto"] as const), got: 0, left: 50 };
  }
  private stepCloud(dt: number) {
    const { cloud, bucket, view, world } = this;
    if (!cloud || !bucket) return;
    const { from, to } = this.zone();
    cloud.t += dt;
    const gone = cloud.t > 17, mid = (from + to) / 2;
    cloud.x = mid + ((to - from) / 2 - 16) * Math.sin(cloud.t * 0.85) * Math.min(1, cloud.t / 2);
    if (!gone && (cloud.next -= dt) <= 0) { cloud.next = between(0.26, 0.5); cloud.drops.push({ x: cloud.x + between(-13, 13), y: BRANCH_Y + 16, vy: 20 }); }
    for (const drop of cloud.drops) {
      drop.vy += 260 * dt;
      drop.y += drop.vy * dt;
      const lip = topAt(bucket.x + view.cam) - 14, ground = topAt(drop.x + view.cam);
      if (bucket.full < 1 && Math.abs(drop.x - bucket.x) < 11 && drop.y > lip) { bucket.full = Math.min(1, bucket.full + 1 / 14); drop.y = 999; world.burst(drop.x + view.cam, lip, INKY, 3); }
      else if (drop.y > ground) { drop.y = 999; world.burst(drop.x + view.cam, ground, INKY, 2); }
    }
    cloud.drops = cloud.drops.filter((drop) => drop.y < 900);
    if ((gone && !cloud.drops.length) || bucket.full >= 1) {
      const share = Math.round(bucket.full * 100);
      if (share) { this.say(`${share >= 100 ? "¡Cubo lleno! " : ""}+${this.pay(this.rate * 50 * bucket.full)}`, bucket.x, TOP - 26, GOLD[0], true); world.burst(bucket.x + view.cam, TOP - 14, INKY, 30); this.task("nube"); }
      this.cloud = null;
      this.bucket = null;
    }
  }

  // --- El paso del tiempo ---
  private bubble(blocked: Box[]) {
    const { line, order, world, view } = this, taken = new Set([...world.bubbles.map((b) => b.text), ...line.hung.map((h) => h?.word)]);
    const open = line.phase === "open" || line.phase === "in", roll = Math.random();
    let words: string[] = this.start ? SHORT : FILLER, copied = false;
    if (order && world.parrot?.state === "sits" && roll < 0.35) { words = wordsFor(order.theme); copied = true; }
    else if (open && roll < (order ? 0.6 : 0.58)) {
      const empty = line.frame.gaps.filter((_, i) => !line.hung[i]), gap = pick(empty.length && Math.random() < 0.85 ? empty : line.frame.gaps);
      words = wordsFor(gap);
      copied = isTheme(gap);
    }
    const free = words.filter((w) => !taken.has(w) && w.length > 2 && w.length < 13);
    if (free.length) world.spawnBubble(pick(free), copied, view, blocked);
  }
  step(dt: number, blocked: Box[]) {
    const { world, view } = this, was = view.awake;
    world.setCrew(1 + this.level.mono, view);
    view.step(dt, world.monkeys.length);
    // El cordel y las ramas quedan más altos que lo de hoy: por ahí la franja sigue despierta.
    if (was && !view.ducked && !view.covered && view.mouse.y > LINE_Y - 12 && view.mouse.y < TOP && view.mouse.x >= 0 && view.mouse.x <= view.width) { view.awake = true; (view as unknown as { left: number }).left = 1.5; }
    if ((this.wake -= dt) > 0 || this.line.phase === "read") view.awake = !view.ducked && !view.covered;
    if (!view.awake) world.bubbles = [];
    this.up += ((view.awake ? 1 : 0) - this.up) * Math.min(1, dt * 9);
    this.ink += this.rate * dt * 0.4;
    if ((this.streakLeft -= dt) <= 0) this.streak = 0;
    this.ring = Math.max(0, this.ring - dt * 0.8);
    this.shake = Math.max(0, this.shake - dt * 1.4);
    this.bump = Math.max(0, this.bump - dt * 2.2);
    for (const h of this.line.hung) if (h) h.age += dt;
    this.readStep(dt);
    if (this.bananas < 5 && (this.refill += dt) > 14) { this.refill = 0; this.bananas++; }
    if (this.mango.ripe < 1) this.mango.ripe = Math.min(1, this.mango.ripe + dt / 14);

    // La cinta repite un trozo escrito de verdad.
    this.tape.due += dt * 13;
    const count = Math.floor(this.tape.due);
    if (count) {
      this.tape.due -= count;
      const { tape } = this, end = tape.at + count, codes = TAPE.codes.slice(tape.at, end);
      const found = TAPE.matches.filter(([s, l]) => (s as number) + (l as number) > tape.at && (s as number) + (l as number) <= end);
      this.sheet.write(codes, found.map(([s, l, w]) => ({ start: tape.from + (s as number), length: l, display: w }) as never), performance.now());
      if (found.length) world.type((found[0]![1] as number) >= 7, view);
      tape.at = end;
      if (end >= TAPE.codes.length) { tape.from += TAPE.codes.length; tape.at = 0; }
    }
    if (view.awake && (this.bubbleIn -= dt) <= 0) { this.bubbleIn = this.start && !world.bubbles.length ? 1.4 : 2.1; this.bubble(blocked); }

    // El camarero saca la bandeja y lanza un plátano a quien esté más lejos de haber comido.
    if (this.job !== null && (this.trayIn -= dt) <= 0) {
      this.trayIn = 13;
      const to = pick(world.monkeys.filter((m) => m.mode === "desk" && !m.asleep && m.frenzy <= 0 && m.x > view.cam && m.x < view.cam + view.width) ?? []);
      if (to) { const y = FLOOR - 40, fall = (190 + Math.sqrt(190 * 190 + 840 * (FLOOR - y))) / 420; world.fruit.push(Object.assign({ x: JOB_X + 14, y, vy: -190, age: 0 }, { vx: (to.x - JOB_X - 14) / fall })); }
    }
    for (const f of world.fruit as { x: number; y: number; vx?: number }[]) if (f.vx && f.y < FLOOR) { f.x += f.vx * dt; if (f.x < view.cam + 6 || f.x > view.cam + view.width - 6) f.vx *= -0.5; f.x = Math.max(view.cam + 6, Math.min(view.cam + view.width - 6, f.x)); }
    for (const b of this.balls) { b.t += dt; if (b.t > 0) { b.vy += 430 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } }
    this.balls = this.balls.filter((b) => b.y < FLOOR);

    for (const event of world.step(dt, view)) if (event.type === "hit") this.catch(event.bubble, true);
    if (view.ducked) return;
    if (this.order && world.parrot?.state === "sits" && view.awake && (this.order.left -= dt) <= 0) { this.order = null; world.dismissParrot("Otra vez será."); }
    if (view.awake) this.stepCloud(dt);
    if (!world.parrot && !this.cloud && view.awake && (this.visitIn -= dt) <= 0) {
      this.visitIn = 30;
      this.lastVisit = this.lastVisit === "cloud" ? "parrot" : "cloud";
      if (this.lastVisit === "cloud") this.callCloud(); else this.callParrot();
    }
  }
}
export { DESKS_X, H, perchOf };
