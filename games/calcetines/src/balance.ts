import type { UpgradeId } from "./worlds.ts";

export const UPGRADES: Record<UpgradeId, { base: number; growth: number; max: number }> = {
  portal: { base: 60, growth: 6.5, max: 5 },
  almacen: { base: 90, growth: 3.4, max: 6 },
  pelusas: { base: 180, growth: 7, max: 4 },
  suavizante: { base: 400, growth: 6, max: 5 },
  informantes: { base: 500, growth: 10, max: 3 },
  secadora: { base: 1200, growth: 8, max: 4 },
};

export interface MarketDef {
  name: string;
  /** Con artículo, para los titulares. */
  the: string;
  keeper: string;
  about: string;
  /** Lo que cuesta el contacto. El primero lo conoce todo el mundo. */
  price: number;
  /** Segundos por la calle. */
  long: number;
  risk: number;
  /** Cuánto se mueven sus precios cada minuto. */
  nerves: number;
  pays: number;
  /** Cuánto paga por un juego, respecto a lo normal. */
  sets: number;
  /** Lo que paga de más por uno suelto de cada tipo. */
  loose: readonly number[];
}
export const MARKETS: readonly MarketDef[] = [
  { name: "Tianguis del Tambor", the: "el Tianguis del Tambor", keeper: "Doña Pinza", about: "Compra de todo y no pregunta", price: 0, long: 6, risk: 0.07, nerves: 0.1, pays: 1, sets: 1, loose: [1, 1, 1, 1, 1, 1] },
  { name: "El Rincón del Impar", the: "el Rincón del Impar", keeper: "Madame Polilla", about: "Colecciona rarezas sueltas, una de cada una", price: 220, long: 9, risk: 0.17, nerves: 0.15, pays: 1, sets: 0.45, loose: [0.8, 1.6, 2.6, 3.4, 4.2, 5] },
  { name: "Muelle del Desagüe", the: "el Muelle del Desagüe", keeper: "Don Títere", about: "Paga más que nadie, cuando paga", price: 6000, long: 14, risk: 0.27, nerves: 0.24, pays: 1.2, sets: 1.1, loose: [1, 1, 1, 1, 1, 1] },
];
/** Madame Polilla ya tiene uno de esos. */
export const REPEATED = 0.3;
export const REPEATED_MEMORY = 24;

export type Route = "calle" | "ducto";
/** El ducto es casi seguro, pero tarda: el precio puede cambiar en el camino. */
export const DUCT = { slow: 3, risk: 0.12 } as const;
export const COURIERS = 1;
export const BAG = 4;
export const SLOTS = 8;
export const SLOTS_PER_LEVEL = 3;
/** Desde este nivel, las pelusas emparejan solas los dos tipos más comunes. */
export const TIDY_LEVEL = 2;

/** Los primeros caen seguidos: nadie espera medio minuto para empezar. */
export const FIRST_EVERY = [1.5, 5, 7, 9, 12, 16, 22] as const;
/** Tipo de los primeros en caer: el tercero hace pareja con el primero. */
export const FIRST_KINDS = [0, 1, 0, 0, 1] as const;
export const KICK_S = 3;
export const KICKS = 4;
export const DRYER_S = [0, 100, 75, 55, 40] as const;
/** Cuántos dibujos distintos circulan a la vez de cada tipo. */
export const POOL = [4, 4, 3, 3, 2, 1] as const;
/** Un dibujo deja de circular tras caer tantas veces por pieza del juego. */
export const POOL_LIFE = 3;
export const LUCK = 0.08;
/** Un legendario colgado trae suerte: quedártelo también cuenta. */
export const CHARM = 1.5;

/** Los precios cambian cada minuto; cada cinco, uno sube a su pico y baja. */
export const TICK_S = 60;
export const HISTORY = 12;
export const PEAK_SHAPE = [1.35, 1.85, 2.7, 1.6, 1.2] as const;
export const DRIFT = 0.55;
export const PULL = 0.16;
export const SWING = 0.85;
/** Todo lo que infla un precio a la vez, como mucho. */
export const MAX_BOOST = 15;
export const GLUT = { loose: 0.015, set: 0.04, fade: 0.25, max: 0.5 } as const;

export const DAY_BOOST = 1.5;
export const FAME = 0.3;
/** Vender por encima de lo normal afina el olfato; por debajo, se pierde. */
export const NOSE = { good: 1.4, bad: 1, step: 0.05, max: 10 } as const;

export const STOP_S = 12;
export const BRIBE = 0.3;
export const RUN = { chance: 0.6, pay: 1.5 } as const;

export const EVENTS = {
  moda: { lasts: 15 * 60, boost: 3 },
  navidad: { lasts: 8 * 60, boost: 10, drops: 5 },
  redada: { lasts: 5 * 60, boost: 1.5, risk: 2.5 },
  famoso: { lasts: 5 * 60, boost: 8 },
} as const;
export type EventId = keyof typeof EVENTS;
/** Los primeros sucesos van en este orden y antes, para que se vean. */
export const FIRST_EVENTS: { id: EventId; after: number }[] = [{ id: "famoso", after: 5 * 60 }, { id: "moda", after: 8 * 60 }, { id: "redada", after: 14 * 60 }];
export const EVENT_GAP_MIN = [11, 20] as const;
export const FIRST_NEWS_S = 200;

/** Con el tendedero lleno, el ropavejero se lleva lo que cae. */
export const RAGMAN = 0.6;
/** El encargado de un mundo que no miras vende como el ropavejero, y se queda la mitad. */
export const DEPUTY = 0.5;
export const WORLD_COST = 1_200_000;
export const MAX_AWAY_H = 8;
