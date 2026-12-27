import Decimal from "break_infinity.js";
import {
  BOARD_SIZE, CATEGORY_BONUS, cost, FAME_BONUS, fameFor, LETTERS_PER_SECOND, LONG_WORD, PHRASE_SECONDS,
  RUNGS, SPACE_BAR_BONUS, UPGRADE_IDS,
} from "./balance.ts";
import type { UpgradeId } from "./balance.ts";
import { Detector } from "./detector.ts";
import type { Match } from "./detector.ts";
import { withoutAccents } from "./dictionary.ts";
import type { Dictionary } from "./dictionary.ts";
import { decodeMarks, encodeMarks } from "./marks.ts";
import { PhraseFinder } from "./phrases.ts";
import type { Phrase } from "./phrases.ts";
import { Writer } from "./writer.ts";
import type { ReadingModel } from "./writer.ts";

/** Por encima se escribe una muestra y se escala el premio, para no congelar la ventana. */
export const MAX_LETTERS_PER_STEP = 5000;
/** Letras que se escriben de verdad al volver; el resto se paga con la tasa media. */
export const AWAY_SAMPLE = 200_000;

export interface Category {
  name: string;
  words: string[];
}

export interface Assets {
  dictionary: Dictionary;
  models: { two: ReadingModel; three: ReadingModel };
  categories: Category[];
  /** Tinta media por letra en cada peldaño, sin bonus. */
  rates: number[];
}

export interface BoardPhrase {
  text: string;
  words: number;
}

/** Un libro publicado. */
export interface Book {
  title: string;
  /** Palabras distintas que tenía. */
  words: number;
  longest: string;
  fame: number;
  /** Cuándo se publicó, en milisegundos. */
  at: number;
}

export interface GameData {
  ink: string;
  levels: Record<UpgradeId, number>;
  found: string[];
  longest: string;
  longestPhrase: BoardPhrase | null;
  board: BoardPhrase[];
  books: Book[];
  /** El libro que se está escribiendo. `marks` señala cuáles de `found` son suyas. */
  book: { marks: string; longest: string };
  savedAt: number | null;
}

export interface StepResult {
  /** Posición del primer símbolo en la cinta. */
  start: number;
  codes: number[];
  matches: Match[];
  earned: Decimal;
}

export interface CategoryProgress {
  name: string;
  found: number;
  goal: number;
  complete: boolean;
}

/** De la versión 1 (prototipo) a la 2: el teclado pasa a ser el primer peldaño. */
export function migrateFromPrototype(data: unknown): unknown {
  const d = data as { levels?: Record<string, number> } | null;
  const { teclado, ...levels } = d?.levels ?? {};
  return { ...d, levels: { ...levels, escritura: teclado }, longestPhrase: null, board: [], savedAt: null };
}

/** De la versión 2 a la 3: todo lo encontrado hasta ahora es del primer libro. */
export function migrateToBooks(data: unknown): unknown {
  const d = data as Partial<GameData> | null;
  const found = Array.isArray(d?.found) ? d.found : [];
  return { ...d, books: [], book: { marks: encodeMarks(found, new Set(found)), longest: d?.longest } };
}

const isCount = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 0;
const isBook = (b: unknown): b is Book => {
  const { title, words, longest, fame, at } = (b ?? {}) as Book;
  return typeof title === "string" && typeof longest === "string" && isCount(words) && isCount(fame) && Number.isFinite(at);
};
const isPhrase = (p: unknown): p is BoardPhrase =>
  typeof (p as BoardPhrase)?.text === "string" && Number.isInteger((p as BoardPhrase).words);

export class Game {
  ink = new Decimal(0);
  levels: Record<UpgradeId, number> = { mono: 0, cafe: 0, tinta: 0, escritura: 0 };
  /** La colección: todo lo encontrado en todos los libros. */
  found = new Set<string>();
  /** Lo encontrado en el libro actual. */
  bookWords = new Set<string>();
  bookLongest = "";
  books: Book[] = [];
  longest = "";
  longestPhrase: BoardPhrase | null = null;
  board: BoardPhrase[] = [];
  savedAt: number | null = null;
  /** La mejor frase reciente, lista para recortar. */
  phrase: Phrase | null = null;
  /** Monos de más, por los que se comieron un plátano. */
  boost = 0;
  readonly categories: CategoryProgress[];

  private phraseLeft = 0;
  private pendingLetters = 0;
  private readonly rates: number[];
  private readonly membership = new Map<string, CategoryProgress[]>();
  private readonly longWords: CategoryProgress;
  private readonly detector: Detector;
  private readonly writer: Writer;
  private readonly finder: PhraseFinder;

