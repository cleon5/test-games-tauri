import { FLOOR, homeOf, topAt, TOP } from "./layout.ts";

/** Todo lo que se mueve en la franja. No sabe de tinta: avisa de lo que pasa y otro cobra. */
export type Mode = "desk" | "walk" | "held" | "fly" | "eat" | "leave";

export interface Walker {
  index: number;
  mode: Mode;
  /** Centro y pies, en unidades de la biblioteca. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Lo tiró el jugador: lo que toque se caza. */
  thrown: boolean;
  asleep: boolean;
  /** Segundos que le quedan tecleando como loco. */
  frenzy: number;
  /** Segundos en el estado actual, desde la última palabra y de saludo. */
  t: number;
  typed: number;
  gold: boolean;
  hop: number;
}

export interface Bubble {
  text: string;
  copied: boolean;
  x: number;
  y: number;
  width: number;
  /** Adónde va: su renglón y, si no cabía encima de quien la escribió, a un lado. */
  lane: number;
  to: number;
  age: number;
}

export interface Visible {
  cam: number;
  width: number;
}

/** Caja en unidades de la ventana. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type WorldEvent =
  | { type: "hit"; bubble: Bubble }
  | { type: "hitThief" }
  | { type: "ate"; index: number }
  | { type: "closed" };

export const BUBBLE_LIFE = 5.5;
export const BUBBLE_H = 14;
/** Por debajo del cordel. */
export const LANES = [TOP - 12, TOP - 26, TOP - 40] as const;
export const NOTE_LIFE = 1.5;
export const CLOSING_S = 4.2;
/** Cuándo cae el libro, contado desde el final. */
export const BOOK_FALLS_S = 1.5;

const GRAVITY = 430;
const MAX_ASLEEP = 3;
const SMELL = 130;
const FRUIT_LIFE = 40;
const FRENZY_S = 12;
const REACH = 24;
const FRUIT_FALLS = 420;
/** Si no cabe encima del mono, cuánto se puede apartar la palabra. */
const ASIDE = [40, -40, 80, -80, 130, -130, 190, -190];
/** Un plátano mandado con un clic sale hacia arriba así de deprisa. */
const TOSS = 170;
/** Monos que le tiran papeles al que lee, si la frase no tiene gracia. */
const ANGRY = 7;
/** La mano agarra por encima del centro del cuerpo, y el centro queda por encima de los pies. */
const HAND = 20;
const BELLY = 18;

/** Dónde se posa la lora, en unidades de la ventana. */
export const perchOf = (width: number): number => Math.round(width * 0.74);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const seat = (index: number): Walker => ({
  index, mode: "desk", x: homeOf(index), y: FLOOR, vx: 0, vy: 0, thrown: false, asleep: false, frenzy: 0, t: 0, typed: 9, gold: false, hop: 0,
});

export class World {
  monkeys: Walker[];
  bubbles: Bubble[] = [];
  fruit: { x: number; y: number; vx: number; vy: number; age: number }[] = [];
  /** Papeles arrugados que vuelan; con `t` negativo aún no han salido. */
  balls: { x: number; y: number; vx: number; vy: number; t: number; spin: number }[] = [];
  /** Quién lee la frase en voz alta. */
  reader: number | null = null;
  /** De 1 a 0: el vaivén de la campanilla, el del cordel y el salto del libro. */
  ring = 0;
  shake = 0;
  bump = 0;
  /** El ladrón y la lora van en unidades de la ventana; su `y` cuenta desde el borde del tronco. */
  thief: { x: number; y: number; vy: number; dir: 1 | -1; caught: boolean } | null = null;
  parrot: { x: number; y: number; state: "comes" | "sits" | "goes"; say: string; wait: number } | null = null;
  bits: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = [];
  notes: { text: string; x: number; y: number; age: number; color: string; big: boolean }[] = [];
  held: number | null = null;
  /** Con «reducir movimiento», las palabras no suben: aparecen en su sitio. */
  still = false;
  /** Segundos que quedan de la despedida, al publicar. */
  closing = 0;
  private readonly random: () => number;

  constructor(count: number, random: () => number) {
    this.random = random;
    this.monkeys = Array.from({ length: count }, (_, i) => seat(i));
  }

