import type { Migration } from "@testgames/core";
import { CAT } from "./balance.ts";

/** `migrations[n]` lleva una partida de la versión n a la n + 1. */
export const MIGRATIONS: Record<number, Migration> = {
  // La primera entrega: dos lunas, sin amuletos, sin gato y sin aquelarres.
  1: (data) => {
    const old = data as { pociones: Record<string, number> };
    return { ...old, hechas: { ...old.pociones }, manda: null, amuletos: [], aquelarres: 0, caldo: "pozo", gato: CAT.first, descanso: 0 };
  },
};
