/** Las cuatro compras y la imprenta. */
import { head } from "./art-monkey.ts";
import { FLOOR, PLACES } from "./layout.ts";
import { at, d, ellipse, rounded, shape, stroke, type Light, type Pen } from "./pen.ts";

const LESSONS = ["m a m á", "sol, pan", "pa tro mie", "En un lugar", "de la Mancha"];
export function shop(c: Pen, b: number, t: number, rung: number, press: boolean) {
  // Pizarra en caballete
  const e = PLACES.escritura.x;
  stroke(c, d(`M${e + 10} ${b - 14}C${e + 8} ${b - 8} ${e + 6} ${b - 4} ${e + 3} ${b}M${e + 52} ${b - 14}C${e + 54} ${b - 8} ${e + 56} ${b - 4} ${e + 59} ${b}`), 2.6, "#a06a43", 0.8);
  shape(c, d(`M${e + 5} ${b - 45}C${e + 20} ${b - 47.4} ${e + 42} ${b - 47.4} ${e + 57} ${b - 45}C${e + 62} ${b - 44} ${e + 62.6} ${b - 16} ${e + 58} ${b - 13}C${e + 42} ${b - 10.6} ${e + 20} ${b - 10.6} ${e + 4} ${b - 13}C${e - 0.6} ${b - 16} ${e} ${b - 44} ${e + 5} ${b - 45}Z`), "#c58a55");
  shape(c, d(`M${e + 7} ${b - 42}C${e + 22} ${b - 43.8} ${e + 40} ${b - 43.8} ${e + 55} ${b - 42}C${e + 58.6} ${b - 40} ${e + 58.6} ${b - 19} ${e + 55} ${b - 16.4}C${e + 40} ${b - 14.4} ${e + 22} ${b - 14.4} ${e + 7} ${b - 16.4}C${e + 3.4} ${b - 19} ${e + 3.4} ${b - 40} ${e + 7} ${b - 42}Z`), "#2f5c50", 0.7);
  c.fillStyle = "#e4f0df"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `600 8px Grandstander, "Segoe Print", cursive`;
  LESSONS.slice(Math.max(0, rung - 2), Math.max(1, rung)).forEach((line, j, all) => c.fillText(line, e + 31, b - 28.6 + (j - (all.length - 1) / 2) * 10));
  // Cafetera de cobre sobre un tocón
  const k = PLACES.cafe.x + 19;
  shape(c, d(`M${k - 16} ${b - 17}C${k - 15} ${b - 8} ${k - 17} ${b - 3} ${k - 20} ${b}L${k + 20} ${b}C${k + 17} ${b - 3} ${k + 15} ${b - 8} ${k + 16} ${b - 17}Z`), "#7d4f33");
  shape(c, ellipse(k, b - 17, 16.4, 3.4), "#d9a870"); stroke(c, ellipse(k, b - 17, 9.6, 1.8), 0.6, "#a87646");
  const puff = Math.sin(t * 5) * 0.4;
  shape(c, d(`M${k - 10} ${b - 18}C${k - 14} ${b - 26} ${k - 10} ${b - 32} ${k - 6} ${b - 33}L${k + 4} ${b - 33}C${k + 8} ${b - 32} ${k + 12} ${b - 26} ${k + 8} ${b - 18}Z`), "#d07c46");
  shape(c, d(`M${k - 6} ${b - 33}C${k - 6} ${b - 37} ${k + 4} ${b - 37} ${k + 4} ${b - 33}Z`), "#b5623a"); shape(c, ellipse(k - 1, b - 38 + puff, 1.7), "#ffd166", 0.7);
  stroke(c, d(`M${k - 11} ${b - 25}C${k - 17} ${b - 26} ${k - 16} ${b - 33} ${k - 17} ${b - 35}`), 2.4, "#d07c46", 0.7);
  stroke(c, d(`M${k + 9.4} ${b - 29}C${k + 15} ${b - 29} ${k + 15} ${b - 21} ${k + 9.6} ${b - 21}`), 2, "#5b3325", 0.6);
  stroke(c, d(`M${k - 8} ${b - 22}C${k - 9.6} ${b - 26} ${k - 7.6} ${b - 29} ${k - 5.6} ${b - 30}`), 1.4, "#f6bd86"); shape(c, ellipse(k + 1, b - 25, 3), "#fff3d6", 0.7); stroke(c, d(`M${k + 1} ${b - 25}L${k + 1 + Math.cos(t) * 2} ${b - 26.4}`), 0.6, "#c9533f");
  if (t) for (let j = 0; j < 3; j++) { const up = (t * 7 + j * 6.5) % 20; c.globalAlpha = 0.5 * (1 - up / 20); shape(c, ellipse(k - 17 + Math.sin(up / 3 + j) * 2, b - 38 - up * 0.8, 1.6 + up * 0.12), "#fff7ea", 0); } c.globalAlpha = 1;
  // Tintero con pluma
  const n = PLACES.tinta.x + 16;
  at(c, n + 4, b - 26, 0.28 + Math.sin(t * 1.3) * 0.03, 1, () => { shape(c, d("M0 4C-1 -6 -7 -14 -3 -25C5 -21 9 -10 1.6 4Z"), "#fff3d6"); stroke(c, d("M0.6 6C0.6 -4 0 -12 -2 -22M0 -6L-3.4 -9M0.6 -8L4.4 -11M-0.6 -13L-3.6 -16"), 0.6, "#c9a878"); });
  shape(c, d(`M${n - 6} ${b - 25}C${n - 6} ${b - 21} ${n - 16} ${b - 20} ${n - 16} ${b - 10}C${n - 16} ${b - 2} ${n - 12} ${b} ${n} ${b}C${n + 12} ${b} ${n + 16} ${b - 2} ${n + 16} ${b - 10}C${n + 16} ${b - 20} ${n + 6} ${b - 21} ${n + 6} ${b - 25}Z`), "#a9cfe0");
  const wave = Math.sin(t * 2.2) * 0.8;
  shape(c, d(`M${n - 14.6} ${b - 12 + wave}C${n - 7} ${b - 14.6 + wave} ${n + 7} ${b - 9.6 - wave} ${n + 14.6} ${b - 12 - wave}C${n + 15} ${b - 3} ${n + 11} ${b - 1.4} ${n} ${b - 1.4}C${n - 11} ${b - 1.4} ${n - 15} ${b - 3} ${n - 14.6} ${b - 12 + wave}Z`), "#3b48a8", 0);
  stroke(c, d(`M${n - 11.6} ${b - 13}C${n - 11} ${b - 16.4} ${n - 9} ${b - 18} ${n - 7} ${b - 19}`), 1.5, "#fff"); shape(c, rounded(n - 7.4, b - 28, 14.8, 4, 2), "#c58a55");
  // Se buscan monos
  const s = PLACES.mono.x;
  stroke(c, d(`M${s + 9} ${b - 14}L${s + 8} ${b}M${s + 53} ${b - 14}L${s + 54} ${b}`), 3, "#8a5939", 0.8);
  at(c, s + 31, b - 28, -0.015, 1, () => {
    shape(c, d("M-30 -16C-14 -18.6 14 -18.2 30 -16C32.6 -8 32.4 8 30 15.4C14 17.4 -14 17.8 -30 15.4C-32.4 8 -32.6 -8 -30 -16Z"), "#c58a55");
    shape(c, d("M-27 -13C-10 -15 10 -14 27 -13C26 -5 28 5 26.6 12.6C10 13.6 -10 14.4 -27 12.6C-26 5 -28 -5 -27 -13Z"), "#fdf0d2", 0.7);
    for (const [px, i] of [[-15, 0], [15, 2]] as const) at(c, px, -0.6, Math.sin(t * 1.5 + i) * 0.06, 0.72, () => head(c, i, [0, 0], "normal", t > 0 && (t + i) % 5 < 0.12));
    stroke(c, d("M0 -2.8L0 2.8M-2.8 0L2.8 0"), 1.8, "#c9533f");
  });
  // Imprenta
  const p = 306, hit = press ? 2 : 0;
  stroke(c, d(`M${p - 20} ${b - 2}C${p - 24} ${b - 20} ${p - 22} ${b - 36} ${p - 14} ${b - 42}C${p - 6} ${b - 45} ${p + 6} ${b - 45} ${p + 14} ${b - 42}C${p + 22} ${b - 36} ${p + 24} ${b - 20} ${p + 20} ${b - 2}`), 5, "#5b6f86", 0.9);
  stroke(c, d(`M${p - 18.8} ${b - 32}C${p - 16} ${b - 40} ${p - 8} ${b - 43} ${p} ${b - 43}`), 1.2, "#a3b8cc");
  stroke(c, d(`M${p} ${b - 41}L${p} ${b - 27 + hit}`), 4, "#dba443", 0.8); shape(c, rounded(p - 14, b - 28 + hit, 28, 6, 2.6), "#5b6f86");
  shape(c, d(`M${p - 24} ${b - 12}C${p - 10} ${b - 14} ${p + 10} ${b - 14} ${p + 24} ${b - 12}C${p + 27} ${b - 8} ${p + 28} ${b - 4} ${p + 28} ${b}L${p - 28} ${b}C${p - 28} ${b - 4} ${p - 27} ${b - 8} ${p - 24} ${b - 12}Z`), "#445468");
  shape(c, d(`M${p - 12} ${b - 13.6}C${p - 4} ${b - 16} ${p + 4} ${b - 12.6} ${p + 12} ${b - 14.6}L${p + 13} ${b - 11}C${p + 4} ${b - 9} ${p - 4} ${b - 12.6} ${p - 13} ${b - 10}Z`), "#fff3d6", 0.7);
  at(c, p + 24, b - 26, t * 0.35, 1, () => { stroke(c, ellipse(0, 0, 8.6), 2, "#c9533f", 0.7); stroke(c, d("M-8 0L8 0M0 -8L0 8"), 1.5, "#c9533f", 0.4); shape(c, ellipse(0, 0, 2.2), "#ffd166", 0.6); });
}

/** Lo que alumbra cada compra. */
export const SHOP_LIGHTS: Light[] = [
  { x: PLACES.escritura.x + 31, y: FLOOR - 30, r: 40 }, { x: PLACES.cafe.x + 19, y: FLOOR - 30, r: 34 }, { x: PLACES.tinta.x + 16, y: FLOOR - 18, r: 30 },
  { x: PLACES.mono.x + 31, y: FLOOR - 28, r: 42 }, { x: PLACES.press.x + 28, y: FLOOR - 26, r: 34 },
];
