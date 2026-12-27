import { $, formatNumber, setText } from "@testgames/core";
import { kettle } from "./art.ts";
import { BOSS_SAYS, COVEN_PAYS } from "./balance.ts";
import { BROTH_IDS, BROTHS, type BrothId } from "./broths.ts";
import { INK, PAPER, svg, carved, put } from "./pen.ts";
import { WITCH_IDS, type WitchId } from "./recipes.ts";
import type { Game } from "./sim.ts";
import { crown, WITCHES } from "./witches.ts";

export const NAMES: Readonly<Record<WitchId, string>> = { retama: "Retama", centella: "Centella", bruma: "Bruma" };
const FILLS: Readonly<Record<BrothId, string>> = { pozo: "#3a3027", leche: "#f6ecd2", ortigas: "#3f6a37", tormenta: "#2b4470" };
const THINGS: Readonly<Record<BrothId, string>> = {
  pozo: "",
  leche: `<path d="M58 34q8 -5 16 0t16 0" fill="none" stroke="${INK}" stroke-width="2.4"/>`,
  ortigas: `<path d="M66 40C60 20 62 8 70 -6C78 8 80 20 74 40Z" fill="url(#h5)" stroke="${INK}" stroke-width="2.6"/><path d="M92 38C90 24 94 14 102 6C106 18 106 28 100 38Z" fill="url(#h5)" stroke="${INK}" stroke-width="2.4"/>`,
  tormenta: `<path d="M84 -8L62 20H74L66 38L92 12H79Z" fill="var(--yellow)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`,
};

/** Las dos decisiones grandes: quién manda esta luna, y en qué caldo empieza la noche siguiente. */
export function createChoice(options: { game: Game; boss: (id: WitchId) => void; broth: (id: BrothId) => void }) {
  const { game } = options;
  const dialog = $<HTMLDialogElement>("choice");
  $("choice-close").addEventListener("click", () => dialog.close());

  function fill<Id extends string>(title: string, text: string, items: readonly { id: Id; name: string; says: string; art: string }[], pick: (id: Id) => void): void {
    setText($("choice-title"), title);
    setText($("choice-text"), text);
    $("choice-list").replaceChildren(...items.map(({ id, name, says, art }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = art;
      button.append(Object.assign(document.createElement("b"), { textContent: name }), Object.assign(document.createElement("span"), { textContent: says.replaceAll(" %", "\u00a0%") }));
      button.addEventListener("click", () => {
        dialog.close();
        pick(id);
      });
      return button;
    }));
  }
  const portrait = (id: WitchId) => svg(190, 132, `<clipPath id="who-${id}"><rect width="190" height="132"/></clipPath><rect width="190" height="132" fill="${PAPER}"/><g clip-path="url(#who-${id})">${carved(put(id === "bruma" ? 100 : 95, id === "centella" ? 92 : 100, WITCHES[id].art(null, game.moon) + crown(id), ` scale(${id === "centella" ? 0.98 : 0.8})`))}</g>`);

  return {
    dialog,
    open(): void {
      const cost = `Cuesta ${formatNumber(Math.ceil(game.goal.cost))} destellos.`;
      if (game.isFull && !game.leaderless) {
        fill("¿Con qué llenáis el caldero al volver?", `Se van al aquelarre y traen una estrella: todo rinde un ${Math.round((COVEN_PAYS - 1) * 100)} % más, para siempre. El pliego se queda; destellos, leña, despensa y amuletos se gastan en la fiesta.`,
          BROTH_IDS.map((id) => ({ id, name: BROTHS[id].name, says: BROTHS[id].says, art: kettle(FILLS[id], THINGS[id]) })), options.broth);
      } else {
        fill("¿Quién manda esta luna?", game.leaderless ? "Todavía no lo habíais hablado." : `La luna crece. ${cost}`, WITCH_IDS.map((id) => ({ id, name: NAMES[id], says: BOSS_SAYS[id], art: portrait(id) })), options.boss);
      }
      dialog.showModal();
    },
  };
}
