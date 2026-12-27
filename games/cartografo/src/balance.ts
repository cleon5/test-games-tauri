import type { Good } from "./world.ts";

export type Price = Partial<Record<Good | "oro", number>>;

export type TripKind = "cartografia" | "carga" | "leyenda";
export const TRIPS: Record<TripKind, { name: string; does: string; sight: number; loot: number; map: number; clues: number }> = {
  cartografia: { name: "Cartografía", does: "Aclara mucha más niebla", sight: 1.35, loot: 0.6, map: 1, clues: 0 },
  carga: { name: "Carga", does: "Trae el triple de bienes", sight: 0.8, loot: 3, map: 0.7, clues: 0 },
  leyenda: { name: "Leyenda", does: "Vuelve siempre con un rumor", sight: 0.8, loot: 0.6, map: 0.7, clues: 1 },
};
export const TRIP_KINDS = Object.keys(TRIPS) as TripKind[];

/** Unidades de mapa por segundo, ida y vuelta: 520 de distancia en una hora. */
export const SPEED = 1040 / 3600;
export const TRIP_S = { min: 15 * 60, max: 60 * 60 };
/** Los primeros viajes son por aguas conocidas: enseñan el juego en unos minutos. */
export const QUICK_S = [40, 150, 360, 600] as const;
export const SIGHT = { base: 13, step: 0.6 };
/** El destino se mira con más calma. */
export const GOAL_SIGHT = 1.8;

/** Oro por casilla de mapa nueva. */
export const GOLD_PER_CELL = 0.16;
export const GOLD_PER_ISLAND = 22;
/** Lo que multiplica un viaje a un rumor. */
export const RUMOR_BONUS = 2.5;
export const MAX_RUMORS = 6;
export const MAX_MAPS = 3;
/** A esta distancia del punto señalado se da con lo que había. */
export const FOUND_WITHIN = 30;

export type UpgradeId = "velas" | "cartografos" | "bodega" | "barco" | "mercantes";
interface Upgrade {
  name: string;
  effect: string;
  price: Price;
  growth: number;
  max: number;
}
export const UPGRADES: Record<UpgradeId, Upgrade> = {
  velas: { name: "Mejores velas", effect: "Los barcos van un 7 % más rápido y llegan más lejos", price: { oro: 70, madera: 8 }, growth: 2.1, max: 12 },
  cartografos: { name: "Otro cartógrafo", effect: "Cada viaje aclara una franja más ancha", price: { oro: 60, especias: 6 }, growth: 2.3, max: 10 },
  bodega: { name: "Bodega más honda", effect: "Un 20 % más de oro y bienes en cada regreso", price: { oro: 80, madera: 6, piedra: 5 }, growth: 2, max: 12 },
  barco: { name: "Otro barco", effect: "Una expedición más a la vez", price: { oro: 90, madera: 10 }, growth: 15, max: 3 },
  mercantes: { name: "Otro mercante", effect: "Una ruta comercial más", price: { oro: 130, madera: 10, especias: 6 }, growth: 5, max: 5 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

export const PORT = { price: { oro: 90, madera: 10, piedra: 8 } as Price, growth: 1.8 };
export const LIGHT = { price: { oro: 60, piedra: 12 } as Price, growth: 1.55, radius: 84, growS: 3 * 3600 };

/** Bienes por minuto que da cada puerto. */
export const PORT_GOODS = 0.12;
export const ROUTE = { base: 0.4, perUnit: 1 / 330, mixed: 1.5 };
/** Las rutas pagan como mucho estas horas de ausencia. */
export const AWAY_CAP_H = 8;

export const STORM_CHANCE = 0.13;
export const RUMOR_CHANCE = 0.55;
/** En los puertos se habla de una maravilla nueva al día. Algo menos de 24 h: así no se retrasa cada día un poco. */
export const WONDER_TALE_S = 22 * 3600;

/** Segundos con la franja a la vista entre un suceso y el siguiente. */
export const BOTTLE_S = { first: 5 * 60, every: 40 * 60 };
export const GHOST_S = { first: 18 * 60, every: 45 * 60 };

/** El catalejo: cuántas miradas guarda, cada cuánto gana una, lo que dura y lo que brilla en cada una. */
export const LENS = { max: 3, every: 15 * 60, seconds: 12, radius: 66, finds: 3 };
/** Lo que vale cada cosa que flota, en premios. */
export const FLOTSAM = 0.4;

/** Tentar a la suerte tras un cruce: qué parte sale bien y a cuántos premios sube el bote. */
export const DARE = [{ odds: 0.7, pot: 1 }, { odds: 0.55, pot: 2.2 }, { odds: 0.4, pot: 5 }] as const;

/** Encargos de las islas. Piden más cuantas más islas conoces; `gold` va en premios. */
export const ORDERS = { max: 3, first: 5 * 60, every: 2.5 * 3600, base: 8, perIsland: 2, gold: 6, chart: 64, perLegend: 5 };

/** Parte del mundo que hay que haber visto para empezar otra era. */
export const ERA_SHARE = 0.5;

export type LegacyId = "vientos" | "ojo" | "herencia" | "astillero" | "fama" | "oido";
export const LEGACIES: Record<LegacyId, { name: string; effect: string; max: number; cost: number }> = {
  vientos: { name: "Vientos amigos", effect: "Barcos un 12 % más rápidos", max: 5, cost: 2 },
  ojo: { name: "Buen ojo", effect: "Aclaras una franja más ancha", max: 5, cost: 2 },
  herencia: { name: "Cofre de familia", effect: "Empiezas cada era con más oro y bienes", max: 4, cost: 1 },
  astillero: { name: "Astillero propio", effect: "Empiezas cada era con un barco más", max: 2, cost: 5 },
  fama: { name: "Fama en los puertos", effect: "Las rutas pagan un 25 % más", max: 6, cost: 2 },
  oido: { name: "Oído fino", effect: "Más rumores en cada regreso", max: 3, cost: 3 },
};
export const LEGACY_IDS = Object.keys(LEGACIES) as LegacyId[];
/** Cada leyenda ganada, gastada o no, suma esto al oro. */
export const GOLD_PER_LEGEND = 0.01;

/** Los bienes suben más despacio que el oro: no salen de las rutas. */
const GOODS_GROWTH = 0.6;
const round = (value: number): number => (value < 100 ? Math.ceil(value) : Math.ceil(value / 5) * 5);
export function priceAt(price: Price, growth: number, level: number): Price {
  const out: Price = {};
  for (const [key, value] of Object.entries(price)) out[key as Good | "oro"] = round(value * (key === "oro" ? growth : 1 + (growth - 1) * GOODS_GROWTH) ** level);
  return out;
}
export const upgradePrice = (id: UpgradeId, level: number): Price => priceAt(UPGRADES[id].price, UPGRADES[id].growth, level);
