import * as A from "./art3.ts";
import { CATEGORIES } from "E:/PROYECTS/testgames/games/monos/src/categories.gen.ts";

// ---------- Medidas, en píxeles del dibujo ----------
const H = 250, TAPE = 11, FLOOR = H - TAPE, WALL = 50, TOP = FLOOR - WALL;
const SHOP_W = 350, PITCH = 56, AWAKE_H = 74;
const LANES = [TOP - 13, TOP - 29, TOP - 45];
/** El borde de arriba del tronco sube y baja: no es una caja. */
const topAt = (wx: number) => TOP + 1.5 + 4.5 * Math.cos((wx / A.M) * Math.PI * 2) + 1.8 * Math.sin(wx / 31);

const canvas = document.getElementById("franja") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const unit = 2;
let W = 960, px = 2;
const tiles = new Map<string, HTMLCanvasElement>();
function resize() {
  px = devicePixelRatio * unit;
  W = innerWidth / unit;
  canvas.width = Math.ceil(W * px); canvas.height = Math.ceil(H * px);
  canvas.style.width = `${innerWidth}px`; canvas.style.height = `${H * unit}px`;
  tiles.clear();
}
addEventListener("resize", resize); resize();

// ---------- Palabras ----------
const LONG = ["biblioteca", "máquina", "murciélago", "relámpago", "aventura", "escritorio", "tormenta", "caballero", "mariposa", "fantasma", "chocolate", "terremoto", "zanahoria", "calabaza"];
const PLAIN = ["sol", "casa", "luna", "pan", "mesa", "silla", "camino", "río", "noche", "barco", "piedra", "nube", "tren", "llave", "puerta", "sombra", "hoja", "lápiz", "viento", "reloj", "papel", "verdad", "isla", "faro", "sueño", "carta", "molino", "lanza"];
const ORDERS: Record<string, string> = {
  Animales: "animales", Colores: "colores", Comida: "cosas de comer", Cuerpo: "partes del cuerpo", "Insultos de abuela": "insultos de abuela",
};
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const groups = CATEGORIES.filter((c) => c.name in ORDERS);
const isOf = (word: string, group: string) => groups.find((g) => g.name === group)!.words.includes(word as never);
const PRIZE = [1, 3, 8, 16, 32, 60, 110, 180];
const prize = (word: string) => PRIZE[Math.min(7, word.length - 3)]!;

// ---------- Partida del boceto ----------
let ink = 60, found = 40, bananas = 3, bananaClock = 0;
const level = { escritura: 1, cafe: 2, tinta: 2, mono: 8 };
type Buy = keyof typeof level;
const cost = (id: Buy) => Math.ceil({ mono: 10, cafe: 50, tinta: 100, escritura: 150 }[id] * { mono: 1.15, cafe: 1.5, tinta: 1.25, escritura: 6 }[id] ** level[id]);
const NAMES: Record<Buy, string> = { escritura: "Leer más", cafe: "Café", tinta: "Tinta", mono: "Contratar" };
const mult = () => 1 + 0.1 * level.tinta;
const rate = () => monkeys.reduce((s, m) => s + (m.mode === "desk" && !m.asleep ? (m.frenzy > 0 ? 3 : 1) : 0), 0) * (1 + 0.25 * level.cafe) * mult() * 1.4;
const short = (n: number) => n < 1000 ? String(Math.floor(n)) : `${(n / 1000).toFixed(1).replace(".", ",")} K`;

interface Monkey {
  i: number; mode: "desk" | "walk" | "held" | "fly" | "eat"; x: number; y: number; vx: number; vy: number;
  asleep: boolean; frenzy: number; next: number; typed: number; gold: boolean; t: number; hop: number;
}
const home = (i: number) => SHOP_W + i * PITCH + 26;
const make = (i: number): Monkey => ({ i, mode: "desk", x: home(i), y: FLOOR, vx: 0, vy: 0, asleep: false, frenzy: 0, next: 1 + Math.random() * 5, typed: 9, gold: false, t: 0, hop: 0 });
const monkeys: Monkey[] = Array.from({ length: 9 }, (_, i) => make(i));

