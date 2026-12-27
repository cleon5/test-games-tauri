/** Los monos y sus escritorios. Cada mono sale de su número y se ve siempre igual. */
import { banana } from "./art-animals.ts";
import { at, d, ellipse, INK, rounded, shape, stroke, type Light, type Pen } from "./pen.ts";
import type { Stickers } from "./stickers.ts";

export const FURS = [["#8f5634", "#f3cba0", "#b0714a"], ["#64403a", "#ebbd9b", "#84584e"], ["#c07b42", "#fbe0b5", "#dc9c60"], ["#625b70", "#e9d3c4", "#827a92"]] as const;
const SHIRTS = ["#d65a45", "#3f8aa8", "#e2a93f", "#5f9a5c", "#94609a"];
const MACHINES = ["#4d8f8a", "#c25b4a", "#e6d3a8", "#50688f"];
const furIndex = (i: number) => (i * 5 + (i >> 2)) % FURS.length;
const furOf = (i: number) => FURS[furIndex(i)]!;
export type Mood = "normal" | "dormido" | "euforia" | "susto";

function pupil(c: Pen, mood: Mood) {
  shape(c, ellipse(0, 0, mood === "susto" ? 1 : 1.75), INK, 0);
  shape(c, ellipse(-0.5, -0.8, 0.55), "#fff", 0);
}

