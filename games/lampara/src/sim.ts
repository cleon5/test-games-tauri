import Decimal from "break_infinity.js";
import {
  BOOK, buoyancyAt, ceiling, COARSE_STOPS, cost, CUT_WAX, DOSE_SECONDS, DRIP_PIGMENTS, dripSeconds, FINE_STOPS, FIRST_ORDER, FIRST_TEMPERATURE,
  FIRST_WAX, FOUND_BONUS, FOUND_SECONDS, FRESH_ORDERS, FUSE_SECONDS, FUSE_SPEED, GLASS, GLITTER_BONUS, halfWidth, HEAT_PER_WAX,
  heatingAt, lift, MATCH, NEXT_ORDER_SECONDS, PIGMENT_IDS, PIGMENT_UPGRADE, PURE, radius, rarity, RECENT_ORDERS, splitWax, TIERS,
  UPGRADE_IDS, UPGRADES,
} from "./balance.ts";
import type { Pigment, UpgradeId } from "./balance.ts";
import { amount, likeness, mix, pour, vividness, type Color, type Paint } from "./color.ts";

export const STEP_SECONDS = 0.1;
const HEATING = 0.2;
const BUOYANCY = 34;
const DRAG = 0.9;
const SWAY = 30;
const SWAY_DRAG = 0.6;
const REPULSION = 3.2;
/** Las mitades de una burbuja partida no vuelven a fundirse hasta pasados estos segundos. */
const SPLIT_REST = 4;
const SPLIT_PUSH = 6;
/** Una bola recién unida o soltada a mano no se funde hasta pasados estos segundos. */
const HAND_REST = 2;
/** De una ausencia se juega este rato de verdad y el resto se calcula. */
const AWAY_SAMPLE_SECONDS = 600;

export interface Bubble {
  paint: Paint;
  color: Color;
  x: number;
  /** 0 arriba, `GLASS.height` en el fondo caliente. */
  y: number;
  vx: number;
  vy: number;
  /** De 0 (fría, baja) a 1 (caliente, sube). */
  heat: number;
  rest: number;
}

export interface GameData {
  heat: string;
  levels: Record<UpgradeId, number>;
  found: string[];
  /** El color que espera el cliente. `null` mientras llega el siguiente. */
  order: string | null;
  recent: string[];
  temperature: number;
  savedAt: number | null;
  /** rojo, amarillo, azul, blanco, negro, x, y, vx, vy, temperatura */
  bubbles: number[][];
}

export const wax = (b: Bubble): number => amount(b.paint);

const isBubble = (b: unknown): b is number[] =>
  Array.isArray(b) && b.length === 10 && b.every((n) => Number.isFinite(n)) &&
  b.slice(0, 5).every((part) => part >= 0) && amount(b.slice(0, 5) as unknown as Paint) > 0.01;

const isRecipe = (name: unknown): name is string => BOOK.some((r) => r.name === name);

const noLevels = () => Object.fromEntries(UPGRADE_IDS.map((id) => [id, 0])) as Record<UpgradeId, number>;

/** Partida de la versión 1: sin blanco, negro, temperatura ni mejoras únicas. */
export function fromPrototype(data: unknown): unknown {
  const old = data as { levels: Record<string, number>; bubbles: number[][] };
  return {
    ...old,
    levels: { ...noLevels(), ...old.levels },
    temperature: FIRST_TEMPERATURE,
    savedAt: null,
    bubbles: old.bubbles.map((b) => [...b.slice(0, 3), 0, 0, ...b.slice(3)]),
  };
}

/** Partida de la versión 2: con objetivo en vez de encargo, y otra botella. */
export function fromPanel(data: unknown): unknown {
  const { target, ...old } = data as { target: string | null; bubbles: number[][] };
  const [width, height] = [90, 120];
  return {
    ...old,
    order: target,
    recent: [],
    bubbles: old.bubbles.map(([r, a, z, w, k, x, y, ...rest]) =>
      [r, a, z, w, k, (x! / width) * GLASS.width, (y! / height) * GLASS.height, ...rest]),
  };
}

export interface Delivery {
  likeness: number;
  /** Posición en `TIERS`: 0 es la mejor. */
  tier: number;
  pay: Decimal;
}

