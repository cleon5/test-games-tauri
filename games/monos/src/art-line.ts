/** Lo que cuelga sobre el tronco: la rama con sus cosas, el cordel de las frases y la campanilla. */
import { banana } from "./art-animals.ts";
import { leaf } from "./art-trunk.ts";
import { at, d, ellipse, rounded, shape, stroke, type Pen } from "./pen.ts";

const BARK = "#8a5939";
const BARK_LIT = "#c08a58";
const CORD = "#d9b679";
const RED = "#c9533f";
const RED_LIT = "#e0664f";
const RED_DARK = "#8e3b30";
const GOLD = "#ffcf7a";
const LEAVES = [["#4f9a58", "#8fd08a"], ["#77ad4c", "#b5d982"], ["#3b8155", "#74b887"]] as const;

/** La rama de la izquierda, desde la orilla hasta `tip`. */
export function branch(c: Pen, y: number, tip: number): void {
  const mid = tip * 0.5;
  shape(c, d(`M-8 ${y - 5}C${mid * 0.5} ${y - 9} ${mid} ${y - 1} ${mid + 24} ${y - 5}C${tip - 24} ${y - 9} ${tip - 10} ${y - 6} ${tip} ${y - 8.4}C${tip + 2} ${y - 7.4} ${tip + 1} ${y - 5.6} ${tip - 1} ${y - 5}C${tip - 14} ${y - 1.4} ${tip - 28} ${y - 2} ${mid + 24} ${y + 1.4}C${mid} ${y + 6} ${mid * 0.5} ${y - 0.6} -8 ${y + 6}Z`), BARK);
  stroke(c, d(`M2 ${y - 3}C${mid * 0.5} ${y - 6} ${mid - 10} ${y - 1} ${mid + 10} ${y - 2}M${mid + 30} ${y - 4}C${tip - 24} ${y - 6.6} ${tip - 16} ${y - 5} ${tip - 8} ${y - 6}`), 0.8, BARK_LIT);
  const leaves = [
    [14, -5, -2.2, 13, 0], [17, -5, -1.3, 15, 1], [21, -4, -0.6, 11, 2], [tip - 34, -5, -2.1, 11, 1], [tip - 30, -5, -1.2, 13, 0], [tip - 3, -7, -0.7, 10, 2], [mid + 6, -2, -1.9, 9, 0],
  ] as const;
  for (const [x, up, turn, length, k] of leaves) leaf(c, x, y + up, turn, length, LEAVES[k]![0], LEAVES[k]![1]);
}

/** El racimo, con tantos plátanos como quedan. */
export function bunch(c: Pen, count: number): void {
  stroke(c, d("M0 -2C1 1 0 3 0 6"), 2.2, "#7d6a35", 0.7);
  if (!count) return stroke(c, ellipse(0, 7.4, 2.2, 1.4), 1, "#7d6a35", 0.5);
  for (let i = 0; i < count; i++) at(c, 0, 7, (i - (count - 1) / 2) * 0.42, 1, () => banana(c, 3.4, 8.6, 1.15, 1.15));
  shape(c, ellipse(0, 7, 3, 2.2), "#7d6a35", 0.7);
}

/** Cuerda con tirador de madera: agacha la franja. */
export function rope(c: Pen, length: number, over: boolean): void {
  stroke(c, d(`M0 0L0 ${length}`), 1.5, CORD, 0.6);
  for (let k = 4; k < length - 3; k += 4) stroke(c, d(`M-0.7 ${k + 0.9}L0.7 ${k - 0.9}`), 0.5, "#a67c42");
  shape(c, d(`M-3.2 ${length}C-5 ${length + 6} -4.4 ${length + 11} 0 ${length + 11.4}C4.4 ${length + 11} 5 ${length + 6} 3.2 ${length}Z`), over ? "#e58a5a" : RED);
  stroke(c, d(`M-2.2 ${length + 4.6}L0 ${length + 7}L2.2 ${length + 4.6}`), 1.1, "#fff1cf");
}

/** El álbum, colgado de la rama por una cinta, con la cara de un mono en la tapa. */
export function book(c: Pen, over: boolean): void {
  stroke(c, d("M-6 13L0 0L6 13"), 1, CORD, 0.5);
  shape(c, rounded(-10, 12, 21, 25, [2, 3.4, 3.4, 2]), "#f7ead0", 0.9);
  stroke(c, d("M-7 35.6L9.4 35.6M-7 34L9.4 34"), 0.4, "#b59a74");
  shape(c, rounded(-11, 11, 21, 23, [2, 3.6, 3.6, 2]), over ? RED_LIT : RED);
  stroke(c, d("M-7.6 12L-7.6 33"), 1, RED_DARK);
  stroke(c, rounded(-5, 14, 12.4, 17, 2), 0.7, GOLD);
  stroke(c, d("M4 34L4 41L5.8 39L7.6 41L7.6 34"), 1.3, "#3f8296", 0.4);
  shape(c, ellipse(1.2, 22.5, 3.9, 3.6), GOLD, 0);
  for (const s of [-1, 1]) {
    shape(c, ellipse(1.2 + s * 4.2, 22.3, 1.6), GOLD, 0);
    shape(c, ellipse(1.2 + s * 1.5, 22, 0.6), RED_DARK, 0);
  }
  stroke(c, d("M-0.4 24.2C0.6 25.2 1.8 25.2 2.8 24.2"), 0.6, RED_DARK);
}

