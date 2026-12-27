import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Pen } from "./pen.ts";
import { Stickers, type Bounds } from "./stickers.ts";

let canvases = 0;
/** Trozo de la hoja del que sale cada pegado: hoja, izquierda, arriba, ancho y alto. */
let pasted: [page: object, x: number, y: number, w: number, h: number][] = [];
const nothing = () => {};
const pen = {
  scale: nothing, translate: nothing, save: nothing, restore: nothing, rotate: nothing, beginPath: nothing, rect: nothing, clip: nothing, clearRect: nothing,
  drawImage: (page: object, x: number, y: number, w: number, h: number) => pasted.push([page, x, y, w, h]),
} as unknown as Pen;
beforeEach(() => {
  canvases = 0;
  pasted = [];
  vi.stubGlobal("document", { createElement: () => (canvases++, { width: 0, height: 0, getContext: () => pen }) });
});
afterEach(() => vi.unstubAllGlobals());

const word = (i: number): Bounds => [-20, -5, 20 + ((i * 7) % 90), 12];

describe("pegatinas", () => {
  it("jugar una hora no acumula lienzos: el sitio de una palabra que se fue sirve para otra", () => {
    let now = 0;
    const stickers = new Stickers(() => now);
    let desks = 0;
    for (let i = 0; i < 3600; i++) {
      now += 1000;
      stickers.pin(pen, "mesa", [0, 0, 56, 32], () => desks++, 0, 0);
      stickers.float(pen, `palabra ${i}`, word(i), nothing, 0, 0);
    }
    expect(canvases).toBe(1);
    // Lo que sigue a la vista no se vuelve a pintar.
    expect(desks).toBe(1);
  });
  it("el papel de una frase larga cabe entero con cualquier escala de pantalla", () => {
    for (const px of [2, 2.5, 3, 4, 5, 6]) {
      const stickers = new Stickers(() => 0);
      stickers.resize(px);
      stickers.float(pen, "papel", [-160, -10, 320, 21], nothing, 0, 0);
      const [page, x, , w] = pasted.at(-1)!;
      expect(x + w).toBeLessThanOrEqual((page as HTMLCanvasElement).width);
    }
  });
  it("lo que se ve a la vez se pinta una vez y nadie pisa a nadie", () => {
    let now = 0;
    const stickers = new Stickers(() => now);
    stickers.resize(4);
    let paints = 0;
    for (let frame = 0; frame < 40; frame++) {
      now += 33;
      pasted = [];
      for (let i = 0; i < 300; i++) stickers.float(pen, `cosa ${i}`, i % 9 ? word(i) : [-44, -44, 88, 88], () => paints++, 0, 0);
    }
    expect(paints).toBe(300);
    const over = pasted.flatMap(([page, x, y, w, h], i) => pasted.slice(i + 1).filter(([p, l, t, r, b]) => p === page && x < l + r && l < x + w && y < t + b && t < y + h));
    expect(over).toEqual([]);
    for (const [, x, y, w, h] of pasted) expect(x >= 0 && y >= 0 && x + w <= 2048 && y + h <= 2048).toBe(true);
  });
});
