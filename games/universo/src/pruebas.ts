// Ayudas de las pruebas.
import { type Currency, HIGH } from "./balance.ts";
import { seededRandom } from "./random.ts";
import { type Events, Game, type Star } from "./sim.ts";

export const CURRENCIES: Currency[] = ["mass", "energy", "elements"];
/** Caja sin polvo inicial ni entrada de polvo. */
export const empty = (seed = 1) => {
  const game = new Game(seededRandom(seed));
  game.dust.count = 0;
  game.levels.polvo = -4;
  return game;
};
export const cloud = (game: Game, grains: number, x: number, y: number, spread = 1, hot = 0) => {
  const random = seededRandom(grains);
  for (let i = 0; i < grains; i++) game.dust.add(x + (random() - 0.5) * spread, y + (random() - 0.5) * spread, 0, 0, hot);
};
export const star = (x: number, y: number, mass: number, more: Partial<Star> = {}): Star => ({ x, y, mass, spent: 0, ...more });
export const matter = (game: Game) => game.dust.count + game.stars.reduce((sum, s) => sum + s.mass, 0);
export const run = (game: Game, seconds: number, each?: () => void): Events => {
  const all: Events = { born: [], died: [], burst: [], merged: [], prizes: [], elements: 0, moved: 0 };
  for (let i = 0; i < Math.round(seconds * 10); i++) {
    each?.();
    const now = game.step();
    for (const key of ["born", "died", "burst", "merged", "prizes"] as const) (all[key] as unknown[]).push(...now[key]);
    all.elements += now.elements;
  }
  return all;
};
/** Estrella a punto de morir. */
export const dying = (mass: number, x = 50): Star => star(x, 34, mass, { spent: 0.99999 });
export const rich = (seed = 1) => {
  const game = empty(seed);
  for (const purse of CURRENCIES) game[purse] = game[purse].add(1e9);
  game.born = 1;
  game.supernovas = 1;
  game.planetsOpen = true;
  return game;
};
export const inside = (game: Game) => {
  for (let i = 0; i < game.dust.count; i++) {
    const [x, y] = [game.dust.x[i]!, game.dust.y[i]!];
    if (!(x >= 0 && x <= game.width && y >= 0 && y <= HIGH)) throw new Error(`fuera: ${x}, ${y}`);
  }
  for (const s of game.stars) if (!(s.x >= 0 && s.x <= game.width)) throw new Error(`estrella fuera: ${s.x}`);
  if (game.hole && game.hole.x > game.width) throw new Error("agujero fuera");
};