/** Una cabeza; con `look` nulo, sin pupilas: se pegan aparte. */
export function head(c: Pen, i: number, look: [number, number] | null, mood: Mood, blink: boolean) {
  const [fur, face, light] = furOf(i);
  for (const s of [-1, 1]) { shape(c, ellipse(s * 11.6, 0.4, 4.7, 5), fur); shape(c, ellipse(s * 11.8, 0.8, 2.7, 3.1), face, 0); }
  shape(c, d("M0 -11.6C-7.4 -11.8 -11.6 -6.8 -11.4 -0.4C-11.2 6 -6.4 9.6 0 9.6C6.4 9.6 11.2 6 11.4 -0.4C11.6 -6.8 7.4 -11.8 0 -11.6Z"), fur);
  stroke(c, d("M-7.4 -7.2C-5.6 -9.4 -2.8 -10.2 -0.4 -10.1"), 1.3, light);
  stroke(c, d("M-1.6 -11.2C-2.6 -13.6 -1.2 -15 0.6 -14.6M0.8 -11.4C1.2 -13.4 3 -14 4.2 -13"), 1.3, fur, 0.7);
  shape(c, d("M0 -5.4C-2 -7.6 -8.6 -7 -8.8 -1.4C-8.9 1 -7.8 2.2 -7.6 4C-7.2 7.4 -3.8 8.8 0 8.8C3.8 8.8 7.2 7.4 7.6 4C7.8 2.2 8.9 1 8.8 -1.4C8.6 -7 2 -7.6 0 -5.4Z"), face, 0);
  c.globalAlpha = 0.45; shape(c, ellipse(-6, 3, 1.9, 1.3), "#ea8f7c", 0); shape(c, ellipse(6, 3, 1.9, 1.3), "#ea8f7c", 0); c.globalAlpha = 1;
  if (mood === "dormido" || blink) stroke(c, d("M-6 -0.8C-5 0.6 -3 0.6 -2 -0.8M2 -0.8C3 0.6 5 0.6 6 -0.8"), 0.9, INK);
  else {
    const big = mood === "euforia" || mood === "susto" ? 1.18 : 1;
    for (const s of [-1, 1]) {
      shape(c, ellipse(s * 4, -1.4, 2.6 * big, 3.1 * big), "#fff", 0.5);
      if (look) at(c, s * 4 + look[0] * 0.95, -1.2 + look[1] * 1.1, 0, 1, () => pupil(c, mood));
    }
    const lift = mood === "euforia" ? -1.2 : 0;
    stroke(c, d(`M-6 ${-5.6 + lift}C-5 ${-6.5 + lift} -3.4 ${-6.4 + lift} -2.4 ${-5.6 + lift}M2.4 ${-5.6 + lift}C3.4 ${-6.4 + lift} 5 ${-6.5 + lift} 6 ${-5.6 + lift}`), 0.8, fur);
  }
  shape(c, ellipse(-1, 2.5, 0.5, 0.4), INK, 0); shape(c, ellipse(1, 2.5, 0.5, 0.4), INK, 0);
  if (mood === "euforia") shape(c, d("M-3.4 4.3C-1.4 5 1.4 5 3.4 4.3C3 7.4 1.4 8 0 8C-1.4 8 -3 7.4 -3.4 4.3Z"), "#8e3b38", 0.6);
  else if (mood === "susto") shape(c, ellipse(0, 5.6, 1.6, 2), "#8e3b38", 0.6);
  else if (mood === "dormido") shape(c, ellipse(0.4, 5.4, 1, 0.9), "#8e3b38", 0.4);
  else stroke(c, d("M-2.8 4.9C-1.4 6.4 1.4 6.4 2.8 4.9"), 0.85, INK);
  wear(c, i % 7);
}
function wear(c: Pen, kind: number) {
  if (kind === 1) { for (const s of [-1, 1]) stroke(c, ellipse(s * 4, -1.3, 3.9), 0.9, "#e9b949", 0.35); stroke(c, d("M-0.5 -1.8C-0.2 -2.3 0.2 -2.3 0.5 -1.8"), 0.8, "#e9b949"); }
  if (kind === 2) at(c, 11, -5, 0.55, 1, () => { shape(c, rounded(-1, -6, 2.2, 10, 0.8), "#f0b63f", 0.6); shape(c, d("M-1 4L0.1 6.4L1.2 4Z"), "#f8e4c4", 0.5); });
  if (kind === 3) { shape(c, d("M-10 -7.6C-11.6 -13.6 -3 -16.6 4 -14.8C10 -13.4 12 -9.6 9.6 -7.4C4 -9.6 -4 -9.8 -10 -7.6Z"), "#d65a45"); stroke(c, d("M0 -15.3C0 -16.6 0.6 -17.2 1.4 -17.4"), 1, "#d65a45", 0.5); }
  if (kind === 5) at(c, 7.6, -9, 0, 1, () => { for (let k = 0; k < 5; k++) shape(c, ellipse(Math.cos(k * 1.257) * 2.3, Math.sin(k * 1.257) * 2.3, 1.7), "#f59cb4", 0.5); shape(c, ellipse(0, 0, 1.4), "#ffd166", 0.4); });
  if (kind === 6) { shape(c, d("M-6.6 -9C-7.4 -16.6 -4 -17 0 -16.2C4 -17 7.4 -16.6 6.6 -9Z"), "#4a86ad"); shape(c, d("M-6.8 -11.6C-3 -10.4 3 -10.4 6.8 -11.6L6.8 -9.2C3 -8.2 -3 -8.2 -6.8 -9.2Z"), "#e2a93f", 0.5); shape(c, d("M-13 -8.4C-8 -11 8 -11 13 -8.4C9 -6 -9 -6 -13 -8.4Z"), "#4a86ad"); }
}
function bow(c: Pen, x: number, y: number) { shape(c, d(`M${x} ${y}L${x - 4.4} ${y - 2.4}C${x - 5} ${y} ${x - 5} ${y + 1} ${x - 4.4} ${y + 2.4}ZM${x} ${y}L${x + 4.4} ${y - 2.4}C${x + 5} ${y} ${x + 5} ${y + 1} ${x + 4.4} ${y + 2.4}Z`), "#ffd166", 0.6); }

