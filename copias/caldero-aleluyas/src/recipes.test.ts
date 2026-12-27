import { describe, expect, it } from "vitest";
import { ENOUGH, judge, match, RECIPES, totalOf } from "./recipes.ts";

describe("las recetas", () => {
  it("son veinticuatro, cada una con su nombre, su efecto y sus versos", () => {
    expect([1, 2, 3, 4, 5].map((moon) => RECIPES.filter((r) => r.moon === moon).length)).toEqual([6, 6, 4, 4, 4]);
    for (const key of ["id", "name", "effect"] as const) expect(new Set(RECIPES.map((r) => r[key])).size).toBe(24);
    expect(new Set(RECIPES.flatMap((r) => r.verse)).size).toBe(48);
    // Cada bruja bebe lo suyo: ninguna se queda mirando.
    for (const who of ["retama", "centella", "bruma"]) expect(RECIPES.filter((r) => r.who === who)).toHaveLength(8);
  });
  it("piden proporciones que suman uno y tinta suficiente, sin pasarse del caldero", () => {
    for (const recipe of RECIPES) {
      const { id, shares } = recipe;
      expect(shares.reduce((a, b) => a + b), id).toBeCloseTo(1, 6);
      const measures = totalOf(recipe).reduce((a, b) => a + b);
      expect(measures / 8, id).toBeGreaterThanOrEqual(ENOUGH);
      expect(measures, id).toBeLessThanOrEqual(8);
    }
  });
  it("ninguna se confunde con otra", () => {
    for (const a of RECIPES) for (const b of RECIPES) if (a !== b) expect(match(a.shares, b), `${a.id} y ${b.id}`).toBeLessThan(0.75);
  });
  it("solo salen las de la luna que hay, y el caldo solo no es nada", () => {
    const half = RECIPES.find((r) => r.moon === 2)!;
    expect(judge(half.shares, 2)).toEqual({ recipe: half, stars: 3 });
    expect(judge(half.shares, 1)).toBeNull();
    expect(judge([0, 0, 0, 0, 0, 0, 0], 2)).toBeNull();
  });
});
