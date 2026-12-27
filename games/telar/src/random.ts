import { GOLD_ODDS } from "./balance.ts";

/** Azar con semilla: la misma da siempre lo mismo. */
export function rng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** ¿Es de oro esta fila? La 70 de la primera tela, seguro. */
export const goldAt = (id: number, row: number): boolean => (id === 1 && row === 70) || rng(id * 1009 + row)() < GOLD_ODDS;

export const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));
