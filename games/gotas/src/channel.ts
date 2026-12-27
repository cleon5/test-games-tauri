import { CHANNEL_LENGTH, GLASS } from "./balance.ts";

/** Trazo sobre el cristal inicial: x, y, x, y… Siempre baja. */
export type Points = number[];

/** Separación mínima entre puntos guardados. */
const STEP = 8;
/** Un trazo de lado baja al menos esto por unidad: el agua no se queda quieta. */
const MIN_SLOPE = 0.05;
const SAMPLE = 5;

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

export function lengthOf(points: Points): number {
  let length = 0;
  for (let i = 2; i < points.length; i += 2) {
    length += Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!);
  }
  return length;
}

/** Lleva el trazo hacia el ratón. Si el ratón sube, sigue de lado; al llegar al largo máximo, se para. */
export function extend(points: Points, x: number, y: number): void {
  x = clamp(x, GLASS.width);
  if (!points.length) {
    points.push(x, clamp(y, GLASS.height));
    return;
  }
  const fromX = points.at(-2)!;
  const fromY = points.at(-1)!;
  y = clamp(Math.max(y, fromY + Math.abs(x - fromX) * MIN_SLOPE), GLASS.height);
  const distance = Math.hypot(x - fromX, y - fromY);
  if (distance < STEP || fromY >= GLASS.height) return;
  const part = Math.min(1, (CHANNEL_LENGTH - lengthOf(points)) / distance);
  if (part <= 1e-6) return;
  points.push(fromX + (x - fromX) * part, fromY + (y - fromY) * part);
}

export function isChannel(points: unknown): points is Points {
  return (
    Array.isArray(points) && points.length >= 4 && points.length % 2 === 0 && points.length <= 2 * (CHANNEL_LENGTH / STEP + 3) &&
    points.every((n, i) => Number.isFinite(n) && n >= 0 && n <= (i % 2 ? GLASS.height : GLASS.width)) &&
    points.every((n, i) => i % 2 === 0 || i < 3 || n >= points[i - 2]) &&
    lengthOf(points) <= CHANNEL_LENGTH + 1
  );
}

/** Canal listo para que las gotas lo sigan. Las distancias recorridas se miden desde su inicio. */
export class Channel {
  readonly points: Points;
  readonly length: number;
  private readonly samples: { x: number; y: number }[] = [];

  constructor(points: Points) {
    this.points = points;
    this.length = lengthOf(points);
    const count = Math.max(1, Math.ceil(this.length / SAMPLE));
    let segment = 2;
    let before = 0;
    for (let i = 0; i <= count; i++) {
      const at = (this.length * i) / count;
      for (;;) {
        const [x0, y0, x1, y1] = points.slice(segment - 2, segment + 2) as [number, number, number, number];
        const size = Math.hypot(x1 - x0, y1 - y0);
        if (at > before + size && segment + 2 < points.length) {
          before += size;
          segment += 2;
          continue;
        }
        const part = size ? Math.min(1, (at - before) / size) : 0;
        this.samples.push({ x: x0 + (x1 - x0) * part, y: y0 + (y1 - y0) * part });
        break;
      }
    }
  }

  /** Punto más cercano que no quede por encima ni sea el final: una gota que subiera daría vueltas sin fin. */
  nearest(x: number, y: number): { at: number; distance: number } | null {
    let index = -1;
    let closest = Infinity;
    const last = this.samples.length - 1;
    for (let i = 0; i < last; i++) {
      const sample = this.samples[i]!;
      if (sample.y < y) continue;
      const distance = (sample.x - x) ** 2 + (sample.y - y) ** 2;
      if (distance < closest) [index, closest] = [i, distance];
    }
    return index < 0 ? null : { at: (this.length * index) / last, distance: Math.sqrt(closest) };
  }

  pointAt(at: number): { x: number; y: number } {
    const last = this.samples.length - 1;
    const index = clamp((at / this.length) * last, last);
    const a = this.samples[Math.floor(index)]!;
    const b = this.samples[Math.ceil(index)]!;
    const part = index - Math.floor(index);
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
  }
}
