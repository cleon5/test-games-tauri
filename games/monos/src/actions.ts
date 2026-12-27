import { formatNumber } from "@testgames/core";
import type Decimal from "break_infinity.js";
import { type UpgradeId } from "./balance.ts";
import { FLOOR, homeOf, PLACES, TOP, topAt, type View } from "./layout.ts";
import type { Play } from "./play.ts";
import { LINE_Y } from "./things.ts";
import type { BoardPhrase, Game } from "./sim.ts";
import type { Bubble, World } from "./world.ts";

const GOLD = ["#ffd166", "#fff0b0", "#d9a441"];
const PAPER = ["#f6edd6", "#bfe6b4", "#f3e6c4"];
const FEATHERS = ["#5cc46a", "#e2574c", "#ffd166", "#3f7fa8"];
const SPLASH: Record<UpgradeId, string[]> = {
  mono: GOLD, cafe: ["#6b3a22", "#e8dcc8"], tinta: ["#4258c4", "#2a3fa0"], escritura: ["#cfe3d2", "#ffffff"],
};
const PALE = "#f7c9bb";
/** Sobre la cosa que se compra, sin tapar su precio ni el contador. */
const OVER = TOP + 24;
/** Letras por palabra: con menos, la frase no hace gracia; con más, entusiasma. */
const FLAT = 5.5;
const GRAND = 7.5;

export type Actions = ReturnType<typeof createActions>;

/** Lo que hace el jugador: cobra según las reglas y lo celebra en la franja. */
export function createActions(
  { game, play, world, view, heard, changed, noRoom }: {
    game: Game; play: Play; world: World; view: View;
    /** Un mono acabó de leer la frase. */
    heard: () => void;
    changed: () => void;
    /** La frase no cupo en el tablón. */
    noRoom: (phrase: BoardPhrase) => void;
  },
) {
  const plus = (ink: Decimal) => `+${formatNumber(ink)}`;

  function catchBubble(bubble: Bubble, thrown: boolean): void {
    world.takeBubble(bubble);
    const at = { x: bubble.x - view.cam, y: bubble.y };
    const { ink, streak, fits, done, hung, swapped } = play.catchWord(bubble.text, thrown, at);
    if (hung !== null) world.shake = 1;
    if (swapped) world.burst(view.cam + view.width * 0.42, LINE_Y + 12, PAPER, 5);
    const gold = bubble.text.length >= 7;
    world.burst(bubble.x, bubble.y, gold ? GOLD : PAPER, gold ? 18 : 9);
    world.note(plus(ink), bubble.x, bubble.y - 6, gold ? GOLD[0] : "#ffffff", streak > 2);
    const { parrot } = world;
    if (parrot && done) {
      const x = parrot.x + view.cam;
      world.dismissParrot("¡Justo lo que quería!");
      world.burst(x, TOP - 14, FEATHERS, 34);
      world.note(`${plus(done)} y 2 plátanos`, x, TOP - 60, GOLD[0], true);
      world.hooray();
    } else if (parrot && fits) world.note("¡Esa!", parrot.x + view.cam, TOP - 68, "#9df0a8", true);
    changed();
  }

  function catchThief(thrown: boolean): void {
    const x = (world.thief?.x ?? 0) + view.cam;
    world.dropThief();
    const ink = play.catchThief(thrown);
    world.burst(x, TOP - 24, GOLD, 40);
    world.note(`${thrown ? "¡Monazo!" : "¡Pillado!"} ${plus(ink)}`, x, TOP - 44, GOLD[0], true);
    changed();
  }

  /** Clic en un mono sin moverlo: despierta, o saluda. */
  function poke(index: number): void {
    const monkey = world.monkeys[index];
    if (!monkey) return;
    monkey.hop = 0.5;
    if (!monkey.asleep) return;
    monkey.asleep = false;
    world.note(`¡Despierta! ${plus(play.wake())}`, monkey.x, TOP - 8, "#ffffff");
    changed();
  }

  /** Suelta el plátano que lleva en la mano; sin moverlo del racimo, va al mono más cercano. */
  function throwBanana(x: number, y: number, fling: { vx: number; vy: number } | null): void {
    if (!play.throwBanana()) return world.note("Sin plátanos", x, y + 24, PALE);
    if (fling) world.throwFruit(x, y, fling.vx, fling.vy);
    else world.tossFruit(x, y, view);
  }

  /** Toca la campanilla: con la frase completa, un mono la lee; si no, solo se menea el cordel. */
  function pull(): void {
    world.ring = 1;
    if (play.line.read()) world.startReading(view.cam + view.width * 0.42, view);
    else world.shake = 1;
  }

  /** La frase ya está leída y cobrada: los demás dicen lo que les parece. */
  function applaud(ink: Decimal, letters: number): void {
    const x = view.cam + view.width * 0.42;
    const mood = letters < FLAT ? "boo" : letters > GRAND ? "cheer" : "laugh";
    world.react(mood, view);
    if (mood === "cheer") world.burst(x, LINE_Y + 12, FEATHERS, 40);
    // Al lado de «Guardar en el libro», no encima.
    world.note(plus(ink), x + 52, LINE_Y + 50, GOLD[0], true);
    heard();
    changed();
  }

  /** Se lleva la frase leída al libro. */
  function keep(): void {
    const phrase = play.line.keep();
    if (!phrase) return;
    world.bump = 1;
    if (!game.keep(phrase)) noRoom(phrase);
    changed();
  }

  function unhang(gap: number): void {
    if (play.line.drop(gap)) world.shake = 0.7;
  }

  function buy(id: UpgradeId): boolean {
    const place = PLACES[id];
    const x = place.x + place.w / 2;
    if (!game.buy(id)) {
      const sold = game.nextCost(id) === null;
      world.note(sold ? "Ya lo saben todo" : "Falta tinta", x, OVER, PALE);
      return false;
    }
    if (id === "mono") {
      const home = homeOf(game.monkeys - 1);
      if (home > view.cam + view.width - 20) world.note("+1 mono", x, OVER, GOLD[0]);
    } else {
      world.burst(x, FLOOR - 34, SPLASH[id], 18);
      world.hooray();
    }
    changed();
    return true;
  }

  function clip(): void {
    const ink = game.phraseInk;
    const result = game.clip();
    if (!result) return;
    world.note(plus(ink), view.cam + 120, TOP - 24, GOLD[0], true);
    changed();
    if (!result.stored) noRoom(result.phrase);
  }

  function pokeParrot(): void {
    const { parrot } = world;
    if (parrot) world.burst(parrot.x + view.cam, topAt(parrot.x + view.cam) - 14, FEATHERS, 5);
  }

  return { catchBubble, catchThief, poke, pokeParrot, throwBanana, buy, clip, pull, applaud, keep, unhang };
}
