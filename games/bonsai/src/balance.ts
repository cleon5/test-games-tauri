export type Species = "olmo" | "pino" | "cerezo" | "arce";
export const SPECIES_IDS: readonly Species[] = ["olmo", "pino", "cerezo", "arce"];

export const SPECIES: Record<Species, { name: string; hint: string; price: number; growth: number; yield: number }> = {
  olmo: { name: "Olmo", hint: "Echa ramas más rápido que nadie", price: 0, growth: 1.25, yield: 1 },
  pino: { name: "Pino", hint: "Crece despacio y da el doble de savia", price: 40_000, growth: 0.75, yield: 2 },
  cerezo: { name: "Cerezo", hint: "Florece cada hora y sus pétalos son savia", price: 1_200_000, growth: 1, yield: 1.5 },
  arce: { name: "Arce rojo", hint: "Da el triple en otoño", price: 300_000_000, growth: 1, yield: 2 },
};

/** Segundos de crecimiento a paciencia ×1. */
export const LEAF_S = 30;
export const BRANCH_S = 300;
export const LEAVES_PER_BRANCH = 10;
/** Savia por minuto. */
export const LEAF_YIELD = 1;
export const BRANCH_YIELD = 5;

export const PATIENCE = { max: 10, perMinute: 0.2 };
/** A paciencia máxima crece el doble de rápido. */
export const growthSpeed = (patience: number) => 1 + (patience - 1) / (PATIENCE.max - 1);
export const afterTouch = (patience: number) => Math.max(1, patience / 2);

export const POTS = [
  { name: "Tiesto", room: 6, price: 0 },
  { name: "Maceta honda", room: 12, price: 4_000 },
  { name: "Bandeja esmaltada", room: 20, price: 300_000 },
  { name: "Bandeja antigua", room: 30, price: 15_000_000 },
  { name: "Losa de piedra", room: 42, price: 1_500_000_000 },
];

export const MAX_TREES = 6;
/** Precio de la siguiente maceta según cuántos árboles hay. Además cuesta un esqueje. */
export const PLANT_PRICES = [0, 15_000, 600_000, 25_000_000, 600_000_000, 6_000_000_000];

export const FERTILIZER = { step: 1.25, price: 150, growth: 2.6 };
export const fertilizerPrice = (level: number) => Math.round(FERTILIZER.price * FERTILIZER.growth ** level);

/** Horas que el jardín sigue solo con el juego cerrado. */
export const WATER_HOURS = [4, 8, 16, 24, 48];
export const WATER_PRICES = [90_000, 2_000_000, 80_000_000, 2_500_000_000];

export const SEASONS_PRICE = 60_000_000;
export const SEASON_S = 5 * 3600;
export const YEAR_S = 4 * SEASON_S;
export type Season = "primavera" | "verano" | "otoño" | "invierno";
export const SEASONS: readonly Season[] = ["primavera", "verano", "otoño", "invierno"];
export const SEASON_HINTS: Record<Season, string> = {
  primavera: "Todo crece un 50 % más rápido",
  verano: "Un 25 % más de savia",
  otoño: "El arce rojo da el triple",
  invierno: "La paciencia sube el doble de rápido",
};

export const BLOOM = { every: 3600, lasts: 300, bonus: 6 };
export const NEST = { every: [2400, 4800] as const, lasts: 4 * 3600, bonus: 1.5, branches: 5 };
export const MOON_BONUS = 3;
/** La luna llena sale con la medianoche del reloj y dura una hora. */
export const isFullMoon = (now: number) => new Date(now).getHours() === 0;

export const CONTEST = { branches: 8, bonus: 0.02 };
export const contestPoints = (form: number, branches: number, years: number) =>
  Math.max(1, Math.round(branches * (0.3 + 1.2 * (form / 10) ** 1.5) * (0.6 + 0.4 * Math.sqrt(years))));

/** Esquejes que salen de cortar una rama con todo lo que lleva. */
export const cuttingsFrom = (branches: number) => 1 + Math.floor((branches - 1) / 3);
