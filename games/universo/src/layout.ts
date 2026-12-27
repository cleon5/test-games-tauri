import { HIGH } from "./balance.ts";
import type { Spot } from "./dust.ts";

/** Todo en píxeles CSS, salvo `UNIT`, que son los de una unidad de la caja. */
export const WINDOW = { mini: [150, 145], open: [900, 560] } as const;
/** La mesa dentro de la ventana abierta. Lo que sobra alrededor es para los rayos. */
export const STAGE = { x: 60, y: 100, width: 830, height: 452 };
export const UNIT = 3.9;
/** Por aquí sale el cajón de la funda. Todo lo de la mesa se mide desde la esquina de `STAGE`. */
export const MOUTH = 590;
export const TOP = 40;
export const DRAWER = { border: 9, height: HIGH * UNIT };
export const SLEEVE = { x: MOUTH, y: 22, w: 232, h: 318 };
/** La lija: aquí se raspan las cerillas. */
export const STRIKER = { x: MOUTH, y: 306, w: 232, h: 46 };
/** Guardada, la caja se ve a esta escala y asoma este trozo del cajón. */
export const TUCKED = { scale: 0.44, slit: 81 };

export type ThingId = "tiza" | "color" | "iman" | "lupa" | "canica" | "chincheta";
type Box = [x: number, y: number, w: number, h: number];
export const THING_SPOTS: Record<ThingId, Box> = {
  tiza: [640, 366, 92, 30],
  color: [540, 366, 92, 30],
  iman: [462, 350, 66, 72],
  lupa: [290, 346, 146, 98],
  canica: [200, 360, 64, 44],
  chincheta: [100, 366, 60, 36],
};
export const TICKET = [84, 25] as const;
export const TICKET_SPOTS: Record<ThingId, [x: number, y: number]> = {
  tiza: [644, 412],
  color: [544, 412],
  iman: [453, 425],
  lupa: [364, 427],
  canica: [190, 412],
  chincheta: [88, 412],
};
/** El punto de cada objeto que cuenta: los polos del imán, el centro de la lupa, la punta de la chincheta, la llama… */
export const GRIP = { iman: [33, 4], lupa: [48, 48], canica: [14, 14], chincheta: [16, 31], cerilla: [7, 2] } as const;
export const matchSpot = (i: number): Spot => ({ x: 748 + i * 17, y: 354 });

export const toStage = (x: number, y: number, width: number): Spot => ({ x: MOUTH - (width - x) * UNIT, y: TOP + y * UNIT });
export const toBox = (x: number, y: number, width: number): Spot => ({ x: width - (MOUTH - x) / UNIT, y: (y - TOP) / UNIT });
export const inBox = (x: number, y: number, width: number): boolean =>
  x > MOUTH - width * UNIT && x < MOUTH && y > TOP && y < TOP + HIGH * UNIT;

export const starSize = (mass: number): number => 7.6 * Math.cbrt(mass / 60);

/** Cuánto puede medir un rayo que sale de ahí sin cortarse en el borde de la ventana. */
export function rayRoom(x: number, y: number, angle: number): number {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const [wx, wy] = [STAGE.x + x, STAGE.y + y];
  const along = (at: number, d: number, size: number) => (d > 1e-9 ? (size - at) / d : d < -1e-9 ? -at / d : Infinity);
  return Math.max(0, Math.min(along(wx, dx, WINDOW.open[0]), along(wy, dy, WINDOW.open[1])));
}
