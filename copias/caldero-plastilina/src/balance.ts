import type { BrothId } from "./broths.ts";
import type { Hue } from "./brew.ts";
import type { Kind, WitchId } from "./recipes.ts";

/** Destellos por segundo de cada celda, según su color. */
export const YIELD: Readonly<Record<Hue, number>> = { 1: 0.00008, 2: 0.00008, 3: 0.00008, 4: 0.00024, 5: 0.00024, 6: 0.00024, 7: 0.0008 };

/** Medidas por cuenco, y segundos que tarda en volver cada una. */
export const JAR = { max: 4, recharge: 12 };

/** Lo que paga una poción, en segundos de lo que rinde el caldero al embotellarla. */
export const PAY_S = { 1: 180, 2: 240, 3: 320 } as const;
export const PAY_MIN = 4;
export const FIRST_PAYS = 2;
/** Una tinta sola no hay que mezclarla, y una veta sale sin remover: pagan una parte. */
export const KIND_PAYS: Readonly<Record<Kind, number>> = { pura: 0.25, mezcla: 1, media: 1, veta: 0.5, tresvetas: 0.8, doble: 1.2, seis: 1, luzcolor: 1, luz: 1.2 };
/** Las pociones de lunas más crecidas pagan más. */
export const MOON_PAYS: readonly number[] = [1, 2, 4, 7, 9];
export const MESS = { seconds: 20, min: 1 };

export const UPGRADES = {
  lena: { name: "Leña", cost: 40, growth: 1.6, produce: 1.2 },
  despensa: { name: "Despensa", cost: 60, growth: 2.1, recharge: 0.9 },
} as const;
export type UpgradeId = keyof typeof UPGRADES;
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export const upgradeCost = (id: UpgradeId, level: number): number => UPGRADES[id].cost * UPGRADES[id].growth ** level;

export interface Moon {
  name: string;
  /** Cómo salen sus pociones, en una frase. */
  how: string;
  /** Lo que pide para crecer. La llena lo pide para el aquelarre. */
  goal: { cost: number; potion: string };
}
export const MOONS: readonly Moon[] = [
  { name: "Luna nueva", how: "Un color solo, o dos a partes iguales y bien mezclados.", goal: { cost: 600, potion: "morada" } },
  { name: "Luna creciente", how: "Más de un color que del otro: queda la mitad sin mezclar.", goal: { cost: 12_000, potion: "noche" } },
  { name: "Cuarto creciente", how: "Vetas: cada color por su lado, y no remuevas.", goal: { cost: 130_000, potion: "arlequin" } },
  { name: "Luna gibosa", how: "Dos mezclas a la vez: haz una, y cuando esté, echa la otra.", goal: { cost: 800_000, potion: "pavo" } },
  { name: "Luna llena", how: "Una mezcla y el color que le falta dan luz: naranja con azul, verde con roja, morada con amarilla.", goal: { cost: 4_000_000, potion: "luna" } },
];
/** Estrellas que tiene que tener la poción de la luna. */
export const MOON_STARS = 2;

/** Lo que cambia según qué bruja manda. En la luna nueva no manda ninguna. */
export const BOSS = {
  retama: { alone: 1.3, rest: 2.5 },
  centella: { yours: 1.3, recharge: 0.8 },
  bruma: { price: 0.88 },
};
export const BOSS_SAYS: Readonly<Record<WitchId, string>> = {
  retama: "Lo que hacen solas paga un 30 % más, y remueven más a menudo.",
  centella: "Lo que haces tú paga un 30 % más, y los cuencos se llenan antes.",
  bruma: "Todo cuesta un 12 % menos.",
};

