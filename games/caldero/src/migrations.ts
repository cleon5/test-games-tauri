import type { Migration } from "@testgames/core";
import { CAT } from "./balance.ts";
import { DRINKER_IDS } from "./drinkers.ts";
import { recipeOf } from "./recipes.ts";

/** `migrations[n]` lleva una partida de la versión n a la n + 1. */
export const MIGRATIONS: Record<number, Migration> = {
  // La primera entrega: dos lunas, sin amuletos, sin gato y sin aquelarres.
  1: (data) => {
    const old = data as { pociones: Record<string, number> };
    return { ...old, hechas: { ...old.pociones }, manda: null, amuletos: [], aquelarres: 0, caldo: "pozo", gato: CAT.first, descanso: 0 };
  },
  // Antes solo bebían las brujas, cada una lo suyo.
  2: (data) => {
    const old = data as { pociones: Record<string, number> };
    const known = Object.keys(old.pociones).flatMap((id) => recipeOf(id) ?? []);
    return { ...old, corchadas: [], reacciones: Object.fromEntries(known.map(({ effect, who }) => [effect, 1 << DRINKER_IDS.indexOf(who)])) };
  },
};
