import type { Business } from "./sim.ts";

/** Medidas de la franja en píxeles CSS. El dibujo está pegado al borde de abajo. */
export const H = 376;
/** Donde se pisa: debajo queda el suelo de retazos, con el ducto dentro. Y la altura del tendedero. */
export const G = H - 20;
export const LINE = G - 134;
/** Lo que miden los puestos de alto, toldo incluido. */
export const ROOF = 146;
/** A qué altura corre el ducto. */
export const PIPE = G + 11;
/** Lo que baja todo al agacharlo: quedan la cuerda y los puños. */
export const DUCK = 122;
const CELL = 63;

export interface Layout {
  width: number;
  portals: { x: number; y: number }[];
  dryer: { x: number; y: number } | null;
  tin: number;
  posts: [number, number];
  first: number;
  step: number;
  stalls: number[];
  stallWidth: number;
}
export function layoutFor(width: number, { levels, slots }: Pick<Business, "levels" | "slots">): Layout {
  const count = levels.portal + 1;
  const portals = Array.from({ length: count }, (_, i) => ({ x: 38 + Math.floor(i / 2) * CELL, y: G - (i % 2) * 61 }));
  const cols = Math.ceil(count / 2) + (levels.secadora ? 1 : 0);
  const dryer = levels.secadora ? { x: 38 + (cols - 1) * CELL, y: G } : null;
  const tin = 10 + cols * CELL + 48;
  const stallWidth = Math.round(Math.max(126, Math.min(154, width * 0.08)));
  const stalls = [2, 1, 0].map((back) => Math.round(width - 8 - stallWidth / 2 - back * (stallWidth + 7)));
  const post = tin + 70;
  const first = post + 34;
  const room = stalls[0]! - stallWidth / 2 - 48 - 70 - first;
  const step = Math.min(48, room / Math.max(1, slots - 1));
  return { width, portals, dryer, tin, posts: [post, Math.round(first + step * (slots - 1) + 70)], first, step, stalls, stallWidth };
}
/** La cuerda cuelga un poco en el centro. */
export function ropeAt({ posts: [a, b] }: Layout, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return LINE + 4 * t * (1 - t) * Math.min(11, (b - a) * 0.014);
}
export const slotX = (layout: Layout, i: number): number => layout.first + layout.step * i;
/** Donde esperan las pelusas, y hasta dónde llega cada una. */
export const waitX = (layout: Layout, i: number): number => layout.posts[1] - 62 - i * 25;
export const doorX = (layout: Layout, market: number): number => layout.stalls[market]! - layout.stallWidth / 2 + 22;