interface Bubble { text: string; x: number; y: number; lane: number; age: number; gold: boolean }
let bubbles: Bubble[] = [];
let fruit: { x: number; y: number; vy: number; age: number }[] = [];
let bits: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = [];
let notes: { text: string; x: number; y: number; age: number; color: string; big: boolean }[] = [];
let combo = 0, comboLeft = 0;
let cam = 0, camGoal = 0;
let parrot: { x: number; y: number; state: "llega" | "pide" | "se va"; group: string; got: number; left: number; say: string } | null = null;
let parrotIn = 7;
let thief: { x: number; y: number; dir: number; caught: boolean; vy: number; vx: number } | null = null;
let thiefIn = 26, sleepIn = 14;

const worldW = () => SHOP_W + (monkeys.length + 1) * PITCH + 20;
const maxCam = () => Math.max(0, worldW() - W);
const note = (text: string, x: number, y: number, color = "#ffd166", big = false) => notes.push({ text, x, y, age: 0, color, big });
function burst(x: number, y: number, colors: string[], n = 12) {
  for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, life: 0.5 + Math.random() * 0.6, color: pick(colors) });
}
const GOLD = ["#ffd166", "#fff0b0", "#d9a441"], LEAF = ["#5cc46a", "#e2574c", "#ffd166", "#3f7fa8"];

// ---------- La cinta: letras sin sentido y, de vez en cuando, una palabra ----------
let tape: { ch: string; hot: 0 | 1 | 2 }[] = [];
let queue: { ch: string; hot: 0 | 1 | 2 }[] = [];
let tapeShift = 0;
const noise = () => ({ ch: pick([..."eaosrnidlctumpbgvyqhfzjñxkw   "]), hot: 0 as const });

// ---------- Escribir ----------
function write(m: Monkey) {
  const group = parrot?.state === "pide" && Math.random() < 0.38 ? parrot.group : null;
  const text = group ? pick(groups.find((g) => g.name === group)!.words) : Math.random() < 0.1 + level.escritura * 0.02 ? pick(LONG) : Math.random() < 0.45 ? pick(pick(groups).words) : pick(PLAIN);
  const gold = text.length >= 8;
  m.typed = 0; m.gold = gold; found++;
  if (queue.length < 60) queue.push({ ch: " ", hot: 0 }, ...[...text].map((ch) => ({ ch, hot: (gold ? 2 : 1) as 1 | 2 })), { ch: " ", hot: 0 });
  const sx = m.x - cam;
  if (!awake || sx < 24 || sx > W - 24) return;
  if (cam > 40 && sx < 130) return;
  if (parrot && Math.abs(sx - parrot.x) < 40) return;
  const wide = parrot && Math.abs(sx - parrot.x) < 105;
  const free = (wide ? [0] : [0, 1, 2]).filter((lane) => !bubbles.some((b) => b.lane === lane && Math.abs(b.x - m.x) < 50));
  if (free.length) bubbles.push({ text, x: m.x, y: FLOOR - 26, lane: pick(free), age: 0, gold });
}

function clip(b: Bubble, by = 1) {
  bubbles = bubbles.filter((o) => o !== b);
  combo = Math.min(5, comboLeft > 0 ? combo + 1 : 1); comboLeft = 3;
  const pay = prize(b.text) * 3 * combo * by * mult();
  ink += pay;
  burst(b.x, b.y, b.gold ? GOLD : ["#f6edd6", "#8ff0d8", "#f3e6c4"], b.gold ? 18 : 9);
  note(`+${short(pay)}${combo > 1 ? `  ×${combo}` : ""}`, b.x, b.y - 6, b.gold ? "#ffd166" : "#fff", combo > 2);
  if (parrot?.state === "pide" && isOf(b.text, parrot.group)) {
    parrot.got++;
    if (parrot.got < 3) note("¡Esa!", parrot.x + cam, TOP - 60, "#9df0a8", true);
    if (parrot.got >= 3) {
      const prizeInk = rate() * 60;
      ink += prizeInk; bananas = Math.min(5, bananas + 2);
      parrot.state = "se va"; parrot.say = "¡Justo lo que quería!";
      burst(parrot.x + cam, TOP - 14, LEAF, 34);
      note(`+${short(prizeInk)} y 2 plátanos`, parrot.x + cam, TOP - 52, "#ffd166", true);
      for (const m of monkeys) m.hop = 0.5;
    }
  }
}

function catchThief(times: number) {
  if (!thief || thief.caught) return;
  thief.caught = true; thief.vy = -120;
  const pay = rate() * 45 * times;
  ink += pay;
  burst(thief.x + cam, TOP - 24, GOLD, 40);
  note(`${times > 1 ? "¡Monazo! " : "¡Pillado! "}+${short(pay)}`, thief.x + cam, TOP - 40, "#ffd166", true);
}

