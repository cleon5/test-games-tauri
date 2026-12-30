import { $, formatNumber, setText } from "@testgames/core";
import { BOSS_SAYS, COVEN_PAYS } from "./balance.ts";
import { BROTH_IDS, BROTHS, type BrothId } from "./broths.ts";
import { bossCard, brothCard, develop, type Shot } from "./portrait.ts";
import { WITCH_IDS, type WitchId } from "./recipes.ts";
import type { Game } from "./sim.ts";

export const NAMES: Readonly<Record<WitchId, string>> = { retama: "Retama", centella: "Centella", bruma: "Bruma" };

/** Las dos decisiones grandes: quién manda esta luna, y en qué caldo empieza la noche siguiente. */
export function createChoice(options: { game: Game; boss: (id: WitchId) => void; broth: (id: BrothId) => void }) {
  const { game } = options;
  const dialog = $<HTMLDialogElement>("choice");
  $("choice-close").addEventListener("click", () => dialog.close());

  function fill<Id extends string>(title: string, text: string, items: readonly { id: Id; name: string; says: string; art: Shot }[], pick: (id: Id) => void): void {
    setText($("choice-title"), title);
    setText($("choice-text"), text);
    const photos = develop(items.map(({ art }) => art));
    $("choice-list").replaceChildren(...items.map(({ id, name, says }, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.append(photos[i]!, Object.assign(document.createElement("b"), { textContent: name }), Object.assign(document.createElement("span"), { textContent: says.replaceAll(" %", "\u00a0%") }));
      button.addEventListener("click", () => {
        dialog.close();
        pick(id);
      });
      return button;
    }));
  }
  return {
    dialog,
    open(): void {
      if (game.isFull && !game.leaderless) {
        fill("¿Con qué llenáis el caldero al volver?", `Se van al aquelarre y traen una estrella: todo rinde un ${Math.round((COVEN_PAYS - 1) * 100)} % más, para siempre. El libro se queda; destellos, leña, despensa y amuletos se gastan en la fiesta.`,
          BROTH_IDS.map((id) => ({ id, name: BROTHS[id].name, says: BROTHS[id].says, art: brothCard(id) })), options.broth);
      } else {
        fill("¿Quién manda esta luna?", game.leaderless ? "Todavía no lo habíais hablado." : `La luna crece. Cuesta ${formatNumber(Math.ceil(game.goal.cost))} destellos.`, WITCH_IDS.map((id) => ({ id, name: NAMES[id], says: BOSS_SAYS[id], art: bossCard(id) })), options.boss);
      }
      dialog.showModal();
    },
  };
}
