/**
 * El líquido: una rejilla redonda donde cada celda es caldo o un color. Dos tintas vecinas
 * reaccionan y se convierten las dos, así que la cantidad se conserva y mandan las proporciones.
 */

export type Ink = 1 | 2 | 3;
/** 1 roja, 2 amarilla, 3 azul, 4 naranja, 5 verde, 6 morada, 7 luz. */
export type Hue = Ink | 4 | 5 | 6 | 7;
/** Parte de cada color, en el orden de `Hue` y sin contar el caldo. Suman 1, o todo ceros. */
export type Shares = readonly number[];

export const INKS: readonly Ink[] = [1, 2, 3];
export const N = 64;
export const RADIUS = N / 2 - 1.5;
export const MIDDLE = (N - 1) / 2;
/** Lo que dura un paso del líquido, en segundos. */
export const TICK_S = 0.2;

const onDisc = (i: number) => Math.hypot((i % N) - MIDDLE, Math.floor(i / N) - MIDDLE) <= RADIUS;
export const INSIDE: readonly number[] = Array.from({ length: N * N }, (_, i) => i).filter(onDisc);
const IS_INSIDE = new Uint8Array(N * N);
for (const i of INSIDE) IS_INSIDE[i] = 1;
export const SIZE = INSIDE.length;
/** Lo que echa un frasco. */
export const MEASURE = Math.round(SIZE / 8);

/** De −1 a 1 en cada eje, como en el caldero, a celdas. */
export const toCell = (u: number) => u * RADIUS + MIDDLE;
export const fromCell = (c: number) => (c - MIDDLE) / RADIUS;

/** Medido en el plan: en reposo casi no reacciona, para que mezclar sea cosa de la cuchara. */
const CALM = { drift: 0.2, react: 0.06 };
const STIRRED = { drift: 0.4, react: 0.25 };
const CHURNED = { drift: 0.8, react: 0.3, times: 5 };
/** Cómo cambia el caldo ese andar: cuánto se mueve el líquido, y cuánto se mezcla en reposo y removiendo. */
export interface Body {
  drift: number;
  calm: number;
  mix: number;
}
export const WATER: Body = { drift: 1, calm: 1, mix: 1 };
const STICK = 0.6;
const JOIN = 0.6;
/** Radio del remolino, y cuántos pasos sigue agitado al parar. */
const REACH = 12;
const CHURN_TICKS = 3;
/** A cuántas celdas se alcanzan dos tintas cuando hay fuego. */
const MELT_REACH = 13;

const MIXES: readonly (readonly [Hue, Hue, Hue])[] = [[1, 2, 4], [2, 3, 5], [1, 3, 6]];
const OPPOSITES: readonly (readonly [Hue, Hue])[] = [[1, 5], [2, 6], [3, 4]];
const NEXT = [-1, 1, -N, N];
const AROUND = [-1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1];
/** Exponencial ya calculada: la ganancia va de −14 a 0. */
const KEEP = Array.from({ length: 17 }, (_, lost) => Math.exp(-lost * STICK));

/** Las celdas de cada anillo alrededor de un punto, en orden de giro. */
function rings(x: number, y: number, radius: number): number[][] {
  const out: [angle: number, cell: number][][] = Array.from({ length: Math.ceil(radius) }, () => []);
  for (let cy = Math.max(0, Math.floor(y - radius)); cy <= Math.min(N - 1, y + radius); cy++) {
    for (let cx = Math.max(0, Math.floor(x - radius)); cx <= Math.min(N - 1, x + radius); cx++) {
      const far = Math.hypot(cx - x, cy - y);
      if (far < radius && IS_INSIDE[cy * N + cx]) out[Math.floor(far)]!.push([Math.atan2(cy - y, cx - x), cy * N + cx]);
    }
  }
  return out.map((ring) => ring.sort((a, b) => a[0] - b[0]).map(([, cell]) => cell));
}
const WHOLE = rings(MIDDLE, MIDDLE, RADIUS + 1);

export class Brew {
  readonly cells = new Uint8Array(N * N);
  private readonly random: () => number;
  private readonly made = new Uint8Array(64);
  body: Body = WATER;
  private churn: { near: readonly number[]; ticks: number } | null = null;

  /** Cuántas celdas hay de cada color. Remover no lo cambia. */
  private tally: number[] | null = null;

  constructor(random: () => number) {
    this.random = random;
    for (const [a, b, c] of MIXES) this.made[a * 8 + b] = this.made[b * 8 + a] = c;
  }

  get light(): boolean {
    return this.made[1 * 8 + 5] === 7;
  }
  /** Con luna llena, un color y el que le falta dan luz. */
  set light(on: boolean) {
    for (const [a, b] of OPPOSITES) this.made[a * 8 + b] = this.made[b * 8 + a] = on ? 7 : 0;
  }

  isInside = (i: number): boolean => IS_INSIDE[i] === 1;

  /** Echa tinta donde haya caldo, empezando por lo más cercano. Devuelve cuántas celdas entraron. */
  pour(x: number, y: number, ink: Ink, amount: number): number {
    const free = INSIDE.filter((i) => !this.cells[i])
      .map((i) => [Math.hypot((i % N) - x, Math.floor(i / N) - y) + this.random() * 1.5, i] as const)
      .sort((a, b) => a[0] - b[0])
      .slice(0, amount);
    for (const [, i] of free) this.cells[i] = ink;
    this.tally = null;
    return free.length;
  }

