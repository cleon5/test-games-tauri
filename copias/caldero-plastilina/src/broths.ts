import { WATER, type Body } from "./brew.ts";

export type BrothId = "pozo" | "leche" | "ortigas" | "tormenta";
export interface Broth {
  name: string;
  /** Lo que se nota, en una frase. */
  says: string;
  body: Body;
  /** Multiplica lo que pagan las pociones, y lo que tarda en volver cada medida. */
  pays: number;
  recharge: number;
  /** Segundos entre rayo y rayo; 0, ninguno. */
  bolt: number;
}
/** El caldo cambia con cada aquelarre. */
export const BROTHS: Readonly<Record<BrothId, Broth>> = {
  pozo: { name: "Agua de pozo", says: "Es agua. No hace nada raro.", body: WATER, pays: 1, recharge: 1, bolt: 0 },
  leche: { name: "Leche de cabra", says: "Espesa: cuesta más mezclar, y todo paga el doble.", body: { drift: 0.7, calm: 0.6, mix: 0.45 }, pays: 2, recharge: 1, bolt: 0 },
  ortigas: { name: "Caldo de ortigas", says: "Los cuencos se llenan en la mitad de tiempo. Los colores se mezclan solos: con las vetas, corre.", body: { drift: 1, calm: 3, mix: 1.2 }, pays: 1, recharge: 0.5, bolt: 0 },
  tormenta: { name: "Agua de tormenta", says: "Cada 4 minutos cae un rayo y mezcla de golpe lo que toca.", body: WATER, pays: 1, recharge: 1, bolt: 240 },
};
export const BROTH_IDS = Object.keys(BROTHS) as BrothId[];
