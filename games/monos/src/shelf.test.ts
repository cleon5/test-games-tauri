import { expect, it } from "vitest";
import { describeBook, PALETTE, rows, spines } from "./shelf.ts";
import type { Book } from "./sim.ts";

const book = (title: string, words = 60_000): Book => ({ title, words, longest: "constantemente", fame: 5, at: 0 });

/** Contraste WCAG entre dos colores #rrggbb. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

it("el color sale del título y varía entre títulos", () => {
  const [a, b] = spines([book("sol mono"), book("sol mono", 90_000)]);
  expect([a!.color, a!.ink]).toEqual([b!.color, b!.ink]);
  const colors = new Set(spines(["uno", "dos", "tres", "cuatro", "cinco", "seis"].map((t) => book(t))).map((s) => s.color));
  expect(colors.size).toBeGreaterThan(1);
});

it("el alto sale de las palabras, con tope", () => {
  const heights = [0, 60_000, 80_000, 100_000, 150_000].map((words) => spines([book("sol", words)])[0]!.height);
  expect(heights).toEqual([96, 96, 118, 140, 140]);
});

it("todos los lomos se leen", () => {
  for (const { color, ink } of PALETTE) expect(contrast(color, ink)).toBeGreaterThanOrEqual(4.5);
});

it("sin libros no hay lomos, y los que no caben pasan a otra balda", () => {
  expect(spines([])).toEqual([]);
  expect(rows([], 3)).toEqual([]);
  expect(rows([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
});

it("la ficha de un libro cuenta lo suyo", () => {
  const text = describeBook(book("sol mono"));
  for (const part of ["«sol mono»", "60 K palabras", "constantemente", "+5 de fama"]) expect(text).toContain(part);
});
