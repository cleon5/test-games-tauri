import { $, formatNumber, setText } from "@testgames/core";
import { PUBLISH, UPGRADE_IDS, type UpgradeId } from "./balance.ts";
import { create } from "./dom.ts";
import { offer } from "./shop.ts";
import type { Game } from "./sim.ts";

/** Lo mismo que se hace en la franja, en botones: para quien juega con el teclado. */
export function createMarket(game: Game, actions: { buy: (id: UpgradeId) => void; clip: () => void; press: () => void }) {
  const row = (act: () => void) => {
    const button = create("button", "ware");
    button.type = "button";
    const name = create("strong");
    const effect = create("span", "quiet");
    const price = create("span", "price");
    button.append(name, effect, price);
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true") act();
      draw();
    });
    $("wares").append(button);
    // Sin `disabled`: al gastar la tinta se perdería el foco.
    return (title: string, says: string, costs: string, ready: boolean) => {
      setText(name, title);
      setText(effect, says);
      setText(price, costs);
      button.setAttribute("aria-disabled", String(!ready));
    };
  };
  const wares = UPGRADE_IDS.map((id) => [id, row(() => actions.buy(id))] as const);
  const phrase = row(actions.clip);
  const press = row(actions.press);

  function draw(): void {
    setText($("market-ink"), `${formatNumber(game.ink)} de tinta`);
    for (const [id, show] of wares) {
      const { name, effect, level, price } = offer(game, id);
      show(`${name} ${level}`, effect, price === null ? "Completo" : formatNumber(price), game.canBuy(id));
    }
    const best = game.phrase;
    show(phrase, best);
    const fame = game.fameOnPublish;
    const words = formatNumber(game.bookWords.size);
    press("Imprenta", `Libro ${game.books.length + 1}: ${words} de ${formatNumber(PUBLISH.minWords)} palabras`, fame ? `+${fame} de fama` : "Ver", true);
  }
  function show(row: typeof phrase, best: Game["phrase"]): void {
    const waiting = game.levels.escritura < 2 ? "Con la barra espaciadora saldrán frases" : "Esperando una frase…";
    row("Recortar frase", best ? `«${best.text}»` : waiting, best ? `+${formatNumber(game.phraseInk)}` : "", best !== null);
  }

  return { draw };
}