  constructor(assets: Assets, data?: unknown) {
    if (data !== undefined) this.restore(data);
    this.rates = assets.rates;
    this.detector = new Detector(assets.dictionary, this.bookWords);
    this.writer = new Writer(assets.models);
    this.finder = new PhraseFinder(assets.dictionary);

    this.categories = assets.categories.map(({ name, words }) => {
      const progress = { name, found: 0, goal: words.length, complete: false };
      for (const word of words.map(withoutAccents)) {
        this.membership.set(word, [...(this.membership.get(word) ?? []), progress]);
      }
      return progress;
    });
    this.longWords = { name: `${LONG_WORD.length} letras o más`, found: 0, goal: LONG_WORD.goal, complete: false };
    this.categories.push(this.longWords);
    for (const word of this.found) this.collect(word);
  }

  get monkeys(): number {
    return 1 + this.levels.mono;
  }

  get lettersPerSecond(): number {
    return this.lettersOf(this.monkeys + this.boost);
  }

  private lettersOf(monkeys: number): number {
    return monkeys * LETTERS_PER_SECOND * (1 + 0.25 * this.levels.cafe);
  }

  /** Tinta media de unas letras, sin contar las palabras nuevas. */
  private average(letters: number): number {
    return letters * this.rates[this.levels.escritura]! * this.multiplier;
  }

  /** Todo lo que multiplica la tinta de las palabras. */
  get multiplier(): number {
    const complete = this.categories.filter((c) => c.complete).length;
    const spaceBar = this.levels.escritura >= 2 ? SPACE_BAR_BONUS : 1;
    return (1 + 0.1 * this.levels.tinta) * (1 + CATEGORY_BONUS * complete) * (1 + FAME_BONUS * this.fame) * spaceBar;
  }

  get fame(): number {
    return this.books.reduce((sum, book) => sum + book.fame, 0);
  }

  /** Lo que daría publicar ahora; 0 si aún no se puede. */
  get fameOnPublish(): number {
    return fameFor(this.bookWords.size, this.bookLongest.length);
  }

  get phraseInk(): Decimal {
    return new Decimal((this.phrase?.value ?? 0) * this.multiplier);
  }

  /** Cobra `seconds` de producción media, sin contar plátanos, y al menos `least`. */
  reward(seconds: number, least = 0): Decimal {
    const ink = new Decimal(Math.max(least, this.average(this.lettersOf(this.monkeys) * seconds)));
    this.ink = this.ink.add(ink);
    return ink;
  }

  step(dtSeconds: number, random: () => number): StepResult {
    this.pendingLetters += this.lettersPerSecond * dtSeconds;
    const due = Math.floor(this.pendingLetters + 1e-9);
    this.pendingLetters = Math.max(0, this.pendingLetters - due);

    this.phraseLeft -= dtSeconds;
    if (this.phraseLeft <= 0) this.phrase = null;

    const written = Math.min(due, MAX_LETTERS_PER_STEP);
    const result: StepResult = { start: this.detector.position, codes: [], matches: [], earned: new Decimal(0) };
    for (let i = 0; i < written; i++) {
      const code = this.writer.next(this.levels.escritura, random);
      result.codes.push(code);
      const match = this.detect(code);
      if (match) {
        result.matches.push(match);
        result.earned = result.earned.add((match.pay * this.multiplier * due) / written);
      }
      const phrase = this.finder.push(code);
      if (phrase && phrase.value >= (this.phrase?.value ?? 0)) {
        this.phrase = phrase;
        this.phraseLeft = PHRASE_SECONDS;
      }
    }
    this.ink = this.ink.add(result.earned);
    return result;
  }

  /** Produce lo de una ausencia: escribe una muestra real y paga el resto con la tasa media. */
  away(seconds: number, random: () => number, sample = AWAY_SAMPLE): { ink: Decimal; words: number } {
    const letters = Math.floor(this.lettersOf(this.monkeys) * seconds);
    const written = Math.min(letters, sample);
    const before = this.bookWords.size;
    let ink = new Decimal(0);
    for (let i = 0; i < written; i++) {
      const match = this.detect(this.writer.next(this.levels.escritura, random));
      if (match) ink = ink.add(match.pay * this.multiplier);
    }
    ink = ink.add(this.average(letters - written));
    this.ink = this.ink.add(ink);
    return { ink, words: this.bookWords.size - before };
  }

  /** Cobra la frase. Con el tablón lleno no la guarda: hay que elegir cuál sale. */
  clip(): { phrase: BoardPhrase; stored: boolean } | null {
    if (!this.phrase) return null;
    const phrase = { text: this.phrase.text, words: this.phrase.words };
    this.ink = this.ink.add(this.phraseInk);
    this.phrase = null;
    // Si sigue creciendo, lo nuevo empieza otra frase: nada se cobra dos veces.
    this.finder.reset();
    if (phrase.words > (this.longestPhrase?.words ?? 0)) this.longestPhrase = phrase;
    const stored = this.board.length < BOARD_SIZE;
    if (stored) this.board.push(phrase);
    return { phrase, stored };
  }

