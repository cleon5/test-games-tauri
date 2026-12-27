export type UpgradeId = "condensacion" | "viento" | "aljibe" | "canal" | "cristal" | "guante" | "gordas";

export interface Upgrade {
  /** Objeto de la cocina que la representa. */
  name: string;
  effect: string;
  base: number;
  growth: number;
  /** Sin tope si falta. */
  max?: number;
}

export const UPGRADES: Record<UpgradeId, Upgrade> = {
  condensacion: { name: "Tetera", effect: "Más vaho: cada gota lleva más agua", base: 10, growth: 1.15 },
  viento: { name: "Ventilador", effect: "Sopla a un cacharro parte de lo que caería fuera", base: 50, growth: 1.8, max: 10 },
  aljibe: { name: "Embudo", effect: "Aprovechas un 10 % más de agua", base: 100, growth: 1.25 },
  canal: { name: "Trapo", effect: "Un camino más en el vaho", base: 3000, growth: 36, max: 4 },
  cristal: { name: "Gafas", effect: "Cabe más cristal y caen más gotas", base: 10_000, growth: 8, max: 6 },
  guante: { name: "Guante", effect: "Tu dedo aguanta más, y lo que sueltas vale más", base: 25_000, growth: 11, max: 5 },
  gordas: { name: "Vela", effect: "Cristal encerado: cada gota trae el doble de agua", base: 40_000, growth: 100, max: 3 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export type Levels = Record<UpgradeId, number>;

/** Tamaño del cristal sin mejoras, en píxeles de la ventana abierta. Los canales se guardan en esta escala. */
export const GLASS = { width: 520, height: 344 };
/** Arriba no nacen gotas: ahí se escribe con el dedo. */
export const DRY = 84;
/** Un camino tampoco empieza por encima de esto. */
export const PATH_TOP = 70;
export const MAX_DROPS = 300;
export const START_DROPS = 70;
/** La partida empieza a estos segundos de la primera caída. */
export const HEAD_START_SECONDS = 10;
export const SLIDE_SPEED = 95;
export const BIG_CHAIN = 45;

const DROPS_PER_SECOND = 5;
/** Litros por segundo que llueven sin mejoras. */
const RAIN_WATER = 0.5;

export const KNOCK_SECONDS = 60;
/** Segundos de lluvia que suelta de golpe. */
export const KNOCK_RAIN_SECONDS = 5;
/** Tamaño desde el que cae una gota con el golpe. */
export const KNOCK_UNITS = 4;
/** Parte de su cadena que cada gota suma a la del golpe. */
export const KNOCK_SHARE = 0.25;

export const CHANNEL_LENGTH = 2 * GLASS.height;
/** Un trazo más corto es un clic con el pulso flojo, no un canal. */
export const MIN_CHANNEL = 55;
export const channelGrab = (radius: number): number => radius * 0.6 + 5;

/** Desde esta parte de lo que aguanta el dedo, la gota tiembla. */
export const TREMBLE = 0.72;

export const GOLDEN_BONUS = 10;
export const RAINBOW_BONUS = 2;
export const RAINBOW_SECONDS = 60;
export const BUG_SECONDS = 15;
export const BUG_PRIZE_SECONDS = 300;
export const HAIL_STONES = 10;
export const DROPS_PER_STONE = 4;
/** El granizo entero trae el agua de estos segundos de lluvia. */
export const HAIL_RAIN_SECONDS = 60;

/** Gotas juntas desde las que pesa demasiado y resbala. */
export const SLIDE_UNITS = 16;
const FIRST_RADIUS = 8.5;
const RADIUS_PER_DOUBLING = 4.2;

/** Hasta que resbala crece como una esfera; después engorda despacio, para no tapar el cristal. */
export const radius = (units: number): number =>
  units <= SLIDE_UNITS
    ? FIRST_RADIUS * Math.cbrt(units)
    : FIRST_RADIUS * Math.cbrt(SLIDE_UNITS) + RADIUS_PER_DOUBLING * Math.log2(units / SLIDE_UNITS);

/** Una cadena más larga siempre vale más, pero cada gota añade menos que la anterior. */
export const chainBonus = (chain: number): number => 1 + 0.3 * Math.sqrt(chain);

/** Cuánto mide el cristal respecto al inicial, a lo largo y a lo alto. */
export const glassScale = (cristal: number): number => Math.sqrt(1.2 ** cristal);
/** Gotas que nacen por segundo: solo cambia con el tamaño del cristal. */
export const dropsPerSecond = (cristal: number): number => DROPS_PER_SECOND * 1.2 ** cristal;
/** Litros que lleva una gota recién nacida. */
export const dropWater = ({ condensacion, gordas }: Pick<Levels, "condensacion" | "gordas">): number =>
  ((1 + condensacion) * RAIN_WATER * 2 ** gordas) / DROPS_PER_SECOND;
export const channelsAllowed = (canal: number): number => 1 + canal;
/** Gotas juntas que aguanta el dedo antes de que se escapen. */
export const holdLimit = (guante: number): number => 60 * 1.35 ** guante;
/** Lo que vale de más una gota soltada a mano en un cacharro. */
export const handBonus = (guante: number): number => 1.5 + 0.1 * guante;
export const fanChance = (viento: number): number => 0.1 * viento;

/** `null` cuando ya no hay más niveles. */
export function cost(id: UpgradeId, level: number): number | null {
  const { base, growth, max = Infinity } = UPGRADES[id];
  return level >= max ? null : Math.ceil(base * growth ** level - 1e-9);
}
