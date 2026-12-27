/** Dibujos nuevos del boceto. Usan el mismo trazo que los de la app, para poder pasar a `art-line.ts`. */
import { banana } from "../../../../games/monos/src/art-animals.ts";
import { leaf } from "../../../../games/monos/src/art-trunk.ts";
import { at, d, ellipse, INK, rounded, shape, stroke, type Pen } from "../../../../games/monos/src/pen.ts";

const BARK = "#8a5939", BARK_LIT = "#c08a58", ROPE = "#d9b679";

/** La rama de la izquierda: de ella cuelga todo lo que antes eran cajitas. Llega de x = −8 a `tip`. */
export function branch(c: Pen, y: number, tip: number) {
  const mid = tip * 0.5;
  shape(c, d(`M-8 ${y - 5}C${mid * 0.5} ${y - 9} ${mid} ${y - 1} ${mid + 24} ${y - 5}C${tip - 24} ${y - 9} ${tip - 10} ${y - 6} ${tip} ${y - 8.4}C${tip + 2} ${y - 7.4} ${tip + 1} ${y - 5.6} ${tip - 1} ${y - 5}C${tip - 14} ${y - 1.4} ${tip - 28} ${y - 2} ${mid + 24} ${y + 1.4}C${mid} ${y + 6} ${mid * 0.5} ${y - 0.6} -8 ${y + 6}Z`), BARK);
  stroke(c, d(`M2 ${y - 3}C${mid * 0.5} ${y - 6} ${mid - 10} ${y - 1} ${mid + 10} ${y - 2}M${mid + 30} ${y - 4}C${tip - 24} ${y - 6.6} ${tip - 16} ${y - 5} ${tip - 8} ${y - 6}`), 0.8, BARK_LIT);
  for (const [x, dy, turn, len, k] of [[14, -5, -2.2, 13, 0], [17, -5, -1.3, 15, 1], [21, -4, -0.6, 11, 2], [tip - 34, -5, -2.1, 11, 1], [tip - 30, -5, -1.2, 13, 0], [tip - 3, -7, -0.7, 10, 2], [mid + 6, -2, -1.9, 9, 0]] as const) {
    leaf(c, x, y + dy, turn, len, ["#4f9a58", "#77ad4c", "#3b8155"][k]!, ["#8fd08a", "#b5d982", "#74b887"][k]!);
  }
}

/** El racimo: tantos plátanos como quedan. Cuelga de (x, y). */
export function bunch(c: Pen, x: number, y: number, count: number, sway: number) {
  at(c, x, y, sway, 1, () => {
    stroke(c, d("M0 -2C1 1 0 3 0 6"), 2.2, "#7d6a35", 0.7);
    if (!count) return stroke(c, ellipse(0, 7.4, 2.2, 1.4), 1, "#7d6a35", 0.5);
    for (let i = 0; i < count; i++) {
      const turn = (i - (count - 1) / 2) * 0.42;
      at(c, 0, 7, turn, 1, () => banana(c, 3.4, 8.6, 1.15, 1.15));
    }
    shape(c, ellipse(0, 7, 3, 2.2), "#7d6a35", 0.7);
  });
}
/** Dónde queda cada plátano, para agarrarlo por ahí. */
export const BUNCH = { w: 30, h: 27 };

/** Cuerda con tirador de madera. `pull` la alarga. */
export function rope(c: Pen, x: number, y: number, length: number, sway: number, over: boolean) {
  at(c, x, y, sway, 1, () => {
    stroke(c, d(`M0 0L0 ${length}`), 1.5, ROPE, 0.6);
    for (let k = 4; k < length - 3; k += 4) stroke(c, d(`M-0.7 ${k + 0.9}L0.7 ${k - 0.9}`), 0.5, "#a67c42");
    shape(c, d(`M-3.2 ${length}C-5 ${length + 6} -4.4 ${length + 11} 0 ${length + 11.4}C4.4 ${length + 11} 5 ${length + 6} 3.2 ${length}Z`), over ? "#e58a5a" : "#c9533f");
    stroke(c, d(`M-2.2 ${length + 4.6}L0 ${length + 7}L2.2 ${length + 4.6}`), 1.1, "#fff1cf");
  });
}

