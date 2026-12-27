/** Los mundos de cosas perdidas. Cada uno tiene su moneda, sus precios y una regla propia. */
export type WorldId = "calcetines" | "tapas" | "ligas" | "controles";
export type UpgradeId = "portal" | "secadora" | "almacen" | "pelusas" | "informantes" | "suavizante";
export const UPGRADE_IDS: UpgradeId[] = ["portal", "secadora", "almacen", "pelusas", "informantes", "suavizante"];

export interface Kind {
  name: string;
  /** En plural y con artículo, para los titulares: «las rayas». */
  many: string;
  /** Lo que vale uno suelto en un día normal. */
  base: number;
  /** De cada cien, cuántos caen de este tipo. */
  weight: number;
}

export interface WorldDef {
  id: WorldId;
  name: string;
  thing: { one: string; many: string; fem: boolean };
  coin: { one: string; many: string };
  /** Cuántos iguales hacen un juego, cómo se llama y cuántas veces vale lo que uno suelto. */
  set: { size: number; name: string; many: string; pay: number };
  /** Segundos entre cosas que caen, por portal. */
  every: number;
  /** Cuánto más cara es aquí cada mejora. */
  costs: number;
  /** Cuánto se mueven los precios respecto al primer mundo. */
  nerves: number;
  rule: { id: "ninguna" | "mayoreo" | "estiron" | "nervios"; text: string };
  kinds: readonly Kind[];
  /** Cuántos dibujos distintos hay de cada tipo. Dos que se ven iguales tienen el mismo número y hacen juego. */
  looks: readonly number[];
  upgrades: Record<UpgradeId, string>;
}

/** El cuarto tipo es el navideño en todos los mundos, y el último, el legendario. */
export const FESTIVE = 3;
export const LEGEND = 5;
/** Estambres que hay: el número del dibujo, módulo esto, da el color principal. */
export const HUES = 14;

const kinds = (...list: [name: string, many: string][]): Kind[] => {
  const base = [5, 12, 30, 80, 220, 4000];
  const weight = [60, 24, 10, 4.2, 1.6, 0.05];
  return list.map(([name, many], i) => ({ name, many, base: base[i]!, weight: weight[i]! }));
};

export const WORLDS: readonly WorldDef[] = [
  {
    id: "calcetines", name: "Calcetines",
    thing: { one: "calcetín", many: "calcetines", fem: false },
    coin: { one: "botón", many: "botones" },
    set: { size: 2, name: "par", many: "pares", pay: 5 },
    every: 30, costs: 1, nerves: 1,
    rule: { id: "ninguna", text: "Un par vale por cinco sueltos" },
    kinds: kinds(["Algodón común", "los de algodón"], ["De rayas", "las rayas"], ["De rombos", "los rombos"], ["Navideño", "los navideños"], ["De dedos", "los de dedos"], ["De la suerte", "los de la suerte"]),
    looks: [12, 84, 84, 6, 84, 1],
    upgrades: { portal: "Otra lavadora", secadora: "Secadora", almacen: "Más tendedero", pelusas: "Pelusa mensajera", informantes: "Informantes", suavizante: "Suavizante" },
  },
  {
    id: "tapas", name: "Tapas de bolígrafo",
    thing: { one: "tapa", many: "tapas", fem: true },
    coin: { one: "clip", many: "clips" },
    set: { size: 3, name: "estuche", many: "estuches", pay: 13 },
    every: 24, costs: 1.6, nerves: 1,
    rule: { id: "mayoreo", text: "Mayoreo: cada tapa del mismo tipo en un envío sube el pago 12\u00a0%" },
    kinds: kinds(["De oficina", "las de oficina"], ["Mordida", "las mordidas"], ["De gel", "las de gel"], ["Navideña", "las navideñas"], ["De plumón", "las de plumón"], ["De pluma fuente", "las de pluma fuente"]),
    looks: [12, 14, 14, 14, 14, 1],
    upgrades: { portal: "Otra mochila", secadora: "Cajón del escritorio", almacen: "Más cordel", pelusas: "Pelusa mensajera", informantes: "Informantes", suavizante: "Tinta fresca" },
  },
  {
    id: "ligas", name: "Ligas para el pelo",
    thing: { one: "liga", many: "ligas", fem: true },
    coin: { one: "pasador", many: "pasadores" },
    set: { size: 2, name: "par", many: "pares", pay: 5 },
    every: 24, costs: 5, nerves: 0.9,
    rule: { id: "estiron", text: "Se estiran: colgadas suben hasta valer 2,6 veces más a los 12 minutos, y luego se aflojan" },
    kinds: kinds(["Negra común", "las negras"], ["De resorte", "las de resorte"], ["De tela", "las de tela"], ["Navideña", "las navideñas"], ["De cerezas", "las de cerezas"], ["La que prestaste", "las que prestaste"]),
    looks: [12, 14, 84, 4, 14, 1],
    upgrades: { portal: "Otro bolso", secadora: "Coladera de la regadera", almacen: "Más cordel", pelusas: "Pelusa mensajera", informantes: "Informantes", suavizante: "Acondicionador" },
  },
  {
    id: "controles", name: "Controles remotos",
    thing: { one: "control", many: "controles", fem: false },
    coin: { one: "pila", many: "pilas" },
    set: { size: 2, name: "par", many: "pares", pay: 6 },
    every: 45, costs: 8, nerves: 1.8,
    rule: { id: "nervios", text: "Precios nerviosos: suben y bajan casi el doble" },
    kinds: kinds(["Genérico", "los genéricos"], ["Del aire", "los del aire"], ["Con cinta", "los de la tapa con cinta"], ["Navideño", "los navideños"], ["Universal", "los universales"], ["Con pilas", "los que traen pilas"]),
    looks: [12, 14, 14, 4, 14, 1],
    upgrades: { portal: "Otro sofá", secadora: "Sillón reclinable", almacen: "Más cordel", pelusas: "Pelusa mensajera", informantes: "Informantes", suavizante: "Cojines hondos" },
  },
];

/** «o» o «a», según el género de la cosa. */
export const o = (def: WorldDef): "o" | "a" => (def.thing.fem ? "a" : "o");
export const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
