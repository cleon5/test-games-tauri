import { DRIFT, GLUT, HISTORY, MARKETS, PEAK_SHAPE, PULL, SWING } from "./balance.ts";
import { bell, type Rng } from "./random.ts";

/** Un pico en camino: sube dos minutos, dura uno y baja en dos. */
export interface Peak {
  market: number;
  kind: number;
  tick: number;
}
interface Line {
  /** Logaritmo del precio, su impulso y lo que valdrán el minuto que viene. */
  x: number;
  v: number;
  nextX: number;
  nextV: number;
  /** Lo que baja por haber vendido mucho ahí. */
  glut: number;
  /** Los últimos minutos, con todo lo que lo movió. */
  past: number[];
}

/** Los precios de un mundo: cada minuto se mueven con algo de inercia y tiran hacia lo normal. */
export class Prices {
  peak: Peak | null = null;
  readonly lines: Line[][];
  private readonly nerves: number;

  constructor(kinds: number, nerves: number, rng: Rng) {
    this.nerves = nerves;
    this.lines = MARKETS.map((_, m) => Array.from({ length: kinds }, () => {
      const line: Line = { x: 0, v: 0, nextX: 0, nextV: 0, glut: 0, past: [] };
      for (let i = 0; i < 25; i++) this.walk(line, m, rng);
      return line;
    }));
  }

  private walk(line: Line, market: number, rng: Rng): void {
    line.x = line.nextX;
    line.v = line.nextV;
    line.nextV = line.v * DRIFT + bell(rng) * MARKETS[market]!.nerves * this.nerves - line.x * PULL;
    line.nextX = Math.max(-SWING, Math.min(SWING, line.x + line.nextV));
  }

  tick(rng: Rng): void {
    this.lines.forEach((row, m) => row.forEach((line) => {
      this.walk(line, m, rng);
      line.glut *= 1 - GLUT.fade;
    }));
    if (this.peak && ++this.peak.tick >= PEAK_SHAPE.length) this.peak = null;
  }

  private peakBoost(market: number, kind: number, ahead = 0): number {
    const { peak } = this;
    return peak && peak.market === market && peak.kind === kind ? PEAK_SHAPE[peak.tick + ahead] ?? 1 : 1;
  }

  /** Cuántas veces lo normal, sin contar noticias ni sucesos. */
  quote(market: number, kind: number): number {
    const line = this.lines[market]![kind]!;
    return Math.exp(line.x) * this.peakBoost(market, kind) * (1 - Math.min(GLUT.max, line.glut));
  }
  /** Lo mismo, el minuto que viene. */
  soon(market: number, kind: number): number {
    const line = this.lines[market]![kind]!;
    return Math.exp(line.nextX) * this.peakBoost(market, kind, 1) * (1 - Math.min(GLUT.max, line.glut * (1 - GLUT.fade)));
  }

  sold(market: number, kind: number, weight: number): void {
    this.lines[market]![kind]!.glut += weight;
  }

  /** `full` da el precio completo, con todo lo que lo mueve en este momento. */
  record(full: (market: number, kind: number) => number): void {
    this.lines.forEach((row, m) => row.forEach((line, k) => {
      line.past.push(full(m, k));
      if (line.past.length > HISTORY) line.past.shift();
    }));
  }
}
