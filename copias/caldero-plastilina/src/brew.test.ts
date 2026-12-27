import { describe, expect, it } from "vitest";
import { Brew, MEASURE, N, SIZE, type Ink } from "./brew.ts";
import { seededRandom } from "./random.ts";

const mid = (N - 1) / 2;
const brewOf = (seed = 1) => new Brew(seededRandom(seed));
/** Medidas de cada tinta, repartidas alrededor del centro. */
function fill(brew: Brew, [red, yellow, blue]: readonly [number, number, number]): Brew {
  ([[1, red], [2, yellow], [3, blue]] as const).forEach(([ink, measures], at) => {
    for (let i = 0; i < measures; i++) {
      const angle = (at / 3) * 2 * Math.PI + i * 0.3;
      brew.pour(mid + 14 * Math.cos(angle), mid + 14 * Math.sin(angle), ink, MEASURE);
    }
  });
  return brew;
}
const counts = (brew: Brew) => {
  const out = new Array<number>(8).fill(0);
  for (const hue of brew.cells) out[hue]!++;
  return out;
};
/** Remueve en círculos, como una mano tranquila. */
function stirFor(brew: Brew, seconds: number): void {
  let [x, y] = [mid, mid];
  for (let i = 1; i <= seconds * 10; i++) {
    const angle = i * 0.28;
    const far = N * (0.18 + 0.16 * Math.sin(i * 0.09));
    const [tx, ty] = [mid + far * Math.cos(angle), mid + far * Math.sin(angle)];
    brew.stir(tx, ty, tx - x, ty - y);
    [x, y] = [tx, ty];
    if (i % 2 === 0) brew.tick();
  }
}

describe("el líquido", () => {
  it("una medida es un octavo del caldero y ninguna celda se sale", () => {
    const brew = brewOf();
    expect(MEASURE).toBe(Math.round(SIZE / 8));
    expect(brew.pour(0, 0, 1, MEASURE)).toBe(MEASURE);
    fill(brew, [2, 2, 2]);
    stirFor(brew, 10);
    expect(brew.cells.every((hue, i) => !hue || Math.hypot((i % N) - mid, Math.floor(i / N) - mid) <= N / 2 - 1.5)).toBe(true);
  });
  it("en un caldero lleno no entra nada, y nada cambia", () => {
    const brew = fill(brewOf(), [4, 4, 1]);
    expect(brew.filled).toBe(1);
    const before = brew.toSave();
    expect(brew.pour(mid, mid, 3, MEASURE)).toBe(0);
    expect(brew.toSave()).toBe(before);
  });
  it("remover no gana ni pierde una sola celda", () => {
    const brew = fill(brewOf(3), [2, 3, 1]);
    const before = counts(brew);
    for (let i = 0; i < 200; i++) brew.stir(mid + 18 * Math.cos(i), mid + 18 * Math.sin(i), 3 * Math.sin(i), 3 * Math.cos(i));
    expect(counts(brew)).toEqual(before);
  });
  it("cada reacción gasta una de cada tinta y deja dos de la mezcla", () => {
    const brew = fill(brewOf(5), [3, 3, 0]);
    const before = counts(brew);
    stirFor(brew, 20);
    const after = counts(brew);
    expect(after[4]).toBeGreaterThan(500);
    expect(before[1]! - after[1]!).toBe(after[4]! / 2);
    expect(before[2]! - after[2]!).toBe(after[4]! / 2);
    expect(after[0]).toBe(before[0]);
  });
  it("las proporciones que echas mandan: una parte de roja y tres de amarilla dan mitad naranja", () => {
    const brew = fill(brewOf(7), [2, 6, 0]);
    stirFor(brew, 90);
    const [red, yellow, , orange] = brew.shares();
    expect(red).toBeLessThan(0.05);
    expect(yellow).toBeCloseTo(0.5, 1);
    expect(orange).toBeCloseTo(0.5, 1);
  });
  it("los opuestos solo dan luz con la luna llena", () => {
    for (const light of [false, true]) {
      const brew = brewOf(9);
      brew.light = light;
      for (let i = 0; i < N * N; i++) if (brew.isInside(i)) brew.cells[i] = i % N < N / 2 ? 4 : 3;
      stirFor(brew, 15);
      expect(brew.shares()[6]! > 0.1, `luz ${light}`).toBe(light);
    }
  });
  it("quieto casi no reacciona; removiendo, sí", () => {
    const [still, stirred] = [fill(brewOf(11), [2, 2, 0]), fill(brewOf(11), [2, 2, 0])];
    for (let i = 0; i < 100; i++) still.tick();
    stirFor(stirred, 20);
    expect(still.shares()[3]).toBeLessThan(0.25);
    expect(stirred.shares()[3]).toBeGreaterThan(still.shares()[3]! + 0.15);
  });
  it("se guarda y se abre igual, y no acepta otra cosa", () => {
    const brew = fill(brewOf(13), [1, 2, 1]);
    const other = brewOf();
    other.load(brew.toSave());
    expect([...other.cells]).toEqual([...brew.cells]);
    expect(() => other.load("123")).toThrow();
    expect(() => other.load("9".repeat(SIZE))).toThrow();
    const inks: Ink[] = [1, 2, 3];
    expect(inks.every((ink) => brew.shares()[ink - 1]! > 0)).toBe(true);
    brew.empty();
    expect(brew.shares()).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});
