/** Caricatura plana: contorno grueso, colores enteros y una sola luz, la del caldero. La usan la app y `scripts/piezas.ts`. */
export const INK = "#152042";
export const COL = {
  paper: "#fff6e2", red: "#ff4a3a", yellow: "#ffd62e", blue: "#3f86ff", orange: "#ff8a1f", green: "#3fbf5a", purple: "#8a4fe0", gold: "#ffd23e", pink: "#ff8fb4", wine: "#e8395a",
  grass: "#5ccf6e", hill: "#8fe0c0", wood: "#d98142", bark: "#a85a32", cork: "#c9824a", iron: "#5e6bab", iron2: "#7a88c9", steel: "#a8b8e0", hay: "#f0c65a", cat: "#4a4480", mud: "#a8813f",
  peach: "#ffc9a0", lime: "#b8e35a", lilac: "#c9a6f2",
};
/** 0 vacía, 1 roja, 2 amarilla, 3 azul, 4 naranja, 5 verde, 6 morada, 7 luz, 8 mejunje. */
export const HUES: readonly string[] = ["#eaf6ff", COL.red, "#ffc92e", COL.blue, COL.orange, "#3fcf6b", "#a45cff", "#fff0a0", COL.mud];
/** Lo que alumbra cada color: la franja de lejos, la de cerca, el borde de las cosas y el charco del suelo. Vacío, alumbra el fuego. */
export type Light = readonly [far: string, near: string, edge: string, pool: string];
export const LIGHTS: readonly Light[] = [
  ["#6b3199", "#c9506a", "#ffd08a", "#ff9a3c"], ["#74249a", "#cc2468", "#ffb09a", "#ff4438"], ["#7d3f9e", "#e88a4a", "#fff0a0", "#ffbf2e"], ["#2f4bc0", "#4468dc", "#b4dcff", "#3d8bff"], ["#7a349f", "#dd5a5c", "#ffd27a", "#ff8a2b"],
  ["#0a63b0", "#0fa08f", "#c6f7a8", "#3fcf6b"], ["#5238b4", "#7a4ad8", "#e2c2ff", "#a45cff"], ["#6a55c0", "#e6c070", "#fffbe0", "#ffe98a"], ["#6a3f8c", "#a8714e", "#f5dfae", "#c9954a"],
];
export const rgb = (h: string): readonly number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (v: readonly number[]): string => "#" + v.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number): string => hex(rgb(a).map((v, i) => v + (rgb(b)[i]! - v) * t));
/** Ese color, a oscuras. */
export const dim = (color: string): string => hex(rgb(color).map((v, i) => v * [0.68, 0.6, 0.76][i]! + [2, 4, 32][i]!));
