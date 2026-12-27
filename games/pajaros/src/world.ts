/** Lo que se ve y se mueve: vuelos, poses, plumas, bandada y tormenta. Las reglas viven en `sim.ts`. */
import { RARITY, SECOND_WIRE } from "./balance.ts";
import { DUCK, H, layoutFor, UPPER, WIRE, type Layout } from "./layout.ts";
import { clamp, hash, lerp, smooth, type Point } from "./pen.ts";
import { REST, type Pose } from "./art-bird.ts";
import { isNight, isNocturnal, type Env, type Random, type Stars, type Visit } from "./sim.ts";
import type { Species } from "./species.ts";
import { Wire } from "./wire.ts";

/** Lo que tarda en verse venir la pose. */
export const WINDUP_S = 0.55;
const POSE_S = 1.15;
const POSE_PER_CAMERA = 0.14;
const STARTLED_S = 2.6;
/** El ratón asusta si pasa así de rápido, en píxeles por segundo, y así de cerca. */
const SCARY = { speed: 1500, near: 44, shy: 74 };
const CATCH_R = 24;
const COMBO_S = 2.6;
export const STAMP_S = 5.2;

export type State = "fly" | "eat" | "perch" | "out";

export interface Actor {
  visit: Visit;
  state: State;
  x: number;
  y: number;
  turn: number;
  wire: 0 | 1;
  /** Dónde se posa en el cable. */
  slot: number;
  /** Lado del comedero, o 0 si no pasa por él. */
  peg: number;
  path: [Point, Point, Point, Point];
  t: number;
  lasts: number;
  eating: number;
  /** Cuenta atrás hasta la próxima pose, y lo que queda de la actual. */
  poseIn: number;
  posing: number;
  startled: number;
  squash: number;
  blink: number;
  peck: number;
  lookX: number;
  lookY: number;
  flip: number;
  /** Fogonazo tras la foto. */
  flash: number;
  /** De silueta a color, de 0 a 1. */
  shown: number;
  gone: boolean;
}

export interface Feather {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  phase: number;
  value: number;
  color: string;
  caught: number;
}

export interface Note {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  big: boolean;
}

/** El timbre que sale al conocer a alguien. */
export interface Stamp {
  species: Species;
  stars: Stars;
  x: number;
  age: number;
}

export interface Flyer {
  x: number;
  y: number;
  speed: number;
  phase: number;
  size: number;
  lane: number;
}

export interface Drop {
  x: number;
  y: number;
  speed: number;
  long: number;
}

const bezier = ([a, b, c, d]: Actor["path"], t: number): Point => {
  const u = 1 - t;
  const f = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [f(0), f(1)];
};

/** Las grandes no caben en el comedero. */
const fitsFeeder = (s: Species): boolean => s.look.size < 1.2 && !["flamingo", "pelican", "serpent", "clock", "runner", "owl"].includes(s.look.kind);
const spanOf = (s: Species): number => 46 * s.look.size + (s.look.kind === "serpent" ? 26 : 0);
const isTall = (s: Species): boolean => ["flamingo", "raptor", "booby", "pelican"].includes(s.look.kind);

export class World {
  layout: Layout = layoutFor(1200);
  wires: [Wire, Wire] = [new Wire(WIRE), new Wire(UPPER)];
  actors: Actor[] = [];
  feathers: Feather[] = [];
  notes: Note[] = [];
  stamps: Stamp[] = [];
  flyers: Flyer[] = [];
  rain: Drop[] = [];
  /** Cuánta tormenta se ve, de 0 a 1. */
  gloom = 0;
  /** Relámpago: dónde y cuánto brilla. */
  bolt = { x: 0, light: 0, seed: 0 };
  /** Ángulo y velocidad de cada comedero. */
  swings = [0, 1, 2, 3].map(() => ({ angle: 0, speed: 0 }));
  mouse = { x: -999, y: -999, at: 0, speed: 0 };
  ducked = false;
  drop = 0;
  still = false;
  time = 0;
  combo = { count: 0, left: 0 };
  caught = 0;
  hasSecond = false;
  private flockLeft = 0;
  private flockSide = 1;
  private rng: Random;

