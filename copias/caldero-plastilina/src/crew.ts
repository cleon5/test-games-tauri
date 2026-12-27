import { CREW } from "./balance.ts";
import type { Ink } from "./brew.ts";

export type Move = { type: "pour"; ink: Ink } | { type: "stir" } | { type: "wait" } | { type: "bottle" } | { type: "refill" } | { type: "add" };

export interface Look {
  /** Medidas que les quedan por echar de esta tanda. */
  todo: readonly Ink[];
  /** ¿Queda otra tanda? */
  more: boolean;
  /** Segundos que llevan desde la última tanda. */
  since: number;
  /** Estrellas de lo que hay ahora; 0 si no es nada. */
  stars: number;
  /** ¿Lo que hay lo echaron ellas, y para qué receta? Lo que dejas a medias lo acaban como salga. */
  own: boolean;
  /** ¿Es la del atril? */
  right: boolean;
  /** ¿Llega para una botella? */
  enough: boolean;
  /** Parte que sigue siendo tinta sin mezclar. */
  unmixed: number;
  /** Hacen una de vetas: si la remueven, la estropean. */
  still: boolean;
}

/** Lo que harían ahora las brujas si nadie toca nada. */
export function nextMove({ todo, more, since, stars, own, right, enough, unmixed, still }: Look): Move {
  if (todo.length) return { type: "pour", ink: todo[0]! };
  if (more && (unmixed < CREW.unmixed || since > CREW.patience)) return { type: "add" };
  if (more) return { type: "stir" };
  if (!enough) return { type: "refill" };
  const good = stars >= 2 && (right || !own) && since > CREW.least;
  if (good || (own ? (stars && since > CREW.settle) || since > CREW.giveUp : since > CREW.leftover)) return { type: "bottle" };
  return { type: still ? "wait" : "stir" };
}
