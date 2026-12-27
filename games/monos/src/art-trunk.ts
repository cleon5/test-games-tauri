/** El tronco hueco y lo que crece en él. */
import { FLOOR, HOLLOW as M, TOP, topAt } from "./layout.ts";
import type { Spine } from "./shelf.ts";
import { at, d, ellipse, fade, hash, rounded, shape, stroke, type Pen } from "./pen.ts";

export function leaf(c: Pen, x: number, y: number, turn: number, len: number, color: string, vein: string) {
  at(c, x, y, turn, len / 10, () => { shape(c, d("M0 0C2 -4.6 6.6 -4.4 10 0C6.6 3.6 2 3.8 0 0Z"), color, 9 / len); stroke(c, d("M1 -0.1C3.6 -0.9 5.8 -0.7 8 -0.1"), 6 / len, vein); });
}
const GREENS = [["#4f9a58", "#8fd08a"], ["#3b8155", "#74b887"], ["#77ad4c", "#b5d982"]] as const;
export function tuft(c: Pen, x: number, y: number, seed: number, size = 1) {
  const n = 6 + Math.floor(hash(seed) * 3);
  for (let k = 0; k < n; k++) {
    const order = k % 2 ? n - k : k, a = -Math.PI + (Math.PI * (order + 0.5)) / n, [g, v] = GREENS[Math.floor(hash(seed * 7 + k) * 3)]!;
    leaf(c, x + Math.cos(a) * 3, y + 1, a, (11 + hash(seed + k * 3) * 7) * size, g, v);
  }
}
function mushroom(c: Pen, x: number, y: number, size: number, color: string) {
  at(c, x, y, 0, size, () => { shape(c, d("M-1.6 1C-1 -2 -1.2 -4 -1.4 -5L1.4 -5C1.2 -4 1 -2 1.6 1Z"), "#f6e6c8", 0.7); shape(c, d("M-5.4 -4C-5 -9.6 5 -9.6 5.4 -4C2 -3 -2 -3 -5.4 -4Z"), color, 0.8); shape(c, ellipse(-1.8, -6.4, 0.9), "#fff2dc", 0); shape(c, ellipse(1.8, -5.6, 0.7), "#fff2dc", 0); });
}
const BOOKS = ["#c9533f", "#dba443", "#3f8296", "#668f55", "#ead9b0", "#8c5a84", "#b96d3d", "#4f6a94"];

const SHELVES = [26, 5];

/** Una balda con los libros que se están escribiendo; `full`, de 0 a 1, dice cuántos hay ya. */
function fill(c: Pen, k: number, row: number, base: number, full: number) {
  const x0 = k * M;
  let x = x0 + 7 + hash(k * 5 + row) * 3, n = 0;
  while (x < x0 + 104) {
    const h = hash(k * 91 + row * 37 + n), w = 3.4 + hash(h * 77 + n) * 2.8, sag = Math.sin(((x - x0) / M) * Math.PI) * 1.2, y = base + sag;
    n++;
    if (h > full) {
      const thing = hash(k * 13 + n + row * 7);
      if (thing > 0.93 && x < x0 + 90) { mushroom(c, x + 5, y - 1, 0.95, "#d65a45"); x += 12; } else x += w + 1.4;
      continue;
    }
    const tall = 9 + hash(h * 311) * 6.5, tilt = hash(n * 3 + k) > 0.86 ? 0.2 : (hash(n + k * 2) - 0.5) * 0.06, color = BOOKS[Math.floor(hash(h * 997 + 5) * BOOKS.length)]!;
    at(c, x + w / 2, y, tilt, 1, () => {
      shape(c, rounded(-w / 2, -tall, w, tall, [1.3, 1.3, 0.3, 0.3]), color, 0.6);
      stroke(c, d(`M${-w / 2 + 0.9} ${-tall + 2.6}L${w / 2 - 0.9} ${-tall + 2.6}M${-w / 2 + 0.9} -2.4L${w / 2 - 0.9} -2.4`), 0.7, "#fff1cf99");
    });
    x += w + (tilt === 0.2 ? 2.6 : 0.2);
  }
}

/** Una balda con libros publicados, los más nuevos a la derecha. */
function lineUp(c: Pen, k: number, base: number, books: Spine[]) {
  books.forEach((book, i) => {
    const tall = 12 + ((book.height - 96) / 44) * 5;
    at(c, k * M + 12 + i * 6.9, base + 0.9, (hash(i + book.height) - 0.5) * 0.05, 1, () => {
      shape(c, rounded(0, -tall, 6.4, tall, [1.6, 1.6, 0.4, 0.4]), book.color, 0.7);
      stroke(c, d(`M1.3 ${-tall + 2.8}L5.1 ${-tall + 2.8}M1.3 -2.6L5.1 -2.6`), 0.8, "#fff1cfaa");
      stroke(c, d(`M3.2 ${-tall + 5}L3.2 -4.8`), 1, "#2b161366");
    });
  });
}
export const PUBLISHED_PER_ROW = 13;
/** Dónde cae el libro número `n` del estante: centro y balda. */
export function slotOf(n: number): { x: number; y: number } {
  const shown = Math.min(n, 2 * PUBLISHED_PER_ROW - 1);
  const row = shown < PUBLISHED_PER_ROW ? 1 : 0;
  return { x: 3 * M + 15 + (shown % PUBLISHED_PER_ROW) * 6.9, y: FLOOR - SHELVES[row]! };
}

