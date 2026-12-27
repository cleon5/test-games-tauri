import { distance, mix, vividness, type Color, type Lab, type Paint } from "./color.ts";

export type UpgradeId = "cera" | "aislante" | "goteo" | "purpurina" | "blanco" | "fino" | "termostato" | "negro";

export interface Upgrade {
  name: string;
  effect: string;
  base: number;
  growth: number;
  /** 1 en las que se compran una sola vez. */
  max: number;
}

export const UPGRADES: Record<UpgradeId, Upgrade> = {
  cera: { name: "Más cera", effect: "Cabe un poco más de cera", base: 20, growth: 1.6, max: 24 },
  aislante: { name: "Aislante", effect: "La cera sube más rápido", base: 50, growth: 1.3, max: 40 },
  goteo: { name: "Goteo", effect: "Cae cera nueva más a menudo", base: 80, growth: 1.5, max: 40 },
  purpurina: { name: "Purpurina", effect: "Toda la cera da un 10 % más de calor", base: 150, growth: 1.3, max: Infinity },
  blanco: { name: "Blanco", effect: "Abre colores claros", base: 3000, growth: 1, max: 1 },
  fino: { name: "Gotero fino", effect: "El pigmento sale más despacio y es más fácil parar", base: 15_000, growth: 1, max: 1 },
  termostato: { name: "Termostato", effect: "La perilla pasa de 3 a 10 posiciones", base: 40_000, growth: 1, max: 1 },
  negro: { name: "Negro", effect: "Abre colores oscuros", base: 120_000, growth: 1, max: 1 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

/** Interior de la botella, en unidades propias. El dibujo lo escala. */
export const GLASS = { width: 72, height: 132 };
/** Media anchura a cada altura: cuello estrecho, barriga y algo más cerrada en la base. */
const PROFILE = [[0, 12.5], [62, 24.5], [92, 30], [GLASS.height, 23.5]] as const;
export function halfWidth(y: number): number {
  const at = Math.min(GLASS.height, Math.max(0, y));
  const i = Math.max(1, PROFILE.findIndex(([top]) => top >= at));
  const [[y0, w0], [y1, w1]] = [PROFILE[i - 1]!, PROFILE[i]!];
  return w0 + ((w1 - w0) * (at - y0)) / (y1 - y0);
}
/** Lo más arriba que llega el centro de una bola: las grandes no caben por el cuello. */
export function ceiling(size: number): number {
  const i = Math.max(1, PROFILE.findIndex(([, w]) => w >= size));
  const [[y0, w0], [y1, w1]] = [PROFILE[i - 1]!, PROFILE[i]!];
  return Math.max(size, y0 + ((y1 - y0) * (size - w0)) / (w1 - w0));
}

const FIRST_RADIUS = 9;
export const radius = (wax: number): number => FIRST_RADIUS * Math.cbrt(wax);

export const FIRST_WAX = 6;
/** Temperaturas que ofrece la rueda, de 0 a 1, sin y con el termostato fino. */
export const COARSE_STOPS = [0.25, 0.5, 0.75];
export const FINE_STOPS = Array.from({ length: 10 }, (_, i) => i / 9);
export const FIRST_TEMPERATURE = 0.5;
/** Con esta cera o más, una burbuja se parte en dos: 3 a temperatura media. */
export const splitWax = (temperature: number): number => 4.8 - 3.6 * temperature;
export const heatingAt = (temperature: number): number => 0.4 + 1.2 * temperature;
export const buoyancyAt = (temperature: number): number => 0.6 + 0.8 * temperature;
/** Velocidad de choque, en unidades por segundo, a partir de la que se funden. */
export const FUSE_SPEED = 24;

export const HEAT_PER_WAX = 0.15;
/** Una fusión paga de golpe estos segundos de la burbuja resultante. */
export const FUSE_SECONDS = 5;
/** Una parte de pigmento cuesta estos segundos de producción. */
export const DOSE_SECONDS = 10;
export const FOUND_SECONDS = 120;
export const FOUND_BONUS = 0.02;
export const GLITTER_BONUS = 0.1;
export const MATCH = 0.95;

/** Lo que paga un encargo, en segundos de producción, según cuánto se parece la bola. */
export const TIERS = [
  { from: MATCH, seconds: 130 },
  { from: 0.88, seconds: 70 },
  { from: 0.8, seconds: 30 },
] as const;
/** De cada 7 encargos, 6 piden un color que falta. */
export const FRESH_ORDERS = 6 / 7;
export const FIRST_ORDER = "Hoja";
/** Clientes que no repiten hasta que pasan otros. */
export const RECENT_ORDERS = 3;
export const NEXT_ORDER_SECONDS = 4;
/** Partes de pigmento por segundo mientras aprietas el gotero. */
export const pourSpeed = (fine: boolean): number => (fine ? 0.35 : 0.75);
/** Con menos cera no se puede partir. */
export const CUT_WAX = 0.8;

export type Pigment = 0 | 1 | 2 | 3 | 4;
export const PIGMENT_IDS: Pigment[] = [0, 1, 2, 3, 4];
export const PIGMENT_NAMES = ["Rojo", "Amarillo", "Azul", "Blanco", "Negro"] as const;
/** La mejora que abre cada pigmento; los tres primeros vienen de serie. */
export const PIGMENT_UPGRADE: Partial<Record<Pigment, UpgradeId>> = { 3: "blanco", 4: "negro" };
/** Los que caen solos en la lámpara. */
export const DRIP_PIGMENTS = 3;
export const PURE: Paint[] = PIGMENT_IDS.map((id) => PIGMENT_IDS.map((i) => Number(i === id)) as unknown as Paint);
export const PIGMENT_COLORS: Color[] = PURE.map(mix);

export interface Recipe {
  name: string;
  family: string;
  paint: Paint;
  color: Color;
}

/** Partes de cada pigmento. Cada color sale de una receta real, así que siempre se puede conseguir. */
export const FAMILIES: Record<string, Record<string, Paint>> = {
  Atardeceres: {
    Mandarina: [1, 1, 0, 0, 0],
    Coral: [3, 1, 0, 0, 0],
    Miel: [1, 3, 0, 0, 0],
    Frambuesa: [3, 0, 1, 0, 0],
    Rubor: [1, 0, 0, 3, 0],
    Melocotón: [2, 2, 0, 5, 0],
    Vainilla: [0, 2, 0, 5, 0],
    Granate: [4, 0, 0, 0, 1],
    Malva: [2, 0, 1, 4, 0],
    Ocaso: [4, 2, 0, 0, 1],
  },
  Océanos: {
    Laguna: [0, 1, 3, 0, 0],
    Índigo: [1, 0, 3, 0, 0],
    Espuma: [0, 1, 1, 6, 0],
    Celeste: [0, 0, 1, 3, 0],
    Abismo: [0, 0, 3, 0, 3],
    Turquesa: [0, 1, 3, 3, 0],
    Lavanda: [1, 0, 2, 5, 0],
    Marea: [0, 1, 6, 0, 1],
    Bruma: [1, 2, 4, 12, 1],
    Medianoche: [2, 0, 4, 0, 2],
  },
  Bosques: {
    Brote: [0, 3, 1, 0, 0],
    Hoja: [0, 1, 1, 0, 0],
    Oliva: [1, 2, 1, 0, 0],
    Menta: [0, 2, 2, 5, 0],
    Musgo: [0, 4, 2, 0, 1],
    Pino: [0, 2, 3, 0, 2],
    Liquen: [1, 4, 2, 5, 0],
    Corteza: [2, 3, 1, 0, 3],
    Champiñón: [2, 3, 1, 9, 1],
    Helecho: [0, 4, 4, 3, 2],
  },
  Minerales: {
    Teja: [2, 1, 1, 0, 0],
    Pizarra: [1, 1, 2, 0, 0],
    Ciruela: [1, 0, 1, 0, 0],
    Ocre: [1, 5, 0, 0, 1],
    Arena: [1, 3, 1, 8, 0],
    Cobre: [4, 4, 1, 2, 1],
    Cuarzo: [2, 1, 1, 9, 0],
    Amatista: [3, 0, 3, 3, 0],
    Hierro: [1, 1, 1, 1, 2],
    Plomo: [1, 1, 2, 5, 1],
  },
};
export const BOOK: Recipe[] = Object.entries(FAMILIES).flatMap(([family, recipes]) =>
  Object.entries(recipes).map(([name, paint]) => ({ name, family, paint, color: mix(paint) })),
);

/** De ×1 en un pigmento puro a ×3 en una mezcla viva y lejana a todos ellos. */
export function rarity(color: Lab): number {
  const away = Math.min(...PIGMENT_COLORS.map((p) => distance(p.lab, color)));
  return 1 + 2 * Math.min(1, away / 0.2) * Math.min(1, vividness(color) / 0.12);
}

export const dripSeconds = (level: number): number => 15 / (1 + 0.1 * level);
export const lift = (level: number): number => 1 + 0.05 * level;

/** `null` cuando la mejora ya está al máximo. */
export function cost(id: UpgradeId, level: number): number | null {
  const { base, growth, max } = UPGRADES[id];
  return level >= max ? null : Math.ceil(base * growth ** level - 1e-9);
}