  constructor(rng: Random) {
    this.rng = rng;
  }

  resize(width: number): void {
    this.layout = layoutFor(width);
    for (const wire of this.wires) wire.stretch(width, this.layout.posts);
    for (const a of this.actors) {
      a.slot = Math.min(a.slot, width - 40);
      if (a.state === "perch") a.x = a.slot;
    }
  }

  setCable(level: number): void {
    this.hasSecond = level >= SECOND_WIRE;
  }

  /** Algo cruza la pantalla: aquí se notan los tirones. */
  get flying(): boolean {
    return this.actors.some((a) => a.state === "fly" || a.state === "out") || this.flyers.length > 0 || this.drop !== (this.ducked ? DUCK : 0);
  }
  /** Se mueve algo pequeño. */
  get lively(): boolean {
    return this.actors.some((a) => a.posing > 0 || a.flash > 0 || a.startled > 0) || this.wires.some((w) => w.moving) ||
      this.feathers.length > 0 || this.stamps.length > 0 || this.notes.length > 0 || this.gloom > 0;
  }

  // --- Llegar y posarse ---
  private freeSlot(species: Species): { wire: 0 | 1; x: number } {
    const { width, posts, feeders } = this.layout;
    const mine = spanOf(species);
    let best = { wire: 0 as 0 | 1, x: width / 2, score: -Infinity };
    for (let i = 0; i < 40; i++) {
      const wire = this.hasSecond && (isTall(species) ? this.rng() < 0.92 : this.rng() < 0.5) ? 1 : 0;
      const x = 30 + this.rng() * (width - 60);
      if (posts.some((p) => Math.abs(p - x) < 24)) continue;
      const room = Math.min(260, ...this.actors.filter((a) => a.wire === wire && a.state !== "out").map((a) => Math.abs(a.slot - x) - (mine + spanOf(a.visit.species)) / 2));
      // Debajo o encima de otra se tapan.
      const stacked = this.actors.some((a) => a.wire !== wire && a.state !== "out" && Math.abs(a.slot - x) < 44) ? 45 : 0;
      const score = room - stacked - (feeders.some((f) => Math.abs(f - x) < 30) ? 60 : 0) + this.rng() * 40;
      if (score > best.score) best = { wire, x, score };
    }
    return best;
  }

  private entry(to: Point): { from: Point; bend: Point; near: Point } {
    const side = this.rng() < 0.5 ? -1 : 1;
    const from: Point = [clamp(to[0] + side * (380 + this.rng() * 420), -60, this.layout.width + 60), this.rng() * 60 - 40];
    return { from, bend: [lerp(from[0], to[0], 0.45), from[1] + 90 + this.rng() * 60], near: [to[0] + side * 60, to[1] - 74] };
  }

  arrive(visit: Visit, feeders: number): void {
    const { species } = visit;
    const place = this.freeSlot(species);
    let peg = 0;
    if (visit.feeder >= 0 && visit.feeder < feeders && fitsFeeder(species)) {
      const busy = this.actors.filter((a) => a.visit.feeder === visit.feeder && a.peg && (a.state === "eat" || a.state === "fly")).map((a) => a.peg);
      peg = [-1, 1].filter((side) => !busy.includes(side)).sort(() => this.rng() - 0.5)[0] ?? 0;
    }
    const actor: Actor = {
      visit, state: "fly", x: -99, y: -99, turn: 1, wire: place.wire, slot: place.x, peg, path: [[0, 0], [0, 0], [0, 0], [0, 0]],
      t: 0, lasts: 1.9 + this.rng() * 0.5, eating: 0, poseIn: this.nextPose(), posing: 0, startled: 0, squash: 0, blink: 1 + this.rng() * 3,
      peck: 0, lookX: 0, lookY: 0, flip: 3 + this.rng() * 6, flash: 0, shown: visit.unknown ? 0 : 1, gone: false,
    };
    const to = this.goalOf(actor);
    const { from, bend, near } = this.entry(to);
    actor.path = [from, bend, near, to];
    if (this.still) [actor.x, actor.y, actor.t] = [to[0], to[1], 1];
    else [actor.x, actor.y] = from;
    this.actors.push(actor);
  }

