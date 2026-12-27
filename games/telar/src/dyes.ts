import { isDyed, threadAt, type Cloth, type Kind } from "./cloth.ts";
import { clamp, rng } from "./random.ts";

export type Rgb = [r: number, g: number, b: number];
export type DyeId = "grana" | "jade" | "cobre" | "lana" | "musgo" | "fuego";
export interface Dye {
  id: DyeId;
  name: string;
  /** Cómo la llaman los pedidos. */
  short: string;
  price: number;
  warp: string;
  /** De claro a hondo: cálido, frío y ámbar. */
  c: string[];
  f: string[];
  a: string[];
}
export const DYES: readonly Dye[] = [
  { id: "grana", name: "Grana y añil", short: "grana", price: 0, warp: "#eceff0", c: ["#f6a08f", "#e4524f", "#bd1e3c", "#86102f"], f: ["#b4d4ec", "#6aa3d3", "#2d67ab", "#163a78"], a: ["#e8ab2c", "#cb820f"] },
  { id: "jade", name: "Buganvilia y jade", short: "jade", price: 0, warp: "#271d33", c: ["#ffb3cb", "#f0699f", "#d22c7c", "#96195f"], f: ["#b9ead6", "#5cc0a0", "#1c8d77", "#0c5d57"], a: ["#f3bb36", "#d6921a"] },
  { id: "cobre", name: "Cobre y pizarra", short: "cobre", price: 2200, warp: "#161b22", c: ["#f3c19d", "#dd8850", "#b5562a", "#7c3414"], f: ["#cfd9e4", "#93a7bf", "#56708d", "#2d4460"], a: ["#e6c64a", "#c49d1f"] },
  { id: "lana", name: "Lana cruda y carbón", short: "lana", price: 3600, warp: "#faf7f0", c: ["#eee3cf", "#c8b594", "#937a5e", "#584534"], f: ["#dde1e4", "#a5adb5", "#69727b", "#353c43"], a: ["#dd4936", "#b52a1e"] },
  { id: "musgo", name: "Rosa viejo y musgo", short: "musgo", price: 5200, warp: "#f5efe0", c: ["#f4c9c4", "#dd8f8d", "#b45560", "#7d2f41"], f: ["#dfe6b8", "#aebb6c", "#74863a", "#44531f"], a: ["#ec8d2c", "#cb6a10"] },
  { id: "fuego", name: "Fuego y medianoche", short: "fuego", price: 7200, warp: "#12101f", c: ["#ffc67a", "#ff9142", "#ec5628", "#a5291b"], f: ["#a9b4ff", "#6a6ff0", "#3b34b8", "#1e1a72"], a: ["#fff6dc", "#ffe6a6"] },
];
export const dyeOf = (id: DyeId): Dye => DYES.find((d) => d.id === id)!;

/** Los tintes del frasco: colores que ninguna paleta tiene. De lo que fue frío a lo que fue ámbar. */
export type RareId = "purpura" | "verdete" | "hollin" | "plata";
export const RARES: readonly { id: RareId; name: string; ramp: string[] }[] = [
  { id: "purpura", name: "Púrpura de caracol", ramp: ["#ecc9f0", "#b163c6", "#7b2694", "#430c58"] },
  { id: "verdete", name: "Verdete", ramp: ["#c5f3f4", "#4fcbd6", "#1497ad", "#07546b"] },
  { id: "hollin", name: "Hollín", ramp: ["#d3cdc6", "#8d867f", "#4a4541", "#171514"] },
  { id: "plata", name: "Plata", ramp: ["#ffffff", "#cbd4dc", "#919da9", "#566270"] },
];
export const rareOf = (id: RareId) => RARES.find((r) => r.id === id)!;
/** El frasco de cada tela: los cuatro por turno. */
export const rareFor = (id: number): RareId => RARES[id % RARES.length]!.id;

const GOLD: Rgb = [255, 208, 50];
/** El brillo de la hebra de oro. */
export const GLEAM: Rgb = [255, 243, 176];

export const rgb = (hex: string): Rgb => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)) as Rgb;
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, k) => v + (b[k]! - v) * t) as Rgb;
export const css = (color: Rgb): string => `rgb(${color.map(Math.round).join()})`;

const stops = Object.fromEntries(DYES.map((d) => [d.id, { c: d.c.map(rgb), f: d.f.map(rgb), a: d.a.map(rgb), warp: rgb(d.warp) }])) as Record<DyeId, { c: Rgb[]; f: Rgb[]; a: Rgb[]; warp: Rgb }>;
export const warpColor = (dye: DyeId): Rgb => stops[dye].warp;

/** Color de una fila. Cada hilo varía un poco, siempre igual para la misma tela y fila. */
export function threadColor(dye: DyeId, kind: Kind, tone: number, id: number, row: number): Rgb {
  if (kind === "o") return GOLD;
  return shade(stops[dye][kind], tone / 15, id, row);
}
function shade(ramp: Rgb[], depth: number, id: number, row: number): Rgb {
  const x = clamp(depth, 0, 1) * (ramp.length - 1);
  const k = Math.min(ramp.length - 2, Math.floor(x));
  const uneven = 0.95 + rng(id * 7919 + row)() * 0.1;
  return mixRgb(ramp[k]!, ramp[k + 1]!, x - k).map((v) => Math.min(255, v * uneven)) as Rgb;
}

const rareStops = Object.fromEntries(RARES.map((r) => [r.id, r.ramp.map(rgb)])) as Record<RareId, Rgb[]>;
/** Qué parte de la rampa toca a cada hilo teñido: así aún se ve lo que era. */
const BANDS = { f: [0, 0.3], c: [0.42, 0.7], a: [0.86, 1] } as const;

/** El color de la trama en una fila de una tela, con su tinte si lo lleva. */
export function rowColor(cloth: Cloth, row: number): Rgb {
  const { kind, tone } = cloth.rows[row]!;
  if (kind === "o" || !isDyed(cloth, row)) return threadColor(threadAt(cloth, row).dye, kind, tone, cloth.id, row);
  const [from, to] = BANDS[kind];
  return shade(rareStops[cloth.dyed!.rare], from + (to - from) * (tone / 15), cloth.id, row);
}
