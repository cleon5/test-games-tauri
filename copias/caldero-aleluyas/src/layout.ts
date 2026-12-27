/** Medidas de la mesa, en píxeles CSS con la franja despierta. El origen está arriba a la izquierda. */
export const SCENE = { w: 1400, h: 320 };
/** La boca del caldero, por fuera, y el líquido. */
export const POT = { x: 700, y: 168, rx: 226, ry: 66 };
export const LIQUID = { x: 700, y: 176, rx: 204, ry: 54 };
/** El lienzo del líquido. */
export const CANVAS = { left: 480, top: 100, w: 440, h: 160 };

/** Dónde cuelga cada amuleto del borde de delante, y dónde se asoma el gato, en el de atrás. */
export const charmSpot = (i: number): Point => {
  const dx = -117 + i * 26;
  return { x: POT.x + dx, y: POT.y + (POT.ry + 2) * Math.sqrt(1 - (dx / (POT.rx + 5)) ** 2) - 4 };
};
export const CAT_SPOT = { x: 474, y: 44 };

export interface Point {
  x: number;
  y: number;
}
export type Pose = "awake" | "rest" | "ducked";
/** Escala, y cuánto se hunde tras el borde de la pantalla. */
const POSES: Record<Pose, { scale: number; sink: number }> = {
  awake: { scale: 1, sink: 0 },
  rest: { scale: 0.62, sink: 62 },
  // Quedan los sombreros asomando.
  ducked: { scale: 0.62, sink: 264 },
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Dónde va la mesa. `at` es la posición del caldero en la pantalla, de 0 a 1. */
export function place(pose: Pose, at: number, width: number) {
  const fit = Math.min(1, width / (SCENE.w + 10));
  const { scale, sink } = POSES[pose];
  const k = scale * fit;
  // El caldero no se mueve al despertar: por eso el límite es el de la mesa despierta.
  const half = (SCENE.w / 2) * fit + 5;
  const anchor = clamp(at * width, half, Math.max(half, width - half));
  return { k, x: anchor - POT.x * k, y: (sink - SCENE.h) * k, anchor };
}

/** De la mesa al líquido, de −1 a 1 en cada eje. `null` si cae fuera; `reach` agranda el borde. */
export function liquidAt({ x, y }: Point, reach = 1): { u: number; v: number } | null {
  const [u, v] = [(x - LIQUID.x) / LIQUID.rx, (y - LIQUID.y) / LIQUID.ry];
  return u * u + v * v < reach * reach ? { u, v } : null;
}

const NOWHERE = 1e6;
/** La silueta: desde cada `x`, a qué altura empieza el dibujo. */
const SILHOUETTE: readonly (readonly [x: number, top: number])[] = [
  [8, 74], [154, NOWHERE], [160, 160], [236, NOWHERE],
  [240, 270], [262, 160], [272, 92], [396, 210], [420, 158], [472, 205],
  [768, 46], [778, 12], [856, 24], [884, 30], [934, 146],
  [956, 210], [988, 134], [1022, 62], [1060, 48], [1116, 88], [1138, NOWHERE],
  [1152, 48], [1390, NOWHERE],
];
const rim = (x: number): number => POT.y - 4 - (POT.ry + 4) * Math.sqrt(Math.max(0, 1 - ((x - POT.x) / (POT.rx + 5)) ** 2));

const COLUMN = 8;
/** Desde qué altura de la ventana recibe el ratón cada columna. */
export function skyline(pose: Pose, at: number, width: number, height: number): { skyline: number[]; step: number } {
  const { k, x, y } = place(pose, at, width);
  const out: number[] = [];
  for (let px = 0; px < width; px += COLUMN) {
    const sx = (px + COLUMN / 2 - x) / k;
    let top = NOWHERE;
    for (const [from, height] of SILHOUETTE) if (sx >= from) top = height;
    if (Math.abs(sx - POT.x) < POT.rx) top = Math.min(sx < 768 ? NOWHERE : top, rim(sx));
    out.push(top === NOWHERE ? NOWHERE : Math.round(height + y + top * k));
  }
  return { skyline: [...out, NOWHERE], step: COLUMN };
}
