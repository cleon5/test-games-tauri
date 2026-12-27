import { HOLE } from "./art-scene.ts";
import { doorX, DUCK, G, layoutFor, LINE, ropeAt, slotX, waitX, type Layout } from "./layout.ts";
import { clamp, hash, lerp, smooth } from "./pen.ts";
import type { Courier, Event, Game, Item } from "./sim.ts";

/** Algo colgado, con su balanceo. */
export interface Hung {
  item: Item;
  x: number;
  turn: number;
  spin: number;
  /** Vuelo desde el portal hasta su sitio. */
  fly: { at: number; long: number; x: number; y: number; turns: number } | null;
  /** 0 en la cuerda, 1 en el bulto. */
  pack: number;
  /** Aplastón al juntarse. */
  pop: number;
}
export interface Toss {
  item: Item;
  from: [number, number];
  to: [number, number];
  age: number;
  long: number;
  turns: number;
  up: number;
  shrink: boolean;
}
export interface Note {
  text: string;
  x: number;
  y: number;
  color: string;
  age: number;
  size: number;
}
export interface Roll {
  x: number;
  to: number;
  speed: number;
  y: number;
  lift: number;
  i: number;
  wait: number;
}
/** Pompas que escupe la lavadora. */
export interface Soap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  long: number;
}
const COP_LINES = {
  senuelo: ["¿Y el otro? ¡Búscalo!", "¡Un impar! ¡A él!", "Tranquilo, te hallaremos pareja"],
  mordida: ["Circule, circule", "Aquí no hemos visto nada", "Para los refrescos"],
  par: ["Todo en par. Circule", "Qué bonita pareja"],
  si: ["¡Se nos fue un impar!", "¡Vuelve, fugitivo!"],
  no: ["¡Decomisado!", "Queda detenido el tobillo"],
};
export const NOTE_S = 1.9;

export class Yard {
  layout: Layout;
  hung = new Map<number, Hung>();
  tosses: Toss[] = [];
  notes: Note[] = [];
  rolls: Roll[] = [];
  soap: Soap[] = [];
  /** 1 al entrar dinero en la lata; baja solo. */
  gain = 0;
  time = 0;
  ducked = false;
  /** Cuánto ha bajado ya. */
  drop = 0;
  still = false;
  mouse = { x: -999, y: -999, at: -1e9 };
  /** Por portal: el meneo y el destello al soltar algo. La secadora es la última. */
  shake: number[] = [];
  flash: number[] = [];
  cheer = [0, 0, 0];
  cops = { x: 0, show: 0, on: false, until: 0, hop: 0 };
  celeb = 0;
  /** Lo que marca la lata, que sube poco a poco. */
  money = 0;
  private counting = false;
  private hands = new Map<number, number>();
  private width: number;

  constructor(game: Game, width: number) {
    this.width = width;
    this.layout = layoutFor(width, game.here);
    this.reset(game);
  }
  resize(width: number, game: Game): void {
    this.width = width;
    this.layout = layoutFor(width, game.here);
  }
  /** Al cambiar de mundo o volver tras un rato: todo en su sitio, sin vuelos. */
  reset(game: Game): void {
    this.layout = layoutFor(this.width, game.here);
    this.hung.clear();
    this.tosses = [];
    this.rolls = [];
    this.soap = [];
    this.gain = 0;
    this.hands.clear();
    this.money = game.here.money;
    this.cops.on = false;
    this.sync(game);
    for (const h of this.hung.values()) h.x = slotX(this.layout, game.here.items.indexOf(h.item));
  }

  private sync(game: Game): void {
    const { items } = game.here;
    items.forEach((item, i) => {
      if (!this.hung.has(item.id)) this.hung.set(item.id, { item, x: slotX(this.layout, i), turn: 0, spin: 0, fly: null, pack: 0, pop: 0 });
    });
    if (this.hung.size > items.length) {
      const here = new Set(items.map((it) => it.id));
      for (const id of [...this.hung.keys()]) if (!here.has(id)) this.hung.delete(id);
    }
  }

  note(text: string, x: number, y: number, color: string, size = 15): void {
    // Dos avisos en el mismo sitio se apilan.
    const near = this.notes.filter((n) => Math.abs(n.x - x) < 90 && Math.abs(n.y - y) < 14 && n.age < 0.5).length;
    this.notes.push({ text, x, y: y - near * 20, color, age: 0, size });
  }
  private hole(from: number): [number, number] {
    const at = from < 0 ? this.layout.dryer : this.layout.portals[from];
    return at ? [at.x, at.y + HOLE.y] : [40, G - 30];
  }
  private toss(item: Item, from: [number, number], to: [number, number], long: number, { turns = 1, up = 60, shrink = true } = {}): void {
    this.tosses.push({ item, from, to, age: 0, long, turns, up, shrink });
  }
  handOf(courier: Courier): number {
    let hand = this.hands.get(courier.id);
    if (hand === undefined) {
      const used = new Set(this.hands.values());
      hand = 0;
      while (used.has(hand)) hand++;
      this.hands.set(courier.id, hand);
    }
    return hand;
  }
  courierX(courier: Courier): number {
    return lerp(waitX(this.layout, 0), doorX(this.layout, courier.market), courier.at);
  }
  /** Manos que esperan junto al poste, la que lleva el bulto primero. */
  waiting(game: Game): number[] {
    const used = new Set(game.here.couriers.map((c) => this.handOf(c)));
    return Array.from({ length: game.here.hands }, (_, i) => i).filter((i) => !used.has(i));
  }

