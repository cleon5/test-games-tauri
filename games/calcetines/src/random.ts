export type Rng = () => number;

/** Azar repetible (mulberry32). */
export function seeded(seed: number): Rng {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const between = (rng: Rng, min: number, max: number): number => min + rng() * (max - min);
export const pick = <T>(rng: Rng, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;
/** Campana de media 0 y desviación 1, sin colas largas. */
export const bell = (rng: Rng): number => (rng() + rng() + rng() + rng() - 2) * 1.732;

export function weighted(rng: Rng, weights: readonly number[]): number {
  let left = rng() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < weights.length; i++) {
    left -= weights[i]!;
    if (left < 0) return i;
  }
  return weights.reduce((last, w, i) => (w > 0 ? i : last), 0);
}
/** Un número fijo a partir de un texto. */
export const hashText = (text: string): number => [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
