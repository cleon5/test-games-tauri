import { FIRST_TIME_BONUS, prize } from "./balance.ts";
import { MAX_LENGTH, MIN_LENGTH } from "./dictionary.ts";
import type { Dictionary } from "./dictionary.ts";
import { SPACE } from "./letters.ts";

export interface Match {
  /** Posición de su primera letra desde el inicio de la cinta. */
  start: number;
  length: number;
  /** Sin tildes: así se guarda. */
  word: string;
  display: string;
  /** Tinta base que se paga ahora, ya descontado lo pagado por palabras que contiene. */
  pay: number;
  first: boolean;
}

interface Paid {
  start: number;
  end: number;
  value: number;
}

export class Detector {
  private readonly recent: number[] = [];
  private paid: Paid[] = [];
  private count = 0;
  private readonly dictionary: Dictionary;
  private readonly found: Set<string>;

  constructor(dictionary: Dictionary, found: Set<string>) {
    this.dictionary = dictionary;
    this.found = found;
  }

  /** Símbolos escritos hasta ahora. */
  get position(): number {
    return this.count;
  }

  /** Añade una letra y devuelve la palabra que premia, si la hay. */
  push(code: number): Match | null {
    this.recent.push(code);
    if (this.recent.length > MAX_LENGTH) this.recent.shift();
    const end = ++this.count;
    if (code === SPACE) return null;
    // Van por orden de final: basta mirar la primera.
    while (this.paid.length && this.paid[0]!.end <= end - MAX_LENGTH) this.paid.shift();

    for (let length = this.recent.length; length >= MIN_LENGTH; length--) {
      const index = this.dictionary.find(this.recent, this.recent.length - length, length);
      if (index < 0) continue;
      // Solo cuenta la más larga que termina aquí.
      const start = end - length;
      const touched = this.paid.filter((p) => p.end > start);
      if (touched.some((p) => p.start < start)) return null;

      const word = this.dictionary.plain(length, index);
      const first = !this.found.has(word);
      this.found.add(word);
      const value = prize(length) * (first ? FIRST_TIME_BONUS : 1);
      const already = touched.reduce((sum, p) => sum + p.value, 0);
      this.paid = this.paid.filter((p) => !touched.includes(p));
      this.paid.push({ start, end, value: Math.max(value, already) });
      return {
        start,
        length,
        word,
        display: this.dictionary.display(length, index),
        pay: Math.max(0, value - already),
        first,
      };
    }
    return null;
  }
}
