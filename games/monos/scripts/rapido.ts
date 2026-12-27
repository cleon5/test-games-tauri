// El mismo juego que src/sim.ts, unas diez veces más rápido, para simular días con todas las letras.
// `simular --comprobar` juega la misma partida con los dos y exige el mismo resultado.
import {
  CATEGORY_BONUS, cost, FAME_BONUS, fameFor, FIRST_TIME_BONUS, LETTERS_PER_SECOND, LONG_WORD, prize, RUNGS,
  SPACE_BAR_BONUS, UPGRADE_IDS,
} from "../src/balance.ts";
import type { UpgradeId } from "../src/balance.ts";
import { MAX_LENGTH, MIN_LENGTH, withoutAccents } from "../src/dictionary.ts";
import type { Dictionary } from "../src/dictionary.ts";
import { ALPHABET, codeOf, SPACE, SYMBOLS } from "../src/letters.ts";
import { AWAY_SAMPLE } from "../src/sim.ts";
import type { Assets } from "../src/sim.ts";
import { Writer } from "../src/writer.ts";
import type { ReadingModel } from "../src/writer.ts";

const N = ALPHABET.length;
const A = SYMBOLS.length;

/** Autómata Aho-Corasick: cada nodo sabe la palabra más larga que termina ahí. Se comparte entre hilos. */
export interface Table {
  next: Int32Array;
  word: Int32Array;
  lengths: Uint8Array;
}

const shared = (bytes: number) => new SharedArrayBuffer(bytes);

export function createTable(dictionary: Dictionary): Table {
  const { bytes, counts, offsets } = dictionary as unknown as { bytes: Uint8Array; counts: number[]; offsets: number[] };
  const capacity = 3_000_000;
  const next = new Int32Array(shared(capacity * N * 4));
  const own = new Int32Array(capacity).fill(-1);
  const lengths = new Uint8Array(shared(dictionary.size));
  let nodes = 1;
  let id = 0;
  for (let length = MIN_LENGTH; length <= MAX_LENGTH; length++) {
    for (let i = 0; i < counts[length]!; i++, id++) {
      const at = offsets[length]! + i * (length + 1);
      let node = 0;
      for (let k = 0; k < length; k++) {
        const edge = node * N + bytes[at + k]!;
        if (!next[edge]) {
          if (nodes === capacity) throw new Error("El diccionario no cabe en la tabla");
          next[edge] = nodes++;
        }
        node = next[edge]!;
      }
      own[node] = id;
      lengths[id] = length;
    }
  }
  const word = new Int32Array(shared(nodes * 4));
  const fail = new Int32Array(nodes);
  const queue: number[] = [];
  word[0] = -1;
  for (let c = 0; c < N; c++) if (next[c]) queue.push(next[c]!);
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]!;
    word[node] = own[node]! >= 0 ? own[node]! : word[fail[node]!]!;
    for (let c = 0; c < N; c++) {
      const child = next[node * N + c]!;
      const other = next[fail[node]! * N + c]!;
      if (child) {
        fail[child] = other;
        queue.push(child);
      } else next[node * N + c] = other;
    }
  }
  return { next, word, lengths };
}

/** Pesos acumulados de cada fila de un modelo de lectura. */
function cumulative(model: ReadingModel): Float64Array {
  const { weights } = model as unknown as { weights: Uint8Array };
  const sums = new Float64Array(weights.length);
  for (let row = 0; row < weights.length; row += A) {
    let total = 0;
    for (let i = 0; i < A; i++) sums[row + i] = total += weights[row + i]!;
  }
  return sums;
}

function pick(sums: Float64Array, row: number, random: number): number {
  const total = sums[row + A - 1]!;
  if (total === 0) return -1;
  const target = random * total;
  let i = 0;
  while (sums[row + i]! <= target) i++;
  return i;
}

export class FastGame {
  ink = 0;
  fame = 0;
  words = 0;
  longest = 0;
  levels: Record<UpgradeId, number> = { mono: 0, cafe: 0, tinta: 0, escritura: 0 };
  /** Monos de más, en promedio, por los plátanos. */
  boost = 0;

  private readonly table: Table;
  private readonly assets: Assets;
  private readonly two: Float64Array;
  private readonly three: Float64Array;
  private readonly writer: { next: Writer["next"]; history: number[]; fromSyllable: (random: () => number) => number };
  private readonly inBook: Uint8Array;
  private readonly everFound: Uint8Array;
  /** Categorías de cada palabra, y cuántas faltan en cada una. */
  private readonly membership = new Map<number, number[]>();
  private readonly missing: number[];
  private node = 0;
  private position = 0;
  /** Inicio, fin y valor de lo ya pagado cerca del final. */
  private paid: number[] = [];

