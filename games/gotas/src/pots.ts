import { dropsPerSecond } from "./balance.ts";

export type PotKind = "taza" | "lata" | "bota" | "regadera" | "olla" | "maceta";

export interface Pot {
  kind: PotKind;
  /** Gotas que tiene y las que le caben. */
  has: number;
  cap: number;
}

/** Segundos de lluvia que le caben a cada uno. */
const RAIN_SECONDS: Record<PotKind, number> = { taza: 40, lata: 60, bota: 80, regadera: 93, olla: 113, maceta: 73 };
const KINDS = Object.keys(RAIN_SECONDS) as PotKind[];
/** Parte de esos segundos que paga al llenarse, en producción. */
const PRIZE_SHARE = 0.2;
const PLANT_PRIZE = 3;
/** La planta paga el doble por cada gota que recibe. */
export const PLANT_BONUS = 2;
/** Lo que cae entre dos cacharros vale la mitad. */
export const MISS = 0.5;

/** Bordes de las cuatro bocas, medidos sobre el cristal inicial. */
export const MOUTHS = [13, 141, 269, 405].map((from) => ({ from, to: from + 102, middle: from + 51 }));

/** Cacharro que hay debajo de un punto, o -1. */
export const potAt = (x: number): number => MOUTHS.findIndex(({ from, to }) => x > from && x < to);
export const nearestPot = (x: number): number =>
  MOUTHS.reduce((best, { middle }, i) => (Math.abs(middle - x) < Math.abs(MOUTHS[best]!.middle - x) ? i : best), 0);

export const potPrizeSeconds = (kind: PotKind): number =>
  RAIN_SECONDS[kind] * PRIZE_SHARE * (kind === "maceta" ? PLANT_PRIZE : 1);

/** Uno que no esté ya en el alféizar. */
export function newPot(others: Pot[], cristal: number, random: () => number): Pot {
  const free = KINDS.filter((kind) => !others.some((pot) => pot.kind === kind));
  const kind = free[Math.floor(random() * free.length)]!;
  return { kind, has: 0, cap: RAIN_SECONDS[kind] * dropsPerSecond(cristal) };
}

export function readPots(data: unknown): Pot[] | null {
  if (!Array.isArray(data) || data.length !== MOUTHS.length) return null;
  const pots = data.map((row): Pot => ({ kind: row?.[0], has: row?.[1], cap: row?.[2] }));
  const fine = ({ kind, has, cap }: Pot) =>
    KINDS.includes(kind) && Number.isFinite(has) && Number.isFinite(cap) && cap > 0 && has >= 0 && has <= cap;
  return pots.every(fine) && new Set(pots.map((pot) => pot.kind)).size === pots.length ? pots : null;
}
