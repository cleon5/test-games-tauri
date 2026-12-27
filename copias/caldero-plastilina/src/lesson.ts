import { MOONS } from "./balance.ts";
import { ENOUGH, isStill, RECIPES, sayRecipe, type WitchId } from "./recipes.ts";
import type { Game } from "./sim.ts";

export interface Lesson {
  /** Qué hay que tocar: la mano hace ahí el gesto. */
  on: "bowl-1" | "bowl-2" | "bowl-3" | "spoon" | "bellows" | "flask" | "guest" | "lena" | "moon" | null;
  who: WitchId;
  text: string;
}
/** Medidas de cada color para la primera poción, con algo de manga ancha. */
const PAIR = 1.9;

/** Lo que toca aprender ahora. Sale de cómo está la partida: cada paso espera a que se haga. */
export function nextLesson(game: Game): Lesson | null {
  if (game.working) return null;
  const { 1: red, 2: yellow, 3: blue } = game.inks;
  if (!game.bottles) {
    if (game.corked.length) return { on: "guest", who: "bruma", text: "Dásela a quien la ha pedido." };
    const again = red > 0 && yellow > 0;
    if (red < PAIR && red <= yellow + 0.1) return { on: "bowl-1", who: "retama", text: again ? "Otra vez, uno de cada." : "Coge un tomate y tíralo al caldero." };
    if (yellow < PAIR) return { on: "bowl-2", who: "retama", text: again ? "Y otro limón." : "Ahora un limón." };
    if (!game.result) return { on: "spoon", who: "retama", text: "Mantén pulsado sobre el líquido y remueve." };
    return { on: "flask", who: "bruma", text: "Ya vale: moja una botella. Si remueves más, saldrá mejor." };
  }
  if (game.leaderless) return { on: "moon", who: "bruma", text: "Falta decidir quién manda. Toca la luna." };
  // La primera vez se dice qué tocar; después basta con ver brillar la luna.
  if (game.goal.ready && !game.covens && (game.moon === 1 || game.isFull)) return { on: "moon", who: "bruma", text: game.isFull ? "Luna llena, y todo listo. Tócala: hay aquelarre." : "La luna puede crecer. Tócala." };
  if (!game.levels.lena && !game.covens && game.sparks >= game.price("lena")) return { on: "lena", who: "centella", text: "Con esos destellos, compra leña: rendirá todo más." };
  if (game.found.size < 2 && game.recipe.steps[0]![2] > 0 && blue < 0.5) return { on: "bowl-3", who: "retama", text: "Arándanos. En su nube pone cuánto lleva la que piden." };
  if (game.bottles < 4 && !game.covens && !game.heat && !game.pouring && game.brew.filled >= ENOUGH && !game.result && !isStill(game.recipe)) return { on: "bellows", who: "centella", text: "Con fuego se mezcla antes. ¡Dale al fuelle!" };
  // Cada luna se prepara de otra manera: se cuenta hasta que sale la primera, y si va por pasos, los pasos.
  if (game.moon > 1 && !RECIPES.some((r) => r.moon === game.moon && game.found.has(r.id))) {
    return { on: null, who: "bruma", text: game.brew.filled > 0.02 || game.moon === 2 ? sayRecipe(game.recipe) : MOONS[game.moon - 1]!.how };
  }
  return null;
}