  /** Guarda en el tablón una frase del cordel, que ya está cobrada. `false` si no cabe. */
  keep(phrase: BoardPhrase): boolean {
    if (this.board.length >= BOARD_SIZE) return false;
    this.board.push(phrase);
    return true;
  }

  /**
   * Publica el libro y empieza otro desde cero. Lo titula la frase `boardIndex` del tablón,
   * que pasa al lomo; con el tablón vacío, la palabra más larga. `null` si no se puede.
   */
  publish(now: number, boardIndex?: number): Book | null {
    const fame = this.fameOnPublish;
    const title = this.board.length ? this.board[boardIndex ?? -1]?.text : this.bookLongest;
    if (!fame || title === undefined) return null;
    const book = { title, words: this.bookWords.size, longest: this.bookLongest, fame, at: now };
    this.books.push(book);
    if (this.board.length) this.board.splice(boardIndex!, 1);

    this.ink = new Decimal(0);
    for (const id of UPGRADE_IDS) this.levels[id] = 0;
    // El detector comparte este conjunto: se vacía, no se cambia por otro.
    this.bookWords.clear();
    this.bookLongest = "";
    this.phrase = null;
    this.finder.reset();
    this.pendingLetters = 0;
    this.boost = 0;
    return book;
  }

  nextCost(id: UpgradeId): number | null {
    return cost(id, this.levels[id]);
  }

  canBuy(id: UpgradeId): boolean {
    const price = this.nextCost(id);
    return price !== null && this.ink.gte(price);
  }

  buy(id: UpgradeId): boolean {
    if (!this.canBuy(id)) return false;
    this.ink = this.ink.sub(this.nextCost(id)!);
    this.levels[id]++;
    return true;
  }

  toSave(now: number): GameData {
    return {
      ink: this.ink.toString(),
      levels: { ...this.levels },
      found: [...this.found],
      longest: this.longest,
      longestPhrase: this.longestPhrase,
      board: [...this.board],
      books: [...this.books],
      book: { marks: encodeMarks(this.found, this.bookWords), longest: this.bookLongest },
      savedAt: now,
    };
  }

  private detect(code: number): Match | null {
    const match = this.detector.push(code);
    if (!match) return null;
    if (match.first && !this.found.has(match.word)) {
      this.found.add(match.word);
      this.collect(match.word);
    }
    if (match.length > this.bookLongest.length) this.bookLongest = match.display;
    if (match.length > this.longest.length) this.longest = match.display;
    return match;
  }

  private collect(word: string): void {
    const groups = this.membership.get(word) ?? [];
    for (const group of word.length >= LONG_WORD.length ? [...groups, this.longWords] : groups) {
      group.found++;
      group.complete = group.found >= group.goal;
    }
  }

  private restore(data: unknown): void {
    const d = data as Partial<GameData> | null;
    const ink = typeof d?.ink === "string" && /^\d/.test(d.ink) ? new Decimal(d.ink) : null;
    const levels = d?.levels;
    if (
      !ink || !Number.isFinite(ink.mantissa) || !Number.isFinite(ink.exponent) ||
      !levels || !UPGRADE_IDS.every((id) => Number.isInteger(levels[id]) && levels[id] >= 0) ||
      levels.escritura > RUNGS.length ||
      !Array.isArray(d.found) || !d.found.every((w) => typeof w === "string") || typeof d.longest !== "string" ||
      !Array.isArray(d.board) || d.board.length > BOARD_SIZE || !d.board.every(isPhrase) ||
      !(d.longestPhrase === null || isPhrase(d.longestPhrase)) ||
      !Array.isArray(d.books) || !d.books.every(isBook) ||
      typeof d.book?.marks !== "string" || typeof d.book.longest !== "string" ||
      !(d.savedAt === null || typeof d.savedAt === "number")
    ) {
      throw new Error("La partida tiene datos que no se entienden");
    }
    this.ink = ink;
    for (const id of UPGRADE_IDS) this.levels[id] = levels[id];
    this.found = new Set(d.found);
    this.bookWords = decodeMarks(d.book.marks, d.found);
    this.bookLongest = d.book.longest;
    this.books = d.books.map(({ title, words, longest, fame, at }) => ({ title, words, longest, fame, at }));
    this.longest = d.longest;
    this.longestPhrase = d.longestPhrase;
    this.board = d.board.map(({ text, words }) => ({ text, words }));
    this.savedAt = d.savedAt;
  }
}