  /** La cuchara llega a un punto tras moverse. Cada anillo gira entero: no se pierde ni una celda. */
  stir(x: number, y: number, dx: number, dy: number): void {
    const far = Math.hypot(dx, dy);
    if (!far) return;
    const cross = (x - MIDDLE) * dy - (y - MIDDLE) * dx;
    const around = rings(x, y, REACH);
    this.turn(around, REACH, (cross < 0 ? -1 : 1) * Math.min(1.6, far * 0.16));
    this.turn(WHOLE, RADIUS + 1, Math.max(-1, Math.min(1, cross / RADIUS ** 2)) * 0.55);
    this.churn = { near: around.flat(), ticks: CHURN_TICKS };
  }
  private turn(all: readonly (readonly number[])[], radius: number, angle: number): void {
    all.forEach((ring, r) => {
      const { length } = ring;
      const shift = Math.floor((angle * (1 - r / radius) * length) / (2 * Math.PI) + this.random());
      if (length < 2 || !shift) return;
      const old = ring.map((i) => this.cells[i]!);
      ring.forEach((i, at) => (this.cells[i] = old[(((at - shift) % length) + length) % length]!));
    });
  }

  get stirred(): boolean {
    return this.churn !== null;
  }

  /** Un paso: reacciona y se asienta. Junto a la cuchara, varias veces más. */
  tick(): void {
    const { churn } = this;
    this.react(INSIDE, INSIDE.length, churn ? STIRRED : CALM, churn ? this.body.mix : this.body.calm);
    if (!churn) return;
    this.react(churn.near, churn.near.length * CHURNED.times, CHURNED, this.body.mix);
    if (--churn.ticks <= 0) this.churn = null;
  }

  /** El fuego: al remover, dos tintas cercanas se funden aunque no se toquen. */
  melt(tries: number): void {
    const { cells, made, random } = this;
    const step = () => Math.round((random() * 2 - 1) * MELT_REACH);
    for (let k = 0; k < tries; k++) {
      const i = INSIDE[Math.floor(random() * SIZE)]!;
      const a = cells[i]!;
      const j = i + step() + N * step();
      const mix = a && IS_INSIDE[j] ? made[a * 8 + cells[j]!]! : 0;
      if (!mix) continue;
      cells[i] = cells[j] = mix;
      this.tally = null;
    }
  }

  /** Un rayo: mezcla de golpe lo que toca. */
  strike(x: number, y: number, radius: number): void {
    const near = rings(x, y, radius).flat();
    this.react(near, near.length * 60, CHURNED, 1);
  }

  private react(only: readonly number[], times: number, speed: { drift: number; react: number }, eager: number): void {
    const { cells, made, random } = this;
    const [drift, react] = [speed.drift * this.body.drift, speed.react * eager];
    const { length } = only;
    for (let k = 0; k < times; k++) {
      const i = only[Math.floor(random() * length)]!;
      const j = i + NEXT[Math.floor(random() * 4)]!;
      const a = cells[i]!;
      const b = cells[j]!;
      if (a === b || !IS_INSIDE[j]) continue;
      const mix = made[a * 8 + b]!;
      if (mix && random() < react) {
        cells[i] = cells[j] = mix;
        this.tally = null;
        continue;
      }
      // Las tintas iguales se buscan: cambian de sitio si quedan más juntas o, rara vez, por azar.
      let gain = 0;
      for (let s = 0; s < 8; s++) {
        const p = i + AROUND[s]!;
        const q = j + AROUND[s]!;
        if (p !== j && IS_INSIDE[p]) gain += cells[p] === b ? 1 : cells[p] === a ? -1 : 0;
        if (q !== i && IS_INSIDE[q]) gain += cells[q] === a ? 1 : cells[q] === b ? -1 : 0;
      }
      if (random() < (gain > 0 ? JOIN : drift * KEEP[-gain]!)) {
        cells[i] = b;
        cells[j] = a;
      }
    }
  }

  private count(): readonly number[] {
    if (this.tally) return this.tally;
    const out = new Array<number>(8).fill(0);
    for (const i of INSIDE) out[this.cells[i]!]!++;
    return (this.tally = out);
  }
  /** Parte del caldero que ya no es caldo. */
  get filled(): number {
    return 1 - this.count()[0]! / SIZE;
  }
  shares(): Shares {
    const [broth, ...hues] = this.count();
    const all = SIZE - broth!;
    return hues.map((n) => (all ? n / all : 0));
  }

  empty(): void {
    this.cells.fill(0);
    this.tally = null;
    this.churn = null;
  }

  toSave(): string {
    return INSIDE.map((i) => this.cells[i]).join("");
  }
  load(text: string): void {
    if (typeof text !== "string" || text.length !== SIZE || !/^[0-7]+$/.test(text)) throw new Error("Lo guardado no encaja en el caldero");
    INSIDE.forEach((i, at) => (this.cells[i] = Number(text[at])));
    this.tally = null;
  }
}