export class Game {
  heat = new Decimal(0);
  levels: Record<UpgradeId, number> = noLevels();
  found = new Set<string>();
  order: string | null = FIRST_ORDER;
  recent: string[] = [];
  /** La bola que alguien tiene en la mano: no se mueve, no choca y no se derrite. */
  held: Bubble | null = null;
  temperature = FIRST_TEMPERATURE;
  savedAt: number | null = null;
  bubbles: Bubble[] = [];
  private sinceDrip = 0;
  private untilOrder = 0;
  private discoveries: string[] = [];
  private canDiscover = true;
  private readonly random: () => number;

  constructor(random: () => number, data?: unknown) {
    this.random = random;
    if (data !== undefined) {
      this.restore(data);
      return;
    }
    // La cera empieza asentada en el fondo, fría, y sube al calentarse.
    for (let i = 0; i < FIRST_WAX; i++) {
      const x = GLASS.width * (i % 2 ? 0.28 + 0.12 * i : 0.56 - 0.12 * i);
      this.add(PURE[i % DRIP_PIGMENTS]!, x, GLASS.height - radius(1) * (i < 4 ? 1 : 2.6), 0);
    }
  }

  /** Avanza una décima de segundo y devuelve los colores que se descubrieron. */
  step(): string[] {
    this.discoveries = [];
    this.sinceDrip += STEP_SECONDS;
    if (this.sinceDrip >= dripSeconds(this.levels.goteo)) {
      this.sinceDrip = 0;
      this.drip();
    }
    this.untilOrder -= STEP_SECONDS;
    if (this.order === null && this.untilOrder <= 0) this.order = this.nextOrder();
    for (const b of this.bubbles) if (b !== this.held) this.move(b);
    this.collide();
    this.split();
    this.heat = this.heat.add(this.rate * STEP_SECONDS);
    return this.discoveries;
  }

  add(paint: Paint, x: number, y: number, heat: number): Bubble {
    const bubble: Bubble = { paint, color: mix(paint), x, y, vx: 0, vy: 0, heat, rest: 0 };
    this.bubbles.push(bubble);
    return bubble;
  }

  /** Calor por segundo. */
  get rate(): number {
    return this.bubbles.reduce((sum, b) => sum + this.rateOf(b), 0);
  }

  get capacity(): number {
    return FIRST_WAX + this.levels.cera;
  }

  dosePrice(size = 1): number {
    return DOSE_SECONDS * this.rate * size;
  }

  hasPigment(pigment: Pigment): boolean {
    const upgrade = PIGMENT_UPGRADE[pigment];
    return !upgrade || this.levels[upgrade] > 0;
  }

  /** Pigmentos sin comprar que necesita un color. */
  missing(name: string): Pigment[] {
    const paint = BOOK.find((r) => r.name === name)?.paint;
    return PIGMENT_IDS.filter((id) => paint?.[id] && !this.hasPigment(id));
  }

  /** Si cabe el pigmento sin derretir la bola que más se parece al encargo. */
  fits(bubble: Bubble, size = 1): boolean {
    return this.hasRoom(size, [bubble, ...this.precious()]);
  }

  /** Echa pigmento en la bola. Devuelve los colores descubiertos, o `null` si no se pudo. */
  pour(bubble: Bubble, pigment: Pigment, size: number): string[] | null {
    const price = this.dosePrice(size);
    if (
      !(size > 0) || !this.bubbles.includes(bubble) || !this.hasPigment(pigment) || !this.fits(bubble, size) || this.heat.lt(price)
    ) return null;
    const keep = [bubble, ...this.precious()];
    this.heat = this.heat.sub(price);
    this.discoveries = [];
    this.repaint(bubble, pour(bubble.paint, pigment, size));
    this.contain(bubble);
    this.makeRoom(0, keep);
    return this.discoveries;
  }

  /** Une a mano `gone` con `into`. No da calor: partir y unir sería calor infinito. */
  join(into: Bubble, gone: Bubble): string[] | null {
    if (into === gone || !this.bubbles.includes(into) || !this.bubbles.includes(gone)) return null;
    this.discoveries = [];
    this.merge(into, gone);
    into.rest = HAND_REST;
    return this.discoveries;
  }

  canCut(bubble: Bubble): boolean {
    return this.bubbles.includes(bubble) && wax(bubble) >= CUT_WAX;
  }

  /** Parte la bola en dos iguales. */
  cut(bubble: Bubble): boolean {
    if (!this.canCut(bubble)) return false;
    this.halve(bubble);
    return true;
  }

