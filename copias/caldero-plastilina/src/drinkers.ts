import type { EffectId } from "./recipes.ts";

/** Todos los que pueden beber. El orden es el de la partida guardada: solo se añade al final. */
export const DRINKER_IDS = ["retama", "centella", "bruma", "cat", "king", "knight", "snail", "ghost"] as const;
export type DrinkerId = (typeof DRINKER_IDS)[number];
export const GUEST_IDS = ["king", "knight", "snail", "ghost"] as const satisfies readonly DrinkerId[];
export type GuestId = (typeof GUEST_IDS)[number];

/** Lo que le pasa a quien bebe. «plano» es lo que hace un mejunje. */
export const REACTION_IDS = [
  "humo", "luz", "nieve", "barba", "sapo", "flota", "fuego", "risa", "brote", "pez", "gemela", "siesta", "encoge", "estira", "reves", "rombos",
  "calabaza", "sombra", "volador", "plumas", "ausente", "cohete", "oro", "luna", "plano",
] as const satisfies readonly (EffectId | "plano")[];
export type ReactionId = (typeof REACTION_IDS)[number];
export const REACTIONS = DRINKER_IDS.length * REACTION_IDS.length;
