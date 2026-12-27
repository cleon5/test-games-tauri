/** Lo que se compra y los sellos del cuaderno. Las compras miden 84 × 74. */
import type { UpgradeId } from "../data.ts";
import { box, dots, el, INK, ln, ot, p, pic, resize, vol, wire } from "./pen.ts";
import { JAR, STILL_ART, TEAPOT } from "./store.ts";

const candle = (x: number, h: number, w: number): string => vol(`M${x - w} 66V${66 - h}Q${x} ${58 - h} ${x + w} ${66 - h}V66Q${x} 72 ${x - w} 66Z`, "#e2d9ee", "#ffffff", -4, 0) + ot(`M${x} ${36 - h}q12 14 0 24q-12 -9 0 -24Z`, "#ffb12c", 2.8);
export const WARES: Readonly<Record<UpgradeId, string>> = {
  vara: pic(84, 74, `<g transform="rotate(24 42 37)">${vol(box(33, 0, 19, 74, 4), "#e8cf9c", "#fff6d8", -4, 0)}${ln("M52 12h-8M52 24h-11M52 36h-8M52 48h-11M52 60h-8", INK, 3)}${ot("M22 26h24l8 7l-8 7h-24Z", "#5ed34f", 3)}</g>`),
  mano: pic(84, 74, `<g transform="rotate(38 42 37)">${vol("M34 -4C36 -12 50 -12 52 -4L49 42C62 50 60 74 43 76C26 74 24 50 37 42Z", "#4a4d66", "#8d93b4", -5, -2)}${ot("M35 6H51V14H35Z", "#ff5a6e", 2.8)}</g>`),
  velas: pic(84, 78, candle(24, 26, 13) + candle(58, 38, 14)),
  tetera: resize(TEAPOT, 78, 73),
  alambique: resize(STILL_ART, 92, 73),
  tarro: resize(JAR, 62, 73),
  cartel: pic(84, 74, vol("M6 20L78 14L80 58L8 62Z", "#37193f", "#5a2d66", -3, -4) + ln("M22 34H62M26 46H56", "#ffd34d", 6) + ([[8, 20], [30, 17], [54, 15], [78, 14], [80, 36], [80, 58], [56, 60], [32, 61], [8, 62], [7, 41]] as const).map(([x, y], i) => ot(el(x, y, 5.500), i % 2 ? "#fff1d0" : "#ff8a3c", 2.4)).join("")),
  doble: pic(84, 74, vol("M10 18C4 54 22 66 42 66C62 66 80 54 74 18Z", "#2d2b5c", "#5a58a4", -5, -4) + ot(el(42, 18, 34, 9), "#86cf45", 3) + vol("M2 34H16V44Q9 52 2 44ZM68 34H82V44Q75 52 68 44Z", "#c98a1e", "#ffd34d", -2, -2) + dots([[9, 60], [75, 60]], 4.500, "#86cf45")),
};
export const PADLOCK = pic(40, 46, wire("M11 22V14A9 9 0 0 1 29 14V22", "#cfd6ea", 5, 5) + vol(box(4, 19, 32, 24, 6), "#dd9f2c", "#ffd34d", -4, -3) + p("M20 26a4 4 0 0 1 2.500 7v5h-5v-5a4 4 0 0 1 2.500 -7Z", INK));
export const STAR = pic(30, 30, ot("M15 2L19 11L28 12L21 18L23 28L15 23L7 28L9 18L2 12L11 11Z", "#ffd34d", 2.8), false);
/** Acertar, pasarse y llevarse otra cosa. */
export const STAMPS = {
  news: pic(44, 44, ot(el(22, 22, 19), "#5ed34f") + ln("M13 23l7 7l12 -15", INK, 9) + ln("M13 23l7 7l12 -15", "#ffffff", 4.500), false),
  over: pic(44, 44, ot(el(22, 22, 19), "#ff5a6e") + ot("M22 7C32 17 33 24 31 29C29 35 15 35 13 29C11 24 14 21 16 17C18 21 21 17 22 7Z", "#ffd34d", 2.6), false),
  other: pic(44, 44, ot(el(22, 22, 19), "#b98ae8") + ln("M12 17h17l-5 -5M32 27H15l5 5", INK, 8) + ln("M12 17h17l-5 -5M32 27H15l5 5", "#ffffff", 4), false),
} as const;