export function desk(c: Pen, x: number, y: number, empty = false) {
  for (const [a, s] of [[x + 8, -1], [x + 45, 1]] as const) shape(c, d(`M${a - 2} ${y - 9}C${a - 2} ${y - 5} ${a - 3 + s} ${y - 3} ${a - 3 + s * 2} ${y}L${a + 2 + s * 2} ${y}C${a + 2 + s} ${y - 3} ${a + 2.4} ${y - 5} ${a + 2.4} ${y - 9}Z`), "#7d4f33");
  shape(c, d(`M${x + 2.5} ${y - 12}C${x + 14} ${y - 13.4} ${x + 38} ${y - 13.2} ${x + 50} ${y - 12}C${x + 53} ${y - 11.4} ${x + 53} ${y - 8.4} ${x + 50} ${y - 8}C${x + 38} ${y - 7} ${x + 14} ${y - 7} ${x + 2.5} ${y - 8}C${x - 0.4} ${y - 8.4} ${x - 0.4} ${y - 11.4} ${x + 2.5} ${y - 12}Z`), empty ? "#a07a58" : "#c58a55");
  stroke(c, d(`M${x + 6} ${y - 10.6}C${x + 16} ${y - 11.6} ${x + 24} ${y - 11.4} ${x + 30} ${y - 11}M${x + 36} ${y - 9.4}C${x + 40} ${y - 9.8} ${x + 44} ${y - 9.6} ${x + 47} ${y - 9.6}`), 0.6, empty ? "#c29e7c" : "#e6b27c");
}
export function lamp(c: Pen, x: number, y: number, lights: Light[], gold = false) {
  stroke(c, d(`M${x} ${y - 1}C${x + 4} ${y - 6} ${x + 3} ${y - 13} ${x - 2} ${y - 13.4}`), 1.1, "#d9a441", 0.6);
  shape(c, ellipse(x, y - 1, 3.4, 1.5), "#d9a441", 0.7);
  shape(c, ellipse(x - 3.4, y - 10.2, 2, 1.6), "#fff4c4", 0);
  shape(c, d(`M${x - 9} ${y - 9.6}C${x - 8.4} ${y - 14.6} ${x - 5.6} ${y - 16} ${x - 3} ${y - 16}C${x - 0.4} ${y - 16} ${x + 2} ${y - 14.4} ${x + 2.4} ${y - 9.6}C${x - 1} ${y - 11} ${x - 5.4} ${y - 11} ${x - 9} ${y - 9.6}Z`), gold ? "#ffd166" : "#3f9a76");
  stroke(c, d(`M${x - 6.8} ${y - 12.6}C${x - 6} ${y - 14.2} ${x - 5} ${y - 14.6} ${x - 4} ${y - 14.8}`), 0.8, gold ? "#fff4c4" : "#7fd0ab");
  lights.push({ x: x - 3.4, y: y - 7, r: gold ? 44 : 30 });
}

export interface Seat { i: number; t: number; mood: Mood; look: [number, number]; typed: boolean; gold: boolean; wave: boolean; up: number }
function machine(c: Pen, i: number) {
  shape(c, d("M-9 -16.8C-6 -17.8 6 -17.8 9 -16.8C11 -14.4 12.4 -12 12 -11C6 -9.8 -6 -9.8 -12 -11C-12.4 -12 -11 -14.4 -9 -16.8Z"), MACHINES[(i * 3) % 4]!);
  for (let k = 0; k < 5; k++) shape(c, ellipse(k * 3 - 6, -13.4 + (k % 2) * 0.5, 0.95), "#fff3d6", 0.35);
}

/** Un brazo sobre las teclas; `lift` baja o sube la mano. */
function arm(c: Pen, i: number, s: number, lift: number, up = 0) {
  const [fur, face] = furOf(i);
  stroke(c, d(`M${s * 9} ${-20 - up}C${s * 14.5} ${-18 - up} ${s * 13.4} -17.4 ${s * 9} ${-16.4 + lift}`), 3, fur, 0.75);
  shape(c, ellipse(s * 8.4, -16 + lift, 2.1, 1.8), face, 0.7);
}

