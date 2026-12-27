import { PANO } from "./balance.ts";
import { clamp } from "./random.ts";

/** Alto de la escena entera, y hasta dónde baja el cielo antes de los tejados. */
export const H = 620;
export const HORIZON = 470;
/** Lo que asoman los tejados con la franja dormida, y lo que se hunden para eso. */
export const SUNK = 102;
/** Media anchura de los tejados en los que hay algo que pulsar. */
export const HALF = 660;
/** Alto de la zona que recibe el ratón con los tejados asomados. */
export const NEAR = 150;

/** Dormida, asomada o levantada. */
export type Level = 0 | 1 | 2;

export interface View {
  /** Píxeles de pantalla por punto de la escena. */
  k: number;
  /** Ancho visible, en puntos, y su mitad: ahí está el telescopio. */
  w: number;
  cx: number;
}
export function fit(width: number, height: number): View {
  const k = Math.min(clamp(width / PANO, 0.5, 1), height / H);
  return { k, w: width / k, cx: width / k / 2 };
}
/** De la ventana a la escena, que se apoya en el borde de abajo. */
export const toScene = ({ k }: View, x: number, y: number, height: number) => ({ x: x / k, y: H - (height - y) / k });

export const PIVOT = { x: -6, y: 494 } as const;
export const CRADLE = { x: 74, y: 492 } as const;
export const JAR = { x: -104, y: 476 } as const;
export const CAT = { x: 282, y: 504 } as const;
export const ATTIC = { x: -258, y: 580 } as const;

/** Dónde recibe el ratón la escena: x, y, ancho y alto, en puntos. */
export function zone(level: Level, { w, cx }: View): [number, number, number, number] {
  if (level === 2) return [0, 22, w, H - 22];
  if (level === 1) return [Math.max(0, cx - HALF), H - NEAR, Math.min(w, HALF * 2), NEAR];
  return [cx - 55, H - 50, 160, 50];
}
/** Si el ratón sigue «dentro»: un poco más allá de lo que se puede pulsar. */
export function within(level: Level, view: View, x: number, y: number): boolean {
  const [l, t, w] = zone(level, view);
  const margin = level === 0 ? 0 : 24;
  return x >= l - margin && x <= l + w + margin && y >= t - margin && y <= H + 8;
}
/** El cielo no se sale de sus paños; si caben todos, van centrados. */
export function limitCam(cam: number, months: number, w: number): number {
  const all = months * PANO;
  return all <= w ? (all - w) / 2 : clamp(cam, 0, all - w);
}
