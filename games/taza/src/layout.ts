/** Medidas de la mesa, en píxeles CSS con la franja despierta. El origen está arriba a la izquierda. */
export const SCENE = { w: 1430, h: 330 };
/** La boca de la taza: por fuera, por dentro y el líquido. */
export const CUP = { x: 725, y: 142, rx: 275, ry: 92, innerX: 262, innerY: 84 };
export const LIQUID = { y: 152, rx: 256, ry: 76 };
/** El lienzo cubre la taza y lo que sale volando de ella. */
export const CANVAS = { left: 330, top: 170, w: 660, h: 500 };
export const CLOTH_TOP = 226;

export type Pose = "awake" | "rest" | "ducked";
/** Escala y cuánto se hunde tras el borde de la pantalla. */
const POSES: Record<Pose, { scale: number; sink: number }> = {
  awake: { scale: 1, sink: 0 },
  rest: { scale: 0.68, sink: 72 },
  ducked: { scale: 0.68, sink: 248 },
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Dónde va la mesa. `at` es la posición de la taza en la pantalla, de 0 a 1. */
export function place(pose: Pose, at: number, width: number) {
  const fit = Math.min(1, width / (SCENE.w + 20));
  const { scale, sink } = POSES[pose];
  const k = scale * fit;
  // La taza no se mueve al despertar: por eso el límite es el de la mesa despierta.
  const anchor = clamp(at * width, CUP.x * fit + 10, Math.max(CUP.x * fit + 10, width - (SCENE.w - CUP.x) * fit - 10));
  return { k, x: anchor - CUP.x * k, y: (sink - SCENE.h) * k, anchor };
}

/** Altura del borde de la taza a `x` píxeles de su centro. */
export const rimTop = (x: number): number => CUP.y - CUP.ry * Math.sqrt(Math.max(0, 1 - (x / CUP.rx) ** 2));
export const rimFront = (x: number): number => CUP.y + CUP.ry * Math.sqrt(Math.max(0, 1 - (x / CUP.rx) ** 2));

const COLUMN = 8;
const NOWHERE = 1e6;

/** Desde qué altura de la ventana recibe el ratón cada columna: la taza y el mantel. */
export function skyline(pose: Pose, at: number, width: number, height: number): { skyline: number[]; step: number } {
  const { k, x, y } = place(pose, at, width);
  const out: number[] = [];
  for (let px = 0; px < width; px += COLUMN) {
    const sx = (px + COLUMN / 2 - x) / k;
    const from = Math.abs(sx - CUP.x) < CUP.rx ? rimTop(sx - CUP.x) : sx > 0 && sx < SCENE.w ? CLOTH_TOP : NOWHERE;
    out.push(from === NOWHERE ? NOWHERE : Math.round(height + y + from * k));
  }
  return { skyline: [...out, NOWHERE], step: COLUMN };
}