/** Un mono en su escritorio; `x` es el borde izquierdo de la mesa. Lo que se repite va en pegatinas. */
export function seated(c: Pen, st: Stickers, x: number, y: number, p: Seat, lights: Light[]) {
  const { i, t, mood } = p, X = x + 24, fast = mood === "euforia", asleep = mood === "dormido", f = furIndex(i);
  const [fur, face] = furOf(i);
  const beat = asleep || !t ? 0 : Math.sin((t + i * 0.37) * (fast ? 34 : 19));
  const breathe = Math.sin(t * (asleep ? 1.6 : 2.4) + i);
  const B = y - p.up, top = -12.4;
  st.float(c, `cola ${f}`, [-19, -22, 24, 26], (k) => stroke(k, d("M0 0C-12 2 -15 -12 -10 -16C-6 -19 -4 -13 -8 -12.6"), 2.3, fur, 0.8), X - 8, B - 12, Math.sin(t * 1.7 + i * 2) * 0.13);
  st.float(c, `torso ${i % 5}`, [-13, -28, 26, 22], (k) => shape(k, d("M-9.6 -8C-12 -18 -8 -26 0 -26C8 -26 12 -18 9.6 -8Z"), SHIRTS[i % 5]!), X, B);
  const nod = asleep ? 4.4 + breathe * 0.6 : breathe * 0.6 + (fast ? beat * 0.5 : 0);
  const blink = !asleep && t > 0 && (t + i * 1.7) % 4.2 < 0.13;
  at(c, X + (asleep ? 1.5 : 0), B - 33 + nod, asleep ? 0.2 : Math.sin(t * 0.8 + i * 1.3) * 0.05, 1, () => {
    st.float(c, `cabeza ${f} ${i % 7} ${mood} ${blink}`, [-18, -20, 36, 32], (k) => head(k, i, null, mood, blink), 0, 0);
    if (asleep || blink) return;
    for (const s of [-4, 4]) st.float(c, "pupila", [-3, -3, 6, 6], (k) => pupil(k, "normal"), s + p.look[0] * 0.95, -1.2 + p.look[1] * 1.1);
  });
  if (i % 7 === 4) st.float(c, "lazo", [-7, -5, 14, 10], (k) => bow(k, 0, 0), X, B - 22.4);
  st.float(c, `papel ${p.gold}`, [-8, -8, 16, 17], (k) => at(k, 0, 0, 0.03, 1, () => {
    shape(k, d("M-6 7C-6.4 2 -5.6 -2 -6 -5.6C-3 -6.4 3 -5 6 -5.8C5.6 -2 6.4 2 6 7Z"), p.gold ? "#ffd766" : "#fff7e2", 0.7);
    stroke(k, d("M-3.8 -3.2L3.4 -3.2M-3.8 -1.2L1.6 -1.2"), 0.6, "#a59580");
  }), X, y + top - 9 - (p.typed ? 3 : 0));
  st.float(c, "rodillo", [-12, -3, 24, 6], (k) => stroke(k, d("M-9.4 0L9.4 0"), 2.4, "#3c4350", 0.7), X + (asleep ? 0 : beat * 0.5), y + top - 5.4);
  st.pin(c, `mesa ${i % 4} ${p.gold}`, [-26, -30, 56, 32], (c) => {
    desk(c, -24, 0);
    machine(c, i);
    lamp(c, 22, -12, [], p.gold);
  }, X, y);
  lights.push({ x: X + 18.6, y: y - 19, r: p.gold ? 44 : 30 });
  // Brazos: teclean en cinco posturas; si el mono salta o saluda, se dibujan aparte.
  const press = (s: number, lift: number) => {
    const step = Math.round(lift / 0.65) * 0.65;
    if (p.up) at(c, X, y, 0, 1, () => arm(c, i, s, lift, p.up));
    else st.pin(c, `brazo ${f} ${s} ${step}`, [s > 0 ? 4 : -17, -24, 13, 14], (k) => arm(k, i, s, step), X, y);
  };
  press(-1, asleep ? 1.3 : beat * 1.3);
  if (p.wave) {
    const sway = Math.sin(t * 14) * 2.4;
    stroke(c, d(`M${X + 9} ${B - 20}C${X + 16} ${B - 21} ${X + 17} ${B - 28} ${X + 17 + sway} ${B - 33}`), 3, fur, 0.75);
    shape(c, ellipse(X + 17 + sway, B - 34.6, 2.5), face, 0.7);
  } else press(1, asleep ? 1.3 : -beat * 1.3);
  if (fast) for (let k = 0; k < 3; k++) {
    const a = -2.3 + k * 0.72, r = 17 + ((t * 26 + k * 3) % 5);
    stroke(c, d(`M${X + Math.cos(a) * r} ${B - 33 + Math.sin(a) * r}L${X + Math.cos(a) * (r + 3.4)} ${B - 33 + Math.sin(a) * (r + 3.4)}`), 1.5, "#ffd166", 0.4);
  }
  if (asleep) { c.globalAlpha = 0.75; shape(c, ellipse(X + 5.6 + breathe * 0.6, B - 23.6, 2.6 + breathe), "#cfe8ff", 0.5, "#6f95b8"); c.globalAlpha = 1; }
}