/** Dos por luna, y se quedan colgados del borde hasta el aquelarre. */
export const AMULET_IDS = ["cuchara", "embudo", "fuelle", "colador", "reloj", "trebol", "cascabel", "lacre", "espejo", "vela"] as const;
export type AmuletId = (typeof AMULET_IDS)[number];
export const AMULETS: Readonly<Record<AmuletId, { moon: number; name: string; says: string; cost: number }>> = {
  cuchara: { moon: 1, name: "Cuchara de encina", says: "al soltarla sigue sola el triple de rato", cost: 150 },
  embudo: { moon: 1, name: "Embudo", says: "caben 6 en cada cuenco", cost: 400 },
  fuelle: { moon: 2, name: "Piedra de lumbre", says: "lo que hierve rinde un 50 % más", cost: 1_500 },
  colador: { moon: 2, name: "Colador", says: "un mejunje paga como una poción de una estrella", cost: 3_000 },
  reloj: { moon: 3, name: "Reloj de arena", says: "sin remover, los colores tardan el doble en mezclarse", cost: 9_000 },
  trebol: { moon: 3, name: "Trébol", says: "una de cada cinco pociones paga el doble", cost: 16_000 },
  cascabel: { moon: 4, name: "Cascabel", says: "el gato viene el doble de veces", cost: 50_000 },
  lacre: { moon: 4, name: "Lacre rojo", says: "las de tres estrellas pagan la mitad más", cost: 100_000 },
  espejo: { moon: 5, name: "Espejo de mano", says: "las pociones de luz pagan la mitad más", cost: 300_000 },
  vela: { moon: 5, name: "Vela gorda", says: "las brujas echan la comida el doble de rápido", cost: 600_000 },
};
export const CHARMS = { coast: 3, jar: 6, bellows: 1.5, calm: 0.5, lucky: 0.2, bell: 0.5, seal: 1.5, mirror: 1.5, candle: 0.5 };

/** El gato salta al borde cada tanto. Espantarlo paga segundos de lo que rinde el caldero. */
export const CAT = { every: [1200, 1800], first: 420, warns: 14, stirs: 6, speed: 3.4, pays: 150, min: 5 } as const;
/** Radio del rayo, en celdas. */
export const BOLT_REACH = 14;
/** Tu primera botella tras un rato sin tocar nada paga más, hasta esto, al cabo de estos segundos. */
export const REST = { pays: 3, seconds: 240 };
/** Lo que añade quien recibe justo lo que había pedido. */
export const TIP = 1.25;
/** El fuego sube con el fuelle y baja solo. Al remover funde los colores cercanos; en reposo también se nota algo. Si se pasa, se sale. */
export const FIRE = { puff: 0.27, cools: 0.05, over: 1.2, after: 0.35, tries: 70_000, calm: 3 };
/** Lo que pagan los juguetes, en segundos de lo que rinde el caldero, y como poco un destello. */
export const TOYS = { bubble: 0.4, bat: 10, moon: 15, reaction: 20 };
/** Con el caldero vacío, pagan como si rindiera esto por segundo, sin contar mejoras. */
export const TOY_PACE = 0.3;
export type ToyId = keyof typeof TOYS;
/** Cada aquelarre deja una estrella que sube todo. */
export const COVEN_PAYS = 1.08;

/** Segundos sin tocar nada para que trabajen ellas; la primera vez esperan más. */
export const IDLE_S = 20;
export const IDLE_FIRST_S = 45;
export const CREW = {
  /** Lo que ellas embotellan paga una parte: si no, no hacer nada rendiría como jugar. */
  pays: 0.45,
  /** Entre medida y medida. */
  pour: 2.2,
  /** Remueven la mitad del tiempo. */
  stir: 5,
  rest: 5,
  speed: 2.8,
  /** La segunda tanda va cuando queda poca tinta sin mezclar, o cuando se cansan de esperar. */
  unmixed: 0.15,
  patience: 60,
  /** Antes de embotellar remueven al menos una vez. */
  least: 14,
  /** Cuándo se conforman con una estrella, y cuándo embotellan lo que haya. */
  settle: 170,
  giveUp: 300,
  /** Lo que aguantan con lo que tú dejaste a medias. */
  leftover: 80,
  /** Lo que miran a quien ha bebido antes de seguir. */
  gape: 8,
};
export const AWAY_CAP_S = 8 * 3600;

export interface Solo {
  seconds: number;
  earned: number;
  pays: number;
  /** Parte de las veces que sale con tres estrellas, y con dos al menos. */
  three: number;
  two: number;
}
/**
 * Lo que tardan solas en hacer cada clase de poción y lo que rinde el caldero mientras tanto, sin leña ni luna.
 * Cambiar de colores no cambia el tiempo. Medido con 32 pociones por clase y caldo. Si cambian el líquido o las recetas, hay que volver a medirlo con `simular --solas`.
 */