  /** A la lata de restos: no paga. */
  toss(bubble: Bubble): void {
    if (this.bubbles.includes(bubble)) this.remove(bubble);
  }

  /** Suelta la bola que estaba en la mano. */
  release(x: number, y: number): void {
    const bubble = this.held;
    this.held = null;
    if (!bubble) return;
    Object.assign(bubble, { x, y, vx: 0, vy: 0, rest: HAND_REST });
    this.contain(bubble);
  }

  /** Entrega la bola al cliente. `null` si no se parece bastante: se la queda el jugador. */
  deliver(bubble: Bubble): Delivery | null {
    const goal = BOOK.find((r) => r.name === this.order);
    if (!goal || !this.bubbles.includes(bubble)) return null;
    const like = likeness(bubble.color.lab, goal.color.lab);
    const tier = TIERS.findIndex(({ from }) => like >= from);
    if (tier < 0) return null;
    const pay = new Decimal(this.rate * TIERS[tier]!.seconds);
    this.heat = this.heat.add(pay);
    this.remove(bubble);
    this.dismiss(NEXT_ORDER_SECONDS);
    return { likeness: like, tier, pay };
  }

  /** Otro cliente, sin castigo. */
  skipOrder(): void {
    if (this.order === null) return;
    this.dismiss(0);
    this.order = this.nextOrder();
  }

  /** Atiende a quien pide un color sin descubrir que ya se puede conseguir. */
  ask(name: string): boolean {
    if (!isRecipe(name) || this.found.has(name) || this.missing(name).length || this.order === name) return false;
    if (this.order) this.dismiss(0);
    this.order = name;
    return true;
  }

  /** La bola más parecida al encargo, y cuánto. */
  get closest(): { bubble: Bubble; likeness: number } | null {
    if (!this.order || !this.bubbles.length) return null;
    return this.bubbles
      .map((bubble) => ({ bubble, likeness: this.likenessOf(bubble) }))
      .reduce((a, b) => (b.likeness > a.likeness ? b : a));
  }

  /** Cuánto se parece una bola al encargo. */
  likenessOf(bubble: Bubble): number {
    const goal = BOOK.find((r) => r.name === this.order);
    return goal ? likeness(bubble.color.lab, goal.color.lab) : 0;
  }

  nextCost(id: UpgradeId): number | null {
    return cost(id, this.levels[id]);
  }

  buy(id: UpgradeId): boolean {
    const price = this.nextCost(id);
    if (price === null || this.heat.lt(price)) return false;
    this.heat = this.heat.sub(price);
    this.levels[id]++;
    if (id === "termostato") this.setStop(this.stop);
    return true;
  }

  /** Temperaturas que se pueden elegir ahora. */
  get stops(): readonly number[] {
    return this.levels.termostato ? FINE_STOPS : COARSE_STOPS;
  }

  /** Posición de la rueda. */
  get stop(): number {
    const gaps = this.stops.map((t) => Math.abs(t - this.temperature));
    return gaps.indexOf(Math.min(...gaps));
  }

  setStop(index: number): void {
    this.temperature = this.stops[index] ?? this.temperature;
  }

  /** Calor de una ausencia. Se mide en una copia: la lámpara queda como estaba y no se descubre nada. */
  away(seconds: number): Decimal {
    const copy = new Game(this.random, { ...this.toSave(), heat: "0" });
    copy.canDiscover = false;
    const sample = Math.min(seconds, AWAY_SAMPLE_SECONDS);
    const steps = Math.floor(sample / STEP_SECONDS + 1e-9);
    for (let i = 0; i < steps; i++) copy.step();
    const gained = seconds > sample ? copy.heat.mul(seconds / sample) : copy.heat;
    this.heat = this.heat.add(gained);
    return gained;
  }

  toSave(now = Date.now()): GameData {
    const round = (n: number) => Math.round(n * 1000) / 1000;
    return {
      heat: this.heat.toString(),
      levels: { ...this.levels },
      found: [...this.found],
      order: this.order,
      recent: [...this.recent],
      temperature: this.temperature,
      savedAt: now,
      bubbles: this.bubbles.map((b) => [...b.paint, round(b.x), round(b.y), round(b.vx), round(b.vy), round(b.heat)]),
    };
  }