/** El libro, colgado de la rama por una cinta. */
export function book(c: Pen, x: number, y: number, sway: number, over: boolean, bump: number) {
  at(c, x, y, sway, 1 + bump * 0.18, () => {
    stroke(c, d("M-6 13L0 0L6 13"), 1, ROPE, 0.5);
    shape(c, rounded(-10, 12, 21, 25, [2, 3.4, 3.4, 2]), "#f7ead0", 0.9);
    stroke(c, d("M-7 35.6L9.4 35.6M-7 34L9.4 34"), 0.4, "#b59a74");
    shape(c, rounded(-11, 11, 21, 23, [2, 3.6, 3.6, 2]), over ? "#e0664f" : "#c9533f");
    stroke(c, d("M-7.6 12L-7.6 33"), 1, "#8e3b30");
    stroke(c, rounded(-5, 14, 12.4, 17, 2), 0.7, "#ffcf7a");
    stroke(c, d("M4 34L4 41L5.8 39L7.6 41L7.6 34"), 1.3, "#3f8296", 0.4);
    // La cara de un mono, en oro
    shape(c, ellipse(1.2, 22.5, 3.9, 3.6), "#ffcf7a", 0); for (const s of [-1, 1]) shape(c, ellipse(1.2 + s * 4.2, 22.3, 1.6), "#ffcf7a", 0);
    for (const s of [-1, 1]) shape(c, ellipse(1.2 + s * 1.5, 22, 0.6), "#8e3b30", 0); stroke(c, d("M-0.4 24.2C0.6 25.2 1.8 25.2 2.8 24.2"), 0.6, "#8e3b30");
  });
}

/** Horquilla clavada detrás del musgo: sujeta el cordel. */
export function fork(c: Pen, x: number, y: number, bottom: number) {
  stroke(c, d(`M${x} ${bottom}C${x - 1.6} ${bottom - 20} ${x + 1.4} ${y + 22} ${x} ${y + 9}M${x} ${y + 11}C${x - 1} ${y + 6} ${x - 5} ${y + 4} ${x - 5.6} ${y - 1}M${x} ${y + 11}C${x + 1} ${y + 6} ${x + 5} ${y + 3} ${x + 6} ${y - 4}`), 3, BARK, 0.9);
  stroke(c, d(`M${x - 0.8} ${bottom - 4}C${x - 1.6} ${bottom - 20} ${x + 0.6} ${y + 24} ${x - 0.8} ${y + 14}`), 0.7, BARK_LIT);
  leaf(c, x + 5.6, y - 2, -0.5, 9, "#77ad4c", "#b5d982");
}

/** Pinza de tender, con la boca en (x, y). */
export function peg(c: Pen, x: number, y: number, turn = 0, size = 1) {
  at(c, x, y, turn, size, () => {
    shape(c, d("M-2.2 -4.4C-2.4 -1 -2 2.4 -1.2 4.6L0 4.2L1.2 4.6C2 2.4 2.4 -1 2.2 -4.4L0.7 -4.8L0 -2.6L-0.7 -4.8Z"), "#e6b878", 0.7);
    stroke(c, d("M-2 -0.8L2 -0.8"), 0.9, "#8a98a8", 0.3);
  });
}

/** Campanilla de latón con su cordón: tirar de ella manda callar y empieza la lectura. */
export function bell(c: Pen, x: number, y: number, ring: number, pull: number, ready: boolean, over: boolean) {
  at(c, x, y, ring, 1, () => {
    stroke(c, d("M0 -3L0 1"), 1.4, "#8a5939", 0.5);
    if (ready) stroke(c, ellipse(0, 7.4, 11.6, 11.2), 1.3, "#ffd76699");
    shape(c, ellipse(0, 14 + pull * 0.4, 2, 1.8), "#8a6a2c", 0.6);
    shape(c, d("M-7.6 12.6C-5 10.6 -5.4 7 -4.6 4C-4 1.4 -2 0.2 0 0.2C2 0.2 4 1.4 4.6 4C5.4 7 5 10.6 7.6 12.6C5 14 -5 14 -7.6 12.6Z"), ready ? "#ffc93c" : "#c9a869");
    stroke(c, d("M-2.6 4.6C-3.2 6.4 -3 8.6 -3.6 10.4"), 1.1, ready ? "#fff3b8" : "#e6d3a8");
    stroke(c, d(`M0 15L0 ${22 + pull}`), 1.2, "#c9533f", 0.5);
    shape(c, d(`M-2.6 ${22 + pull}L2.6 ${22 + pull}L3.6 ${29 + pull}C1.4 ${30.4 + pull} -1.4 ${30.4 + pull} -3.6 ${29 + pull}Z`), over ? "#ff8a6e" : "#e0664f", 0.8);
    stroke(c, d(`M-1.2 ${24 + pull}L-1.6 ${28.6 + pull}M1.2 ${24 + pull}L1.6 ${28.6 + pull}`), 0.6, "#8e3b30");
  });
}

