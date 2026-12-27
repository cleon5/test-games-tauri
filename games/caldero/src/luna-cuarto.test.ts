import { describe, expect, it } from "vitest";
import { cook } from "../scripts/cocinar.ts";
import { BROTHS, BROTH_IDS } from "./broths.ts";
import { RECIPES } from "./recipes.ts";

// Un archivo por luna: así se preparan a la vez.
describe("el cuarto creciente", { timeout: 30_000 }, () => {
  it.each(RECIPES.filter((r) => r.moon === 3).map((r) => [r.id, r] as const))("%s sale a mano con dos estrellas en agua, leche y ortigas", (_, recipe) => {
    for (const broth of BROTH_IDS.filter((id) => id !== "tormenta")) {
      const runs = [1, 2].map((seed) => cook(recipe, seed, 10, broth === "leche" ? 200 : 140, BROTHS[broth].body));
      for (const { best } of runs) expect(best, broth).toBeGreaterThanOrEqual(2);
    }
  });
});