  private rateOf(b: Bubble): number {
    const bonus = (1 + FOUND_BONUS * this.found.size) * (1 + GLITTER_BONUS * this.levels.purpurina);
    return HEAT_PER_WAX * wax(b) * rarity(b.color.lab) * bonus;
  }

  private repaint(bubble: Bubble, paint: Paint): void {
    bubble.paint = paint;
    bubble.color = mix(paint);
    if (!this.canDiscover) return;
    // Hay colores que se parecen entre sí: solo cuenta el más cercano.
    const best = BOOK.map(({ name, color }) => ({ name, like: likeness(color.lab, bubble.color.lab) }))
      .reduce((a, b) => (b.like > a.like ? b : a));
    if (best.like < MATCH || this.found.has(best.name)) return;
    this.heat = this.heat.add(this.rate * FOUND_SECONDS);
    this.found.add(best.name);
    this.discoveries.push(best.name);
  }

  private dismiss(seconds: number): void {
    this.recent = [...this.recent, this.order!].slice(-RECENT_ORDERS);
    this.order = null;
    this.untilOrder = seconds;
  }

  private nextOrder(): string {
    const possible = BOOK.map((r) => r.name).filter((name) => !this.missing(name).length && !this.recent.includes(name));
    const fresh = possible.filter((name) => !this.found.has(name));
    const known = possible.filter((name) => this.found.has(name));
    const list = !known.length || (fresh.length && this.random() < FRESH_ORDERS) ? fresh : known;
    return list[Math.floor(this.random() * list.length)]!;
  }

  /** Bolas que nunca se derriten para hacer sitio. */
  private precious(): (Bubble | undefined)[] {
    return [this.closest?.bubble, this.held ?? undefined];
  }

  private drip(): void {
    const keep = this.precious();
    if (!this.hasRoom(1, keep)) return;
    this.makeRoom(1, keep);
    this.add(PURE[Math.floor(this.random() * DRIP_PIGMENTS)]!, GLASS.width * (0.35 + 0.3 * this.random()), radius(1), 0);
  }

  /** Si cabe la cera nueva derritiendo todo menos `keep`. */
  private hasRoom(extra: number, keep: (Bubble | undefined)[]): boolean {
    const kept = [...new Set(keep)].reduce((sum, b) => sum + (b ? wax(b) : 0), 0);
    return kept + extra <= this.capacity + 1e-9;
  }

  /** Derrite las burbujas más apagadas hasta que quepa la cera nueva. */
  private makeRoom(extra: number, keep: (Bubble | undefined)[]): void {
    const total = () => this.bubbles.reduce((sum, b) => sum + wax(b), 0);
    while (total() + extra > this.capacity + 1e-9) {
      const others = this.bubbles.filter((b) => !keep.includes(b));
      if (!others.length) return;
      this.remove(others.reduce((a, b) => (vividness(b.color.lab) < vividness(a.color.lab) ? b : a)));
    }
  }

  private remove(gone: Bubble): void {
    this.bubbles.splice(this.bubbles.indexOf(gone), 1);
    if (gone === this.held) this.held = null;
  }

  private move(b: Bubble): void {
    const dt = STEP_SECONDS;
    const size = radius(wax(b));
    const change = (dt * HEATING * heatingAt(this.temperature)) / Math.cbrt(wax(b));
    if (b.y > GLASS.height * 0.97 - size) b.heat = Math.min(1, b.heat + change);
    else if (b.y < GLASS.height * 0.03 + ceiling(size)) b.heat = Math.max(0, b.heat - change);
    b.vy += (-(b.heat - 0.5) * BUOYANCY * buoyancyAt(this.temperature) * lift(this.levels.aislante) - b.vy * DRAG) * dt;
    b.vx += ((this.random() - 0.5) * SWAY - b.vx * SWAY_DRAG) * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rest = Math.max(0, b.rest - dt);
    this.contain(b);
  }

  /** El vidrio: rebota un poco en los lados y se apoya arriba y abajo. */
  private contain(b: Bubble): void {
    const size = radius(wax(b));
    const top = ceiling(size);
    if (b.y < top || b.y > GLASS.height - size) {
      b.y = Math.min(GLASS.height - size, Math.max(top, b.y));
      b.vy = 0;
    }
    const reach = Math.max(0, halfWidth(b.y) - size);
    const side = b.x - GLASS.width / 2;
    if (Math.abs(side) > reach) {
      b.x = GLASS.width / 2 + Math.sign(side) * reach;
      b.vx = (-Math.sign(side) * Math.abs(b.vx)) / 2;
    }
  }

