import { MIDDLE, N, RADIUS, type Brew } from "./brew.ts";
import type { BrothId } from "./broths.ts";
import { clamp } from "./layout.ts";
import { HUES, rgb } from "./palette.ts";

export const BROTH_FILLS: Readonly<Record<BrothId, string>> = { pozo: "#2b3690", leche: "#e9e4ff", ortigas: "#1f7a5a", tormenta: "#1c62b8" };
const [W, H] = [320, 88];

/** El líquido, a manchas de color plano, con un filo claro donde se juntan dos. Se pinta veinte veces por segundo: aquí dentro no se crea ningún objeto. */
export function createLiquid() {
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const c = canvas.getContext("2d")!;
  const image = c.createImageData(W, H);
  const colors = Float32Array.from(HUES.flatMap(rgb));
  /** Cuánto hay de filo claro, y cuánto del color de al lado: así los bordes salen lisos. */
  const [rim, edge] = [new Float32Array(W * H), new Float32Array(W * H)];
  const [front, back] = [new Uint8Array(W * H), new Uint8Array(W * H)];
  const soft = Array.from({ length: 8 }, () => new Float32Array(N * N));
  const spare = new Float32Array(N * N);
  const present = new Uint8Array(8);
  /** Cada punto de la elipse, y las celdas entre las que cae. */
  const inside: (readonly [at: number, cell: number, fx: number, fy: number])[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [u, v] = [((x + 0.5) / W) * 2 - 1, ((y + 0.5) / H) * 2 - 1];
    if (u * u + v * v > 1) continue;
    const [gx, gy] = [clamp(u * RADIUS + MIDDLE, 0, N - 1.01), clamp(v * RADIUS + MIDDLE, 0, N - 1.01)];
    inside.push([y * W + x, Math.floor(gy) * N + Math.floor(gx), gx % 1, gy % 1]);
  }
  const [spots, corner] = [Int32Array.from(inside, (s) => s[0]), Int32Array.from(inside, (s) => s[1])];
  const [across, down] = [Float32Array.from(inside, (s) => s[2]), Float32Array.from(inside, (s) => s[3])];
  function blur(a: Float32Array): void {
    for (let pass = 0; pass < 5; pass++) {
      for (let i = N; i < N * N - N; i++) spare[i] = (a[i]! * 2 + a[i - 1]! + a[i + 1]! + a[i - N]! + a[i + N]!) / 6;
      a.set(spare);
    }
  }
  /** De qué color es cada punto, cuál tiene al lado y cómo de cerca. */
  function settle(): void {
    for (let n = 0; n < spots.length; n++) {
      const at = spots[n]!;
      const i = corner[n]!;
      const fx = across[n]!;
      const fy = down[n]!;
      let most = -1;
      let next = 0;
      let hue = 0;
      let other = 0;
      for (let h = 0; h < 8; h++) {
        if (!present[h]) continue;
        const s = soft[h]!;
        const v = (s[i]! * (1 - fx) + s[i + 1]! * fx) * (1 - fy) + (s[i + N]! * (1 - fx) + s[i + N + 1]! * fx) * fy;
        if (v > most) {
          next = Math.max(most, 0);
          other = hue;
          most = v;
          hue = h;
        } else if (v > next) {
          next = v;
          other = h;
        }
      }
      const apart = most - next;
      front[at] = hue;
      back[at] = other;
      edge[at] = 0.5 * Math.max(0, 1 - apart / 0.13);
      // El filo, solo por el lado del color que se ha echado.
      rim[at] = hue && next > 0.02 ? clamp((apart - 0.14) / 0.08, 0, 1) * clamp((0.44 - apart) / 0.08, 0, 1) : 0;
    }
  }
  function fill(): void {
    const { data } = image;
    for (let n = 0; n < spots.length; n++) {
      const at = spots[n]!;
      const a = front[at]! * 3;
      const b = back[at]! * 3;
      const q = edge[at]!;
      const pale = rim[at]! * 0.5;
      for (let channel = 0; channel < 3; channel++) {
        const flat = colors[a + channel]! + (colors[b + channel]! - colors[a + channel]!) * q;
        data[at * 4 + channel] = flat + (255 - flat) * pale;
      }
      data[at * 4 + 3] = 255;
    }
  }
  return {
    canvas,
    paint({ cells }: Brew, broth: BrothId): void {
      colors.set(rgb(BROTH_FILLS[broth]));
      present.fill(0);
      for (let i = 0; i < N * N; i++) present[cells[i]!] = 1;
      for (let h = 0; h < 8; h++) {
        if (!present[h]) continue;
        const s = soft[h]!;
        for (let i = 0; i < N * N; i++) s[i] = cells[i] === h ? 1 : 0;
        blur(s);
      }
      settle();
      fill();
      c.putImageData(image, 0, 0);
    },
  };
}