  on(event: Event, game: Game): void {
    const { layout } = this;
    if (event.type === "drop" || event.type === "ragman") {
      const index = event.from < 0 ? layout.portals.length : event.from;
      this.shake[index] = 1;
      this.flash[index] = 1;
      const [x, y] = this.hole(event.from);
      if (!this.still) for (let i = 0; i < 6; i++) {
        const luck = hash(event.item.id * 7 + i);
        this.soap.push({ x: x - 10 + luck * 20, y: y - 6, vx: (hash(event.item.id + i * 3) - 0.5) * 70, vy: -50 - luck * 60, r: 2.4 + hash(i * 5 + event.item.id) * 4.2, age: -i * 0.03, long: 0.7 + luck * 0.5 });
      }
      if (event.type === "ragman") return this.toss(event.item, [x, y], [x + 60, y - 150], 0.8, { up: 20 });
      this.sync(game);
      const h = this.hung.get(event.item.id);
      if (h && !this.still) h.fly = { at: 0, long: 0.75 + Math.abs(h.x - x) / 2600, x, y, turns: hash(event.item.id) > 0.5 ? 1 : -1 };
    } else if (event.type === "joined") {
      const home = this.hung.get(event.item.id);
      for (const id of event.gone) {
        const h = this.hung.get(id);
        if (h && home) this.toss({ ...h.item }, [h.x, LINE], [home.x, LINE], 0.16, { turns: 0, up: 0, shrink: false });
      }
      this.sync(game);
      if (home) { home.pop = 1; home.spin += 2; home.item = event.item; }
    } else if (event.type === "sold") {
      this.cheer[event.market] = 1;
      const from = doorX(layout, event.market) + 10;
      if (this.still) return;
      const n = clamp(Math.round(3 + Math.log2(event.pay + 1) * 0.9), 4, 16);
      for (let i = 0; i < n; i++) this.rolls.push({ x: from + hash(i + this.time) * 30, to: layout.tin + 30, speed: 420 + hash(i * 3 + this.time) * 260, y: 0, lift: 120 + hash(i * 7 + this.time) * 150, i, wait: i * 0.045 });
    } else if (event.type === "stop") {
      const courier = game.here.couriers.find((c) => c.id === event.courier);
      if (courier) Object.assign(this.cops, { x: this.courierX(courier) + 58, on: true, until: Infinity, show: 0, hop: 1 });
    } else if (event.type === "free") {
      this.cops.until = this.time + 2.2;
      this.cops.hop = 1;
      const key = event.how === "corre" ? (event.ok ? "si" : "no") : event.how;
      const lines = COP_LINES[key];
      this.note(lines[Math.floor(hash(this.time) * lines.length)]!, clamp(this.cops.x + 20, 110, layout.width - 110), G - 58, "#201a4a", 13.5);
      if (event.how === "senuelo") for (const item of event.items) this.toss(item, [this.hung.get(item.id)?.x ?? layout.posts[1], LINE], [this.cops.x + 24, G - 12], 0.6, { turns: 2 });
      else if (!event.ok) event.items.forEach((item, i) => this.toss(item, [this.cops.x - 50, G - 30], [this.cops.x + 6 + i * 8, G - 14], 0.45, { turns: 1, up: 40 }));
      this.sync(game);
    }
  }
  /** Lo que se lleva el famoso. */
  give(item: Item, x: number): void {
    const h = this.hung.get(item.id);
    this.toss(item, [h?.x ?? x, LINE], [x, LINE - 30], 0.5, { turns: 1, up: 50 });
  }

  /** El ratón mueve lo que cuelga, como una corriente de aire. */
  point(x: number, y: number, now: number): void {
    const dx = x - this.mouse.x;
    if (y > LINE - 6 && y < LINE + 72 && Math.abs(dx) < 300) {
      const [a, b] = [Math.min(x, this.mouse.x) - 16, Math.max(x, this.mouse.x) + 16];
      for (const h of this.hung.values()) if (h.x > a && h.x < b) h.spin += clamp(dx * 0.05, -2.2, 2.2);
    }
    if (dx || y !== this.mouse.y) this.mouse.at = now;
    this.mouse.x = x;
    this.mouse.y = y;
  }