function buy(id: Buy) {
  if (ink < cost(id)) { note("Falta tinta", mouse.x + cam, mouse.y - 8, "#f0b8a8"); return; }
  ink -= cost(id); level[id]++;
  if (id === "mono") {
    const m = make(monkeys.length);
    Object.assign(m, { mode: "fly", y: 20, vy: 0, vx: 0 });
    monkeys.push(m);
    if (m.x - cam > W - 40) camGoal = Math.min(maxCam(), m.x - W + 90);
  } else {
    const spot = A.PLACES[id];
    burst(spot.x + spot.w / 2, FLOOR - 34, id === "tinta" ? ["#4258c4", "#2a3fa0"] : id === "cafe" ? ["#6b3a22", "#e8dcc8"] : ["#cfe3d2", "#fff"], 18);
    for (const m of monkeys) { m.hop = 0.4 + Math.random() * 0.2; if (id === "cafe") { m.frenzy = Math.max(m.frenzy, 4); m.asleep = false; } }
  }
}

// ---------- Ratón ----------
const mouse = { x: -99, y: -99, down: false };
let held: { m: Monkey; px: number; py: number; moved: boolean; track: [number, number, number][] } | null = null;
let awake = false, awakeLeft = 0, now = 0;
const toArt = (e: PointerEvent | WheelEvent) => ({ x: e.clientX / unit, y: H - (innerHeight - e.clientY) / unit });
const solid = (x: number, y: number) => y >= topAt(x + cam) && y <= H;
const bubbleAt = (x: number, y: number) => bubbles.filter((b) => Math.abs(b.x - cam - x) < b.text.length * 2.9 + 7 && Math.abs(b.y - y) < 9).at(-1);
const monkeyAt = (x: number, y: number) => monkeys.find((m) => Math.abs(m.x - cam - x) < 13 && y > m.y - 42 && y < m.y - (m.mode === "desk" ? 12 : 0));
const thiefAt = (x: number, y: number) => thief && !thief.caught && Math.abs(thief.x - x) < 20 && y > TOP - 44 && y < TOP + 4;
const shopAt = (x: number, y: number): Buy | null => {
  if (y < TOP - 17 || y > FLOOR) return null;
  for (const id of ["escritura", "cafe", "tinta", "mono"] as const) {
    const { x: px, w } = A.PLACES[id];
    if (x + cam >= px - 3 && x + cam <= px + w + 3) return id;
  }
  return null;
};
/** Si no toca nada del juego, el clic es para la ventana de abajo. */
const hits = (x: number, y: number) => !!held || solid(x, y) || (awake && (!!bubbleAt(x, y) || !!shopAt(x, y))) || !!thiefAt(x, y);

addEventListener("pointermove", (e) => {
  Object.assign(mouse, toArt(e));
  if (held) {
    if (!held.moved && Math.hypot(mouse.x - held.px, mouse.y - held.py) > 3) { held.moved = true; held.m.mode = "held"; held.m.asleep = false; }
    held.track.push([performance.now(), mouse.x, mouse.y]);
    if (held.track.length > 8) held.track.shift();
  }
  const over = hits(mouse.x, mouse.y);
  document.documentElement.style.cursor = held?.moved ? "grabbing" : over && (bubbleAt(mouse.x, mouse.y) || shopAt(mouse.x, mouse.y) || thiefAt(mouse.x, mouse.y)) ? "pointer" : over && monkeyAt(mouse.x, mouse.y) ? "grab" : "";
});
addEventListener("pointerdown", (e) => {
  if (e.button || (e.target as Element).closest("#ayuda")) return;
  Object.assign(mouse, toArt(e));
  const { x, y } = mouse;
  if (!hits(x, y)) return;
  e.preventDefault(); e.stopPropagation();
  awake = true; awakeLeft = 1.6;
  if (thiefAt(x, y)) return catchThief(1);
  const b = bubbleAt(x, y);
  if (b) return clip(b);
  const m = monkeyAt(x, y);
  if (m) { held = { m, px: x, py: y, moved: false, track: [] }; return; }
  const id = shopAt(x, y);
  if (id) return buy(id);
  if (x + cam < SHOP_W - 10) return;
  if (!bananas) return note("Sin plátanos", x + cam, y - 8, "#f0b8a8");
  bananas--;
  fruit.push({ x: x + cam, y: Math.min(y, FLOOR - 10), vy: -60, age: 0 });
}, true);
function release() {
  if (!held) return;
  const { m, moved, track } = held;
  held = null;
  if (!moved) {
    if (m.asleep) {
      m.asleep = false; m.frenzy = 5; m.hop = 0.5;
      const pay = rate() * 8; ink += pay;
      note(`¡Despierta!  +${short(pay)}`, m.x, TOP - 8, "#fff");
    } else m.hop = 0.4;
    return;
  }
  const [a, z] = [track[0], track.at(-1)];
  const dt = a && z ? Math.max(0.03, (performance.now() - a[0]) / 1000) : 1;
  m.mode = "fly";
  m.vx = a && z ? Math.max(-520, Math.min(520, (z[1] - a[1]) / dt)) : 0;
  m.vy = a && z ? Math.max(-420, Math.min(300, (z[2] - a[2]) / dt)) : 0;
}
addEventListener("pointerup", release); addEventListener("pointercancel", release);
addEventListener("wheel", (e) => {
  const { x, y } = toArt(e);
  if (!hits(x, y)) return;
  e.preventDefault();
  camGoal = Math.max(0, Math.min(maxCam(), camGoal + (e.deltaY || e.deltaX) * 0.9));
}, { passive: false });

