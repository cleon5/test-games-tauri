import { SAG } from "./layout.ts";

const NODE = 14;
/** Tensión, vuelta al sitio y freno: calibrados para que un pájaro lo meza cerca de un segundo. */
const TENSION = 1500;
const HOME = 26;
const DRAG = 2.4;
const STEP = 1 / 60;

/** Un cable que se comba entre postes, se mece y pesa donde se posan. */
export class Wire {
  readonly y: number;
  private posts: number[] = [];
  private offset = new Float32Array(0);
  private speed = new Float32Array(0);
  private pinned: boolean[] = [];
  private rest = 0;
  /** Se nota que se mueve. */
  moving = false;

  constructor(y: number) {
    this.y = y;
  }

  stretch(width: number, posts: number[]): void {
    const count = Math.ceil(width / NODE) + 2;
    this.posts = [-160, ...posts, width + 200];
    this.offset = new Float32Array(count);
    this.speed = new Float32Array(count);
    this.pinned = Array.from({ length: count }, (_, i) => posts.some((p) => Math.abs(p - i * NODE) <= NODE / 2));
  }

  /** La comba quieta: una parábola entre postes. */
  private hang(x: number): number {
    const { posts } = this;
    let i = 0;
    while (i < posts.length - 2 && x > posts[i + 1]!) i++;
    const t = (x - posts[i]!) / (posts[i + 1]! - posts[i]!);
    return SAG * 4 * t * (1 - t);
  }

  at(x: number): number {
    const f = Math.max(0, Math.min(this.offset.length - 1.001, x / NODE));
    const i = Math.floor(f);
    const [a, b] = [this.offset[i] ?? 0, this.offset[i + 1] ?? 0];
    return this.y + this.hang(x) + a + (b - a) * (f - i);
  }

  /** Un golpe: positivo, hacia abajo. */
  push(x: number, force: number): void {
    const i = Math.round(x / NODE);
    for (const [d, k] of [[-1, 0.5], [0, 1], [1, 0.5]] as const) {
      if (this.speed[i + d] !== undefined && !this.pinned[i + d]) this.speed[i + d]! += force * k;
    }
    this.moving = true;
  }

  /** `loads` son los pesos posados: dónde y cuánto. */
  step(dt: number, loads: { x: number; weight: number }[]): void {
    this.rest += Math.min(dt, 0.1);
    const { offset, speed, pinned } = this;
    let energy = 0;
    while (this.rest >= STEP) {
      this.rest -= STEP;
      energy = 0;
      for (let i = 1; i < offset.length - 1; i++) {
        if (pinned[i]) continue;
        const pull = TENSION * (offset[i - 1]! - 2 * offset[i]! + offset[i + 1]!) - HOME * offset[i]! - DRAG * speed[i]!;
        speed[i]! += pull * STEP;
      }
      for (const { x, weight } of loads) {
        const i = Math.round(x / NODE);
        if (speed[i] !== undefined && !pinned[i]) speed[i]! += weight * STEP;
      }
      for (let i = 1; i < offset.length - 1; i++) {
        if (pinned[i]) continue;
        offset[i]! += speed[i]! * STEP;
        energy += Math.abs(speed[i]!);
      }
    }
    this.moving = energy > 6;
  }

  trace(c: CanvasRenderingContext2D, from: number, to: number): void {
    c.beginPath();
    for (let x = from; x <= to; x += NODE / 2) x === from ? c.moveTo(x, this.at(x)) : c.lineTo(x, this.at(x));
  }
}
