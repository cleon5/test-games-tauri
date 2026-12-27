import { $, formatNumber, setText } from "@testgames/core";
import { COVEN_PAYS, MOON_PAYS, MOONS } from "./balance.ts";
import { BROTHS } from "./broths.ts";
import { recipeOf, RECIPES, type Recipe } from "./recipes.ts";
import { mainHue, starRow } from "./scene.ts";
import type { Game } from "./sim.ts";
import { vignette } from "./witches.ts";

/** Sin probarla no se dice su nombre: se dice cuál es. */
export const potionName = (game: Game, recipe: Recipe): string => (game.found.has(recipe.id) ? `«${recipe.name}»` : ({ morada: "la poción morada", noche: "la de azul y morado", arlequin: "la de tres vetas", pavo: "la de seis colores", luna: "la de luz" } as Record<string, string>)[recipe.id] ?? "su poción");

/** El pliego entero: una viñeta por poción, y al final la partida para llevársela. */
export function createPliego(options: {
  game: Game;
  exportText: () => string;
  prepareImport: (text: string) => () => Promise<void>;
  pick: (recipe: Recipe) => void;
}) {
  const { game, exportText, prepareImport, pick } = options;
  const dialog = $<HTMLDialogElement>("pliego");
  $("pliego-close").addEventListener("click", () => dialog.close());

  const text = (tag: string, content: string) => Object.assign(document.createElement(tag), { textContent: content });
  function page(moon: number): Node[] {
    const { name } = MOONS[moon - 1]!;
    const open = game.moon >= moon;
    const goal = MOONS[moon - 2]?.goal;
    const title = text("h2", `${name} `);
    const pays = MOON_PAYS[moon - 1]!;
    if (!open && goal) title.append(text("small", `Se abre con ${formatNumber(Math.ceil(game.discount(goal.cost)))} destellos y ${potionName(game, recipeOf(goal.potion)!)} con dos estrellas.`));
    else title.append(text("small", `${MOONS[moon - 1]!.how}${pays > 1 ? ` Pagan ${pays} veces más que las de la luna nueva.` : ""}`));
    const list = document.createElement("ul");
    list.className = "aleluyas";
    list.append(...RECIPES.filter((r) => r.moon === moon).map((recipe) => {
      const own = game.found.get(recipe.id);
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = !open;
      if (recipe === game.recipe) button.className = "now";
      // Sin probar no se cuenta lo que hace: solo el color que pide.
      button.innerHTML = own ? vignette(recipe.who, recipe.effect, mainHue(recipe), `page-${recipe.id}`) : blank(recipe, open);
      if (own) button.append(text("b", recipe.name), text("span", recipe.verse[0]), document.createElement("br"), text("span", recipe.verse[1]));
      else button.append(text("b", "Sin probar"));
      if (own) button.insertAdjacentHTML("beforeend", starRow(own));
      button.addEventListener("click", () => {
        dialog.close();
        pick(recipe);
      });
      const item = document.createElement("li");
      item.append(button);
      return item;
    }));
    return [title, list];
  }
  const blank = (recipe: Recipe, open: boolean) => `<svg class="vignette" viewBox="0 0 212 126" aria-hidden="true"><rect x="3" y="3" width="206" height="120" fill="${open ? `url(#h${mainHue(recipe)})` : "var(--paper-dark)"}" fill-opacity=".5" stroke="var(--ink)" stroke-width="4" stroke-dasharray="14 8"/><text x="106" y="86" text-anchor="middle" font-size="64" font-weight="700" fill="var(--ink)">?</text></svg>`;

  $("export").addEventListener("click", () => {
    const area = $<HTMLTextAreaElement>("save-text");
    area.value = exportText();
    area.select();
    navigator.clipboard.writeText(area.value)
      .then(() => setText($("save-message"), "Copiada."))
      .catch(() => setText($("save-message"), "Selecciónala y cópiala con Ctrl+C."));
  });
  let pending: { text: string; apply: () => Promise<void> } | null = null;
  $("import").addEventListener("click", () => {
    const { value } = $<HTMLTextAreaElement>("save-text");
    if (pending?.text === value) {
      pending.apply().catch((error) => {
        console.error(error);
        setText($("save-message"), "No se pudo guardar. Tu partida sigue como estaba.");
      });
      return;
    }
    try {
      pending = { text: value, apply: prepareImport(value) };
      setText($("save-message"), "Sustituye a tu partida, que se aparta en la carpeta de datos. Pulsa otra vez para confirmar.");
    } catch {
      pending = null;
      setText($("save-message"), "Ese texto no es una partida.");
    }
  });

  return {
    dialog,
    open(): void {
      const { covens, broth } = game;
      $("nights").hidden = !covens;
      setText($("nights"), `${covens === 1 ? "Un aquelarre" : `${covens} aquelarres`}: todo rinde un ${Math.round((COVEN_PAYS ** covens - 1) * 100)} % más. Esta noche hierve ${BROTHS[broth].name.toLowerCase()}. ${BROTHS[broth].says}`);
      $("pages").replaceChildren(...MOONS.flatMap((_, i) => page(i + 1)));
      $<HTMLTextAreaElement>("save-text").value = "";
      setText($("save-message"), "");
      pending = null;
      dialog.showModal();
      dialog.scrollTop = 0;
    },
  };
}