// ---------- El paso del tiempo ----------
function step(dt: number) {
  const { x, y } = mouse;
  if (solid(x, y) || held) { awake = true; awakeLeft = 1.6; }
  else if (awake && y > TOP - AWAKE_H && y <= H) awakeLeft = 1.6;
  else if ((awakeLeft -= dt) <= 0) { awake = false; bubbles = []; }

  ink += rate() * dt;
  cam += (Math.min(camGoal, maxCam()) - cam) * Math.min(1, dt * 10);
  if ((comboLeft -= dt) <= 0) combo = 0;
  if (bananas < 5 && (bananaClock += dt) > 14) { bananas++; bananaClock = 0; }

  if ((sleepIn -= dt) <= 0) {
    sleepIn = 16 + Math.random() * 10;
    const m = pick(monkeys);
    if (m.mode === "desk" && m.frenzy <= 0) m.asleep = true;
  }

  for (const m of monkeys) {
    m.typed += dt; m.t += dt; m.hop = Math.max(0, m.hop - dt); m.frenzy = Math.max(0, m.frenzy - dt);
    if (m.mode === "desk") {
      if (m.asleep) continue;
      m.next -= dt * (m.frenzy > 0 ? 3.2 : 1);
      if (m.next <= 0) { m.next = 3.5 + Math.random() * 4.5; write(m); }
      const near = fruit.find((f) => f.age > 0.25 && Math.abs(f.x - m.x) < 130);
      if (near) { m.mode = "walk"; m.t = 0; m.hop = 0.3; }
    } else if (m.mode === "held") {
      m.vx = (x + cam - m.x) / Math.max(dt, 0.01) * 0.2 + m.vx * 0.8;
      m.x = x + cam; m.y = Math.min(FLOOR, y + 30);
    } else if (m.mode === "fly") {
      m.vy += 430 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      const [l, r] = [cam + 10, cam + W - 10];
      if ((m.x < l && m.vx < 0) || (m.x > r && m.vx > 0)) { m.vx *= -0.6; m.x = Math.max(l, Math.min(r, m.x)); }
      if (m.y < 32 && m.vy < 0) m.vy = 0;
      for (const b of [...bubbles]) if (Math.hypot(b.x - m.x, b.y - (m.y - 18)) < 24) clip(b, 2);
      if (thief && !thief.caught && Math.hypot(thief.x + cam - m.x, TOP - 14 - (m.y - 14)) < 26) catchThief(2);
      if (m.y >= FLOOR) {
        m.y = FLOOR;
        if (m.vy > 90) { m.vy *= -0.42; m.vx *= 0.65; burst(m.x, FLOOR, ["#d8c8a8", "#b87a48"], 6); }
        else { m.mode = "walk"; m.vx = m.vy = 0; m.t = 0; }
      }
    } else if (m.mode === "eat") {
      if (m.t > 1.1) { m.mode = "walk"; m.t = 0; m.frenzy = 12; note("¡A teclear!", m.x, TOP - 8, "#ffd166"); }
    } else {
      const target = m.frenzy > 0 ? undefined : fruit.filter((f) => Math.abs(f.x - m.x) < 180).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
      const goal = target?.x ?? home(m.i);
      const gap = goal - m.x, pace = (target ? 105 : 70) + (m.i % 4) * 9;
      m.vx = Math.sign(gap) * pace;
      m.x += Math.abs(gap) < pace * dt ? gap : m.vx * dt;
      if (Math.abs(goal - m.x) < 5) {
        if (target && target.vy === 0) { fruit = fruit.filter((f) => f !== target); m.mode = "eat"; m.t = 0; }
        else if (!target) { m.mode = "desk"; m.x = home(m.i); m.hop = 0.25; m.next = Math.min(m.next, 1); }
      }
    }
  }
  for (const f of fruit) {
    f.age += dt;
    if (f.y < FLOOR || f.vy < 0) { f.vy += 420 * dt; f.y += f.vy * dt; }
    if (f.y >= FLOOR && f.vy >= 0) { f.y = FLOOR; f.vy = 0; }
  }
  fruit = fruit.filter((f) => f.age < 14);
  for (const b of bubbles) { b.age += dt; b.y += (LANES[b.lane]! - b.y) * Math.min(1, dt * 3.2); }
  bubbles = bubbles.filter((b) => b.age < 5.5);
  for (const b of bits) { b.life -= dt; b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
  bits = bits.filter((b) => b.life > 0);
  for (const n of notes) n.age += dt;
  notes = notes.filter((n) => n.age < 1.5);

  const perch = Math.round(W * 0.74);
  if (!parrot) {
    if ((parrotIn -= dt) <= 0) parrot = { x: W + 30, y: TOP - 90, state: "llega", group: pick(groups).name, got: 0, left: 50, say: "" };
  } else if (parrot.state === "llega") {
    parrot.x += (perch - parrot.x) * Math.min(1, dt * 2.2); parrot.y += (TOP - parrot.y) * Math.min(1, dt * 2.6);
    if (Math.abs(parrot.x - perch) < 2) { parrot.state = "pide"; parrot.y = TOP; }
  } else if (parrot.state === "pide") {
    parrot.x = perch;
    if (awake && (parrot.left -= dt) <= 0) { parrot.state = "se va"; parrot.say = "Otra vez será."; parrot.left = 0; }
  } else if ((parrot.left = Math.min(parrot.left, 2) - dt) < 0 && (parrot.left < 0)) {
    parrot.x -= 170 * dt; parrot.y -= 60 * dt;
    if (parrot.y < -20 || parrot.x < -30) { parrot = null; parrotIn = 32; }
  }

  if (!thief) {
    if ((thiefIn -= dt) <= 0) { const dir = Math.random() < 0.5 ? 1 : -1; thief = { x: dir > 0 ? -20 : W + 20, y: TOP, dir, caught: false, vx: 0, vy: 0 }; }
  } else if (thief.caught) {
    thief.vy += 430 * dt; thief.y += thief.vy * dt; thief.x += thief.dir * 30 * dt;
    if (thief.y > H + 50) { thief = null; thiefIn = 45; }
  } else {
    thief.x += thief.dir * (W / 9) * dt;
    if (thief.x < -30 || thief.x > W + 30) { thief = null; thiefIn = 45; }
  }

  tapeShift += dt * 70;
  const need = Math.ceil(innerWidth / 9) + 8;
  while (tape.length < need) tape.push(queue.shift() ?? noise());
  while (tapeShift >= 9) { tapeShift -= 9; tape.shift(); tape.push(queue.shift() ?? noise()); }
}

// ---------- Dibujo ----------
const TYPE = `"Courier Prime", "Courier New", monospace`, HAND = `Grandstander, "Segoe Print", cursive`;
const { hash, scrap, drop, banana } = A;
function text(say: string, x: number, y: number, size: number, color: string, o: { font?: string; weight?: number; align?: CanvasTextAlign; halo?: boolean } = {}) {
  ctx.font = `${o.weight ?? 700} ${size}px ${o.font ?? HAND}`; ctx.textAlign = o.align ?? "center"; ctx.textBaseline = "middle";
  if (o.halo) { ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = A.INK; ctx.strokeText(say, x, y + 0.5); }
  ctx.fillStyle = color; ctx.fillText(say, x, y + 0.5);
}
const wide = (say: string, size: number, font = HAND) => { ctx.font = `700 ${size}px ${font}`; return ctx.measureText(say).width; };
const lookAt = (hx: number, hy: number): [number, number] => {
  if (mouse.x < -50) return [0, 0.3];
  const dx = mouse.x - hx, dy = mouse.y - hy, far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 30);
  return [(dx / far) * pull, (dy / far) * pull];
};
function tile(k: number): HTMLCanvasElement {
  const full = Math.min(0.96, 0.34 + Math.floor(found / 25) / 28), key = `${k} ${full}`;
  let ready = tiles.get(key);
  if (ready) return ready;
  if (tiles.size > 60) tiles.clear();
  ready = document.createElement("canvas");
  ready.width = Math.ceil(A.M * px); ready.height = Math.ceil((H - TOP + 20) * px);
  const c = ready.getContext("2d")!;
  c.scale(px, px); c.translate(0, 20 - TOP);
  A.hollow(c, k, topAt, FLOOR, full);
  tiles.set(key, ready);
  return ready;
}
const tapeTop = (x: number) => FLOOR + 0.6 + Math.sin(x / 46 + now * 0.7) * 1.1;

