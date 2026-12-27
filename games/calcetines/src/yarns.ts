import { hash } from "./pen.ts";
import type { WorldId } from "./worlds.ts";

/** Estambres: nombre y color. */
export type Yarn = readonly [name: string, color: string];
export const YARNS: readonly Yarn[] = [
  ["mostaza", "#e8a520"], ["coral", "#ff6f59"], ["menta", "#5fd0ac"], ["marino", "#2b3f8c"], ["uva", "#7a3fa8"], ["chicle", "#ff8fbe"],
  ["ladrillo", "#b8432f"], ["musgo", "#6d8c3a"], ["cielo", "#6db7f0"], ["crudo", "#efe6d2"], ["carbón", "#454257"], ["limón", "#f4df3f"],
  ["turquesa", "#1fa3b5"], ["vino", "#8e1f4b"],
];
/** Los comunes: seis colores, cada uno liso o con raya. */
const PLAIN_COLORS: Record<WorldId, readonly Yarn[]> = {
  calcetines: [["blanco de gimnasio", "#f4f3f6"], ["gris de oficina", "#a9a9b8"], ["negro de boda", "#37344a"], ["azul de diario", "#4b6fb8"], ["beige de abuelo", "#d8bd94"], ["café de escuela", "#8a5a3c"]],
  tapas: [["azul", "#2456c9"], ["negra", "#1b1b2a"], ["roja", "#cf2630"], ["verde", "#1f8a4d"], ["morada", "#7a3fa8"], ["celeste", "#5fb4ee"]],
  ligas: [["negra", "#2a2740"], ["café", "#6b4634"], ["azul marino", "#2b3f8c"], ["gris", "#9b9bb0"], ["vino", "#8e1f4b"], ["beige", "#d8bd94"]],
  controles: [["negro", "#34324a"], ["gris", "#8b8ca3"], ["azul", "#2f4f9e"], ["plateado", "#c9cbe0"], ["café", "#6b4634"], ["verde botella", "#1f5c4a"]],
};
export const plain = (world: WorldId, seed: number): Yarn => PLAIN_COLORS[world][seed % 6]!;
export const striped = (seed: number): boolean => seed % 12 >= 6;

export const roll = (seed: number, n: number): number => hash(seed * 0.731 + n * 17.3);
export const yarn = (seed: number): Yarn => YARNS[seed % YARNS.length]!;
/** Un hilo que se distinga de los otros. */
export function contrast(seed: number, n: number, ...others: Yarn[]): Yarn {
  const light = ([, color]: Yarn) => {
    const v = parseInt(color.slice(1), 16);
    return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11;
  };
  const from = Math.floor(roll(seed, n) * YARNS.length);
  for (let i = 0; i < YARNS.length; i++) {
    const next = YARNS[(from + i * 5) % YARNS.length]!;
    if (others.every((o) => o !== next && Math.abs(light(o) - light(next)) > 38)) return next;
  }
  return YARNS[9]!;
}

/** El color con el que se le reconoce: «mostaza y uva». */
export function colorName(world: WorldId, kind: number, seed: number): string {
  if (kind === 5) return "no hay otro igual";
  if (kind === 0) return `${plain(world, seed)[0]}${striped(seed) ? ", con raya" : ""}`;
  const a = yarn(seed);
  if (world === "calcetines") return kind === 3 ? ["de renos", "de copos", "de pinos"][seed % 3]! : `${a[0]} y ${contrast(seed, 2, a)[0]}`;
  if (kind === 3 && world === "ligas") return ["roja", "verde", "blanca", "dorada"][seed % 4]!;
  if (kind === 3 && world === "controles") return ["verde", "rojo", "azul", "blanco"][seed % 4]!;
  return a[0];
}
