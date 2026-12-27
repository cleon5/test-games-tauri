import { HOLE_MASS, PIN_BELOW, STAR_MASS, SUPERNOVA_MASS } from "./balance.ts";
import type { Spot } from "./dust.ts";
import type { Game, Star } from "./sim.ts";

/** Lo que se lleva en la mano hasta una estrella. */
export type Tool = "canica" | "chincheta" | "cerilla";

export const isStar = (spot: Spot): spot is Star => "mass" in spot;

/** La etiqueta junto a una estrella. `room`: le cabe otro planeta. `hole`: ya hay un agujero negro. */
export function describeStar(star: Star, { holding, room, hole }: { holding: Tool | null; room: boolean; hole: boolean }): { text: string; hot: boolean } {
  const { mass, fixed } = star;
  const cold = (text: string) => ({ text, hot: false });
  if (holding === "canica") return cold(room ? "Aquí dará vueltas" : "Ya tiene tres");
  if (holding === "chincheta") {
    return cold(fixed ? "Ya está clavada" : mass < SUPERNOVA_MASS ? `Solo desde ${SUPERNOVA_MASS}` : mass < PIN_BELOW ? "Clavarla" : "Demasiado grande");
  }
  if (fixed) return cold("Clavada. Un clic la suelta y estalla");
  if (holding === "cerilla") return cold(mass >= SUPERNOVA_MASS ? "Estallarla" : `Aún no estalla: ${mass} de ${SUPERNOVA_MASS}`);
  if (mass >= HOLE_MASS && !hole) return { text: `${mass}: dejará un agujero`, hot: true };
  return mass >= SUPERNOVA_MASS ? { text: `${mass}: va a estallar`, hot: true } : cold(`${mass} de ${SUPERNOVA_MASS}`);
}

/** La etiqueta del dedo mientras junta polvo. `crowded`: hay otra estrella tan cerca que no puede nacer ninguna. */
export function describeDust(grains: number, crowded: boolean): { text: string; hot: boolean } {
  if (crowded && grains >= STAR_MASS) return { text: "Aquí no cabe otra estrella", hot: false };
  return { text: `${Math.min(grains, STAR_MASS)} de ${STAR_MASS}`, hot: grains > STAR_MASS * 0.65 };
}

/** El siguiente de una lista de `length`, o el primero o el último si aún no hay ninguno. -1 si está vacía. */
export function cycle(length: number, from: number, by: 1 | -1): number {
  if (!length) return -1;
  return from < 0 ? (by > 0 ? 0 : length - 1) : (from + by + length) % length;
}

/** Dónde se puede usar, de izquierda a derecha. */
export function targets(game: Game, tool: Tool): Spot[] {
  const fits = (star: Star) =>
    tool === "canica" ? game.hasRoom(star) : tool === "chincheta" ? game.canHold(star) : !star.fixed && star.mass >= SUPERNOVA_MASS;
  const spots: Spot[] = game.stars.filter(fits);
  if (tool === "cerilla") spots.push(...game.clouds());
  return spots.sort((a, b) => a.x - b.x);
}