/** Un tramo del tronco: hueco redondeado con dos baldas, llenas de `full` o de libros publicados. */
export function hollow(c: Pen, k: number, full: number, published?: Spine[]) {
  const top = topAt, floor = FLOOR;
  const x0 = k * M;
  c.save(); c.translate(-x0, 0);
  const bark = new Path2D(); bark.moveTo(x0 - 4, floor + 4);
  for (let x = x0 - 4; x <= x0 + M + 4; x += 4) bark.lineTo(x, top(x));
  bark.lineTo(x0 + M + 4, floor + 4); bark.closePath();
  shape(c, bark, fade(c, floor - 54, floor, "#94613f", "#5d3828"), 1.6);
  // Vetas
  for (let j = 0; j < 5; j++) { const vx = x0 - 6 + j * 3 + hash(k + j) * 2, vy = floor - 40 + hash(k * 3 + j) * 14; stroke(c, d(`M${vx} ${vy}C${vx + 1.6} ${vy + 9} ${vx - 1.4} ${vy + 16} ${vx + 0.6} ${vy + 25}`), 0.8, j % 2 ? "#4b2c20" : "#b07a50"); }
  const t = (u: number) => top(x0 + u) + 7;
  const inside = d(`M${x0 + 9} ${floor + 2}C${x0 + 7} ${floor - 14} ${x0 + 5} ${floor - 30} ${x0 + 13} ${t(13) + 5}C${x0 + 24} ${t(30) - 1} ${x0 + 42} ${t(56) - 1.5} ${x0 + 57} ${t(56) - 1}C${x0 + 74} ${t(56) - 0.5} ${x0 + 90} ${t(84) - 1} ${x0 + 100} ${t(100) + 5}C${x0 + 107} ${floor - 30} ${x0 + 105} ${floor - 14} ${x0 + 103} ${floor + 2}Z`);
  shape(c, inside, fade(c, floor - 48, floor, "#2b1716", "#46271f"), 0);
  c.save(); c.clip(inside);
  SHELVES.forEach((up, row) => {
    const base = floor - up;
    if (published) lineUp(c, k, base, row ? published.slice(0, PUBLISHED_PER_ROW) : published.slice(PUBLISHED_PER_ROW, 2 * PUBLISHED_PER_ROW));
    else fill(c, k, row, base, full);
    const plank = d(`M${x0 + 2} ${base}C${x0 + 36} ${base + 1.8} ${x0 + 76} ${base + 1.8} ${x0 + 110} ${base}L${x0 + 110} ${base + 2.6}C${x0 + 76} ${base + 4.6} ${x0 + 36} ${base + 4.6} ${x0 + 2} ${base + 2.6}Z`);
    shape(c, plank, "#a06a43", 0.7); 
  });
  c.lineWidth = 7; c.strokeStyle = "#1a0c0c55"; c.stroke(inside); c.lineWidth = 3.4; c.stroke(inside);
  c.restore();
  stroke(c, inside, 1.8, "#c48a58", 0.7);
  // Musgo por el borde de arriba
  const moss = new Path2D(); moss.moveTo(x0 - 4, top(x0 - 4) - 1);
  for (let x = x0 - 4; x <= x0 + M + 4; x += 4) moss.lineTo(x, top(x) - 1.6);
  for (let x = x0 + M + 4, j = 0; x >= x0 - 4; x -= 6, j++) moss.quadraticCurveTo(x - 3, top(x - 3) + 3 + hash(Math.round(x - 3 + M * 4) * 3) * 3.4, x - 6, top(x - 6) + 1.2);
  moss.closePath(); shape(c, moss, "#5f9a52", 0.9); 
  const lit = new Path2D(); lit.moveTo(x0 - 4, top(x0 - 4) - 0.7); for (let x = x0; x <= x0 + M + 4; x += 4) lit.lineTo(x, top(x) - 0.7);
  stroke(c, lit, 0.9, "#a5d07a");
  if (hash(k + 21) > 0.45) { const px = x0 + 30 + hash(k + 4) * 44; mushroom(c, px, top(px) - 0.6, 1.1, hash(k) > 0.5 ? "#d65a45" : "#e2a93f"); mushroom(c, px + 7, top(px + 7) - 0.4, 0.7, "#d65a45"); }
  c.restore();
  // Penumbra, solo sobre lo pintado
  const night = c.createLinearGradient(0, TOP, 0, FLOOR);
  night.addColorStop(0.1, "#170d2e00");
  night.addColorStop(0.45, "#170d2e52");
  night.addColorStop(1, "#170d2e66");
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = night;
  c.fillRect(0, TOP - 10, M, FLOOR - TOP + 12);
  c.globalCompositeOperation = "source-over";
}