  private nextPose = (): number => 3.4 + this.rng() * 5.5;

  pegPoint(feeder: number, side: number): Point {
    const x = this.layout.feeders[feeder] ?? 0;
    const { angle } = this.swings[feeder]!;
    const top = this.wires[0].at(x);
    const [dx, dy] = [side * 21, 46];
    return [x + dx * Math.cos(angle) - dy * Math.sin(angle), top + dx * Math.sin(angle) + dy * Math.cos(angle)];
  }

  private goalOf(a: Actor): Point {
    return a.peg ? this.pegPoint(a.visit.feeder, a.peg) : [a.slot, this.wires[a.wire].at(a.slot)];
  }

  private hop(a: Actor, to: Point, lasts: number): void {
    const lift = Math.min(56, 22 + Math.abs(to[0] - a.x) * 0.16);
    a.path = [[a.x, a.y], [lerp(a.x, to[0], 0.25), Math.min(a.y, to[1]) - lift], [lerp(a.x, to[0], 0.8), Math.min(a.y, to[1]) - lift], to];
    a.t = 0;
    a.lasts = lasts;
    a.state = "fly";
  }

  leave(visit: Visit): void {
    const a = this.actors.find((actor) => actor.visit === visit);
    if (!a || a.state === "out") return;
    if (this.still) {
      a.gone = true;
      return;
    }
    const side = this.rng() < 0.5 ? -1 : 1;
    if (a.state === "perch") this.wires[a.wire].push(a.slot, 90 * a.visit.species.look.size);
    a.state = "out";
    a.posing = 0;
    a.peg = 0;
    a.t = 0;
    a.lasts = 2.1;
    a.path = [[a.x, a.y], [a.x + side * 60, a.y - 50], [a.x + side * 260, a.y - 110], [a.x + side * (520 + this.rng() * 260), -90]];
  }

  // --- Fotos ---
  find(id: number): Actor | undefined {
    return this.actors.find((a) => a.visit.id === id);
  }
  /** Lo que valdría la foto ahora mismo. */
  starsNow(a: Actor): Stars {
    if (a.posing > 0) return 3;
    return a.state === "perch" && a.startled <= 0 ? 2 : 1;
  }
  flashAt(a: Actor): void {
    a.flash = 1;
    a.posing = Math.min(a.posing, 0.5);
  }

  // --- Plumas ---
  shed(value: number, x: number, y: number, color: string): void {
    if (this.still) return;
    const count = Math.min(value, value < 4 ? 1 : value < 20 ? 2 : 3);
    for (let i = 0; i < count && this.feathers.length < 60; i++) {
      const share = Math.floor(value / count) + (i < value % count ? 1 : 0);
      this.feathers.push({ x: x + (this.rng() - 0.5) * 26, y: y - 14, vx: (this.rng() - 0.5) * 34, vy: -18 - this.rng() * 22, turn: this.rng() * 6, phase: this.rng() * 6, value: share, color, caught: 0 });
    }
  }
  /** Una pluma suelta de la bandada, desde arriba. */
  shedFromFlock(value: number, color: string): void {
    const from = this.flyers.length ? this.flyers[Math.floor(this.rng() * this.flyers.length)]! : null;
    const x = from && from.x > 20 && from.x < this.layout.width - 20 ? from.x : 40 + this.rng() * (this.layout.width - 80);
    if (this.feathers.length < 60) this.feathers.push({ x, y: from?.y ?? 40, vx: (this.rng() - 0.5) * 20, vy: 10, turn: this.rng() * 6, phase: this.rng() * 6, value, color, caught: 0 });
  }

  note(text: string, x: number, y: number, color: string, big = false): void {
    this.notes.push({ x: clamp(x, 40, this.layout.width - 40), y, text, color, age: 0, big });
  }

