import { seeded, shuffled } from "./random.ts";

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function gradient(h: number, x: number, y: number, z: number): number {
  const g = h & 15;
  const u = g < 8 ? x : y;
  const v = g < 4 ? y : g === 12 || g === 14 ? x : z;
  return (g & 1 ? -u : u) + (g & 2 ? -v : v);
}

/** Ruido Perlin en 3D. En tres dimensiones para poder enrollar el mundo en un cilindro sin costura. */
export function perlin(seed: number): (x: number, y: number, z: number) => number {
  const order = shuffled(Array.from({ length: 256 }, (_, i) => i), seeded(seed));
  const p = new Uint8Array(512).map((_, i) => order[i & 255]!);
  return (x, y, z) => {
    const [fx, fy, fz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [X, Y, Z] = [fx & 255, fy & 255, fz & 255];
    x -= fx;
    y -= fy;
    z -= fz;
    const [u, v, w] = [fade(x), fade(y), fade(z)];
    const A = p[X]! + Y, B = p[X + 1]! + Y;
    const AA = p[A]! + Z, AB = p[A + 1]! + Z, BA = p[B]! + Z, BB = p[B + 1]! + Z;
    return mix(
      mix(
        mix(gradient(p[AA]!, x, y, z), gradient(p[BA]!, x - 1, y, z), u),
        mix(gradient(p[AB]!, x, y - 1, z), gradient(p[BB]!, x - 1, y - 1, z), u),
        v,
      ),
      mix(
        mix(gradient(p[AA + 1]!, x, y, z - 1), gradient(p[BA + 1]!, x - 1, y, z - 1), u),
        mix(gradient(p[AB + 1]!, x, y - 1, z - 1), gradient(p[BB + 1]!, x - 1, y - 1, z - 1), u),
        v,
      ),
      w,
    );
  };
}