  /** Algo se mueve deprisa y merece todos los cuadros. */
  get lively(): boolean {
    return this.held !== null || this.fruit.some((f) => f.vy !== 0) || this.monkeys.some((m) => m.mode === "fly" || m.mode === "held");
  }

  /** Pasa algo que a 12 cuadros iría a tirones. */
  get busy(): boolean {
    const { parrot } = this;
    return this.closing > 0 || this.thief !== null || (parrot !== null && parrot.state !== "sits") ||
      this.ring > 0 || this.shake > 0 || this.balls.length > 0 || this.bits.length > 0 || this.notes.length > 0 || this.monkeys.some((m) => m.mode !== "desk");
  }

  // --- La plantilla ---

  setCrew(count: number, view: Visible): void {
    if (this.closing > 0) return;
    if (this.held !== null && this.held >= count) this.held = null;
    this.monkeys.length = Math.min(this.monkeys.length, count);
    while (this.monkeys.length < count) {
      const monkey = seat(this.monkeys.length);
      if (this.isVisible(monkey.x, view)) Object.assign(monkey, { mode: "fly", y: TOP - 160 });
      this.monkeys.push(monkey);
    }
  }

  /** Al publicar: todos menos el primero cogen la maleta y se van. */
  farewell(): void {
    this.reset();
    this.closing = CLOSING_S;
    for (const m of this.monkeys.slice(1)) Object.assign(m, { mode: "leave", t: 0 });
  }

  reset(): void {
    this.held = this.thief = this.parrot = this.reader = null;
    this.bubbles = [];
    this.fruit = [];
    this.balls = [];
    this.monkeys = this.monkeys.map((m) => seat(m.index));
  }

  // --- Lo que hace el jugador ---

  grab(index: number): void {
    const monkey = this.monkeys[index];
    if (!monkey || this.closing > 0) return;
    this.held = index;
    Object.assign(monkey, { mode: "held", asleep: false, thrown: false, vx: 0, vy: 0, t: 0 });
  }

  dragTo(x: number, y: number): void {
    const monkey = this.monkeys[this.held ?? -1];
    if (!monkey) return;
    monkey.vx = clamp((x - monkey.x) * 30, -400, 400) * 0.2 + monkey.vx * 0.8;
    monkey.x = x;
    monkey.y = Math.min(FLOOR, y + HAND + BELLY);
  }

  release(vx: number, vy: number): void {
    const monkey = this.monkeys[this.held ?? -1];
    this.held = null;
    if (!monkey) return;
    Object.assign(monkey, { mode: "fly", thrown: true, t: 0, vx: clamp(vx, -520, 520), vy: clamp(vy, -420, 300) });
  }

  /** Lanza un plátano con el impulso de la mano. */
  throwFruit(x: number, y: number, vx: number, vy: number): void {
    this.fruit.push({ x, y: Math.min(y, FLOOR - 10), vx: clamp(vx, -700, 700), vy: clamp(vy, -330, 300) || -1, age: 0 });
  }

  /** Lo manda por el aire al mono sentado más cercano que no esté ya comido. */
  tossFruit(x: number, y: number, view: Visible): void {
    const [near] = this.monkeys
      .filter((m) => m.mode === "desk" && m.frenzy <= 0 && this.isVisible(m.x, view))
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    const flight = (TOSS + Math.sqrt(TOSS * TOSS + 2 * FRUIT_FALLS * Math.max(0, FLOOR - y))) / FRUIT_FALLS;
    this.throwFruit(x, y, near ? (near.x - x) / flight : 120, -TOSS);
  }