export const SOLO: Readonly<Record<BrothId, Readonly<Record<Kind, Solo>>>> = {
  pozo: {
    pura: { seconds: 24.9, earned: 1.2, pays: 28, three: 1, two: 1 },
    mezcla: { seconds: 107.3, earned: 20.7, pays: 65.5, three: 0, two: 1 },
    media: { seconds: 66.2, earned: 9.3, pays: 48.6, three: 0, two: 1 },
    veta: { seconds: 25.8, earned: 2.3, pays: 67.5, three: 0.31, two: 1 },
    tresvetas: { seconds: 22.5, earned: 1.5, pays: 46, three: 0.06, two: 1 },
    doble: { seconds: 195.4, earned: 77.6, pays: 134, three: 0, two: 0.75 },
    seis: { seconds: 156.2, earned: 62.1, pays: 42.5, three: 0.03, two: 0.56 },
    luzcolor: { seconds: 222.9, earned: 121.1, pays: 170.1, three: 0, two: 0.28 },
    luz: { seconds: 240, earned: 206, pays: 318, three: 0, two: 0.55 },
  },
  leche: {
    pura: { seconds: 24.9, earned: 1.2, pays: 28, three: 1, two: 1 },
    mezcla: { seconds: 128.4, earned: 25.1, pays: 62.9, three: 0, two: 0.88 },
    media: { seconds: 80.1, earned: 11.6, pays: 48.7, three: 0, two: 1 },
    veta: { seconds: 25.8, earned: 2.3, pays: 62.2, three: 0.13, two: 1 },
    tresvetas: { seconds: 22.5, earned: 1.5, pays: 44.1, three: 0, two: 1 },
    doble: { seconds: 215.9, earned: 86.6, pays: 129.5, three: 0, two: 0.63 },
    seis: { seconds: 114.2, earned: 41, pays: 51.7, three: 0, two: 0.72 },
    luzcolor: { seconds: 238.3, earned: 127.3, pays: 153.7, three: 0, two: 0.31 },
    luz: { seconds: 242.4, earned: 201.9, pays: 304.7, three: 0, two: 0.38 },
  },
  ortigas: {
    pura: { seconds: 24.9, earned: 1.2, pays: 28, three: 1, two: 1 },
    mezcla: { seconds: 101.9, earned: 19.4, pays: 65.4, three: 0, two: 1 },
    media: { seconds: 72.2, earned: 10.3, pays: 48.6, three: 0, two: 1 },
    veta: { seconds: 25.8, earned: 2.4, pays: 74.1, three: 0.53, two: 1 },
    tresvetas: { seconds: 22.5, earned: 1.5, pays: 51.1, three: 0.31, two: 1 },
    doble: { seconds: 209.6, earned: 86.6, pays: 129.5, three: 0, two: 0.69 },
    seis: { seconds: 147, earned: 58.5, pays: 45.6, three: 0.03, two: 0.59 },
    luzcolor: { seconds: 226.3, earned: 122.2, pays: 157.9, three: 0, two: 0.38 },
    luz: { seconds: 230.7, earned: 195, pays: 328.7, three: 0, two: 0.53 },
  },
  tormenta: {
    pura: { seconds: 24.9, earned: 1.2, pays: 28, three: 1, two: 1 },
    mezcla: { seconds: 105.7, earned: 20.4, pays: 65.4, three: 0, two: 1 },
    media: { seconds: 68.4, earned: 9.7, pays: 48.5, three: 0, two: 1 },
    veta: { seconds: 25.8, earned: 2.3, pays: 69, three: 0.38, two: 1 },
    tresvetas: { seconds: 22.5, earned: 1.5, pays: 46, three: 0.06, two: 1 },
    doble: { seconds: 227.9, earned: 96.1, pays: 121.7, three: 0, two: 0.56 },
    seis: { seconds: 121.8, earned: 45.7, pays: 52.9, three: 0.06, two: 0.69 },
    luzcolor: { seconds: 223.5, earned: 120.7, pays: 156.2, three: 0, two: 0.41 },
    luz: { seconds: 247.5, earned: 219.2, pays: 300.5, three: 0, two: 0.5 },
  },
};
/** Con Retama al mando, lo que tardan las que hay que remover. */
export const RETAMA_HASTE = 0.83;
