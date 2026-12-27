import { $, formatNumber, setText } from "@testgames/core";
import { paintGift, paintStamp } from "./scene.ts";
import type { Game, Gift, Random } from "./sim.ts";
import type { Species } from "./species.ts";

const LETTERS = [
  ["Volé tres días para traerte esto.", "Dicen que tu cable es el mejor de la cuadra. No se lo digas a los zanates."],
  ["Correo urgente, más o menos.", "Me paré a comer en el camino. Dos veces."],
  ["De parte de alguien que te mira desde la azotea.", "Pide que no te asustes. Es una paloma."],
  ["Se solicita respuesta.", "Pero no sé leer, así que con unas semillas me conformo."],
  ["Noticias del sur:", "Hace calor, hay fruta y preguntan por ti."],
  ["Esta carta ya estaba abierta.", "Fue el loro. Ahora todo el barrio sabe lo que dice."],
  ["Me dijeron «no te detengas».", "Me detuve. Tu cable se veía cómodo."],
  ["Al dueño del cable:", "La bandada votó. Ganaste por 214 a 1. El 1 fue el cenzontle, que imitó un «no»."],
] as const;

/** La carta de la mensajera: se elige un regalo de los que trae. */
export function createLetter(game: Game, rng: Random, chosen: () => void, opened: () => void) {
  const dialog = $<HTMLDialogElement>("letter");
  let guest: Species | null = null;
  let taken = true;

  const take = (gift: Gift) => {
    if (taken) return;
    taken = true;
    game.accept(gift, guest);
    dialog.close();
    chosen();
  };
  for (const gift of ["invitacion", "costal", "plumas"] as const) $(`gift-${gift}`).addEventListener("click", () => take(gift));
  // Cerrarla sin elegir no la desperdicia.
  dialog.addEventListener("close", () => take("plumas"));

  return {
    open(id: number): void {
      const letter = game.openLetter(id, rng);
      if (!letter) return;
      guest = letter.guest;
      taken = false;
      const [title, text] = LETTERS[Math.floor(rng() * LETTERS.length)]!;
      setText($("letter-title"), title);
      setText($("letter-text"), text);
      $("gift-invitacion").hidden = !guest;
      if (guest) paintStamp($<HTMLCanvasElement>("gift-guest"), guest, false, 78, 58);
      paintGift($<HTMLCanvasElement>("gift-sack"), "costal");
      paintGift($<HTMLCanvasElement>("gift-plume"), "plumas");
      setText($("gift-feathers"), `+${formatNumber(game.letterFeathers)} plumas`);
      dialog.showModal();
      opened();
    },
  };
}
