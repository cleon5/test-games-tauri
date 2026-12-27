import { Brew, MEASURE, MIDDLE, N, WATER, type Body, type Ink } from "../src/brew.ts";
import { seededRandom } from "../src/random.ts";
import { FULL_MOON, isStill, judge, match, type Batch, type Recipe } from "../src/recipes.ts";

/** Tinta sin mezclar que se admite antes de echar la segunda tanda, y lo más que se espera. */
const LEFT = 0.15;
const PATIENCE_S = 60;

/** Prepara una receta. Remueve `stir` de cada 10 s y devuelve a los cuántos segundos vale, o −1. */
export function cook(recipe: Recipe, seed: number, stir: number, limit: number, body: Body = WATER) {
  const brew = new Brew(seededRandom(seed * 31 + 7));
  brew.body = body;
  brew.light = recipe.moon === FULL_MOON;
  const random = seededRandom(seed);
  const still = isStill(recipe);
  const pour = (batch: Batch) =>
    batch.flatMap((measures, at) => Array<number>(measures).fill(at + 1)).forEach((ink) => {
      // Las vetas se echan cada una por su lado.
      const angle = still ? (ink / 3) * 2 * Math.PI + random() : random() * 7;
      const far = still ? 17 : 11;
      brew.pour(MIDDLE + far * Math.cos(angle), MIDDLE + far * Math.sin(angle), ink as Ink, MEASURE);
    });
  const batches = [...recipe.steps];
  pour(batches.shift()!);
  let [x, y, best, close, until, since] = [MIDDLE, MIDDLE, 0, 0, 0, 0];
  let [first, second] = [-1, -1];
  let at: readonly number[] = [];
  for (let i = 1; i <= limit * 10; i++) {
    if (!still && (i / 10) % 10 < stir) {
      const far = N * (0.18 + 0.16 * Math.sin(i * 0.09));
      const [tx, ty] = [MIDDLE + far * Math.cos(i * 0.28), MIDDLE + far * Math.sin(i * 0.28)];
      brew.stir(tx, ty, tx - x, ty - y);
      [x, y] = [tx, ty];
    }
    if (i % 2) continue;
    brew.tick();
    since += 0.2;
    const shares = brew.shares();
    if (batches.length) {
      if (shares[0]! + shares[1]! + shares[2]! < LEFT || since > PATIENCE_S) {
        pour(batches.shift()!);
        second = i / 10;
      }
      continue;
    }
    const near = match(shares, recipe);
    if (near > close) [close, at] = [near, shares];
    const result = judge(shares, recipe.moon);
    if (result?.recipe !== recipe) continue;
    best = Math.max(best, result.stars);
    if (first < 0) first = i / 10;
    until = i / 10;
    if (best === 3) break;
  }
  return { first, best, second, until, close, at };
}
