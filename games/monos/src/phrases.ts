import { prize } from "./balance.ts";
import { MAX_LENGTH, MIN_LENGTH } from "./dictionary.ts";
import type { Dictionary } from "./dictionary.ts";
import { codeOf, SPACE } from "./letters.ts";

/** Pueden ir en medio de una frase, pero no pagan ni cuentan. */
const SHORT =
  "a al con de del e el en es ha he la las le lo los me mi ni no o por que se si su te tu u un una va ve vi y ya yo";
const LINKS = new Map(SHORT.split(" ").map((word) => [[...word].map(codeOf).join(), word]));

export interface Phrase {
  text: string;
  /** Palabras que pagan, sin contar las cortas. */
  words: number;
  /** Suma de sus palabras por cuántas tiene, antes de bonus. */
  value: number;
}

export class PhraseFinder {
  private readonly dictionary: Dictionary;
  private token: number[] = [];
  private parts: string[] = [];
  private words = 0;
  private sum = 0;

  constructor(dictionary: Dictionary) {
    this.dictionary = dictionary;
  }

  /** Lo siguiente empieza otra frase. */
  reset(): void {
    this.parts = [];
    this.words = 0;
    this.sum = 0;
  }

  /** Devuelve la frase cada vez que crece con una palabra que paga. */
  push(code: number): Phrase | null {
    if (code !== SPACE) {
      // Con una letra de más ya no puede ser palabra; no hace falta guardar el resto.
      if (this.token.length <= MAX_LENGTH) this.token.push(code);
      return null;
    }
    const token = this.token;
    this.token = [];
    const link = LINKS.get(token.join());
    if (link !== undefined) {
      // Una frase no empieza por una palabra corta.
      if (this.words) this.parts.push(link);
      return null;
    }
    const fits = token.length >= MIN_LENGTH && token.length <= MAX_LENGTH;
    const index = fits ? this.dictionary.find(token, 0, token.length) : -1;
    if (index < 0) {
      this.reset();
      return null;
    }
    this.parts.push(this.dictionary.display(token.length, index));
    this.words++;
    this.sum += prize(token.length);
    return this.words < 2 ? null : { text: this.parts.join(" "), words: this.words, value: this.sum * this.words };
  }
}
