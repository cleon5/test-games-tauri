import { $, formatNumber, setText } from "@testgames/core";
import { COVEN_PAYS, MOON_PAYS, MOONS } from "./balance.ts";
import { BROTHS } from "./broths.ts";
import { REACTIONS } from "./drinkers.ts";
import { blank, develop, vignette } from "./portrait.ts";
import { recipeOf, RECIPES, type Recipe } from "./recipes.ts";
import type { Game } from "./sim.ts";
import type { Sound } from "./sound.ts";

/** Sin probarla no se dice su nombre: se dice cuál es. */
export const potionName = (game: Game, recipe: Recipe): string => (game.found.has(recipe.id) ? `«${recipe.name}»` : ({ morada: "la poción morada", noche: "la de azul y morado", arlequin: "la de tres vetas", pavo: "la de seis colores", luna: "la de luz" } as Record<string, string>)[recipe.id] ?? "su poción");

/** El libro: una foto por poción, y al final el sonido y la partida para llevársela. */
export function createPliego(options: {
  game: Game;
  exportText: () => string;
  prepareImport: (text: string) => () => Promise<void>;
  pick: (recipe: Recipe) => void;
  sound: Sound;
}) {
  const { game, exportText, prepareImport, pick, sound } = options;
  const dialog = $<HTMLDialogElement>("pliego");
  $("pliego-close").addEventListener("click", () => dialog.close());

  const text = (tag: string, content: string) => Object.assign(document.createElement(tag), { textContent: content });
  function page(moon: number, photos: readonly HTMLImageElement[]): Node[] {
    const { name } = MOONS[moon - 1]!;
    const open = game.moon >= moon;
    const goal = MOONS[moon - 2]?.goal;
    const title = text("h2", `${name} `);
    const pays = MOON_PAYS[moon - 1]!;
    if (!open && goal) title.append(text("small", `Se abre con ${formatNumber(Math.ceil(game.discount(goal.cost)))} destellos y ${potionName(game, recipeOf(goal.potion)!)} con dos estrellas.`));
    else title.append(text("small", `${MOONS[moon - 1]!.how}${pays > 1 ? ` Pagan ${pays} veces más que las de la luna nueva.` : ""}`));
    const list = document.createElement("ul");
    list.className = "cards";
    list.append(...RECIPES.filter((r) => r.moon === moon).map((recipe) => {
      const own = game.found.get(recipe.id);
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = !open;
      const pinned = recipe === game.recipe && game.pinned;
      if (recipe === game.recipe) button.className = "now";
      button.append(photos[RECIPES.indexOf(recipe)]!);
      if (own) button.append(text("b", recipe.name), text("span", recipe.verse[0]), text("span", recipe.verse[1]), stars(own));
      else button.append(text("b", "Sin probar"));
      if (open) button.title = pinned ? "La piden todos. Otro clic, y vuelven a turnarse." : "Que la pidan todos.";
      button.setAttribute("aria-pressed", String(pinned));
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
  function stars(own: number): HTMLElement {
    const row = Object.assign(text("span", "★".repeat(own)), { className: "stars" });
    row.setAttribute("aria-label", own === 1 ? "una estrella" : `${own} estrellas`);
    row.append(text("i", "★".repeat(3 - own)));
    return row;
  }
  const noise = $<HTMLInputElement>("noise");
  noise.checked = sound.on;
  noise.addEventListener("change", () => (sound.on = noise.checked));
  // Las fotos ocupan memoria: solo mientras se miran.
  dialog.addEventListener("close", () => $("pages").replaceChildren());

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
      setText($("seen"), `Has visto ${game.witnessed} de las ${REACTIONS} reacciones: cada poción le hace algo a cualquiera, clientes y gato incluidos.`);
      $("nights").hidden = !covens;
      setText($("nights"), `${covens === 1 ? "Un aquelarre" : `${covens} aquelarres`}: todo rinde un ${Math.round((COVEN_PAYS ** covens - 1) * 100)} % más. Esta noche hierve ${BROTHS[broth].name.toLowerCase()}. ${BROTHS[broth].says}`);
      // Sin probar no se cuenta lo que hace: solo los colores que pide.
      const photos = develop(RECIPES.map((r) => (game.found.has(r.id) ? vignette(r) : blank(r, game.moon >= r.moon))));
      $("pages").replaceChildren(...MOONS.flatMap((_, i) => page(i + 1, photos)));
      $<HTMLTextAreaElement>("save-text").value = "";
      setText($("save-message"), "");
      pending = null;
      dialog.showModal();
      $("pliego-scroll").scrollTop = 0;
    },
  };
}
