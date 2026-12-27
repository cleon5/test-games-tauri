import type { Cloth, Kind, Row } from "./cloth.ts";

/** Solo para pruebas: «45f10c» son 45 filas frías y 10 cálidas. */
export const mix = (text: string): Row[] =>
  [...text.matchAll(/(\d+)([fcao])/g)].flatMap(([, n, kind]) => Array.from({ length: Number(n) }, () => ({ secs: kind === "f" ? 0 : 40, kind: kind as Kind, tone: 5 })));

export const clothWith = (change: Partial<Cloth>): Cloth => ({
  id: 2, rows: [], spans: [[0, 1000]], threads: [[0, "perdiz", "grana"]], orders: [], trim: 0, sold: null, warps: 48, details: {}, dyed: null, ...change,
});
export const clothOf = (rows: Row[], change: Partial<Cloth> = {}): Cloth => clothWith({ rows, ...change });
