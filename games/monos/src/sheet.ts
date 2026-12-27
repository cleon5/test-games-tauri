import { GOLDEN_LENGTH } from "./balance.ts";
import type { Match } from "./detector.ts";
import { SYMBOLS } from "./letters.ts";

/** Las que caben en una pantalla de 6000 px de ancho. */
const VISIBLE_LETTERS = 600;
const LIT_MS = 2500;
const GOLDEN_MS = 7000;

export interface Letter {
  ch: string;
  /** Recién escrita, dorada, palabra de hace un rato o nada. */
  state: "" | "lit" | "golden" | "word";
}

interface Highlight {
  start: number;
  end: number;
  display: string;
  golden: boolean;
  until: number;
}

/** La cinta: lo último escrito, en una línea que se desliza. */
export class Sheet {
  /** Letras escritas desde el principio. */
  total = 0;
  private text = "";
  private highlights: Highlight[] = [];

  write(codes: number[], matches: Match[], now: number): void {
    this.total += codes.length;
    this.text = (this.text + codes.slice(-VISIBLE_LETTERS).map((c) => SYMBOLS[c]).join("")).slice(-VISIBLE_LETTERS);
    for (const m of matches) {
      const golden = m.length >= GOLDEN_LENGTH;
      this.highlights = this.highlights.filter((h) => h.start < m.start);
      this.highlights.push({
        start: m.start,
        end: m.start + m.length,
        display: m.display,
        golden,
        until: now + (golden ? GOLDEN_MS : LIT_MS),
      });
    }
    this.highlights = this.highlights.filter((h) => h.end > this.total - VISIBLE_LETTERS);
  }

  /** Las últimas `count` letras y si forman palabra. */
  letters(count: number, now: number): Letter[] {
    const origin = this.total - this.text.length;
    const from = Math.max(origin, this.total - count);
    const out: Letter[] = [...this.text.slice(from - origin)].map((ch) => ({ ch, state: "" }));
    for (const { start, end, display, golden, until } of this.highlights) {
      const state = now >= until ? "word" : golden ? "golden" : "lit";
      for (let at = Math.max(start, from); at < end; at++) out[at - from] = { ch: display[at - start]!, state };
    }
    return out;
  }
}
