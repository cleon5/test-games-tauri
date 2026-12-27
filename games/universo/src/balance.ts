export type UpgradeId = "polvo" | "denso" | "gravedad" | "nuclear" | "oscura" | "planeta" | "estable";
export type Currency = "mass" | "energy" | "elements";

export interface Upgrade {
  name: string;
  currency: Currency;
  base: number;
  growth: number;
  max: number;
  /** Etapa en la que aparece. */
  stage: number;
}

/** Lo que hace cada una está escrito en `art.ts`, en la nota de su objeto. */
export const UPGRADES: Record<UpgradeId, Upgrade> = {
  polvo: { name: "Más polvo", currency: "mass", base: 15, growth: 1.4, max: 30, stage: 1 },
  denso: { name: "Materia densa", currency: "mass", base: 300, growth: 1.25, max: Infinity, stage: 3 },
  gravedad: { name: "Gravedad", currency: "energy", base: 400, growth: 2.1, max: 20, stage: 3 },
  nuclear: { name: "Fuerza nuclear", currency: "energy", base: 1200, growth: 2.1, max: 20, stage: 3 },
  oscura: { name: "Energía oscura", currency: "energy", base: 5000, growth: 2, max: 20, stage: 4 },
  planeta: { name: "Planeta", currency: "elements", base: 100, growth: 1.55, max: 24, stage: 5 },
  estable: { name: "Estabilizador", currency: "elements", base: 300, growth: 30, max: 3, stage: 5 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

/** El cajón, en unidades propias; el dibujo las escala. Las celdas cubren el más abierto. */
export const CELL = 3.125;
export const COLS = 46;
export const ROWS = 22;
export const HIGH = ROWS * CELL;
export const WIDEST = COLS * CELL;
export const BASE_WIDTH = 100;
export const NARROWEST = 30;
/** Lo que entra o sale en un segundo, como mucho. */
export const SLIDE_SPEED = 90;
/** Hasta dónde se abre con cada nivel de Energía oscura. */
export const widest = (dark: number): number => BASE_WIDTH + ((WIDEST - BASE_WIDTH) * dark) / UPGRADES.oscura.max;
export const MAX_GRAINS = 3000;
export const FIRST_GRAINS = 344;

/** Celdas a las que llega la gravedad. Con una sola, la primera estrella tardaría minutos. */
export const GRAVITY_REACH = 4;
export const NEBULA_GRAINS = 12;
export const NEBULA_BONUS = 10;
export const MASS_PER_GRAIN = 0.002;

/** Masa con la que se enciende una estrella. */
export const STAR_MASS = 60;
export const DEATH_RETURN = 0.5;
/** El polvo de una estrella muerta sale caliente y no forma otra hasta pasados estos segundos. */
export const HOT_SECONDS = 4;

const FLOW = 4;
const LIFE_SECONDS = 600;

/** El imán atrae polvo de fuera de la caja. En todas, `gravity` es su nivel, o 0 si está en la mesa. */
const attraction = (gravity: number): number => 1.05 ** gravity;
export const flow = (dust: number, gravity: number): number => (FLOW + dust) * attraction(gravity);
/** Con cuánta fuerza tira la masa. */
export const PULL = 0.3;
export const density = (level: number): number => 1.1 ** level;

/** Granos por segundo que llegan en nubes, según los niveles de cajón que tengas fuera. */
export const cloudFlow = (dark: number, gravity: number): number => 0.5 * dark * attraction(gravity);
/** Tan apretada que se enciende casi entera. */
export const CLOUD = { grains: 70, radius: 3.5, margin: 10 };

/** Masa con la que una estrella muere como supernova, y con la que deja un agujero negro. */
export const SUPERNOVA_MASS = 300;
export const HOLE_MASS = 500;
export const HOLE_SECONDS = 30;
export const ELEMENTS_PER_MASS = 0.01;
/** Elementos con los que empiezan los planetas. */
export const PLANETS_AT = 100;
export const PLANET_ELEMENTS = 0.05;
export const PLANETS_PER_STAR = 3;

/** Energía por segundo: el doble de masa da cuatro veces más. */
export const brightness = (mass: number, nuclear: number): number => (mass / STAR_MASS) ** 2 * 1.12 ** nuclear;

/** Segundos que viviría una estrella si no creciera: el doble de masa vive casi tres veces menos. */
export const lifetime = (mass: number, nuclear: number): number =>
  (LIFE_SECONDS * 0.93 ** nuclear) / (mass / STAR_MASS) ** 1.5;

/** Radio en el que una estrella traga polvo. */
export const starRadius = (mass: number): number => 1.5 * Math.cbrt(mass / STAR_MASS);

/** `null` cuando la mejora ya está al máximo. */
export function cost(id: UpgradeId, level: number): number | null {
  const { base, growth, max } = UPGRADES[id];
  return level >= max ? null : Math.ceil(base * growth ** level - 1e-9);
}

/** Mientras aprietas: hasta dónde llega el dedo y a qué distancia una estrella cuenta como suya. */
export const FINGER = { reach: 19.5, lights: 9 };
/** El imán además tira del polvo cercano. */
export const MAGNET = { reach: 26, force: 70 };
/** Bajo la lupa, el doble de energía y un 40 % menos de vida. */
export const LENS = { reach: 10, energy: 2, life: 0.6 };
/** Cuántas hay, segundos que arde una y que tarda en volver, y lo que prende: granos, a qué distancia, y cerca de qué estrella. */
export const MATCHES = { count: 4, burns: 9, every: 120, grains: 20, reach: 6, star: 5 };
/** Al comprarla, raspa sobre la caja. */
export const CHALK = { grains: 40, seconds: 0.8 };
/** Segundos de producción media que se pagan por prender una estrella, como mucho cada `gap`, y por estallarla. */
export const PRIZE = { lit: 5, gap: 6, burst: 60 };
/** Una clavada no muere nunca: más grande, daría ella sola más energía que el resto de la caja. */
export const PIN_BELOW = 500;
export const HOLE_REACH = 3.7;
/** Dos estrellas se tocan a esta parte de la suma de sus radios. */
export const TOUCH = 1.3;