  constructor(table: Table, assets: Assets) {
    this.table = table;
    this.assets = assets;
    this.two = cumulative(assets.models.two);
    this.three = cumulative(assets.models.three);
    this.writer = new Writer(assets.models) as unknown as FastGame["writer"];
    const { dictionary, categories } = assets;
    this.inBook = new Uint8Array(dictionary.size);
    this.everFound = new Uint8Array(dictionary.size);
    const { counts } = dictionary as unknown as { counts: number[] };
    const idOf = (text: string) => {
      const codes = [...withoutAccents(text)].map(codeOf);
      const before = counts.slice(MIN_LENGTH, codes.length).reduce((a, b) => a + b, 0);
      return before + dictionary.find(codes, 0, codes.length);
    };
    categories.forEach(({ words }, i) => {
      for (const id of words.map(idOf)) this.membership.set(id, [...(this.membership.get(id) ?? []), i]);
    });
    this.missing = [...categories.map((c) => c.words.length), LONG_WORD.goal];
  }

  get lettersPerSecond(): number {
    return (1 + this.levels.mono + this.boost) * LETTERS_PER_SECOND * (1 + 0.25 * this.levels.cafe);
  }

  get multiplier(): number {
    const complete = this.missing.filter((n) => n <= 0).length;
    const spaceBar = this.levels.escritura >= 2 ? SPACE_BAR_BONUS : 1;
    return (1 + 0.1 * this.levels.tinta) * (1 + CATEGORY_BONUS * complete) * (1 + FAME_BONUS * this.fame) * spaceBar;
  }

  away(seconds: number, random: () => number, sample = AWAY_SAMPLE): void {
    const letters = Math.floor(this.lettersPerSecond * seconds);
    const written = Math.min(letters, sample);
    this.write(written, random);
    this.ink += (letters - written) * this.assets.rates[this.levels.escritura]! * this.multiplier;
  }

  /** Cobra segundos de producción media, sin contar plátanos. */
  reward(seconds: number): void {
    const letters = (1 + this.levels.mono) * LETTERS_PER_SECOND * (1 + 0.25 * this.levels.cafe) * seconds;
    this.ink += letters * this.assets.rates[this.levels.escritura]! * this.multiplier;
  }

  nextCost(id: UpgradeId): number | null {
    return cost(id, this.levels[id]);
  }

  buy(id: UpgradeId): boolean {
    const price = this.nextCost(id);
    if (price === null || this.ink < price) return false;
    this.ink -= price;
    this.levels[id]++;
    return true;
  }

  publish(): number {
    const fame = fameFor(this.words, this.longest);
    if (!fame) return 0;
    this.fame += fame;
    this.ink = this.words = this.longest = 0;
    this.inBook.fill(0);
    for (const id of UPGRADE_IDS) this.levels[id] = 0;
    return fame;
  }

  private write(letters: number, random: () => number): void {
    const { next, word, lengths } = this.table;
    const { writer, two, three, inBook, everFound } = this;
    const { history } = writer;
    const rung = this.levels.escritura;
    const learned = rung >= RUNGS.length - 1;
    let multiplier = this.multiplier;
    let earned = 0;
    for (let n = 0; n < letters; n++) {
      let code: number;
      if (learned) {
        const pair = history[1]! * A + history[2]!;
        code = rung === RUNGS.length ? pick(three, (history[0]! * A * A + pair) * A, random()) : -1;
        if (code < 0) code = pick(two, pair * A, random());
        if (code < 0) code = writer.fromSyllable(random);
        history[0] = history[1]!;
        history[1] = history[2]!;
        history[2] = code;
      } else code = writer.next(rung, random);

      const end = ++this.position;
      if (code === SPACE) {
        this.node = 0;
        continue;
      }
      this.node = next[this.node * N + code]!;
      const id = word[this.node]!;
      if (id < 0) continue;
      const length = lengths[id]!;
      const already = this.claim(end - length, end);
      if (already < 0) continue;

      let value = prize(length);
      if (!inBook[id]) {
        inBook[id] = 1;
        value *= FIRST_TIME_BONUS;
        this.words++;
        this.longest = Math.max(this.longest, length);
        if (!everFound[id]) {
          everFound[id] = 1;
          const groups = this.membership.get(id) ?? [];
          if (groups.length || length >= LONG_WORD.length) {
            for (const group of groups) this.missing[group]!--;
            if (length >= LONG_WORD.length) this.missing[this.missing.length - 1]!--;
            this.ink += earned * multiplier;
            earned = 0;
            multiplier = this.multiplier;
          }
        }
      }
      this.paid.push(end - length, end, Math.max(value, already));
      earned += Math.max(0, value - already);
    }
    this.ink += earned * multiplier;
  }

  /** Lo ya pagado dentro de [start, end), que se retira; -1 si algo pagado queda cortado. */
  private claim(start: number, end: number): number {
    const { paid } = this;
    let already = 0;
    for (let i = 0; i < paid.length; i += 3) {
      if (paid[i + 1]! <= start) continue;
      if (paid[i]! < start) return -1;
      already += paid[i + 2]!;
    }
    let kept = 0;
    for (let i = 0; i < paid.length; i += 3) {
      if (paid[i + 1]! > start || paid[i + 1]! <= end - MAX_LENGTH) continue;
      for (let k = 0; k < 3; k++) paid[kept + k] = paid[i + k]!;
      kept += 3;
    }
    paid.length = kept;
    return already;
  }
}