/** Mono suelto: camina, cuelga de la mano, vuela o come. `x` es el centro; `y`, los pies. */
export function loose(c: Pen, i: number, x: number, y: number, mode: "walk" | "held" | "fly" | "eat", t: number, vx: number) {
  const [fur, face] = furOf(i), air = mode === "held" || mode === "fly";
  const step = Math.sin(t * 15), turn = mode === "fly" ? t * Math.sign(vx || 1) * Math.min(9, Math.abs(vx) / 22) : mode === "held" ? Math.max(-0.7, Math.min(0.7, vx / 420)) : 0;
  c.save();
  if (mode === "held") { c.translate(x, y - 32); c.rotate(turn); c.translate(0, 32); }
  else { c.translate(x, y - 18 - (mode === "walk" ? Math.abs(step) * 1.6 : 0)); c.rotate(turn); c.translate(0, 18); }
  stroke(c, d(`M-6 -9C-17 -5 -20 -18 -15 -21C-11 -23 -10 -17 -13.6 -17`), 2.3, fur, 0.8);
  const kick = air ? Math.sin(t * 13) * 2.4 : mode === "walk" ? step * 3.6 : 0;
  for (const s of [-1, 1]) {
    stroke(c, d(`M${s * 3.6} -8C${s * 4 + s * kick * 0.4} -5 ${s * 4 + s * kick} -4 ${s * 4 + s * kick} -1.6`), 3.3, fur, 0.75);
    shape(c, ellipse(s * 4.6 + s * kick, -1.4, 3, 1.6), face, 0.7);
  }
  shape(c, d("M-7.6 -7C-9.6 -14 -7 -20.6 0 -20.6C7 -20.6 9.6 -14 7.6 -7C4 -5.2 -4 -5.2 -7.6 -7Z"), SHIRTS[i % 5]!);
  for (const s of [-1, 1]) {
    const [hx, hy] = mode === "held" ? [s * 6, -43] : mode === "fly" ? [s * 15, -20 + Math.sin(t * 17 + s) * 5] : mode === "eat" ? [s * 3.4, -17] : [s * 10.4 + s * step, -10 + s * step * 2];
    const arm = () => { stroke(c, d(`M${s * 6.6} -17C${s * 11} ${mode === "held" ? -26 : -16} ${(hx + s * 11) / 2} ${(hy - 15) / 2} ${hx} ${hy}`), 3, fur, 0.75); shape(c, ellipse(hx, hy, 2.2), face, 0.7); };
    if (mode !== "eat") arm();
  }
  at(c, 0, -27, mode === "eat" ? Math.sin(t * 12) * 0.05 : 0, 1, () => head(c, i, mode === "walk" ? [Math.sign(vx) * 0.9, 0.2] : [0, -0.2], air ? "susto" : mode === "eat" ? "euforia" : "normal", false));
  if (mode === "eat") { banana(c, 1, -17, 0.4); for (const s of [-1, 1]) shape(c, ellipse(s * 5.4, -16, 2.2), face, 0.7); }
  c.restore();
}

const CASES = ["#b5623a", "#3f8296", "#8c5a84", "#dba443"];
/** Maleta de cuero, para cuando se publica el libro. */
export function suitcase(c: Pen, x: number, y: number, i: number) {
  stroke(c, d(`M${x - 2.4} ${y - 5}C${x - 2.4} ${y - 8.4} ${x + 2.4} ${y - 8.4} ${x + 2.4} ${y - 5}`), 1.2, "#5b3325", 0.5);
  shape(c, rounded(x - 7, y - 5, 14, 10, 2.4), CASES[i % 4]!, 0.9);
  stroke(c, d(`M${x - 3.6} ${y - 4}L${x - 3.6} ${y + 4}M${x + 3.6} ${y - 4}L${x + 3.6} ${y + 4}`), 1, "#fff1cf");
}
