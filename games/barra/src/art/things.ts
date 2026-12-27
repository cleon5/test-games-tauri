/** Lo que se coge con la mano: ingredientes, botellas y objetos encantados. Y los bichos. */
import { ART_IDS, GRIND, ING_IDS, INGREDIENTS, POTION_IDS, POTIONS, STILL, type ArtId, type IngId, type Item, type PotionId, type SignId } from "../data.ts";
import { dots, el, INK, ln, ot, p, pen, pic, poly, vol, wire } from "./pen.ts";

pen.width = 2.4;
/** Cada uno en 50 × 50. */
const RAW: Readonly<Record<IngId, string>> = {
  cuerno: vol("M6 10C4 34 22 46 44 36C46 34 44 30 40 31C28 32 24 22 25 8C22 2 8 2 6 10Z", "#a88a55", "#f7e5b8", -3, -3) + ln("M8 18q8 4 17 -1M12 27q7 0 14 -6M19 35q5 -4 9 -8", "#c19c5e", 2.6),
  semillas: ([[13, 16, -20], [31, 13, 25], [22, 29, 5], [38, 30, -30], [9, 34, 40]] as const).map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${ln("M-4 6l-3 5M4 6l3 5", "#6b3218", 2)}${vol("M0 -9C8 -3 7 8 0 8C-7 8 -8 -3 0 -9Z", "#c9641a", "#ffa53a", -2, -2)}</g>`).join(""),
  seta: vol("M18 24C20 34 14 44 18 45H32C35 44 28 34 31 24Z", "#cbb88c", "#fff1d2", -3, -2) + vol("M3 26C4 8 16 3 25 3C36 3 46 10 46 26C36 32 14 32 3 26Z", "#0f8a86", "#33c4b8", -3, -3) + dots([[15, 15], [30, 11], [38, 21], [24, 22]], 3.4, "#ffffff"),
  pluma: vol("M8 42C8 22 20 4 42 4C46 22 34 40 14 38Z", "#6aa4e0", "#cfeaff", -3, -3) + ln("M5 46C14 30 24 18 38 8", "#3f6fa3", 2.6) + ln("M20 32l12 0M25 25l13 -1M17 26l0 -10M25 18l0 -9", "#8fb9df", 2),
  guindilla: vol("M12 12C22 8 30 14 34 24C37 32 42 38 46 38C36 46 20 42 14 30C11 24 10 18 12 12Z", "#b01c38", "#ff4a4a", -3, -3) + wire("M14 13C12 8 8 7 5 4", "#4fb84a", 3.4, 3.4) + ln("M17 18q3 8 8 13", "#ffb0a0", 2.6),
  escarcha: vol("M12 46L4 24L14 6L22 22L20 46Z", "#7cc4ec", "#d8f4fd", -3, -2) + vol("M22 46L18 16L28 2L38 18L32 46Z", "#7cc4ec", "#eefbff", -4, -2) + vol("M32 46L36 28L44 20L47 34L42 46Z", "#7cc4ec", "#c9ecfa", -3, -2),
  polilla: vol("M24 22C14 2 0 4 2 18C3 28 14 30 24 26Z", "#8f74d6", "#d3c4f7", -2, -2) + vol("M24 22C34 2 48 4 46 18C45 28 34 30 24 26Z", "#8f74d6", "#d3c4f7", -2, -2) + vol("M23 25C10 28 8 40 16 42C22 42 24 34 24 28C24 34 26 42 32 42C40 40 38 28 25 25Z", "#8f74d6", "#e6dcfb", -2, -2) + dots([[12, 15], [36, 15]], 3.6, "#ffd34d") + ln("M24 14V36", INK, 5) + ln("M23 13q-4 -7 -8 -8M25 13q4 -7 8 -8", INK, 2),
  mandragora: ot("M24 16C10 16 8 2 14 1C20 5 22 9 24 13C26 7 30 1 36 2C40 9 34 16 24 16Z", "#5ed34f") + vol("M14 22C16 12 32 12 34 22C36 30 32 34 36 46C30 44 28 40 24 40C20 40 18 44 12 46C16 34 12 30 14 22Z", "#a8662a", "#e0ac6c", -3, -2) + dots([[20, 23], [29, 23]], 2.4, INK) + p(el(24.5, 31, 3.6, 4.4), INK) + wire("M14 28L6 32M34 28L43 31", "#e0ac6c", 3, 3),
};
const powder = (c: string): string => ot("M4 42C10 24 18 14 25 14C32 14 40 24 46 42Z", c) + p("M11 38C15 28 19 21 24 19C21 27 22 33 20 39Z", "#ffffff88") + dots([[8, 20], [40, 14], [31, 6]], 2.6, c);
const drop = (c: string): string => ot("M25 3C36 18 41 26 41 33C41 42 34 47 25 47C16 47 9 42 9 33C9 26 14 18 25 3Z", c) + ln("M17 30Q16 38 22 41", "#ffffff", 4);
export const itemPic = ({ id, form }: Item, size = 50): string => pic(50, 50, form === "polvo" ? powder(INGREDIENTS[id].color) : form === "esencia" ? drop(INGREDIENTS[id].color) : RAW[id], true, [size, size]);
/** Una semilla suelta, de las que se escapan. */
export const SEED = pic(26, 26, `<g transform="translate(13 13) rotate(20)">${ln("M-4 6l-3 5M4 6l3 5", "#6b3218", 2)}${vol("M0 -9C8 -3 7 8 0 8C-7 8 -8 -3 0 -9Z", "#c9641a", "#ffa53a", -2, -2)}</g>`);

pen.width = 3;
const GLASS = [
  "M21 16V26C8 30 4 42 8 52C11 62 41 62 44 52C48 42 44 30 31 26V16Z",
  "M20 16V24C12 28 12 32 12 38V56C12 62 40 62 40 56V38C40 32 40 28 32 24V16Z",
  "M21 16V28L6 54C5 62 47 62 46 54L31 28V16Z",
] as const;
export const bottle = (id: PotionId, size: [number, number] = [52, 68]): string => {
  const { color, shape } = POTIONS[id];
  return pic(52, 68, p(GLASS[shape], "#e6f6ff") + `<clipPath id="lq"><path d="${GLASS[shape]}"/></clipPath><g clip-path="url(#lq)">${p("M0 33Q13 28 26 33T52 33V68H0Z", color)}${p("M0 33Q13 28 26 33T52 33V39Q39 39 26 39T0 39Z", "#ffffff66")}</g>${ln("M15 42Q12 49 16 54", "#ffffff", 4.5)}${ln(GLASS[shape], INK, 3)}${ot("M18 5H34V18H18Z", "#f2a65a", 3)}`, true, size);
};

const eye = (x: number, y: number): string => `<g transform="translate(${x} ${y})">${vol("M-22 0C-12 -15 12 -15 22 0C12 15 -12 15 -22 0Z", "#d9d2ee", "#ffffff", -2, -2)}${ot(el(0, 0, 10), "#27c4b4", 2.4)}${p(el(0, 0, 5), INK)}${p(el(-3, -4, 2.6), "#ffffff")}</g>`;
interface Shape {
  w: number;
  h: number;
  draw: (on: boolean) => string;
}
const SHAPES: Readonly<Record<ArtId, Shape>> = {
  vela: { w: 40, h: 74, draw: (on) => ot(el(20, 68, 17, 5), "#ffd34d") + vol("M10 26C14 22 26 22 30 26V66C26 71 14 71 10 66Z", on ? "#1c1030" : "#d9cdb0", on ? "#4b3278" : "#ffffff", -5, -2) + ln("M20 26V19", INK, 3) + (on ? ot("M20 1C28 11 27 20 20 20C13 20 12 11 20 1Z", "#7f5fd0", 2.6) + p("M20 10C23 15 23 18 20 18C17 18 17 15 20 10Z", INK) : "") },
  amuleto: { w: 54, h: 66, draw: (on) => wire("M8 5Q10 34 27 38Q44 34 46 5", "#ffd34d", 2.4, 3.4) + (on ? eye(27, 46) : vol("M5 46C15 31 39 31 49 46C39 61 15 61 5 46Z", "#c98a1e", "#ffd34d", -3, -3)) },
  ovillo: { w: 50, h: 52, draw: (on) => (on ? wire("M40 38Q50 44 46 50", "#ff86a6", 3, 3) : "") + vol(el(25, 27, 21), "#c2486a", "#ff86a6", -4, -4, ln("M8 20Q24 10 42 22M6 30Q24 20 45 32M12 40Q26 30 42 40M18 10Q14 28 22 46M30 8Q36 26 32 46", "#c2486a", 2.6)) + (on ? ot(el(18, 25, 6), "#ffffff", 2.4) + ot(el(32, 25, 6), "#ffffff", 2.4) + dots([[19, 26], [31, 26]], 2.6, INK) + ln("M20 36q5 4 10 0", INK, 2.6) : "") },
  escoba: { w: 44, h: 100, draw: (on) => wire("M23 5Q20 36 22 62", "#d18a45", 5) + vol("M14 58H31C34 74 42 84 40 97H4C3 84 11 74 14 58Z", "#d9a02c", "#ffe07a", -4, -2, ln("M16 66L10 98M22 66V98M29 66L35 98", "#d9a02c", 2.4)) + ot("M12 56h21v10H12Z", "#ff5a6e", 2.6) + (on ? ot(el(16, 78, 5), "#ffffff", 2.2) + ot(el(29, 78, 5), "#ffffff", 2.2) + dots([[17, 79], [28, 79]], 2.4, INK) : "") },
};
export const articlePic = (id: ArtId, on: boolean, h = SHAPES[id].h): string => {
  const { w, h: full, draw } = SHAPES[id];
  return pic(w, full, draw(on), true, [(w * h) / full, h]);
};
export const articleSize = (id: ArtId): Shape => SHAPES[id];

/** Signos: puntos de un trazo, en una caja de 110. */
type Dot = readonly [number, number];
const along = (n: number, f: (t: number) => Dot): Dot[] => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
export const SIGNS: Readonly<Record<SignId, readonly Dot[]>> = {
  luna: [...along(16, (t) => { const a = -1.1 - t * 4.1; return [55 + 46 * Math.cos(a), 55 + 46 * Math.sin(a)]; }), ...along(9, (t) => { const a = 1.85 + t * 2.6; return [84 + 42 * Math.cos(a), 55 + 41 * Math.sin(a)]; })],
  ojo: [...along(12, (t) => [6 + 98 * t, 55 - 40 * Math.sin(Math.PI * t)]), ...along(12, (t) => [104 - 98 * t, 55 + 40 * Math.sin(Math.PI * t)])],
  espiral: along(26, (t) => { const [a, r] = [-1.57 + t * 12.2, 50 - 42 * t]; return [55 + r * Math.cos(a), 55 + r * Math.sin(a)]; }),
  rayo: [[78, 4], [64, 21], [50, 38], [36, 55], [52, 55], [68, 55], [80, 55], [66, 72], [52, 89], [38, 106]],
};
export const signPic = (id: SignId, size = 38): string => pic(110, 110, ln(poly(SIGNS[id]), INK, 12), false, [size, size]);

pen.width = 2.6;
export const MOUSE = pic(64, 38, ln("M50 26C62 30 60 12 64 8", INK, 6) + ln("M50 26C62 30 60 12 63 9", "#ff9db4", 3) + vol("M4 26C8 12 26 6 40 10C54 14 58 26 52 32H12C6 32 2 30 4 26Z", "#8a80a4", "#c4bcd8", -3, -3) + ot(el(24, 10, 8), "#ff9db4") + dots([[13, 20]], 2.8, INK) + dots([[4, 26]], 3.2, "#ff5a6e"));
export const BONES = pic(130, 62, wire("M10 50L50 40M30 54L80 46M70 54L118 42M90 30L122 52", "#fff6d8", 7, 5) + vol("M42 26C40 2 88 2 86 26C86 37 79 39 77 48H51C49 39 42 37 42 26Z", "#d8c290", "#fff6d8", -4, -3) + dots([[56, 26], [73, 26]], 7, INK));
export const FLOWERS = pic(120, 66, ([[20, 42, "#ff6f9c"], [42, 26, "#ffd34d"], [64, 18, "#ffffff"], [86, 28, "#ff8a3c"], [104, 44, "#b79cf2"], [54, 44, "#ff4a4a"], [78, 48, "#5fc4f0"]] as const).map(([x, y, c]) => ln(`M${x} ${y}L62 66`, "#2b8a3a", 5) + [0, 1, 2, 3, 4].map((i) => ot(el(x + 9 * Math.cos(i * 1.257), y + 9 * Math.sin(i * 1.257), 7), c, 2)).join("") + ot(el(x, y, 5.5), c === "#ffd34d" ? "#ff8a3c" : "#ffd34d", 2)).join(""));
export const FLAME = pic(90, 50, vol("M2 26C20 20 34 2 88 6C70 14 82 20 90 26C78 30 74 40 84 48C40 48 20 34 2 26Z", "#ff5a3c", "#ffb12c", 6, 0) + p("M10 26C26 24 40 16 60 18C52 24 56 30 60 34C40 36 24 30 10 26Z", "#fff3a8"));
export const BAT = pic(80, 42, vol("M40 14C30 0 12 0 0 12C10 10 14 16 14 22C20 18 26 22 28 28C32 24 36 26 40 34C44 26 48 24 52 28C54 22 60 18 66 22C66 16 70 10 80 12C68 0 50 0 40 14Z", "#3a2163", "#6a3fa8", -3, -3) + dots([[36, 18], [44, 18]], 2.4, "#ffd34d"));
export const DRAGON = pic(64, 74, wire("M26 0V14M38 0V14", "#ff8a5a", 4, 3) + vol("M14 20C-2 26 -2 46 4 56C8 46 14 46 18 50ZM50 20C66 26 66 46 60 56C56 46 50 46 46 50Z", "#c2486a", "#ff86a6", -2, -2) + vol(el(32, 30, 17, 20), "#d9562a", "#ff8a5a", -3, -3) + ot("M21 62L17 72L29 66ZM43 62L47 72L35 66Z", "#ffd34d") + vol(el(32, 54, 16, 13), "#d9562a", "#ff8a5a", -3, -3) + ot(el(25, 53, 6), "#ffffff", 2.2) + ot(el(39, 53, 6), "#ffffff", 2.2) + dots([[26, 54], [38, 54]], 2.6, INK));
export const EGG = pic(40, 48, vol("M20 2C32 2 38 20 38 30C38 42 30 46 20 46C10 46 2 42 2 30C2 20 8 2 20 2Z", "#d8c290", "#fff6d8", -4, -3) + dots([[14, 16], [27, 24], [12, 34], [25, 38]], 3.8, "#ff6f9c"));
export const TOOTH = pic(40, 44, vol("M6 8C12 2 16 8 20 8C24 8 28 2 34 8C40 18 32 24 32 40C28 44 24 30 20 28C16 30 12 44 8 40C8 24 0 18 6 8Z", "#c98a1e", "#ffd34d", -3, -3));
export const SOCK = pic(44, 48, vol("M14 2H32V24C32 30 42 34 42 40C42 48 26 48 18 44C10 40 14 30 14 24Z", "#4a8fd0", "#8fd0ff", -3, -3, ln("M10 10H36M10 18H36", "#ffffff", 4)));
export const SPRAY = pic(66, 66, wire("M30 24C42 20 42 34 50 34", "#f2a65a", 3, 4) + vol("M10 34C10 28 34 28 36 34V58C34 62 12 62 10 58Z", "#a9cfe6", "#eefaff", -4, -3) + vol("M16 20H30V30H16Z", "#c98a1e", "#ffd34d", -3, -3) + vol(el(54, 42, 11, 13), "#c2486a", "#ff6f86", -3, -3));
export const NOTE = pic(30, 34, wire("M12 26V6L26 3V22", "#ffffff", 3, 4) + ot(el(8, 27, 6, 5), "#ffffff", 2.6) + ot(el(22, 23, 6, 5), "#ffffff", 2.6), false);
pen.width = 3.2;
/** Dibuja todo lo que se coge y se vende, para que esté pintado antes de abrir. */
export function warmUp(): void {
  for (const id of ING_IDS) for (const form of ["entero", ...(GRIND[id] ? (["polvo"] as const) : []), ...(STILL[id] ? (["esencia"] as const) : [])] as const) itemPic({ id, form });
  for (const id of [...POTION_IDS, "mejunje"] as const) bottle(id);
  for (const id of ART_IDS) for (const on of [false, true]) articlePic(id, on);
  for (const id of Object.keys(SIGNS) as SignId[]) signPic(id);
}
