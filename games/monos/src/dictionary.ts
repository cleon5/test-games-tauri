import { ALPHABET, codeOf } from "./letters.ts";

export const MIN_LENGTH = 3;
export const MAX_LENGTH = 15;
const HEADER = (MAX_LENGTH - MIN_LENGTH + 1) * 4;

const ACUTE: Record<string, string> = { á: "a", é: "e", í: "i", ó: "o", ú: "u" };
const ACCENTED: Record<string, string> = { a: "á", e: "é", i: "í", o: "ó", u: "ú" };

interface Parsed {
  plain: string;
  /** Posición (desde 1) de la tilde en los 4 bits bajos y de la diéresis en los altos. */
  marks: number;
}

function parse(word: string): Parsed | null {
  const letters = [...word.normalize("NFC").toLowerCase()];
  if (letters.length < MIN_LENGTH || letters.length > MAX_LENGTH) return null;
  let plain = "";
  let acute = 0;
  let dieresis = 0;
  for (const [i, letter] of letters.entries()) {
    const base = ACUTE[letter] ?? (letter === "ü" ? "u" : letter);
    if (codeOf(base) < 0) return null;
    if (letter in ACUTE) {
      if (acute) return null;
      acute = i + 1;
    } else if (letter === "ü") dieresis = i + 1;
    plain += base;
  }
  return { plain, marks: acute | (dieresis << 4) };
}

export const withoutAccents = (text: string): string =>
  text.normalize("NFC").toLowerCase().replace(/[áéíóúü]/g, (l) => ACUTE[l] ?? "u");

/** `blocked` admite palabras exactas y prefijos terminados en `*`. `allowed` gana a `blocked`. */
export function encodeDictionary(
  words: Iterable<string>,
  blocked: string[],
  allowed: string[] = [],
): Uint8Array<ArrayBuffer> {
  const always = new Set(allowed.map(withoutAccents));
  const exact = new Set(blocked.filter((b) => !b.endsWith("*")).map(withoutAccents));
  const prefixes = blocked.filter((b) => b.endsWith("*")).map((b) => withoutAccents(b.slice(0, -1)));

  const groups = Array.from({ length: MAX_LENGTH - MIN_LENGTH + 1 }, () => new Map<string, number>());
  for (const word of words) {
    const parsed = parse(word);
    if (!parsed) continue;
    const isBlocked = exact.has(parsed.plain) || prefixes.some((p) => parsed.plain.startsWith(p));
    if (isBlocked && !always.has(parsed.plain)) continue;
    const group = groups[parsed.plain.length - MIN_LENGTH]!;
    // Si coinciden sin acentos, se muestra la forma sin tilde.
    if (!group.has(parsed.plain) || parsed.marks === 0) group.set(parsed.plain, parsed.marks);
  }

  const size = groups.reduce((sum, g, i) => sum + g.size * (i + MIN_LENGTH + 1), HEADER);
  const bytes = new Uint8Array(size);
  const header = new DataView(bytes.buffer);
  let at = HEADER;
  for (const [i, group] of groups.entries()) {
    header.setUint32(i * 4, group.size, true);
    const records = [...group].map(([plain, marks]) => [...[...plain].map(codeOf), marks]);
    records.sort((a, b) => {
      for (let k = 0; k < i + MIN_LENGTH; k++) if (a[k] !== b[k]) return a[k]! - b[k]!;
      return 0;
    });
    for (const record of records) {
      bytes.set(record, at);
      at += record.length;
    }
  }
  return bytes;
}

const N = ALPHABET.length;
const TRIOS = N ** 3;
const trio = (codes: ArrayLike<number>, at: number) => (codes[at]! * N + codes[at + 1]!) * N + codes[at + 2]!;

/** Busca directamente en los bytes: 600 000 palabras sin crear ni un string. */
export class Dictionary {
  readonly size: number;
  private readonly bytes: Uint8Array;
  private readonly counts: number[] = [];
  private readonly offsets: number[] = [];
  /** Por longitud, dónde empieza cada trío inicial de letras: deja la búsqueda en unos pocos pasos. */
  private readonly starts: Uint32Array[] = [];

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    if (bytes.length < HEADER) throw new Error("Diccionario incompleto");
    const header = new DataView(bytes.buffer, bytes.byteOffset);
    let at = HEADER;
    for (let length = MIN_LENGTH; length <= MAX_LENGTH; length++) {
      const count = header.getUint32((length - MIN_LENGTH) * 4, true);
      this.counts[length] = count;
      this.offsets[length] = at;
      at += count * (length + 1);
    }
    if (at !== bytes.length) throw new Error("Diccionario incompleto");
    this.size = this.counts.reduce((a, b) => a + b, 0);

    for (let length = MIN_LENGTH; length <= MAX_LENGTH; length++) {
      const starts = new Uint32Array(TRIOS + 1);
      for (let i = 0; i < this.counts[length]!; i++) {
        const key = trio(bytes, this.offsets[length]! + i * (length + 1));
        if (key >= TRIOS) throw new Error("Diccionario dañado");
        starts[key + 1]!++;
      }
      for (let key = 0; key < TRIOS; key++) starts[key + 1]! += starts[key]!;
      this.starts[length] = starts;
    }
  }

  /** Índice de la palabra codes[start .. start + length), o -1. */
  find(codes: ArrayLike<number>, start: number, length: number): number {
    if (codes[start]! >= N || codes[start + 1]! >= N || codes[start + 2]! >= N) return -1;
    const offset = this.offsets[length]!;
    const key = trio(codes, start);
    let low = this.starts[length]![key]!;
    let high = this.starts[length]![key + 1]! - 1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      const at = offset + middle * (length + 1);
      let diff = 0;
      for (let i = 0; i < length && diff === 0; i++) diff = this.bytes[at + i]! - codes[start + i]!;
      if (diff === 0) return middle;
      if (diff < 0) low = middle + 1;
      else high = middle - 1;
    }
    return -1;
  }

  plain(length: number, index: number): string {
    const at = this.offsets[length]! + index * (length + 1);
    let word = "";
    for (let i = 0; i < length; i++) word += ALPHABET[this.bytes[at + i]!];
    return word;
  }

  /** La palabra con su tilde y su diéresis. */
  display(length: number, index: number): string {
    const marks = this.bytes[this.offsets[length]! + index * (length + 1) + length]!;
    const letters = [...this.plain(length, index)];
    const acute = (marks & 15) - 1;
    const dieresis = (marks >> 4) - 1;
    if (acute >= 0) letters[acute] = ACCENTED[letters[acute]!]!;
    if (dieresis >= 0) letters[dieresis] = "ü";
    return letters.join("");
  }
}
