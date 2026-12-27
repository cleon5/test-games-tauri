import { BATH, IDLE, VALUE, type Warps } from "./balance.ts";
import type { DyeId, RareId } from "./dyes.ts";
import type { OrderId } from "./orders.ts";
import { clamp } from "./random.ts";
import type { DraftId } from "./weave.ts";

/** Hilo frío, cálido, ámbar u oro. */
export type Kind = "f" | "c" | "a" | "o";
export interface Row {
  /** Segundos de uso de ese minuto. */
  secs: number;
  kind: Kind;
  /** De claro a hondo: 0 a 15. */
  tone: number;
}
export interface Piece {
  order: OrderId;
  at: number;
  pay: number;
}
export interface Cloth {
  /** También es la semilla del dibujo y del oro. */
  id: number;
  rows: Row[];
  /** Cada tramo seguido: fila donde empieza y minuto desde 1970. */
  spans: [row: number, minute: number][];
  threads: [row: number, draft: DraftId, dye: DyeId][];
  orders: OrderId[];
  /** El dibujo o los hilos que pide además cada pedido, si pide alguno. */
  details: Partial<Record<OrderId, DraftId | DyeId>>;
  /** Hilos de urdimbre: los del telar en que se tejió. */
  warps: Warps;
  /** Desde qué fila se tiñó una hora, y de qué. */
  dyed: { row: number; rare: RareId } | null;
  /** Filas que se llevó la muestra del primer día. */
  trim: number;
  sold: { minute: number; pieces: Piece[]; scraps: number } | null;
}
export interface Counts {
  f: number;
  c: number;
  a: number;
  o: number;
  value: number;
}
export interface Scale {
  low: number;
  high: number;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const KINDS: readonly Kind[] = ["f", "c", "a", "o"];

/** Dos letras por fila: los segundos, y el hilo con su tono. */
export const packRows = (rows: Row[]): string => rows.map((r) => LETTERS[r.secs]! + LETTERS[KINDS.indexOf(r.kind) * 16 + r.tone]!).join("");

export function unpackRows(text: string): Row[] {
  if (text.length % 2) throw new Error("A la tela le falta media fila");
  return Array.from({ length: text.length / 2 }, (_, j) => {
    const secs = LETTERS.indexOf(text[j * 2]!);
    const thread = LETTERS.indexOf(text[j * 2 + 1]!);
    if (secs < 0 || secs > 60 || thread < 0) throw new Error(`La fila ${j} de la tela no se entiende`);
    return { secs, kind: KINDS[thread >> 4]!, tone: thread & 15 };
  });
}

/** El último cambio en vigor en esa fila. */
const inForce = <T extends [row: number, ...rest: unknown[]]>(list: T[], row: number): T => list.filter(([from]) => from <= row).at(-1) ?? list[0]!;

/** Minuto desde 1970 en que se tejió. */
export function minuteAt(cloth: Cloth, row: number): number {
  const [from, minute] = inForce(cloth.spans, row);
  return minute + row - from;
}

export function threadAt(cloth: Cloth, row: number): { draft: DraftId; dye: DyeId } {
  const [, draft, dye] = inForce(cloth.threads, row);
  return { draft, dye };
}

export const isDyed = ({ dyed }: Cloth, row: number): boolean => dyed !== null && row >= dyed.row && row < dyed.row + BATH.rows;
/** Lo que vale una fila en un telar de 48 hilos. */
export const rowValue = (cloth: Cloth, row: number): number => VALUE[cloth.rows[row]!.kind] * (isDyed(cloth, row) ? BATH.times : 1);

/** Sumas acumuladas, para saber al instante qué hay en cualquier tramo. */
export type Prefix = Counts[];
export function prefix(cloth: Cloth): Prefix {
  const sums: Prefix = [{ f: 0, c: 0, a: 0, o: 0, value: 0 }];
  cloth.rows.forEach(({ kind }, row) => {
    const last = sums.at(-1)!;
    sums.push({ ...last, [kind]: last[kind] + 1, value: last.value + rowValue(cloth, row) });
  });
  return sums;
}
export function count(sums: Prefix, at: number, width: number): Counts {
  const [a, b] = [sums[at]!, sums[at + width]!];
  return { f: b.f - a.f, c: b.c - a.c, a: b.a - a.a, o: b.o - a.o, value: b.value - a.value };
}

const FIXED: Scale = { low: IDLE, high: 60 };
const NARROWEST = 8;
/** Qué es poco y mucho uso para esta persona, según sus diez últimas telas terminadas. */
export function toneScale(cloths: Cloth[]): Scale {
  if (cloths.length < 2) return { ...FIXED };
  const secs = cloths.slice(-10).flatMap((c) => c.rows.filter((r) => r.kind === "c" || r.kind === "a").map((r) => r.secs)).sort((a, b) => a - b);
  if (!secs.length) return { ...FIXED };
  const at = (p: number) => secs[Math.floor((secs.length - 1) * p)]!;
  const [low, high] = [at(0.1), at(0.9)];
  if (high - low >= NARROWEST) return { low, high };
  const top = Math.min(60, Math.ceil((low + high) / 2) + NARROWEST / 2);
  return { low: top - NARROWEST, high: top };
}

/** `off` son los minutos que lleva la pausa. */
export function toneOf(row: Pick<Row, "secs" | "kind">, off: number, scale: Scale): number {
  const depth = row.kind === "f" ? off / 32 : (row.secs - scale.low) / (scale.high - scale.low);
  return Math.round(clamp(depth, 0, 1) * 15);
}