function draw() {
  const c = ctx, t = now, cx = Math.round(cam * px) / px;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(px, 0, 0, px, 0, 0);
  const lights: A.Lamp[] = [];
  const [k0, k1] = [Math.floor(cx / A.M), Math.floor((cx + W) / A.M)];
  // Hojas detrás del borde y luego el tronco
  for (let k = k0; k <= k1 + 1; k++) if (hash(k + 40) > 0.25) A.tuft(c, k * A.M - cx + (hash(k) - 0.5) * 10, topAt(k * A.M) + 2, k + 3, t, 0.95 + hash(k + 8) * 0.4);
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (let k = k0; k <= k1; k++) c.drawImage(tile(k), Math.round((k * A.M - cx) * px), Math.round((TOP - 20) * px));
  c.setTransform(px, 0, 0, px, -cx * px, 0);
  c.globalCompositeOperation = "source-atop";
  const night = c.createLinearGradient(0, TOP, 0, FLOOR); night.addColorStop(0.1, "#170d2e00"); night.addColorStop(0.45, "#170d2e52"); night.addColorStop(1, "#170d2e66");
  c.fillStyle = night; c.fillRect(cx, TOP - 10, W, WALL + 12);
  c.globalCompositeOperation = "source-over";
  if (cx < SHOP_W) A.shop(c, FLOOR, t, level.escritura, false, lights);
  for (const m of monkeys) {
    const dx = home(m.i) - 24;
    if (dx - cx > W + 20 || dx - cx < -PITCH - 20) continue;
    if (m.mode === "desk") {
      const up = m.hop > 0 ? Math.sin(Math.min(1, m.hop / 0.5) * Math.PI) * 5 : 0;
      A.seated(c, dx, FLOOR, { i: m.i, t: t + m.i, mood: m.asleep ? "dormido" : m.frenzy > 0 ? "euforia" : "normal", look: lookAt(dx + 24 - cx, FLOOR - 34), typed: m.typed < 0.2, gold: m.gold && m.typed < 1.5, wave: m.hop > 0 && m.frenzy <= 0, up }, lights);
    } else { A.desk(c, dx, FLOOR); A.lamp(c, dx + 46, FLOOR - 12, lights); }
  }
  const empty = home(monkeys.length) - 24;
  if (empty - cx < W) A.desk(c, empty, FLOOR, true);
  // Luz cálida de las lámparas, solo sobre lo dibujado
  c.globalCompositeOperation = "source-atop";
  for (const { x, y, r } of lights) {
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "#ffdf9440"); g.addColorStop(0.45, "#ffc66a16"); g.addColorStop(1, "#ffb85000");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = "source-over";
  c.setTransform(px, 0, 0, px, 0, 0);

  for (const f of fruit) banana(c, f.x - cx, f.y - 4, f.age < 0.6 ? f.age * 9 : 0.1);
  const crest = (x: number) => topAt(x + cx) - TOP;
  if (thief) A.raccoon(c, thief.x, thief.y + crest(thief.x), t, thief.dir, thief.caught);
  if (parrot) A.parrot(c, parrot.x, parrot.y + crest(parrot.x), t, parrot.state === "llega" || (parrot.state === "se va" && parrot.left < 0));
  for (const m of monkeys) if (m.mode !== "desk") A.loose(c, m.i, m.x - cx, m.y, m.mode, m.t, m.vx);
  bits.forEach((b, i) => { c.save(); c.translate(b.x - cx, b.y); c.rotate(b.life * 9 + i); A.shape(c, (() => { const p = new Path2D(); p.ellipse(0, 0, 1.9, 1.1, 0, 0, 7); return p; })(), b.color, 0.4); c.restore(); });

  // Primer plano: briznas y hojas que rompen el borde
  for (let k = Math.floor(cx / 23) - 1; k * 23 < cx + W + 20; k++) {
    if (hash(k + 70) < 0.45) continue;
    const x = k * 23 - cx + hash(k) * 12, y = tapeTop(x) + 1, sway = Math.sin(t * 1.4 + k) * 0.6;
    for (let j = -1; j <= 1; j++) { const p = new Path2D(); p.moveTo(x + j * 1.4, y); p.quadraticCurveTo(x + j * 2, y - 4, x + j * 3.4 + sway, y - 5.4 - hash(k + j) * 3); A.stroke(c, p, 1.1, j ? "#5f9a52" : "#86bd63", 0.5); }
  }

  // Cinta de papel ondulada, al borde de la pantalla
  const tape0 = new Path2D(); tape0.moveTo(-4, H + 4);
  for (let x = -4; x <= W + 6; x += 6) tape0.lineTo(x, tapeTop(x));
  tape0.lineTo(W + 6, H + 4); tape0.closePath();
  A.shape(c, tape0, "#f7ead0", 1.1);
  const PITCH_CH = 5;
  tape.forEach(({ ch, hot }, i) => {
    const x = i * PITCH_CH - (tapeShift / 9) * PITCH_CH, y = tapeTop(x) + 5.4;
    if (hot) { c.fillStyle = hot === 2 ? "#ffcf4a" : "#bfe6b4"; c.beginPath(); c.ellipse(x, y, 3.6, 4.1, 0, 0, 7); c.fill(); }
    text(ch, x, y, 8.4, hot ? "#2b1613" : "#8b775f", { font: TYPE, weight: 700 });
  });
  for (const m of monkeys) if (m.asleep && m.mode === "desk") for (let j = 0; j < 3; j++) {
    const up = (t * 0.5 + j / 3) % 1; c.globalAlpha = Math.sin(up * Math.PI);
    text("z", m.x + 13 + up * 7 - cx, FLOOR - 40 - up * 15, 7 + up * 4, "#dcebff", { halo: true });
  }
  c.globalAlpha = 1;
  for (const b of bubbles) {
    const over = bubbleAt(mouse.x, mouse.y) === b, seed = b.text.length * 13 + b.lane * 7 + b.text.charCodeAt(0), w = b.text.length * 5.55 + 11;
    c.save(); c.globalAlpha = b.age > 4.8 ? Math.max(0, (5.5 - b.age) / 0.7) : 1;
    c.translate(b.x - cx, b.y + Math.sin(t * 2 + b.x) * 0.9); c.rotate((hash(seed) - 0.5) * 0.12 + Math.sin(t * 1.6 + seed) * 0.02);
    const grow = Math.min(1, b.age * 5) * (over ? 1.12 : 1); c.scale(grow, grow);
    scrap(c, 0.6, 1.4, w, 13, seed, "#2b161340", "#0000", 0);
    scrap(c, 0, 0, w, 13, seed, b.gold ? "#ffd766" : "#fffaf0", over ? "#d65a45" : b.gold ? "#a86f16" : "#6b4a3a", over ? 1.5 : 0.9);
    text(b.text, 0, 0, 9.4, "#2b1613", { font: TYPE });
    c.restore();
  }
  c.globalAlpha = 1;
  if (awake) {
    if (cx < SHOP_W) for (const id of ["escritura", "cafe", "tinta", "mono"] as const) {
      const { x, w } = A.PLACES[id], can = ink >= cost(id), over = shopAt(mouse.x, mouse.y) === id, say = `${over ? NAMES[id] + " " : ""}${short(cost(id))}`;
      const mid = Math.max(24, x + w / 2 - cx), W0 = wide(say, 9) + 20, y = TOP - 9 + (over ? -1 : 0);
      scrap(c, mid, y, W0, 14, x, can ? "#ffd766" : "#6b4636", over ? "#fff" : A.INK, over ? 1.5 : 1);
      drop(c, mid - W0 / 2 + 7.4, y, 0.85, can ? "#5a6be0" : "#8a86b8"); text(say, mid + 4.4, y, 9, can ? "#2b1613" : "#e6cfb2");
    }
    const say = short(ink), w1 = wide(say, 13) + 24, y = TOP - 31;
    scrap(c, 7 + w1 / 2, y, w1, 19, 4, "#fff3d6", A.INK, 1.1); drop(c, 17, y, 1.25); text(say, 24.5, y, 13, "#2b1613", { align: "left" });
    const more = `+${short(rate())} por segundo`, w2 = wide(more, 8.4) + 12;
    scrap(c, 11 + w1 + w2 / 2, y + 1, w2, 13, 9, "#6b4636", A.INK, 1); text(more, 11 + w1 + w2 / 2, y + 1, 8.4, "#ffe9c4");
    for (let i = 0; i < bananas; i++) banana(c, 24 + w1 + w2 + i * 13, y + 1, -0.2 + Math.sin(t * 2 + i) * 0.06, 0.95);
    if (!bananas) text("Sin plátanos", 20 + w1 + w2, y + 1, 8.4, "#ffe9c4", { align: "left", halo: true });
    if (combo > 1) text(`Racha ×${combo}`, W / 2, TOP - 64, 14 + combo, "#ffd766", { halo: true });
  }
  if (parrot && parrot.state !== "llega" && (awake || parrot.state === "se va") && !(parrot.state === "se va" && parrot.left < 0)) {
    const say = parrot.say || `Quiero 3 ${ORDERS[parrot.group]}`, w = wide(say, 10) + 20, asks = parrot.state === "pide", h = asks ? 27 : 17, y = TOP - 39 - h / 2, x = parrot.x;
    A.shape(c, new Path2D(`M${x - 5} ${y + h / 2 - 1}C${x - 3} ${y + h / 2 + 4} ${x - 3} ${y + h / 2 + 6} ${x - 5} ${y + h / 2 + 8}C${x + 1} ${y + h / 2 + 6} ${x + 4} ${y + h / 2 + 3} ${x + 5} ${y + h / 2 - 1}Z`), "#fffaf0", 1.1);
    scrap(c, x, y, w, h, 31, "#fffaf0", A.INK, 1.1);
    c.fillStyle = "#fffaf0"; c.fillRect(x - 4.4, y + h / 2 - 2.4, 8.8, 2.6);
    text(say, x, asks ? y - 5.4 : y, 10, "#2b1613");
    if (asks) for (let i = 0; i < 3; i++) {
      const p = new Path2D(); p.ellipse(x - 13 + i * 13, y + 6.4, 4, 4, 0, 0, 7);
      A.shape(c, p, i < parrot.got ? "#5fbf6a" : "#eadcc0", 0.8);
      if (i < parrot.got) A.stroke(c, new Path2D(`M${x - 15 + i * 13} ${y + 6.6}L${x - 13.4 + i * 13} ${y + 8.2}L${x - 10.8 + i * 13} ${y + 4.6}`), 1.3, "#fff");
      else if (i === parrot.got) { const q = new Path2D(); q.moveTo(x - 13 + i * 13, y + 6.4); q.arc(x - 13 + i * 13, y + 6.4, 3.4, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * parrot.left) / 50); q.closePath(); A.shape(c, q, "#e2a93f", 0); }
    }
  }
  for (const n of notes) { c.globalAlpha = Math.min(1, (1.5 - n.age) * 3); text(n.text, n.x - cx, n.y - n.age * 14, n.big ? 13 : 10, n.color, { halo: true }); }
  c.globalAlpha = 1;
}


