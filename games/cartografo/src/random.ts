export type Random = () => number;

/** Azar con semilla: la misma semilla da siempre el mismo mundo. */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Azar fijo de un número: siempre el mismo valor entre 0 y 1. */
export const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};

export const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!;

export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Elige según el peso `w` de cada uno. */
export function weighted<T extends { w: number }>(list: readonly T[], random: Random): T {
  let left = random() * list.reduce((sum, item) => sum + item.w, 0);
  return list.find((item) => (left -= item.w) < 0) ?? list.at(-1)!;
}
