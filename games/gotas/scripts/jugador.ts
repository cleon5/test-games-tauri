import { holdLimit, radius } from "../src/balance.ts";
import { MOUTHS } from "../src/pots.ts";
import { STEP_SECONDS, type Drop, type Game } from "../src/sim.ts";
import { zigzag } from "./zigzag.ts";

/** Qué hace: «nada» o una mezcla de «camino», «golpe» y «dedo». */
export type Style = string;

const FINGER_SPEED = 300;
const GESTURE_SECONDS = 5;
const PAUSE_SECONDS = 2;

export const drawPaths = (game: Game): void => zigzag(1 + game.levels.canal).forEach((points) => game.addChannel(points));

/** Un jugador de mano firme: engorda una gota y la lleva a la planta, o al cacharro más cercano. */
export function createPlayer(game: Game, style: Style) {
  const does = (what: string) => style.includes(what);
  let clock = 0;
  let pause = 0;
  let drawn = -1;
  return function act(): void {
    if (does("camino") && drawn !== game.levels.canal) {
      drawPaths(game);
      drawn = game.levels.canal;
    }
    if (does("golpe") && game.knockLeft === 0) game.knock();
    if (!does("dedo")) return;
    const still = game.drops.filter((d) => !d.falling && d !== game.held);
    const { held } = game;
    if (!held) {
      if ((pause -= STEP_SECONDS) > 0 || !still.length) return;
      game.grab(still.reduce((a, b) => (b.units > a.units ? b : a)));
      clock = 0;
      return;
    }
    clock += STEP_SECONDS;
    const reach = FINGER_SPEED * game.scale * STEP_SECONDS;
    const go = (x: number, y: number): boolean => {
      const far = Math.hypot(x - held.x, y - held.y) || 1;
      const part = Math.min(1, reach / far);
      return game.drag(held.x + (x - held.x) * part, held.y + (y - held.y) * part);
    };
    const worth = (d: Drop) => Math.hypot(d.x - held.x, d.y - held.y) / radius(d.units) ** 1.5;
    if (held.units < holdLimit(game.levels.guante) * 0.8 && clock < GESTURE_SECONDS && still.length) {
      const next = still.reduce((a, b) => (worth(b) < worth(a) ? b : a));
      if (!go(next.x, next.y)) pause = PAUSE_SECONDS;
      return;
    }
    const plant = game.pots.findIndex((pot) => pot.kind === "maceta");
    const middles = MOUTHS.map(({ middle }) => middle * game.scale);
    const goal = plant >= 0 ? middles[plant]! : middles.reduce((a, b) => (Math.abs(b - held.x) < Math.abs(a - held.x) ? b : a));
    if (Math.abs(goal - held.x) > 8) {
      if (!go(goal, held.y)) pause = PAUSE_SECONDS;
      return;
    }
    game.release();
    pause = PAUSE_SECONDS;
  };
}