/** Bocina de papel para el que lee, pegada a su boca. */
export function megaphone(c: Pen, x: number, y: number, t: number) {
  at(c, x, y, -0.5 + Math.sin(t * 9) * 0.05, 1, () => {
    shape(c, d("M0 -1.8L15 -7.4C17.6 -4 17.6 4 15 7.4L0 1.8Z"), "#fff3d6");
    shape(c, ellipse(15, 0, 2.6, 7.4), "#e8cfa0", 0.8);
    stroke(c, d("M4 -2.4L4 2.4"), 1.6, "#c9533f");
    for (const [r, a] of [[21, 0.4], [26, 0.5]] as const) { c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 9 + r); const p = new Path2D(); p.arc(4, 0, r, -a, a); stroke(c, p, 1.5, "#ffd766", 0.4); c.globalAlpha = 1; }
  });
}

export function paperBall(c: Pen, x: number, y: number, turn: number) {
  at(c, x, y, turn, 1, () => { shape(c, d("M-3 -2C-2 -4 1 -3.4 2.4 -3C4 -1.6 3 0.4 3.4 2C1.4 3.8 -1 3 -2.6 3C-4 1.4 -2.8 0 -3 -2Z"), "#fff7e2", 0.7); stroke(c, d("M-1.6 -1.6L0.6 -0.4L-0.6 1.4M1.6 -1.6L1.4 0.8"), 0.5, "#a59580"); });
}

/** Gorro de camarero y paño, sobre un mono suelto en (x, pies). */
export function waiter(c: Pen, x: number, y: number) {
  shape(c, d(`M${x - 8.6} ${y - 35.4}C${x - 13} ${y - 41} ${x - 7} ${y - 46} ${x - 3} ${y - 43.6}C${x - 1} ${y - 48} ${x + 6} ${y - 47} ${x + 6} ${y - 43}C${x + 12} ${y - 44} ${x + 12.6} ${y - 38} ${x + 8.6} ${y - 35.4}C${x + 4} ${y - 37} ${x - 4} ${y - 37} ${x - 8.6} ${y - 35.4}Z`), "#fffaf0");
  stroke(c, d(`M${x - 8} ${y - 36}C${x - 4} ${y - 37.8} ${x + 4} ${y - 37.8} ${x + 8} ${y - 36}`), 2, "#c9533f", 0.5);
  shape(c, d(`M${x - 5} ${y - 17}L${x + 5} ${y - 17}L${x + 6} ${y - 7}C${x + 2} ${y - 5.6} ${x - 2} ${y - 5.6} ${x - 6} ${y - 7}Z`), "#fffaf0", 0.8);
}

/** Bandeja, con o sin plátano. */
export function tray(c: Pen, x: number, y: number, full: boolean) {
  if (full) banana(c, x, y - 4, 0.1, 0.9);
  shape(c, ellipse(x, y, 8, 1.9), "#c9d3dc", 0.8);
}

