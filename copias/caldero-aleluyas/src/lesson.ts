import { MOONS } from "./balance.ts";
import { RECIPES, sayRecipe, type WitchId } from "./recipes.ts";
import type { Game } from "./sim.ts";

export interface Lesson {
  /** Qué tiembla, si algo. */
  on: "jar-1" | "jar-2" | "jar-3" | "spoon" | "flask" | "lena" | "moon" | null;
  who: WitchId;
  text: string;
}
/** Medidas de cada tinta para la primera poción, con algo de manga ancha. */
const PAIR = 1.9;

/** Lo que toca aprender ahora. Sale de cómo está la partida: cada paso espera a que se haga. */
export function nextLesson(game: Game): Lesson | null {
  if (game.working) return null;
  const { 1: red, 2: yellow, 3: blue } = game.inks;
  if (!game.bottles) {
    const again = red > 0 && yellow > 0;
    if (red < PAIR && red <= yellow + 0.1) return { on: "jar-1", who: "centella", text: again ? "Otra vez, una de cada." : "Coge mi frasco y échalo en el centro." };
    if (yellow < PAIR) return { on: "jar-2", who: "retama", text: again ? "Y otra mía." : "Ahora el mío, en el mismo sitio." };
    if (!game.result) return { on: "spoon", who: "retama", text: "Mantén pulsado sobre el líquido y remueve." };
    return { on: "flask", who: "bruma", text: "Ya vale: embotella. O sigue removiendo, y saldrá mejor." };
  }
  if (game.leaderless) return { on: "moon", who: "bruma", text: "Falta decidir quién manda. Toca mi colgante." };
  // La primera vez se dice qué tocar; después basta con el halo del colgante.
  if (game.goal.ready && !game.covens && (game.moon === 1 || game.isFull)) return { on: "moon", who: "bruma", text: game.isFull ? "Luna llena, y todo listo. Toca mi colgante: hay aquelarre." : "La luna puede crecer. Toca mi colgante." };
  if (!game.levels.lena && !game.covens && game.sparks >= game.price("lena")) return { on: "lena", who: "centella", text: "Con esos destellos, compra leña: rendirá todo más." };
  if (game.found.size < 2 && blue < 0.5) return { on: "jar-3", who: "bruma", text: "Toma, mi azul. La receta es la botella del papel; la tuya, la de al lado." };
  // Cada luna se prepara de otra manera: se cuenta hasta que sale la primera, y si va por pasos, los pasos.
  if (game.moon > 1 && !RECIPES.some((r) => r.moon === game.moon && game.found.has(r.id))) {
    return { on: null, who: "bruma", text: game.brew.filled > 0.02 || game.moon === 2 ? sayRecipe(game.recipe) : MOONS[game.moon - 1]!.how };
  }
  return null;
}
