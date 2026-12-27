/** Medidas del sitio, en píxeles CSS con la franja despierta. El origen está arriba a la izquierda. */
export const SCENE = { w: 1440, h: 470 };
/** Donde pisan las cosas que caen. */
export const FLOOR = 438;
/** La boca del caldero: el líquido que se ve. */
export const POT = { x: 700, y: 262, rx: 176, ry: 48 };
export const SPOTS = {
  sign: { x: 72, y: 452 }, book: { x: 168, y: 458 }, hut: { x: 104, y: 420 }, table: { x: 222, y: 436 }, stump: { x: 998, y: 430 },
  bellows: { x: 902, y: 430 }, moon: { x: 560, y: 78 }, lamp: { x: 1398, y: 430 }, duck: { x: 1398, y: 456 },
  nap: { x: 520, y: 444 }, rim: { x: 566, y: 226 }, lena: { x: 838, y: 458 }, despensa: { x: 268, y: 418 }, stars: { x: 700, y: 330 },
  /** Por donde echa humo la casa, y la luz del farol. */
  chimney: { x: 149, y: 172 }, lantern: { x: 1323, y: 250 },
  /** Los clientes salen de la tierra junto al farol. */
  door: { x: 1374, y: 432 },
  /** Donde empieza la cola. */
  queue: { x: 1102, y: 432 },
};
export const BOWLS = [1, 2, 3].map((ink, i) => ({ ink: ink as 1 | 2 | 3, x: 148 + i * 74, y: 346 }));
export const RACK = [966, 998, 1030].map((x) => ({ x, y: 388 }));
export const SHROOMS = [[36, 446, 1], [606, 460, 0.7], [1186, 460, 0.85]].map(([x, y, k]) => ({ x: x!, y: y!, k: k! }));

/** Dónde cuelga cada amuleto, en la panza del caldero. */
export const charmSpot = (i: number): Point => {
  const dx = -162 + i * 36;
  return { x: POT.x + dx, y: POT.y + 82 + 20 * Math.cos(dx / 118) };
};

export interface Point {
  x: number;
  y: number;
}
export interface Rect extends Point {
  w: number;
  h: number;
}
export type Pose = "awake" | "rest" | "ducked";
/** Escala, y cuánto se hunde tras el borde de la pantalla. */
const POSES: Record<Pose, { scale: number; sink: number }> = {
  awake: { scale: 1, sink: 0 },
  rest: { scale: 0.5, sink: 24 },
  // Quedan asomando los sombreros.
  ducked: { scale: 0.5, sink: 326 },
};

export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/** Dónde va el sitio. `at` es la posición de su centro en la pantalla, de 0 a 1. `y`, desde el borde de abajo. */
export function place(pose: Pose, at: number, width: number) {
  const fit = Math.min(1, width / SCENE.w);
  const { scale, sink } = POSES[pose];
  const k = scale * fit;
  // El límite es el del sitio despierto: así el centro no se mueve al despertar.
  const half = (SCENE.w / 2) * fit;
  const anchor = clamp(at * width, half, Math.max(half, width - half));
  return { k, x: anchor - (SCENE.w / 2) * k, y: (sink - SCENE.h) * k, anchor };
}

/** ¿Está dentro de la boca? `reach` agranda el borde. */
export const inPot = ({ x, y }: Point, reach = 1): boolean => ((x - POT.x) / (POT.rx * reach)) ** 2 + ((y - POT.y) / (POT.ry * reach)) ** 2 < 1;