  /** El mono a la vista más cercano a `x` se pone a leer. */
  startReading(x: number, view: Visible): void {
    const [reader] = this.monkeys.filter((m) => m.mode === "desk" && this.isVisible(m.x, view)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    this.reader = reader?.index ?? null;
    if (!reader) return;
    reader.asleep = false;
    this.note("¡Ejem!", reader.x, TOP - 8, "#ffffff", true);
  }

  /** Termina la lectura: con palabras cortas le tiran papeles; con largas, aplauden. */
  react(mood: "boo" | "laugh" | "cheer", view: Visible): void {
    const reader = this.monkeys[this.reader ?? -1];
    this.reader = null;
    const crowd = this.monkeys.filter((m) => m !== reader && m.mode === "desk" && !m.asleep && this.isVisible(m.x, view));
    if (mood === "boo" && reader && crowd.length) {
      this.note("¡Buuu!", crowd[0]!.x + 10, TOP - 10, "#ffffff", true);
      if (this.still) return;
      for (const m of crowd.slice(0, ANGRY)) {
        for (let k = 0; k < 2; k++) {
          const flight = 0.7 + this.random() * 0.3;
          this.balls.push({ x: m.x, y: FLOOR - 40, vx: (reader.x - 8 + this.random() * 16 - m.x) / flight, vy: -150 - this.random() * 40, t: -k * 0.35 - this.random() * 0.3, spin: this.random() * 18 - 9 });
        }
      }
      return;
    }
    const says = mood === "cheer" ? ["¡Bravo!", "¡Otra!", "¡Olé!"] : ["¡Ja, ja!", "¡Jo, jo!", "¡Ji, ji!"];
    crowd.forEach((m, i) => {
      m.hop = 0.5;
      if (i % 2 === 0) this.note(says[(i / 2) % says.length]!, m.x, TOP - 6 - (i % 4) * 5, "#ffffff");
    });
  }

  takeBubble(bubble: Bubble): void {
    this.bubbles = this.bubbles.filter((b) => b !== bubble);
  }

  /** El ladrón suelta la hoja y cae. */
  dropThief(): void {
    if (!this.thief) return;
    this.thief.caught = true;
    this.thief.vy = -120;
  }

  // --- Lo que ocurre solo ---

  /** Un mono a la vista acaba de escribir una palabra. */
  type(gold: boolean, view: Visible): void {
    const monkey = this.pick(this.monkeys.filter((m) => m.mode === "desk" && !m.asleep && this.isVisible(m.x, view)));
    if (monkey) Object.assign(monkey, { typed: 0, gold });
  }

  /** Sale flotando de un mono a la vista, si hay sitio. `blocked` son zonas que no se pueden tapar. */
  spawnBubble(text: string, copied: boolean, view: Visible, blocked: Box[] = []): boolean {
    const width = text.length * 5.55 + 11;
    const writers = this.monkeys.filter((m) => m.mode === "desk" && !m.asleep && this.isVisible(m.x, view));
    const spotsAt = (aside: number) => writers
      .flatMap((monkey) => LANES.map((y, lane) => ({ monkey, to: monkey.x + aside, y, lane })))
      .filter(({ to, y, lane }) => {
        const x = to - width / 2 - view.cam;
        if (x < 4 || x + width > view.width - 4) return false;
        const free = this.bubbles.every((b) => b.lane !== lane || Math.abs(b.to - to) > (b.width + width) / 2 + 4);
        return free && blocked.every((b) => x + width < b.x || x > b.x + b.w || y + BUBBLE_H / 2 < b.y || y - BUBBLE_H / 2 > b.y + b.h);
      });
    let spots = spotsAt(0);
    for (const aside of ASIDE) if (!spots.length) spots = spotsAt(aside);
    const spot = this.pick(spots);
    if (!spot) return false;
    Object.assign(spot.monkey, { typed: 0, gold: false });
    this.bubbles.push({ text, copied, width, x: this.still ? spot.to : spot.monkey.x, y: this.still ? spot.y : FLOOR - 26, lane: spot.lane, to: spot.to, age: 0 });
    return true;
  }

  nap(view: Visible): void {
    if (this.monkeys.filter((m) => m.asleep).length >= MAX_ASLEEP) return;
    const monkey = this.pick(this.monkeys.filter((m) => m.mode === "desk" && !m.asleep && m.frenzy <= 0 && this.isVisible(m.x, view)));
    if (monkey) monkey.asleep = true;
  }

  spawnThief(view: Visible): void {
    if (this.thief || this.closing > 0) return;
    const dir = this.random() < 0.5 ? 1 : -1;
    this.thief = { x: dir > 0 ? -20 : view.width + 20, y: 0, vy: 0, dir, caught: false };
  }

  callParrot(view: Visible): void {
    if (this.closing <= 0) this.parrot = { x: view.width + 30, y: -90, state: "comes", say: "", wait: 0 };
  }

  dismissParrot(say: string, wait = 2): void {
    if (this.parrot) Object.assign(this.parrot, { state: "goes", say, wait });
  }

  /** La franja se escondió: se acaba el frenesí. */
  calm(): void {
    for (const m of this.monkeys) m.frenzy = 0;
  }

  /** Al agacharse la franja no queda nadie por encima. */
  sendAway(): void {
    this.thief = this.parrot = null;
    this.bubbles = [];
  }

  /** Todos saludan. */
  hooray(): void {
    for (const m of this.monkeys) m.hop = 0.4 + this.random() * 0.2;
  }

  note(text: string, x: number, y: number, color = "#ffd166", big = false): void {
    this.notes = this.notes.filter((n) => n.text !== text || n.x !== x);
    this.notes.push({ text, x, y, age: 0, color, big });
  }

  burst(x: number, y: number, colors: readonly string[], count: number): void {
    for (let i = 0; i < count; i++) {
      this.bits.push({
        x, y,
        vx: (Math.random() - 0.5) * 130,
        vy: -40 - Math.random() * 90,
        life: 0.5 + Math.random() * 0.6,
        color: colors[i % colors.length]!,
      });
    }
  }

  // --- El paso del tiempo ---

  step(dt: number, view: Visible): WorldEvent[] {
    const events: WorldEvent[] = [];
    if (this.closing > 0 && (this.closing -= dt) <= 1e-9) {
      this.closing = 0;
      this.monkeys.length = 1;
      events.push({ type: "closed" });
    }
    this.sendForFruit();
    for (const m of this.monkeys) this.stepMonkey(m, dt, view, events);
    this.stepFruit(dt, view);
    this.ring = Math.max(0, this.ring - dt * 0.8);
    this.shake = Math.max(0, this.shake - dt * 1.4);
    this.bump = Math.max(0, this.bump - dt * 2.2);
    for (const b of this.balls) {
      if ((b.t += dt) <= 0) continue;
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.balls = this.balls.filter((b) => b.y < FLOOR);

    for (const b of this.bubbles) {
      b.age += dt;
      const near = Math.min(1, dt * 3.2);
      b.x += (b.to - b.x) * near;
      b.y += (LANES[b.lane]! - b.y) * near;
    }
    this.bubbles = this.bubbles.filter((b) => b.age < BUBBLE_LIFE);
    for (const b of this.bits) {
      b.life -= dt;
      b.vy += 260 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    for (const n of this.notes) n.age += dt;
    this.notes = this.notes.filter((n) => n.age < NOTE_LIFE);
    this.stepVisitors(dt, view);
    return events;
  }

  private isVisible(x: number, view: Visible): boolean {
    return x > view.cam + 20 && x < view.cam + view.width - 20;
  }

  private pick<T>(items: T[]): T | undefined {
    return items[Math.floor(this.random() * items.length)];
  }

  /** Un plátano en el suelo levanta a los que lo huelen, y siempre al menos al más cercano. */
  private sendForFruit(): void {
    for (const f of this.fruit) {
      if (f.age < 0.25) continue;
      const near = (m: Walker) => Math.abs(m.x - f.x);
      const hungry = this.monkeys.filter((m) => m.frenzy <= 0 && (m.mode === "desk" || m.mode === "walk"));
      const awake = hungry.filter((m) => !m.asleep);
      const [first] = (awake.length ? awake : hungry).sort((a, b) => near(a) - near(b));
      for (const m of hungry) {
        if (m.mode === "desk" && (m === first || (!m.asleep && near(m) < SMELL))) Object.assign(m, { mode: "walk", asleep: false, t: 0, hop: 0.3 });
      }
    }
  }

  private stepMonkey(m: Walker, dt: number, view: Visible, events: WorldEvent[]): void {
    m.t += dt;
    m.typed += dt;
    m.hop = Math.max(0, m.hop - dt);
    m.frenzy = Math.max(0, m.frenzy - dt);
    if (m.mode === "leave") {
      m.vx = 150 + (m.index % 5) * 22;
      if (m.t > 0.35 + (m.index % 4) * 0.1) m.x += m.vx * dt;
    } else if (m.mode === "eat") {
      if (m.t > 1.1) {
        Object.assign(m, { mode: "walk", t: 0, frenzy: FRENZY_S });
        events.push({ type: "ate", index: m.index });
      }
    } else if (m.mode === "walk") this.walk(m, dt);
    else if (m.mode === "fly") this.fly(m, dt, view, events);
  }

  private walk(m: Walker, dt: number): void {
    const [fruit] = m.frenzy > 0 ? [] : this.fruit.filter((f) => f.age >= 0.25).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x));
    const goal = fruit?.x ?? homeOf(m.index);
    const gap = goal - m.x;
    // Si la casa queda lejos, corre: nadie tarda minutos en volver.
    const pace = Math.max((fruit ? 105 : 70) + (m.index % 4) * 9, Math.abs(gap) / 3);
    m.vx = Math.sign(gap) * pace;
    m.x += Math.abs(gap) <= pace * dt ? gap : m.vx * dt;
    if (Math.abs(goal - m.x) > (fruit ? 5 : 0.01)) return;
    if (!fruit) Object.assign(m, seat(m.index), { frenzy: m.frenzy, hop: 0.25 });
    else if (fruit.vy === 0) {
      this.fruit = this.fruit.filter((f) => f !== fruit);
      Object.assign(m, { mode: "eat", t: 0 });
    }
  }

  private fly(m: Walker, dt: number, view: Visible, events: WorldEvent[]): void {
    m.vy += GRAVITY * dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    const [left, right] = [view.cam + 10, view.cam + view.width - 10];
    if ((m.x < left && m.vx < 0) || (m.x > right && m.vx > 0)) m.vx *= -0.6;
    m.x = clamp(m.x, left, right);
    if (m.y < 32 && m.vy < 0) m.vy = 0;
    if (m.thrown) {
      const belly = m.y - BELLY;
      for (const bubble of this.bubbles.filter((b) => Math.hypot(b.x - m.x, b.y - belly) < REACH)) {
        this.takeBubble(bubble);
        events.push({ type: "hit", bubble });
      }
      const { thief } = this;
      if (thief && !thief.caught) {
        const x = thief.x + view.cam;
        if (Math.hypot(x - m.x, topAt(x) - 14 - (m.y - 14)) < REACH + 2) {
          this.dropThief();
          events.push({ type: "hitThief" });
        }
      }
    }
    if (m.y < FLOOR) return;
    m.y = FLOOR;
    if (m.vy > 90) {
      m.vy *= -0.42;
      m.vx *= 0.65;
      this.burst(m.x, FLOOR, ["#d8c8a8", "#b87a48"], 6);
    } else Object.assign(m, { mode: "walk", thrown: false, vx: 0, vy: 0, t: 0 });
  }

  private stepFruit(dt: number, view: Visible): void {
    const [left, right] = [view.cam + 6, view.cam + view.width - 6];
    for (const f of this.fruit) {
      f.age += dt;
      if (f.y < FLOOR || f.vy < 0) {
        f.vy += FRUIT_FALLS * dt;
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        // En la orilla rebota: un plátano nunca se pierde de vista.
        if ((f.x < left && f.vx < 0) || (f.x > right && f.vx > 0)) {
          f.vx *= -0.5;
          f.x = clamp(f.x, left, right);
        }
      }
      if (f.y >= FLOOR && f.vy >= 0) {
        f.y = FLOOR;
        f.vx = f.vy = 0;
      }
    }
    this.fruit = this.fruit.filter((f) => f.age < FRUIT_LIFE);
  }

  private stepVisitors(dt: number, view: Visible): void {
    const { thief, parrot } = this;
    if (thief?.caught) {
      thief.vy += GRAVITY * dt;
      thief.y += thief.vy * dt;
      thief.x += thief.dir * 30 * dt;
      if (thief.y > 110) this.thief = null;
    } else if (thief) {
      thief.x += thief.dir * (view.width / 9) * dt;
      if (thief.x < -30 || thief.x > view.width + 30) this.thief = null;
    }
    if (!parrot) return;
    const perch = perchOf(view.width);
    if (parrot.state === "comes") {
      parrot.x += (perch - parrot.x) * Math.min(1, dt * 2.2);
      parrot.y += -parrot.y * Math.min(1, dt * 2.6);
      if (Math.abs(parrot.x - perch) < 2) Object.assign(parrot, { state: "sits", y: 0 });
    } else if (parrot.state === "sits") parrot.x = perch;
    else if ((parrot.wait -= dt) < 0) {
      parrot.x -= 170 * dt;
      parrot.y -= 60 * dt;
      if (parrot.x < -30) this.parrot = null;
    }
  }
}