/** Horquilla clavada detrás del musgo: sujeta el otro extremo del cordel. */
export function fork(c: Pen, bottom: number): void {
  stroke(c, d(`M0 ${bottom}C-1.6 ${bottom - 20} 1.4 22 0 9M0 11C-1 6 -5 4 -5.6 -1M0 11C1 6 5 3 6 -4`), 3, BARK, 0.9);
  stroke(c, d(`M-0.8 ${bottom - 4}C-1.6 ${bottom - 20} 0.6 24 -0.8 14`), 0.7, BARK_LIT);
  leaf(c, 5.6, -2, -0.5, 9, ...LEAVES[1]);
}

/** Pinza de tender. */
export function peg(c: Pen): void {
  shape(c, d("M-2.2 -4.4C-2.4 -1 -2 2.4 -1.2 4.6L0 4.2L1.2 4.6C2 2.4 2.4 -1 2.2 -4.4L0.7 -4.8L0 -2.6L-0.7 -4.8Z"), "#e6b878", 0.7);
  stroke(c, d("M-2 -0.8L2 -0.8"), 0.9, "#8a98a8", 0.3);
}

/** Campanilla con su cordón. Brilla cuando la frase está completa. */
export function bell(c: Pen, pull: number, ready: boolean, over: boolean): void {
  stroke(c, d("M0 -3L0 1"), 1.4, BARK, 0.5);
  if (ready) stroke(c, ellipse(0, 7.4, 11.6, 11.2), 1.3, "#ffd76699");
  shape(c, ellipse(0, 14 + pull * 0.4, 2, 1.8), "#8a6a2c", 0.6);
  shape(c, d("M-7.6 12.6C-5 10.6 -5.4 7 -4.6 4C-4 1.4 -2 0.2 0 0.2C2 0.2 4 1.4 4.6 4C5.4 7 5 10.6 7.6 12.6C5 14 -5 14 -7.6 12.6Z"), ready ? "#ffc93c" : "#c9a869");
  stroke(c, d("M-2.6 4.6C-3.2 6.4 -3 8.6 -3.6 10.4"), 1.1, ready ? "#fff3b8" : "#e6d3a8");
  stroke(c, d(`M0 15L0 ${22 + pull}`), 1.2, RED, 0.5);
  shape(c, d(`M-2.6 ${22 + pull}L2.6 ${22 + pull}L3.6 ${29 + pull}C1.4 ${30.4 + pull} -1.4 ${30.4 + pull} -3.6 ${29 + pull}Z`), over ? "#ff8a6e" : RED_LIT, 0.8);
  stroke(c, d(`M-1.2 ${24 + pull}L-1.6 ${28.6 + pull}M1.2 ${24 + pull}L1.6 ${28.6 + pull}`), 0.6, RED_DARK);
}

/** Bocina de papel para el que lee, pegada a su boca. */
export function megaphone(c: Pen, x: number, y: number, t: number): void {
  at(c, x, y, -0.5 + Math.sin(t * 9) * 0.05, 1, () => {
    shape(c, d("M0 -1.8L15 -7.4C17.6 -4 17.6 4 15 7.4L0 1.8Z"), "#fff3d6");
    shape(c, ellipse(15, 0, 2.6, 7.4), "#e8cfa0", 0.8);
    stroke(c, d("M4 -2.4L4 2.4"), 1.6, RED);
    for (const [r, a] of [[21, 0.4], [26, 0.5]] as const) {
      c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 9 + r);
      const wave = new Path2D();
      wave.arc(4, 0, r, -a, a);
      stroke(c, wave, 1.5, "#ffd766", 0.4);
    }
    c.globalAlpha = 1;
  });
}

export function paperBall(c: Pen): void {
  shape(c, d("M-3 -2C-2 -4 1 -3.4 2.4 -3C4 -1.6 3 0.4 3.4 2C1.4 3.8 -1 3 -2.6 3C-4 1.4 -2.8 0 -3 -2Z"), "#fff7e2", 0.7);
  stroke(c, d("M-1.6 -1.6L0.6 -0.4L-0.6 1.4M1.6 -1.6L1.4 0.8"), 0.5, "#a59580");
}

/** Flecha de madera sobre un poste, con sitio para el letrero; mide 46 × 17. La que apunta a la imprenta es dorada. */
export function signpost(c: Pen, golden: boolean, over: boolean): void {
  stroke(c, d("M24 31L24 3"), 3, BARK, 0.8);
  const color = golden ? (over ? "#ffe59a" : "#ffd766") : over ? "#e6b27c" : "#c58a55";
  shape(c, d("M0 8L8 0L44 0.6C45 5 45 11 44 15.4L8 16Z"), color);
}