  step(dt: number, game: Game): void {
    this.time += dt;
    const { here } = game;
    const next = layoutFor(this.width, here);
    if (next.posts[1] !== this.layout.posts[1] || next.portals.length !== this.layout.portals.length) this.layout = next;
    this.sync(game);
    const ease = 1 - Math.exp(-dt * 11);
    this.drop += ((this.ducked ? DUCK : 0) - this.drop) * (this.still ? 1 : 1 - Math.exp(-dt * 13));
    if (Math.abs(this.drop - (this.ducked ? DUCK : 0)) < 0.4) this.drop = this.ducked ? DUCK : 0;
    here.items.forEach((item, i) => {
      const h = this.hung.get(item.id)!;
      h.x += (slotX(this.layout, i) - h.x) * ease;
      h.pack += ((here.bag.includes(item.id) ? 1 : 0) - h.pack) * (this.still ? 1 : 1 - Math.exp(-dt * 14));
      if (Math.abs(h.pack - Math.round(h.pack)) < 0.01) h.pack = Math.round(h.pack);
      h.pop = Math.max(0, h.pop - dt * 3.2);
      if (h.fly && (h.fly.at += dt / h.fly.long) >= 1) {
        h.fly = null;
        h.spin = 5;
      }
      h.spin += (-h.turn * 90 - h.spin * 3.4) * dt;
      h.turn = clamp(h.turn + h.spin * dt, -0.7, 0.7);
      if (Math.abs(h.turn) < 0.004 && Math.abs(h.spin) < 0.03) h.turn = h.spin = 0;
    });
    for (const t of this.tosses) t.age += dt;
    this.tosses = this.tosses.filter((t) => t.age < t.long);
    for (const b of this.soap) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 1 - dt * 1.6;
    }
    this.soap = this.soap.filter((b) => b.age < b.long);
    for (const n of this.notes) n.age += dt;
    this.notes = this.notes.filter((n) => n.age < NOTE_S);
    for (const r of this.rolls) {
      if ((r.wait -= dt) > 0) continue;
      r.x -= r.speed * dt;
      r.y += r.lift * dt;
      r.lift -= 900 * dt;
      if (r.y < 0) {
        r.y = 0;
        r.lift = Math.abs(r.lift) > 60 ? -r.lift * 0.45 : 0;
      }
    }
    this.rolls = this.rolls.filter((r) => r.x > r.to);
    for (const list of [this.shake, this.flash, this.cheer]) list.forEach((v, i) => (list[i] = Math.max(0, (v ?? 0) - dt * 2.4)));

    const alive = new Set(here.couriers.map((c) => c.id));
    for (const id of [...this.hands.keys()]) if (!alive.has(id)) this.hands.delete(id);
    // En redada, los agentes hacen ronda delante de los puestos.
    const { cops } = this;
    if (cops.on && this.time > cops.until) cops.on = false;
    const patrol = !cops.on && game.happening?.id === "redada";
    if (patrol) {
      // Si cabe, en el hueco: así no tapan los precios.
      const a = this.layout.posts[1] + 50;
      const gap = this.layout.stalls[0]! - this.layout.stallWidth / 2 - 72;
      const b = gap - a > 90 ? gap : this.layout.width - 80;
      cops.x = lerp(a, b, 0.5 - 0.5 * Math.cos(this.time * 0.22));
    }
    cops.show = clamp(cops.show + (cops.on || patrol ? dt : -dt) * 5, 0, 1);
    cops.hop = Math.max(0, cops.hop - dt * 1.6);
    this.celeb = clamp(this.celeb + (game.happening?.celeb ? dt : -dt) * 2, 0, 1);
    const gap = here.money - this.money;
    this.money = Math.abs(gap) < 1 ? here.money : this.money + gap * (1 - Math.exp(-dt * (gap < 0 ? 16 : 5)));
    this.counting = this.money !== here.money;
    this.gain = this.counting && gap > 0 ? 1 : Math.max(0, this.gain - dt * 3);
  }

  /** ¿Hay algo que se mueva deprisa? */
  get lively(): boolean {
    if (this.tosses.length || this.notes.length || this.rolls.length || this.soap.length || this.gain) return true;
    if (this.drop !== (this.ducked ? DUCK : 0) || this.counting) return true;
    for (const h of this.hung.values()) if (h.fly || Math.abs(h.spin) > 0.7 || (h.pack > 0 && h.pack < 1)) return true;
    return false;
  }
  tossAt(t: Toss): { x: number; y: number; k: number } {
    const k = clamp(t.age / t.long, 0, 1);
    return { x: lerp(t.from[0], t.to[0], k), y: lerp(t.from[1], t.to[1], k) - Math.sin(k * Math.PI) * t.up, k };
  }
  /** Dónde está algo que cuelga, vuele o no. */
  spot(h: Hung): { x: number; y: number; turn: number; scale: number } {
    const y = ropeAt(this.layout, h.x);
    if (!h.fly) return { x: h.x, y, turn: h.turn, scale: 1 };
    const k = smooth(h.fly.at);
    return {
      x: lerp(h.fly.x, h.x, k),
      y: lerp(h.fly.y, y, k) - Math.sin(k * Math.PI) * 74,
      turn: h.fly.turns * (1 - k) * Math.PI * 2,
      scale: clamp(0.3 + h.fly.at * 2.4, 0, 1),
    };
  }
}