  private collide(): void {
    for (let i = 0; i < this.bubbles.length; i++) {
      for (let j = i + 1; j < this.bubbles.length; j++) {
        const a = this.bubbles[i]!;
        const b = this.bubbles[j]!;
        if (a === this.held || b === this.held) continue;
        const apart = Math.hypot(b.x - a.x, b.y - a.y) || 0.01;
        const overlap = radius(wax(a)) + radius(wax(b)) - apart;
        if (overlap <= 0) continue;
        if (Math.hypot(a.vx - b.vx, a.vy - b.vy) >= FUSE_SPEED && !a.rest && !b.rest) {
          this.fuse(a, b);
          j = i; // creció: puede tocar otras que ya se miraron
          continue;
        }
        const push = (overlap * REPULSION * STEP_SECONDS) / apart;
        a.vx -= (b.x - a.x) * push;
        a.vy -= (b.y - a.y) * push;
        b.vx += (b.x - a.x) * push;
        b.vy += (b.y - a.y) * push;
      }
    }
  }

  private fuse(a: Bubble, b: Bubble): void {
    this.merge(a, b);
    this.heat = this.heat.add(this.rateOf(a) * FUSE_SECONDS);
  }

  private merge(a: Bubble, b: Bubble): void {
    const share = wax(b) / (wax(a) + wax(b));
    for (const key of ["x", "y", "vx", "vy", "heat"] as const) a[key] += (b[key] - a[key]) * share;
    this.remove(b);
    this.repaint(a, a.paint.map((part, i) => part + b.paint[i]!) as unknown as Paint);
    this.contain(a);
  }

  private split(): void {
    for (const b of [...this.bubbles]) {
      if (b === this.held || wax(b) < splitWax(this.temperature) || b.rest || b.y < GLASS.height * 0.55) continue;
      this.halve(b);
    }
  }

  private halve(b: Bubble): void {
    const paint = b.paint.map((part) => part / 2) as unknown as Paint;
    const size = radius(wax(b) / 2);
    const twin = this.add(paint, b.x + size, b.y, b.heat);
    Object.assign(twin, { vx: SPLIT_PUSH, vy: b.vy, rest: SPLIT_REST });
    Object.assign(b, { paint, x: b.x - size, vx: -SPLIT_PUSH, rest: SPLIT_REST });
    this.contain(b);
    this.contain(twin);
  }

  private restore(data: unknown): void {
    const d = data as Partial<GameData> | null;
    const heat = typeof d?.heat === "string" && /^\d/.test(d.heat) ? new Decimal(d.heat) : null;
    const levels = d?.levels;
    if (
      !heat || !Number.isFinite(heat.mantissa) || !Number.isFinite(heat.exponent) ||
      !levels || !UPGRADE_IDS.every((id) => Number.isInteger(levels[id]) && levels[id] >= 0 && levels[id] <= UPGRADES[id].max) ||
      !Array.isArray(d.found) || !d.found.every(isRecipe) ||
      !(d.order === null || isRecipe(d.order)) ||
      !Array.isArray(d.recent) || d.recent.length > RECENT_ORDERS || !d.recent.every(isRecipe) ||
      !Number.isFinite(d.temperature) || d.temperature! < 0 || d.temperature! > 1 ||
      !(d.savedAt === null || Number.isFinite(d.savedAt)) ||
      !Array.isArray(d.bubbles) || d.bubbles.length > 200 || !d.bubbles.every(isBubble)
    ) {
      throw new Error("La partida tiene datos que no se entienden");
    }
    this.heat = heat;
    for (const id of UPGRADE_IDS) this.levels[id] = levels[id];
    this.found = new Set(d.found);
    this.order = d.order!;
    this.recent = [...d.recent];
    this.temperature = d.temperature!;
    this.savedAt = d.savedAt!;
    for (const numbers of d.bubbles) {
      const [x, y, vx, vy, warmth] = numbers.slice(5) as [number, number, number, number, number];
      Object.assign(this.add(numbers.slice(0, 5) as unknown as Paint, x, y, warmth), { vx, vy });
    }
  }
}