  // --- El ratón ---
  /**
   * Mueve el ratón y devuelve las plumas que tocó en el camino: solo hace falta pasar por encima,
   * así la franja no le quita ningún clic a la ventana de abajo.
   */
  point(x: number, y: number, now: number): Feather[] {
    const { mouse } = this;
    const [px, py] = [mouse.x, mouse.y];
    const dt = clamp((now - mouse.at) / 1000, 0.008, 0.25);
    const [dx, dy] = [x - px, y - py];
    const speed = Math.hypot(dx, dy) / dt;
    this.mouse = { x, y, at: now, speed };
    if (px < -900) return [];

    const caught = this.feathers.filter((f) => {
      if (f.caught) return false;
      const len = dx * dx + dy * dy;
      const t = len ? clamp(((f.x - px) * dx + (f.y - py) * dy) / len, 0, 1) : 0;
      return Math.hypot(f.x - px - dx * t, f.y - py - dy * t) < CATCH_R;
    });
    for (const f of caught) {
      f.caught = 0.001;
      this.combo = { count: this.combo.left > 0 ? Math.min(9, this.combo.count + 1) : 1, left: COMBO_S };
      this.caught++;
    }

    // Rasguear el cable.
    this.wires.forEach((wire, i) => {
      if (i && !this.hasSecond) return;
      const [a, b] = [py - wire.at(px), y - wire.at(x)];
      if (a * b < 0) wire.push(lerp(px, x, a / (a - b)), clamp((dy / dt) * 0.1, -150, 150));
    });
    this.swings.forEach((swing, i) => {
      const fx = this.layout.feeders[i]!;
      if (Math.abs(x - fx) < 26 && y > WIRE && y < H - 10) swing.speed += clamp(dx / dt / 900, -1.6, 1.6);
    });
    if (speed > SCARY.speed) {
      for (const a of this.actors) {
        const shy = RARITY[a.visit.species.rarity].pay >= 20;
        if (a.state === "perch" && a.startled <= 0 && Math.hypot(a.x - x, a.y - 16 - y) < (shy ? SCARY.shy : SCARY.near)) this.startle(a);
      }
    }
    return caught;
  }

  /** Da un salto y tarda un poco en volver a posar. No se va: solo pierdes tiempo. */
  startle(a: Actor): void {
    a.startled = STARTLED_S;
    a.posing = 0;
    a.poseIn = STARTLED_S + this.nextPose() * 0.7;
    this.wires[a.wire].push(a.slot, 60);
    if (!this.still) this.hop(a, [a.slot, this.wires[a.wire].at(a.slot)], 0.5);
  }

  // --- El tiempo ---
  step(dt: number, env: Env, camera: number, storm: boolean, flock: number): void {
    this.time += dt;
    const night = isNight(env);
    this.combo.left = Math.max(0, this.combo.left - dt);
    if (!this.combo.left) this.combo.count = 0;
    this.drop = this.still ? (this.ducked ? DUCK : 0) : clamp(this.drop + ((this.ducked ? 1 : -1) * DUCK * dt) / 0.28, 0, DUCK);

    for (const a of this.actors) this.stepActor(a, dt, camera, night);
    this.actors = this.actors.filter((a) => !a.gone);
    this.wires.forEach((wire, i) => wire.step(dt, this.actors.filter((a) => a.state === "perch" && a.wire === i).map((a) => ({ x: a.slot, weight: 520 * a.visit.species.look.size }))));
    this.swings.forEach((swing) => {
      swing.speed += (-swing.angle * 34 - swing.speed * 1.9) * dt;
      swing.angle = clamp(swing.angle + swing.speed * dt, -0.5, 0.5);
    });

    for (const f of this.feathers) {
      if (f.caught) {
        f.caught += dt;
        f.y -= 60 * dt;
        continue;
      }
      f.vy += (34 - f.vy) * Math.min(1, dt * 1.6);
      f.phase += dt * 2.6;
      f.x += (f.vx + Math.sin(f.phase) * 34) * dt;
      f.vx *= 1 - Math.min(1, dt * 0.8);
      f.y += f.vy * dt;
      f.turn = Math.sin(f.phase + 0.8) * 0.8;
    }
    this.feathers = this.feathers.filter((f) => (f.caught ? f.caught < 0.35 : f.y < H + this.drop + 8));
    for (const n of this.notes) n.age += dt;
    this.notes = this.notes.filter((n) => n.age < (n.big ? 2.4 : 1.5));
    for (const s of this.stamps) s.age += dt;
    this.stamps = this.stamps.filter((s) => s.age < STAMP_S);
    this.stepFlock(dt, flock);
    this.stepStorm(dt, storm);
  }

