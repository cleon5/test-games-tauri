import type { Warps } from "./balance.ts";

/** El ancho de la escena; en pantallas más estrechas se encoge entera. */
export const SCENE = { w: 1640 } as const;
/** Dónde está la tela, en píxeles de la escena, y lo que mide cada cruce. */
export const LOOM = { x: 70, y: 176, cell: 3 } as const;
/** Lo alta que se ve una tela: la escena se apoya abajo y crece hacia arriba. */
export const clothHeight = (warps: Warps): number => warps * LOOM.cell;
/** Lo que asoma de la tela con la franja dormida. */
export const PEEK = 48;
/** Lo que ocupa la regla, debajo de la tela. */
const FOOT = 32;
export const sceneHeight = (warps: Warps): number => LOOM.y + clothHeight(warps) + FOOT;

/**
 * Dormida, si el ratón la despierta: sobre lo que se ve, y no en el resto del borde, que es de la
 * ventana de detrás. `x` va en píxeles de la escena; `rows` es `null` si el telar descansa vacío.
 */
export function wakesAt(x: number, rows: number | null, piled: boolean): boolean {
  const end = rows === null ? 160 : Math.max(400, LOOM.x + rows * LOOM.cell + 60);
  return (x > 0 && x < end) || (piled && x > 1560 && x < SCENE.w);
}

/** Más píxeles por cruce en pantallas densas. */
export const DENSE = globalThis.devicePixelRatio > 1.2 ? 2 : 1;

export interface Place {
  k: number;
  x: number;
  y: number;
}
export function place(awake: boolean, width: number, height: number, warps: Warps): Place {
  const k = Math.min(1, width / SCENE.w);
  const sunk = awake ? 0 : (clothHeight(warps) + FOOT - PEEK) * k;
  return { k, x: Math.max(0, (width - SCENE.w * k) / 2), y: height - sceneHeight(warps) * k + sunk };
}
