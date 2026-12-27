import type { Warps } from "./balance.ts";

export type DraftId = "perdiz" | "espiga" | "estrella" | "olas" | "ventanas" | "grecas" | "montes" | "pajaros";
export interface Draft {
  id: DraftId;
  name: string;
  /** Cómo lo llaman los pedidos. */
  short: string;
  price: number;
}
export const DRAFTS: readonly Draft[] = [
  { id: "perdiz", name: "Ojo de perdiz", short: "perdiz", price: 0 },
  { id: "espiga", name: "Espiga", short: "espiga", price: 0 },
  { id: "estrella", name: "Estrella", short: "estrella", price: 1200 },
  { id: "olas", name: "Olas", short: "olas", price: 3200 },
  { id: "ventanas", name: "Ventanas", short: "ventanas", price: 4000 },
  { id: "grecas", name: "Grecas", short: "grecas", price: 6500 },
  { id: "montes", name: "Montes", short: "montes", price: 7800 },
  { id: "pajaros", name: "Pájaros", short: "pájaros", price: 8800 },
];
/** Filas de un motivo: una hora. */
export const MOTIF = 60;

// Dibujos punto a punto: medio motivo, del centro hacia fuera, a dos hilos por punto.
const FRET = [
  "############...",
  "############...",
  "##........##..#",
  "##..####..##..#",
  "##..#..#..##..#",
  "##..#.....##..#",
  "##..########..#",
  "##............#",
  "###############",
  "...............",
  "#..#..#..#..#..",
  "...............",
];
const BIRD = [
  "###############",
  "#..#..#..#..#..",
  "...............",
  "#......##......",
  "##....####.....",
  "#....##.##.....",
  "##..#######....",
  "#.....#####....",
  "##....######...",
  "#.....########.",
  "##...##########",
  "#....####...###",
  "##...###.####.#",
  "#....####...###",
  "##....#########",
  "#......#######.",
  "##......#####..",
  "#........#.#...",
  "##.......#.#...",
  "#.......##.##..",
  "##.............",
  "...............",
  "..#..#..#..#..#",
  "###############",
];

/**
 * ¿Toca dibujo o fondo? `row` va de 0 a 59; `h` cambia de motivo en motivo. En un telar más ancho
 * el dibujo sigue centrado y crece por los bordes.
 */
export function figure(id: DraftId, warp: number, row: number, h: number, warps: Warps): boolean {
  const x = Math.abs(row - 29.5);
  const y = Math.abs(warp - (warps - 1) / 2);
  /** El hilo que sería en el telar de 48: negativo o de 48 en adelante, en lo añadido. */
  const w48 = warp - (warps - 48) / 2;
  switch (id) {
    case "perdiz": {
      const w = 5 + (h % 3);
      return x + y < 4 || Math.floor((x + y + (h % 2) * w) / w) % 2 === 0;
    }
    case "espiga": {
      const n = [12, 8, 16][h % 3]!;
      return Math.floor((x + Math.abs(((w48 + n * 2) % (n * 2)) - n + 0.5) + 60) / 5) % 2 === 0;
    }
    case "estrella": {
      const ax = x / 1.1;
      const star = Math.min(Math.max(ax, y), (ax + y) / Math.SQRT2);
      const r = 15 + (h % 3) + (warps - 48) / 4;
      if (star < r) return Math.abs(ax - y) > 1.1 && x > 0.6 && y > 0.6 && !(star > 5 && star < 6.4 + (h % 2));
      return Math.abs(x - 29) + Math.abs(y - (warps / 2 - 1)) < 9 || (h % 2 === 1 && star > r + 2.5 && star < r + 4.5);
    }
    case "olas": {
      const wave = w48 + (4 + (h % 3)) * Math.cos((x / 30) * Math.PI * (2 + (h % 2))) + 96;
      return Math.floor(wave / 6) % 2 === 0 || (wave % 12 > 8 && wave % 12 < 9.2 && row % 4 < 2);
    }
    case "ventanas": {
      const pane = Math.max(Math.abs(x - 15), Math.abs((y % 24) - 12) * 1.25);
      return Math.floor(pane / (2.6 + (h % 3) * 0.7)) % 2 === (y < 24 ? h % 2 : 1 - (h % 2));
    }
    case "grecas": {
      const line = Math.floor((w48 + 24) / 2) % 12;
      const at = Math.floor(x / 2);
      return FRET[h % 2 ? 11 - line : line]![at] === "#";
    }
    case "montes": {
      const range = Math.floor((w48 + 16) / 16);
      const level = Math.floor(((w48 + 16) % 16) / 3.2);
      const away = Math.abs(((x + (range % 2) * 10) % 20) - 10);
      const slope = level * 2 + 1.6;
      return away <= slope && !(level > 1 && level < 4 && away <= slope - 3.2) && !(h % 2 === 1 && level === 4 && Math.floor(away) % 3 === 1);
    }
    case "pajaros": {
      const line = Math.floor(w48 / 2);
      const at = Math.floor(x / 2);
      return line < 0 || line > 23 ? (at + line + 24) % 3 === 0 : BIRD[line]![h % 2 && line > 1 && line < 22 ? 14 - at : at] === "#";
    }
  }
}

/** ¿Pasa la trama por encima en este cruce? La trama flota en el dibujo, sobre fondo de tafetán. */
export function over(id: DraftId, warp: number, row: number, seed: number, warps: Warps): boolean {
  const r = row % MOTIF;
  if (r === 0 || r === MOTIF - 1) return (warp + r) % 2 === 0;
  const m = r < MOTIF / 2 ? r : MOTIF - 1 - r;
  const h = Math.floor(row / MOTIF) * 5 + seed;
  return figure(id, warp, r, h, warps) ? (warp * 3 + m) % 8 !== 0 : (warp + m) % 2 === 0;
}