  private stepActor(a: Actor, dt: number, camera: number, night: boolean): void {
    a.flash = Math.max(0, a.flash - dt * 2.4);
    a.squash = Math.max(0, a.squash - dt * 3.4);
    if (a.visit.shot || !a.visit.unknown) a.shown = Math.min(1, a.shown + dt * 2.2);
    if (a.state === "fly" || a.state === "out") {
      a.t = Math.min(1, a.t + dt / a.lasts);
      const eased = a.state === "out" ? a.t * a.t * 0.6 + a.t * 0.4 : 1 - (1 - a.t) ** 2;
      if (a.state === "fly") a.path[3] = this.goalOf(a);
      const [x, y] = bezier(a.path, eased);
      if (Math.abs(x - a.x) > 0.3) a.turn = x > a.x ? 1 : -1;
      [a.x, a.y] = [x, y];
      if (a.t < 1) return;
      if (a.state === "out") {
        a.gone = true;
        return;
      }
      a.squash = 1;
      if (a.peg) {
        a.state = "eat";
        a.eating = 3.2 + this.rng() * 1.8;
        a.turn = -a.peg;
        this.swings[a.visit.feeder]!.speed += a.peg * 1.5 * a.visit.species.look.size;
      } else {
        a.state = "perch";
        a.x = a.slot;
        this.wires[a.wire].push(a.slot, 130 * a.visit.species.look.size);
      }
      return;
    }
    if (a.state === "eat") {
      [a.x, a.y] = this.pegPoint(a.visit.feeder, a.peg);
      a.peck = Math.max(0, Math.sin(this.time * 7 + a.slot)) ** 2;
      if ((a.eating -= dt) <= 0) {
        this.swings[a.visit.feeder]!.speed -= a.peg * 0.9;
        a.peg = 0;
        a.peck = 0;
        this.hop(a, [a.slot, this.wires[a.wire].at(a.slot)], clamp(Math.abs(a.slot - a.x) / 380, 0.6, 1.5));
      }
      return;
    }

    a.y = this.wires[a.wire].at(a.slot);
    a.startled = Math.max(0, a.startled - dt);
    a.blink -= dt;
    if (a.blink < -0.13) a.blink = 1.6 + this.rng() * 3.6;
    // Sigue el ratón con la mirada, si anda cerca.
    const [dx, dy] = [this.mouse.x - a.x, this.mouse.y - (a.y - 22)];
    const near = Math.hypot(dx, dy) < 230;
    const [tx, ty] = near ? [clamp((dx * a.turn) / 60, -1, 1), clamp(dy / 60, -1, 1)] : [Math.sin(this.time * 0.5 + a.slot) * 0.5, 0];
    a.lookX += (tx - a.lookX) * Math.min(1, dt * 7);
    a.lookY += (ty - a.lookY) * Math.min(1, dt * 7);
    if (a.posing > 0) {
      a.posing -= dt;
      if (a.posing <= 0) a.poseIn = this.nextPose();
      return;
    }
    if (near && Math.abs(dx) > 34) a.flip = Math.min(a.flip, 0.35);
    if ((a.flip -= dt) <= 0) {
      if (near ? dx * a.turn < 0 : this.rng() < 0.6) {
        a.turn = -a.turn;
        a.squash = 0.35;
      }
      a.flip = 3 + this.rng() * 7;
    }
    if (a.visit.letter) return;
    // De noche las de día cabecean, pero también posan.
    a.poseIn -= dt * (night && !isNocturnal(a.visit.species) ? 0.8 : 1);
    if (a.poseIn <= 0) a.posing = POSE_S + POSE_PER_CAMERA * camera;
  }