/** Nube de tinta. `grow` de 0 a 1 al llegar. */
export function cloud(c: Pen, x: number, y: number, t: number, grow: number) {
  at(c, x, y + Math.sin(t * 2) * 1.2, 0, grow, () => {
    shape(c, d("M-20 6C-28 5 -27 -5 -19 -5C-20 -14 -8 -17 -4 -11C0 -18 13 -16 13 -7C22 -9 27 3 19 6C12 9 -12 9 -20 6Z"), "#4a58b8", 1);
    stroke(c, d("M-17 -4C-17 -10 -10 -12.6 -6 -9M0 -10C3 -13.4 9 -12.6 10.4 -7"), 1.3, "#8c98e6");
    for (const s of [-1, 1]) { shape(c, ellipse(s * 5, -2, 2, 2.5), "#fff", 0.4); shape(c, ellipse(s * 5, -1.4, 1.2), INK, 0); }
    stroke(c, d("M-2.6 3C-1 1.6 1 1.6 2.6 3"), 0.9, INK);
    shape(c, ellipse(-9.4, 1.8, 1.8, 1.1), "#7f6fd0", 0); shape(c, ellipse(9.4, 1.8, 1.8, 1.1), "#7f6fd0", 0);
  });
}
export function bucket(c: Pen, x: number, y: number, full: number, over: boolean) {
  const lip = y - 15;
  shape(c, d(`M${x - 9.4} ${lip}L${x - 7} ${y}C${x - 3} ${y + 1.4} ${x + 3} ${y + 1.4} ${x + 7} ${y}L${x + 9.4} ${lip}Z`), "#a9b8c4");
  if (full > 0) { const h = lip + 13.4 - full * 12; const w = 7 + full * 2.1; shape(c, d(`M${x - w} ${h}C${x - 3} ${h - 1} ${x + 3} ${h + 1} ${x + w} ${h}L${x + 6.6} ${y - 0.6}C${x + 3} ${y + 0.6} ${x - 3} ${y + 0.6} ${x - 6.6} ${y - 0.6}Z`), "#4a58b8", 0); }
  shape(c, ellipse(x, lip, 9.4, 2.5), full >= 1 ? "#5a6be0" : "#5d6b78", 0.9);
  stroke(c, d(`M${x - 8.4} ${y - 9}C${x - 3} ${y - 7.6} ${x + 3} ${y - 7.6} ${x + 8.4} ${y - 9}`), 0.8, "#7d8c99");
  stroke(c, d(`M${x - 9} ${lip}C${x - 8} ${lip - 11} ${x + 8} ${lip - 11} ${x + 9} ${lip}`), 1.2, over ? "#ffd766" : "#8a98a8", 0.6);
}

/** Rama de la derecha con un mango: sube desde el musgo. `ripe` de 0 a 1; la fruta cuelga hasta y + 9. */
export function mangoBranch(c: Pen, x: number, y: number, right: number, ripe: number, sway: number) {
  const top = y - 14;
  shape(c, d(`M${right + 6} ${top + 34}C${right - 14} ${top + 22} ${x + 24} ${top} ${x - 5} ${top - 0.6}C${x - 7} ${top} ${x - 6} ${top + 2} ${x - 4} ${top + 2.4}C${x + 18} ${top + 4} ${right - 20} ${top + 30} ${right + 6} ${top + 46}Z`), BARK);
  stroke(c, d(`M${x + 2} ${top + 0.6}C${x + 18} ${top + 1.4} ${right - 18} ${top + 18} ${right - 6} ${top + 32}`), 0.8, BARK_LIT);
  for (const [dx, dy, turn, len, k] of [[-4, 0.6, 2.7, 12, 0], [-1, 0, 3.4, 10, 1], [14, 1.6, -0.35, 13, 2], [22, 7, 2.2, 11, 0]] as const) leaf(c, x + dx, top + dy, turn, len, ["#4f9a58", "#77ad4c", "#3b8155"][k]!, ["#8fd08a", "#b5d982", "#74b887"][k]!);
  if (ripe <= 0) return;
  at(c, x, top + 1, sway, 0.4 + ripe * 0.6, () => {
    stroke(c, d("M0 0L0 5"), 1.2, "#6b8a3a", 0.5);
    shape(c, d("M0 4C6 3 9 9 7.4 15C6 20.6 0 22.4 -4 20C-9 17 -8.6 5.6 0 4Z"), "#ffb52e");
    shape(c, d("M0 4C6 3 9 9 7.4 15C6.4 18.6 3.6 20.6 1 21C5 16 5.6 9 0 4Z"), "#ef6f4c", 0);
    shape(c, ellipse(-3.4, 10, 1.4, 3), "#ffe08a", 0);
  });
}

/** Poste con flecha: vuelve a las compras. */
export function signpost(c: Pen, x: number, y: number, over: boolean, label: (x: number, y: number) => void) {
  stroke(c, d(`M${x + 14} ${y + 6}L${x + 14} ${y - 22}`), 3, BARK, 0.8);
  shape(c, d(`M${x - 10} ${y - 17}L${x - 2} ${y - 25}L${x + 34} ${y - 24.4}C${x + 35} ${y - 20} ${x + 35} ${y - 14} ${x + 34} ${y - 9.6}L${x - 2} ${y - 9}Z`), over ? "#e6b27c" : "#c58a55");
  label(x + 15, y - 17);
}
