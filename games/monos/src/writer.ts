import { codeOf, SPACE, spanishLetter, SYMBOLS, uniformLetter } from "./letters.ts";

const SPACE_CHANCE = 0.17;
const A = SYMBOLS.length;

/** Peso (0 a 255) de cada símbolo después de los `order` anteriores. */
export class ReadingModel {
  readonly order: number;
  private readonly weights: Uint8Array;

  constructor(order: number, weights: Uint8Array) {
    if (weights.length !== A ** (order + 1)) throw new Error("Tabla de lectura incompleta");
    this.order = order;
    this.weights = weights;
  }

  /** `null` si nunca vio ese comienzo. */
  next(history: number[], random: number): number | null {
    let context = 0;
    for (let i = history.length - this.order; i < history.length; i++) context = context * A + history[i]!;
    const at = context * A;
    let total = 0;
    for (let i = 0; i < A; i++) total += this.weights[at + i]!;
    if (total === 0) return null;
    let rest = random * total;
    for (let i = 0; i < A; i++) {
      rest -= this.weights[at + i]!;
      if (rest < 0) return i;
    }
    return null;
  }
}

/** Aprende de un texto ya reducido a SYMBOLS. */
export function trainModel(order: number, codes: ArrayLike<number>): Uint8Array<ArrayBuffer> {
  const counts = new Uint32Array(A ** (order + 1));
  const span = A ** order;
  let context = 0;
  for (let i = 0; i < codes.length; i++) {
    if (i >= order) counts[context * A + codes[i]!]!++;
    context = (context * A + codes[i]!) % span;
  }
  const weights = new Uint8Array(counts.length);
  for (let c = 0; c < span; c++) {
    const row = counts.subarray(c * A, (c + 1) * A);
    const top = Math.max(...row);
    for (let i = 0; i < A; i++) if (row[i]) weights[c * A + i] = Math.max(1, Math.round((255 * row[i]!) / top));
  }
  return weights;
}

const VOWELS = "aaaeeeeiiooou";
const CONSONANTS = "bccddfglllmmnnnprrrsssttvjhzñ";
const pick = (from: string, random: number) => from[Math.floor(random * from.length)]!;

/** Escribe símbolo a símbolo según el peldaño de escritura, de 0 a 5. */
export class Writer {
  private readonly models: { two: ReadingModel; three: ReadingModel };
  private readonly history = [SPACE, SPACE, SPACE];
  private readonly syllable: number[] = [];

  constructor(models: { two: ReadingModel; three: ReadingModel }) {
    this.models = models;
  }

  next(rung: number, random: () => number): number {
    const code = this.choose(rung, random);
    this.history.shift();
    this.history.push(code);
    return code;
  }

  private choose(rung: number, random: () => number): number {
    const { two, three } = this.models;
    if (rung === 0) return uniformLetter(random());
    if (rung === 1) return spanishLetter(random());
    if (rung === 2) return random() < SPACE_CHANCE ? SPACE : spanishLetter(random());
    if (rung === 3) return this.fromSyllable(random);
    const learned = rung >= 5 ? three.next(this.history, random()) : null;
    return learned ?? two.next(this.history, random()) ?? this.fromSyllable(random);
  }

  private fromSyllable(random: () => number): number {
    if (!this.syllable.length) {
      if (random() < 0.42) this.syllable.push(SPACE);
      const start = pick(CONSONANTS, random());
      let text = start;
      if ("bcfgpt".includes(start) && random() < 0.12) text += "r";
      text += pick(VOWELS, random());
      if (random() < 0.2) text += pick("nsrl", random());
      for (const letter of text) this.syllable.push(codeOf(letter));
    }
    return this.syllable.shift()!;
  }
}
