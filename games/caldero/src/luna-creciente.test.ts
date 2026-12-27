import { describe, expect, it } from "vitest";
import { cook } from "../scripts/cocinar.ts";
import { RECIPES } from "./recipes.ts";

// Un archivo por luna: así se preparan a la vez.
describe("la luna creciente", { timeout: 30_000 }, () => {
  it.each(RECIPES.filter((r) => r.moon === 2).map((r) => [r.id, r] as const))("%s sale con sus medidas: a mano con tres estrellas, y sola", (_, recipe) => {
    for (const seed of [1, 2, 3]) {
      const hand = cook(recipe, seed, 10, 90);
      expect(hand.best, `a mano, semilla ${seed}`).toBe(3);
      expect(hand.first).toBeLessThan(45);
    }
    const alone = cook(recipe, 4, 5, 240);
    expect(alone.first).toBeGreaterThan(0);
    expect(alone.best).toBeGreaterThanOrEqual(2);
  });
});