  poseOf(a: Actor, night: boolean): Pose {
    const flying = a.state === "fly" || a.state === "out" || (a.state === "eat" && a.visit.species.look.kind === "hummer");
    const small = a.visit.species.look.kind === "hummer" ? 34 : 17 / Math.sqrt(a.visit.species.look.size);
    if (flying) {
      const glide = a.state === "fly" && a.t > 0.82 ? 1 - (a.t - 0.82) / 0.18 : 1;
      const hover = a.state === "eat";
      return { ...REST, turn: a.turn, time: this.time, fly: true, flap: Math.sin(this.time * small + a.slot) * (0.25 + 0.75 * glide) + 0.12, tilt: hover ? -0.3 : a.state === "out" ? -0.32 : -0.12 - 0.25 * (1 - glide), lookX: 0, eye: 1, peck: hover ? 0.1 : 0 };
    }
    const full = a.posing > 0 ? smooth(clamp(a.posing / 0.2, 0, 1)) : 0;
    const windup = a.state === "perch" && a.poseIn < WINDUP_S && a.posing <= 0 && !a.visit.letter ? 1 - a.poseIn / WINDUP_S : 0;
    const asleep = night && !isNocturnal(a.visit.species) && full === 0 && windup === 0 && a.startled <= 0 && Math.hypot(this.mouse.x - a.x, this.mouse.y - a.y) > 120;
    return {
      ...REST, turn: a.turn, time: this.time + a.slot, peck: a.peck, lookX: a.lookX, lookY: a.lookY,
      sing: full * (0.7 + 0.3 * Math.sin(this.time * 26)), show: full, eye: asleep || (a.blink < 0 && !full) ? 0 : 1,
      tail: a.startled > 0 ? Math.sin(this.time * 24) : Math.sin(this.time * 1.4 + a.slot) * 0.35, squash: Math.max(a.squash, windup * 0.9),
    };
  }

  private stepFlock(dt: number, left: number): void {
    if (left > 0 && this.flockLeft <= 0) this.flockSide = this.rng() < 0.5 ? -1 : 1;
    this.flockLeft = left;
    const { width } = this.layout;
    // Llegan en oleadas: cientos en un minuto, unas cuarenta a la vez.
    if (left > 5 && !this.still && this.rng() < dt * (4.5 + 3.5 * Math.sin(this.time * 0.7))) {
      const lane = this.rng();
      this.flyers.push({ x: this.flockSide > 0 ? -20 : width + 20, y: 0, speed: this.flockSide * (150 + this.rng() * 50) * (width / 1400), phase: this.rng() * 6, size: 0.7 + this.rng() * 0.5, lane });
    }
    for (const f of this.flyers) {
      f.x += f.speed * dt;
      f.phase += dt * 11;
      f.y = 34 + f.lane * 92 + Math.sin(f.x / 170 + this.time * 0.8) * 22 + Math.sin(f.phase * 0.3) * 4;
    }
    this.flyers = this.flyers.filter((f) => f.x > -40 && f.x < width + 40);
  }

  private stepStorm(dt: number, on: boolean): void {
    this.gloom = clamp(this.gloom + (on ? dt : -dt) / 3, 0, 1);
    this.bolt.light = Math.max(0, this.bolt.light - dt * 2.6);
    if (this.gloom <= 0) {
      this.rain = [];
      return;
    }
    const { width } = this.layout;
    const wanted = this.still ? 0 : Math.round((width / 22) * this.gloom);
    while (this.rain.length < wanted) this.rain.push({ x: this.rng() * width, y: 60 + this.rng() * (H - 60), speed: 420 + this.rng() * 180, long: 7 + this.rng() * 8 });
    this.rain.length = Math.min(this.rain.length, wanted);
    for (const d of this.rain) {
      d.y += d.speed * dt;
      d.x -= d.speed * 0.16 * dt;
      if (d.y > H) {
        d.y = 70 + this.rng() * 30;
        d.x = this.rng() * (width + 60);
      }
    }
    if (this.still) return;
    if (this.rng() < dt * 1.6) this.wires[0].push(this.rng() * width, (this.rng() - 0.3) * 60);
    if (on && this.rng() < dt / 11) this.bolt = { x: 80 + this.rng() * (width - 160), light: 1, seed: Math.floor(this.rng() * 1000) };
  }

  /** Aletazo de las que pasan, para no girarlas todas a la vez. */
  static flap = (f: Flyer): number => Math.sin(f.phase + hash(f.lane * 97) * 6);
}
