import { describe, expect, it } from "vitest";
import { createPlayer } from "../scripts/jugador.ts";
import { seededRandom } from "./random.ts";
import { Game } from "./sim.ts";

/** Agua por minuto con una forma de jugar, sin eventos. */
const rate = (setup: (game: Game) => void, style: string, games: number, minutes = 8) => {
  let sum = 0;
  for (let seed = 1; seed <= games; seed++) {
    const game = new Game(seededRandom(seed * 7919));
    setup(game);
    const act = createPlayer(game, style);
    let before = game.total;
    for (let i = -600; i < minutes * 600; i++) {
      if (i === 0) before = game.total;
      act();
      game.step(false);
    }
    sum += game.total.sub(before).toNumber() / minutes / games;
  }
  return sum;
};

describe("jugar rinde más que mirar", () => {
  it.each([
    ["al inicio", {}],
    ["a mitad", { condensacion: 60, viento: 5, canal: 2, cristal: 2, guante: 1 }],
  ])("%s", (_, levels) => {
    const setup = (game: Game) => void Object.assign(game.levels, levels);
    const none = rate(setup, "nada", 12);
    // Lo que da un camino depende mucho de la partida: hacen falta varias.
    const paths = rate(setup, "camino", 12);
    const [knocks, finger] = [rate(setup, "golpe", 4), rate(setup, "dedo", 4)];
    expect(paths / none).toBeGreaterThan(1.03);
    expect(knocks / none).toBeGreaterThan(1.1);
    expect(finger / none).toBeGreaterThan(1.3);
  }, 60_000);
});