let last = performance.now();
function frame(at: number) {
  const dt = Math.min(0.05, (at - last) / 1000); last = at; now = at / 1000;
  step(dt); draw(); requestAnimationFrame(frame);
}
(globalThis as any).boceto = {
  lora: () => { parrot = null; parrotIn = 0; }, ladron: () => { thief = null; thiefIn = 0; },
  mas: () => { for (let i = 0; i < 10; i++) monkeys.push(make(monkeys.length)); level.mono += 10; },
  tinta: () => { ink += cost("mono") * 3 + cost("escritura"); },
  avanza: (s: number) => { for (let i = 0; i < s * 60; i++) { now += 1 / 60; step(1 / 60); } draw(); },
  ver: () => ({ awake, W, unit, cam, combo, bananas, ink, bubbles, monkeys, parrot, thief, fruit, TOP, FLOOR, H }),
};
document.querySelectorAll<HTMLElement>("[data-pide]").forEach((b) => b.addEventListener("click", () => (globalThis as any).boceto[b.dataset.pide!]()));
document.getElementById("plegar")!.addEventListener("click", () => document.getElementById("ayuda")!.classList.toggle("plegada"));
Promise.all([document.fonts.load("700 20px Grandstander"), document.fonts.load("700 20px 'Courier Prime'")]).finally(() => requestAnimationFrame(frame));
