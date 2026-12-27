import { expect, test } from "vitest";
import { LOOMS } from "./balance.ts";
import { ORDERS } from "./orders.ts";
import { SHAPES, tallPath, widthOf } from "./pieces.ts";

test("una silueta se estira solo a lo alto, con curvas y arcos", () => {
  expect(tallPath("M44 20A16 16 0 1 1 76 20H12V100Q8 10 4 20Z", 1.5)).toBe("M44 30A16 24 0 1 1 76 30H12V150Q8 15 4 30Z");
  expect(tallPath("M1 2C1 2 3 4 5 6S7 8 9 10T1 2", 2)).toBe("M1 4C1 4 3 8 5 12S7 16 9 20T1 4");
  expect(tallPath("M37.5 -12V4", 1)).toBe("M37.5 -12V4");
});

test("cada pedido tiene su silueta, y no se sale de su molde", () => {
  for (const { id } of ORDERS) {
    const { outline, seams = "" } = SHAPES[id];
    // Los extremos de las curvas bastan: los puntos de control sí pueden salirse.
    for (const path of [outline, seams]) for (const [, command, list] of path.matchAll(/([MLHVQCSTA])([^A-Z]*)/g)) {
      const numbers = list!.trim().split(/[\s,]+/).map(Number);
      const [x, y] = command === "H" ? [numbers.at(-1)!, 0] : command === "V" ? [0, numbers.at(-1)!] : numbers.slice(-2) as [number, number];
      expect(x, `${id} ${path}`).toBeGreaterThanOrEqual(0);
      expect(x, `${id} ${path}`).toBeLessThanOrEqual(widthOf(id));
      expect(y, `${id} ${path}`).toBeGreaterThanOrEqual(0);
      expect(y, `${id} ${path}`).toBeLessThanOrEqual(LOOMS[0].warps * 3);
    }
  }
});
