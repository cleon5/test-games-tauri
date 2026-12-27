import type { Match } from "./detector.ts";

const LAG = 80; // atraso a partir del cual se salta
const CONTEXT = 15; // letras alrededor de la palabra elegida
const MEMORY = 3000;

/**
 * Elige qué parte de lo escrito se enseña. Con pocos monos, todo. Con muchos, trozos
 * alrededor de la mejor palabra, para que la cinta se pueda leer.
 */
export class Ticker {
  /** Lo último escrito; `base` es la posición en la cinta de su primera letra. */
  private buffer: number[] = [];
  private matches: Match[] = [];
  private base = 0;
  /** Hasta dónde se ha enseñado o saltado, y dónde empezó el trozo actual. */
  private shown = 0;
  private chunkStart = 0;
  /** Lo que falta por enseñar del trozo actual, ya en posiciones de la hoja. */
  private pending: number[] = [];
  private pendingMatches: Match[] = [];
  private out = 0;
  private budget = 0;
  /** Letras por segundo que se enseñan. */
  private readonly speed: number;

  constructor(speed: number) {
    this.speed = speed;
  }

  write(start: number, codes: number[], matches: Match[]): void {
    if (start !== this.base + this.buffer.length) {
      this.buffer = [];
      this.matches = [];
      this.base = this.shown = this.chunkStart = start;
    }
    this.buffer = this.buffer.concat(codes);
    this.matches = this.matches.concat(matches);
    const extra = this.buffer.length - MEMORY;
    if (extra <= 0) return;
    this.buffer = this.buffer.slice(extra);
    this.base += extra;
    this.matches = this.matches.filter((m) => m.start >= this.base);
  }

  /** Letras que toca enseñar ahora, con posiciones relativas a la hoja. */
  advance(dtSeconds: number): { codes: number[]; matches: Match[] } {
    this.budget = Math.min(this.budget + this.speed * dtSeconds, this.speed);
    if (!this.pending.length) this.refill();
    const count = Math.min(Math.floor(this.budget + 1e-9), this.pending.length);
    if (count === 0) return { codes: [], matches: [] };
    this.budget -= count;
    this.out += count;
    const codes = this.pending.splice(0, count);
    const matches = this.pendingMatches.filter((m) => m.start + m.length <= this.out);
    this.pendingMatches = this.pendingMatches.filter((m) => m.start + m.length > this.out);
    return { codes, matches };
  }

  /** Lo que faltaba por enseñar ya no interesa. */
  clear(): void {
    this.pending = [];
    this.pendingMatches = [];
    this.matches = [];
    this.shown = this.chunkStart = this.base + this.buffer.length;
  }

  private refill(): void {
    const end = this.base + this.buffer.length;
    let from = this.shown;
    let to = end;
    if (end - from > LAG) {
      const fresh = this.matches.filter((m) => m.start >= Math.max(from, this.base));
      const best = fresh.reduce<Match | null>((a, m) => (a && a.length > m.length ? a : m), null);
      from = Math.max(from, this.base, best ? best.start - CONTEXT : end - 2 * CONTEXT);
      to = best ? Math.min(end, best.start + best.length + CONTEXT) : end;
      if (from > this.shown) this.chunkStart = from;
    }
    const offset = this.out - from;
    this.pending = this.buffer.slice(from - this.base, to - this.base);
    this.pendingMatches = this.matches
      .filter((m) => m.start >= this.chunkStart && m.start + m.length > from && m.start + m.length <= to)
      .map((m) => ({ ...m, start: m.start + offset }));
    this.shown = to;
    this.matches = this.matches.filter((m) => m.start + m.length > to);
  }
}
