// Ilustración con curvas. 1 unidad = 2 píxeles CSS.
export type C = CanvasRenderingContext2D;
export const INK = "#2b1613";
export const PLACES = { escritura: { x: 12, w: 62 }, cafe: { x: 92, w: 38 }, tinta: { x: 148, w: 32 }, mono: { x: 196, w: 62 } } as const;
export const hash = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };

const el = (x: number, y: number, rx: number, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; };
const rr = (x: number, y: number, w: number, h: number, r: number | number[]) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const d = (s: string) => new Path2D(s);
export function shape(c: C, p: Path2D, color: string | CanvasGradient, line = 0.9, edge = INK) {
  c.fillStyle = color; c.fill(p);
  if (line) { c.lineWidth = line; c.strokeStyle = edge; c.lineJoin = "round"; c.stroke(p); }
}
export function stroke(c: C, p: Path2D, width: number, color: string, outline = 0) {
  c.lineCap = c.lineJoin = "round";
  if (outline) { c.lineWidth = width + outline * 2; c.strokeStyle = INK; c.stroke(p); }
  c.lineWidth = width; c.strokeStyle = color; c.stroke(p);
}
const fade = (c: C, y0: number, y1: number, a: string, b: string) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
function at(c: C, x: number, y: number, turn: number, size: number, paint: () => void) { c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); paint(); c.restore(); }

// ---------- Monos ----------
export const FURS = [["#8f5634", "#f3cba0", "#b0714a"], ["#64403a", "#ebbd9b", "#84584e"], ["#c07b42", "#fbe0b5", "#dc9c60"], ["#625b70", "#e9d3c4", "#827a92"]] as const;
const SHIRTS = ["#d65a45", "#3f8aa8", "#e2a93f", "#5f9a5c", "#94609a"];
const MACHINES = ["#4d8f8a", "#c25b4a", "#e6d3a8", "#50688f"];
const furOf = (i: number) => FURS[(i * 5 + (i >> 2)) % FURS.length]!;
export type Mood = "normal" | "dormido" | "euforia" | "susto";

export function head(c: C, i: number, look: [number, number], mood: Mood, blink: boolean) {
  const [fur, face, light] = furOf(i);
  for (const s of [-1, 1]) { shape(c, el(s * 11.6, 0.4, 4.7, 5), fur); shape(c, el(s * 11.8, 0.8, 2.7, 3.1), face, 0); }
  shape(c, d("M0 -11.6C-7.4 -11.8 -11.6 -6.8 -11.4 -0.4C-11.2 6 -6.4 9.6 0 9.6C6.4 9.6 11.2 6 11.4 -0.4C11.6 -6.8 7.4 -11.8 0 -11.6Z"), fur);
  stroke(c, d("M-7.4 -7.2C-5.6 -9.4 -2.8 -10.2 -0.4 -10.1"), 1.3, light);
  stroke(c, d("M-1.6 -11.2C-2.6 -13.6 -1.2 -15 0.6 -14.6M0.8 -11.4C1.2 -13.4 3 -14 4.2 -13"), 1.3, fur, 0.7);
  shape(c, d("M0 -5.4C-2 -7.6 -8.6 -7 -8.8 -1.4C-8.9 1 -7.8 2.2 -7.6 4C-7.2 7.4 -3.8 8.8 0 8.8C3.8 8.8 7.2 7.4 7.6 4C7.8 2.2 8.9 1 8.8 -1.4C8.6 -7 2 -7.6 0 -5.4Z"), face, 0);
  c.globalAlpha = 0.45; shape(c, el(-6, 3, 1.9, 1.3), "#ea8f7c", 0); shape(c, el(6, 3, 1.9, 1.3), "#ea8f7c", 0); c.globalAlpha = 1;
  if (mood === "dormido" || blink) stroke(c, d("M-6 -0.8C-5 0.6 -3 0.6 -2 -0.8M2 -0.8C3 0.6 5 0.6 6 -0.8"), 0.9, INK);
  else {
    const big = mood === "euforia" || mood === "susto" ? 1.18 : 1;
    for (const s of [-1, 1]) {
      shape(c, el(s * 4, -1.4, 2.6 * big, 3.1 * big), "#fff", 0.5);
      shape(c, el(s * 4 + look[0] * 0.95, -1.2 + look[1] * 1.1, mood === "susto" ? 1 : 1.75), "#2b1613", 0);
      shape(c, el(s * 4 + look[0] * 0.95 - 0.5, -2 + look[1] * 1.1, 0.55), "#fff", 0);
    }
    const lift = mood === "euforia" ? -1.2 : 0;
    stroke(c, d(`M-6 ${-5.6 + lift}C-5 ${-6.5 + lift} -3.4 ${-6.4 + lift} -2.4 ${-5.6 + lift}M2.4 ${-5.6 + lift}C3.4 ${-6.4 + lift} 5 ${-6.5 + lift} 6 ${-5.6 + lift}`), 0.8, fur);
  }
  shape(c, el(-1, 2.5, 0.5, 0.4), INK, 0); shape(c, el(1, 2.5, 0.5, 0.4), INK, 0);
  if (mood === "euforia") shape(c, d("M-3.4 4.3C-1.4 5 1.4 5 3.4 4.3C3 7.4 1.4 8 0 8C-1.4 8 -3 7.4 -3.4 4.3Z"), "#8e3b38", 0.6);
  else if (mood === "susto") shape(c, el(0, 5.6, 1.6, 2), "#8e3b38", 0.6);
  else if (mood === "dormido") shape(c, el(0.4, 5.4, 1, 0.9), "#8e3b38", 0.4);
  else stroke(c, d("M-2.8 4.9C-1.4 6.4 1.4 6.4 2.8 4.9"), 0.85, INK);
  wear(c, i % 7);
}
function wear(c: C, kind: number) {
  if (kind === 1) { for (const s of [-1, 1]) stroke(c, el(s * 4, -1.3, 3.9), 0.9, "#e9b949", 0.35); stroke(c, d("M-0.5 -1.8C-0.2 -2.3 0.2 -2.3 0.5 -1.8"), 0.8, "#e9b949"); }
  if (kind === 2) at(c, 11, -5, 0.55, 1, () => { shape(c, rr(-1, -6, 2.2, 10, 0.8), "#f0b63f", 0.6); shape(c, d("M-1 4L0.1 6.4L1.2 4Z"), "#f8e4c4", 0.5); });
  if (kind === 3) { shape(c, d("M-10 -7.6C-11.6 -13.6 -3 -16.6 4 -14.8C10 -13.4 12 -9.6 9.6 -7.4C4 -9.6 -4 -9.8 -10 -7.6Z"), "#d65a45"); stroke(c, d("M0 -15.3C0 -16.6 0.6 -17.2 1.4 -17.4"), 1, "#d65a45", 0.5); }
  if (kind === 5) at(c, 7.6, -9, 0, 1, () => { for (let k = 0; k < 5; k++) shape(c, el(Math.cos(k * 1.257) * 2.3, Math.sin(k * 1.257) * 2.3, 1.7), "#f59cb4", 0.5); shape(c, el(0, 0, 1.4), "#ffd166", 0.4); });
  if (kind === 6) { shape(c, d("M-6.6 -9C-7.4 -16.6 -4 -17 0 -16.2C4 -17 7.4 -16.6 6.6 -9Z"), "#4a86ad"); shape(c, d("M-6.8 -11.6C-3 -10.4 3 -10.4 6.8 -11.6L6.8 -9.2C3 -8.2 -3 -8.2 -6.8 -9.2Z"), "#e2a93f", 0.5); shape(c, d("M-13 -8.4C-8 -11 8 -11 13 -8.4C9 -6 -9 -6 -13 -8.4Z"), "#4a86ad"); }
}
function bow(c: C, x: number, y: number) { shape(c, d(`M${x} ${y}L${x - 4.4} ${y - 2.4}C${x - 5} ${y} ${x - 5} ${y + 1} ${x - 4.4} ${y + 2.4}ZM${x} ${y}L${x + 4.4} ${y - 2.4}C${x + 5} ${y} ${x + 5} ${y + 1} ${x + 4.4} ${y + 2.4}Z`), "#ffd166", 0.6); }

export function desk(c: C, x: number, y: number, empty = false) {
  for (const [a, s] of [[x + 8, -1], [x + 45, 1]] as const) shape(c, d(`M${a - 2} ${y - 9}C${a - 2} ${y - 5} ${a - 3 + s} ${y - 3} ${a - 3 + s * 2} ${y}L${a + 2 + s * 2} ${y}C${a + 2 + s} ${y - 3} ${a + 2.4} ${y - 5} ${a + 2.4} ${y - 9}Z`), "#7d4f33");
  shape(c, d(`M${x + 2.5} ${y - 12}C${x + 14} ${y - 13.4} ${x + 38} ${y - 13.2} ${x + 50} ${y - 12}C${x + 53} ${y - 11.4} ${x + 53} ${y - 8.4} ${x + 50} ${y - 8}C${x + 38} ${y - 7} ${x + 14} ${y - 7} ${x + 2.5} ${y - 8}C${x - 0.4} ${y - 8.4} ${x - 0.4} ${y - 11.4} ${x + 2.5} ${y - 12}Z`), empty ? "#a07a58" : "#c58a55");
  stroke(c, d(`M${x + 6} ${y - 10.6}C${x + 16} ${y - 11.6} ${x + 24} ${y - 11.4} ${x + 30} ${y - 11}M${x + 36} ${y - 9.4}C${x + 40} ${y - 9.8} ${x + 44} ${y - 9.6} ${x + 47} ${y - 9.6}`), 0.6, empty ? "#c29e7c" : "#e6b27c");
}
export interface Lamp { x: number; y: number; r: number }
export function lamp(c: C, x: number, y: number, lights: Lamp[], gold = false) {
  stroke(c, d(`M${x} ${y - 1}C${x + 4} ${y - 6} ${x + 3} ${y - 13} ${x - 2} ${y - 13.4}`), 1.1, "#d9a441", 0.6);
  shape(c, el(x, y - 1, 3.4, 1.5), "#d9a441", 0.7);
  shape(c, el(x - 3.4, y - 10.2, 2, 1.6), "#fff4c4", 0);
  shape(c, d(`M${x - 9} ${y - 9.6}C${x - 8.4} ${y - 14.6} ${x - 5.6} ${y - 16} ${x - 3} ${y - 16}C${x - 0.4} ${y - 16} ${x + 2} ${y - 14.4} ${x + 2.4} ${y - 9.6}C${x - 1} ${y - 11} ${x - 5.4} ${y - 11} ${x - 9} ${y - 9.6}Z`), gold ? "#ffd166" : "#3f9a76");
  stroke(c, d(`M${x - 6.8} ${y - 12.6}C${x - 6} ${y - 14.2} ${x - 5} ${y - 14.6} ${x - 4} ${y - 14.8}`), 0.8, gold ? "#fff4c4" : "#7fd0ab");
  lights.push({ x: x - 3.4, y: y - 7, r: gold ? 44 : 30 });
}

export interface Seat { i: number; t: number; mood: Mood; look: [number, number]; typed: boolean; gold: boolean; wave: boolean; up: number }
/** Un mono en su escritorio; `x` es el borde izquierdo de la mesa. */
export function seated(c: C, x: number, y: number, p: Seat, lights: Lamp[]) {
  const { i, t, mood } = p, X = x + 24, fast = mood === "euforia", asleep = mood === "dormido";
  const [fur, face] = furOf(i);
  const beat = asleep || !t ? 0 : Math.sin((t + i * 0.37) * (fast ? 34 : 19));
  const breathe = Math.sin(t * (asleep ? 1.6 : 2.4) + i);
  const B = y - p.up;
  const wag = Math.sin(t * 1.7 + i * 2) * 2.5;
  stroke(c, d(`M${X - 8} ${B - 12}C${X - 20} ${B - 10} ${X - 23 + wag} ${B - 24} ${X - 18 + wag} ${B - 28}C${X - 14 + wag} ${B - 31} ${X - 12 + wag} ${B - 25} ${X - 16 + wag} ${B - 24.6}`), 2.3, fur, 0.8);
  shape(c, d(`M${X - 9.6} ${B - 8}C${X - 12} ${B - 18} ${X - 8} ${B - 26} ${X} ${B - 26}C${X + 8} ${B - 26} ${X + 12} ${B - 18} ${X + 9.6} ${B - 8}Z`), SHIRTS[i % 5]!);
  const nod = asleep ? 4.4 + breathe * 0.6 : breathe * 0.6 + (fast ? beat * 0.5 : 0);
  at(c, X + (asleep ? 1.5 : 0), B - 33 + nod, asleep ? 0.2 : Math.sin(t * 0.8 + i * 1.3) * 0.05, 1, () => head(c, i, p.look, mood, !asleep && t > 0 && (t + i * 1.7) % 4.2 < 0.13));
  if (i % 7 === 4) bow(c, X, B - 22.4);
  desk(c, x, y);
  // Máquina de escribir
  const top = y - 12.4, sheet = p.typed ? 3 : 0, kick = asleep ? 0 : beat * 0.5;
  at(c, X, top - 9 - sheet, 0.03, 1, () => {
    shape(c, d("M-6 7C-6.4 2 -5.6 -2 -6 -5.6C-3 -6.4 3 -5 6 -5.8C5.6 -2 6.4 2 6 7Z"), p.gold ? "#ffd766" : "#fff7e2", 0.7);
    stroke(c, d("M-3.8 -3.2L3.4 -3.2M-3.8 -1.2L1.6 -1.2"), 0.6, "#a59580");
  });
  stroke(c, d(`M${X - 9.4 + kick} ${top - 5.4}L${X + 9.4 + kick} ${top - 5.4}`), 2.4, "#3c4350", 0.7);
  shape(c, d(`M${X - 9} ${top - 4.4}C${X - 6} ${top - 5.4} ${X + 6} ${top - 5.4} ${X + 9} ${top - 4.4}C${X + 11} ${top - 2} ${X + 12.4} ${top + 0.4} ${X + 12} ${top + 1.4}C${X + 6} ${top + 2.6} ${X - 6} ${top + 2.6} ${X - 12} ${top + 1.4}C${X - 12.4} ${top + 0.4} ${X - 11} ${top - 2} ${X - 9} ${top - 4.4}Z`), MACHINES[(i * 3) % 4]!);
  for (let k = 0; k < 5; k++) shape(c, el(X - 6 + k * 3, top - 1 + (k % 2) * 0.5, 0.95), "#fff3d6", 0.35);
  // Brazos
  const hand = (s: number, lift: number) => {
    stroke(c, d(`M${X + s * 9} ${B - 20}C${X + s * 14.5} ${B - 18} ${X + s * 13.4} ${top - 5} ${X + s * 9} ${top - 4 + lift}`), 3, fur, 0.75);
    shape(c, el(X + s * 8.4, top - 3.6 + lift, 2.1, 1.8), face, 0.7);
  };
  hand(-1, asleep ? 1 : beat * 1.3);
  if (p.wave) {
    const sway = Math.sin(t * 14) * 2.4;
    stroke(c, d(`M${X + 9} ${B - 20}C${X + 16} ${B - 21} ${X + 17} ${B - 28} ${X + 17 + sway} ${B - 33}`), 3, fur, 0.75);
    shape(c, el(X + 17 + sway, B - 34.6, 2.5), face, 0.7);
  } else hand(1, asleep ? 1 : -beat * 1.3);
  lamp(c, x + 46, y - 12, lights, p.gold);
  if (fast) for (let k = 0; k < 3; k++) {
    const a = -2.3 + k * 0.72, r = 17 + ((t * 26 + k * 3) % 5);
    stroke(c, d(`M${X + Math.cos(a) * r} ${B - 33 + Math.sin(a) * r}L${X + Math.cos(a) * (r + 3.4)} ${B - 33 + Math.sin(a) * (r + 3.4)}`), 1.5, "#ffd166", 0.4);
  }
  if (asleep) { c.globalAlpha = 0.75; shape(c, el(X + 5.6 + breathe * 0.6, B - 23.6, 2.6 + breathe), "#cfe8ff", 0.5, "#6f95b8"); c.globalAlpha = 1; }
}

/** Mono suelto: camina, cuelga de la mano, vuela o come. `x` es el centro; `y`, los pies. */
export function loose(c: C, i: number, x: number, y: number, mode: "walk" | "held" | "fly" | "eat", t: number, vx: number) {
  const [fur, face] = furOf(i), air = mode === "held" || mode === "fly";
  const step = Math.sin(t * 15), turn = mode === "fly" ? t * Math.sign(vx || 1) * Math.min(9, Math.abs(vx) / 22) : mode === "held" ? Math.max(-0.7, Math.min(0.7, vx / 420)) : 0;
  c.save();
  if (mode === "held") { c.translate(x, y - 32); c.rotate(turn); c.translate(0, 32); }
  else { c.translate(x, y - 18 - (mode === "walk" ? Math.abs(step) * 1.6 : 0)); c.rotate(turn); c.translate(0, 18); }
  stroke(c, d(`M-6 -9C-17 -5 -20 -18 -15 -21C-11 -23 -10 -17 -13.6 -17`), 2.3, fur, 0.8);
  const kick = air ? Math.sin(t * 13) * 2.4 : mode === "walk" ? step * 3.6 : 0;
  for (const s of [-1, 1]) {
    stroke(c, d(`M${s * 3.6} -8C${s * 4 + s * kick * 0.4} -5 ${s * 4 + s * kick} -4 ${s * 4 + s * kick} -1.6`), 3.3, fur, 0.75);
    shape(c, el(s * 4.6 + s * kick, -1.4, 3, 1.6), face, 0.7);
  }
  shape(c, d("M-7.6 -7C-9.6 -14 -7 -20.6 0 -20.6C7 -20.6 9.6 -14 7.6 -7C4 -5.2 -4 -5.2 -7.6 -7Z"), SHIRTS[i % 5]!);
  for (const s of [-1, 1]) {
    const [hx, hy] = mode === "held" ? [s * 6, -43] : mode === "fly" ? [s * 15, -20 + Math.sin(t * 17 + s) * 5] : mode === "eat" ? [s * 3.4, -17] : [s * 10.4 + s * step, -10 + s * step * 2];
    const arm = () => { stroke(c, d(`M${s * 6.6} -17C${s * 11} ${mode === "held" ? -26 : -16} ${(hx + s * 11) / 2} ${(hy - 15) / 2} ${hx} ${hy}`), 3, fur, 0.75); shape(c, el(hx, hy, 2.2), face, 0.7); };
    if (mode !== "eat") arm();
  }
  at(c, 0, -27, mode === "eat" ? Math.sin(t * 12) * 0.05 : 0, 1, () => head(c, i, mode === "walk" ? [Math.sign(vx) * 0.9, 0.2] : [0, -0.2], air ? "susto" : mode === "eat" ? "euforia" : "normal", false));
  if (mode === "eat") { banana(c, 1, -17, 0.4); for (const s of [-1, 1]) shape(c, el(s * 5.4, -16, 2.2), face, 0.7); }
  c.restore();
}

export function banana(c: C, x: number, y: number, turn = 0, size = 1) {
  at(c, x, y, turn, size, () => {
    shape(c, d("M-6 -3.6C-5 1.4 0 4.4 6 1.2C6.8 0.8 6.6 -0.6 5.8 -0.6C1.6 0.4 -2.2 -1.2 -3.8 -5C-4.2 -5.8 -6.2 -5 -6 -3.6Z"), "#ffd23f", 0.8);
    stroke(c, d("M-4.4 -1.8C-2.8 1.2 0.6 2.2 4 1"), 0.7, "#fff0a6");
    shape(c, el(-5, -4.8, 1.1, 0.9), "#7d4f33", 0.5);
  });
}

export function parrot(c: C, x: number, y: number, t: number, flying: boolean) {
  const flap = Math.sin(t * 26), bob = flying ? 0 : Math.sin(t * 3) * 0.6;
  c.save(); c.translate(x, y);
  shape(c, d("M1 -6C5 0 7 6 5.6 11C3 8 -1 2 -3 -5Z"), "#3f8aa8"); shape(c, d("M-1 -6C1 0 2.4 5 1 9C-1.6 6 -3.6 1 -4 -5Z"), "#3a9450");
  if (!flying) { stroke(c, d("M-3 -3L-3.4 0M1 -3L1.4 0"), 1.1, "#e9a03a", 0.4); }
  shape(c, d(`M-6.4 -13C-8 -4 -3 -2 1 -3C6 -4 7.4 -11 5 -16C2 -20 -5 -19 -6.4 -13Z`), "#4fbb5f");
  shape(c, d("M-5.4 -10C-6 -5 -3 -3.4 -0.6 -3.8C-2.4 -6 -3 -9 -2.4 -12Z"), "#f0d35b", 0);
  c.translate(0, bob);
  shape(c, d("M-1 -27C1 -31 4 -31 5 -30C3.6 -29.4 3.4 -28 3.6 -26.6C5.6 -28.6 7.4 -28 8 -26.8C5.6 -26.6 5 -25 4.8 -23Z"), "#f0d35b", 0.7);
  shape(c, d("M-7.4 -20.4C-7.6 -26 -3.4 -28.4 0.4 -27.6C5.4 -26.6 6.6 -21 5 -16.4C2 -13.6 -4 -13.6 -6.4 -16Z"), "#e9574a");
  shape(c, el(-2.6, -21.8, 2.9, 2.8), "#fff", 0.4); shape(c, el(-3.1, -21.7, 1.4), INK, 0); shape(c, el(-3.6, -22.3, 0.5), "#fff", 0);
  shape(c, d("M-6.6 -22.6C-11.6 -23 -12.4 -18.6 -10.8 -16C-9.8 -17.4 -8 -17.8 -6.2 -17.6Z"), "#ffc94a", 0.8);
  c.translate(0, -bob);
  if (flying) at(c, 2, -13, flap * 0.7 - 0.5, 1, () => { shape(c, d("M-3 3C2 -6 12 -10 20 -8C17 -4 18 -3 14 -1C14 1 10 3 8 3C5 6 0 6 -3 3Z"), "#3a9450"); shape(c, d("M12 -7.4C15 -9 18 -9 20 -8C17 -4 18 -3 14 -1C14 1 10 3 8 3C10 0 11 -4 12 -7.4Z"), "#3f8aa8", 0.6); });
  else { shape(c, d("M-0.6 -14C5 -16 8 -11 7.4 -6C6.6 -2 4.6 0.6 3 2C0 -2 -2.4 -9 -0.6 -14Z"), "#3a9450"); stroke(c, d("M2 -10C3.4 -8 4 -5.6 3.8 -3.4"), 0.8, "#7fd884"); shape(c, d("M3 2C4.6 0.6 6 -1.6 6.8 -4C4.6 -4 2 -3 1 -2Z"), "#3f8aa8", 0.5); }
  c.restore();
}

/** El ladrón es un mapache: ya trae el antifaz puesto. */
export function raccoon(c: C, x: number, y: number, t: number, dir: number, caught: boolean) {
  const run = Math.sin(t * 20);
  c.save(); c.translate(x, y - Math.abs(run) * 2); c.scale(dir, 1);
  if (caught) c.rotate(t * 5);
  stroke(c, d(`M-9 -9C-18 -6 -23 -12 ${-25} ${-18 + run * 1.5}`), 7, "#8b8597", 0.8);
  for (const [a, b] of [[-14.6, -7.8], [-19.4, -9.8], [-23.2, -14]] as const) stroke(c, d(`M${a} ${b - 2.6}L${a - 1} ${b + 2.6}`), 2, "#3b3445");
  for (const [px, s] of [[-7, 1], [-3, -1], [6, -1], [9, 1]] as const) stroke(c, d(`M${px} -5L${px + run * 4 * s} -0.8`), 3, "#3b3445", 0.6);
  shape(c, d("M-11 -9C-11 -16 -3 -17.4 4 -16C11 -15 13 -9 11 -5.6C6 -3 -6 -3 -9.6 -4.6C-10.8 -6 -11 -7.6 -11 -9Z"), "#8b8597");
  c.translate(11, -16);
  for (const s of [-1, 1]) { shape(c, d(`M${s * 3} -6C${s * 4} -12 ${s * 9} -11.4 ${s * 9} -4Z`), "#8b8597"); }
  shape(c, d("M-10 -1C-10 -7.4 -5 -9 0 -9C5 -9 10 -7.4 10 -1C10 4 5 7.4 1 7.4C-4 7.4 -10 4 -10 -1Z"), "#a49eae");
  shape(c, d("M-9.6 -1C-8 -4.6 -3 -4.4 0 -2.6C3 -4.4 8 -4.6 9.6 -1C9 3 4 3.4 0 1C-4 3.4 -9 3 -9.6 -1Z"), "#2f2838", 0);
  for (const s of [-1, 1]) { shape(c, el(s * 4.2, -0.8, 1.9, 2.1), "#fff", 0); shape(c, el(s * 4.2 + 0.7, -0.6, 1.1), INK, 0); }
  shape(c, el(1, 3.6, 1.7, 1.2), INK, 0);
  c.restore();
  if (!caught) {
    c.save(); c.translate(x, y - 34 - Math.abs(run) * 2); c.rotate(run * 0.08);
    for (const s of [-1, 1]) stroke(c, d(`M${s * 8} 19C${s * 10} 14 ${s * 9} 8 ${s * 8} 4`), 2.6, "#3b3445", 0.6);
    shape(c, d("M-14 4C-15 0 -13 -4 -14 -8C-6 -10 5 -6 14 -9C13 -5 15 0 14 4C6 7 -6 2 -14 4Z"), "#ffd23f"); stroke(c, d("M-10 -4C-4 -5 4 -3 10 -4.6M-10 0C-5 -1 1 0.4 5 0"), 0.9, "#b27a1c");
    c.restore();
  }
}

// ---------- El tronco ----------
export const M = 112;
export function leaf(c: C, x: number, y: number, turn: number, len: number, color: string, vein: string) {
  at(c, x, y, turn, len / 10, () => { shape(c, d("M0 0C2 -4.6 6.6 -4.4 10 0C6.6 3.6 2 3.8 0 0Z"), color, 9 / len); stroke(c, d("M1 -0.1C3.6 -0.9 5.8 -0.7 8 -0.1"), 6 / len, vein); });
}
const GREENS = [["#4f9a58", "#8fd08a"], ["#3b8155", "#74b887"], ["#77ad4c", "#b5d982"]] as const;
export function tuft(c: C, x: number, y: number, seed: number, t: number, size = 1) {
  const n = 6 + Math.floor(hash(seed) * 3);
  for (let k = 0; k < n; k++) {
    const order = k % 2 ? n - k : k, a = -Math.PI + (Math.PI * (order + 0.5)) / n, [g, v] = GREENS[Math.floor(hash(seed * 7 + k) * 3)]!;
    leaf(c, x + Math.cos(a) * 3, y + 1, a + Math.sin(t * 1.2 + seed + k) * 0.05, (11 + hash(seed + k * 3) * 7) * size, g, v);
  }
}
function mushroom(c: C, x: number, y: number, size: number, color: string) {
  at(c, x, y, 0, size, () => { shape(c, d("M-1.6 1C-1 -2 -1.2 -4 -1.4 -5L1.4 -5C1.2 -4 1 -2 1.6 1Z"), "#f6e6c8", 0.7); shape(c, d("M-5.4 -4C-5 -9.6 5 -9.6 5.4 -4C2 -3 -2 -3 -5.4 -4Z"), color, 0.8); shape(c, el(-1.8, -6.4, 0.9), "#fff2dc", 0); shape(c, el(1.8, -5.6, 0.7), "#fff2dc", 0); });
}
const BOOKS = ["#c9533f", "#dba443", "#3f8296", "#668f55", "#ead9b0", "#8c5a84", "#b96d3d", "#4f6a94"];

/** Un tramo del tronco: hueco redondeado con dos baldas. `full` es cuánto hay de libros. */
export function hollow(c: C, k: number, top: (x: number) => number, floor: number, full: number) {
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
  [floor - 26, floor - 5].forEach((base, row) => {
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
        shape(c, rr(-w / 2, -tall, w, tall, [1.3, 1.3, 0.3, 0.3]), color, 0.6);
        stroke(c, d(`M${-w / 2 + 0.9} ${-tall + 2.6}L${w / 2 - 0.9} ${-tall + 2.6}M${-w / 2 + 0.9} -2.4L${w / 2 - 0.9} -2.4`), 0.7, "#fff1cf99");
      });
      x += w + (tilt === 0.2 ? 2.6 : 0.2);
    }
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
}

// ---------- Compras ----------
const LESSONS = ["m a m á", "sol, pan", "pa tro mie", "En un lugar", "de la Mancha"];
export function shop(c: C, b: number, t: number, rung: number, press: boolean, lights: Lamp[]) {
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
  shape(c, el(k, b - 17, 16.4, 3.4), "#d9a870"); stroke(c, el(k, b - 17, 9.6, 1.8), 0.6, "#a87646");
  const puff = Math.sin(t * 5) * 0.4;
  shape(c, d(`M${k - 10} ${b - 18}C${k - 14} ${b - 26} ${k - 10} ${b - 32} ${k - 6} ${b - 33}L${k + 4} ${b - 33}C${k + 8} ${b - 32} ${k + 12} ${b - 26} ${k + 8} ${b - 18}Z`), "#d07c46");
  shape(c, d(`M${k - 6} ${b - 33}C${k - 6} ${b - 37} ${k + 4} ${b - 37} ${k + 4} ${b - 33}Z`), "#b5623a"); shape(c, el(k - 1, b - 38 + puff, 1.7), "#ffd166", 0.7);
  stroke(c, d(`M${k - 11} ${b - 25}C${k - 17} ${b - 26} ${k - 16} ${b - 33} ${k - 17} ${b - 35}`), 2.4, "#d07c46", 0.7);
  stroke(c, d(`M${k + 9.4} ${b - 29}C${k + 15} ${b - 29} ${k + 15} ${b - 21} ${k + 9.6} ${b - 21}`), 2, "#5b3325", 0.6);
  stroke(c, d(`M${k - 8} ${b - 22}C${k - 9.6} ${b - 26} ${k - 7.6} ${b - 29} ${k - 5.6} ${b - 30}`), 1.4, "#f6bd86"); shape(c, el(k + 1, b - 25, 3), "#fff3d6", 0.7); stroke(c, d(`M${k + 1} ${b - 25}L${k + 1 + Math.cos(t) * 2} ${b - 26.4}`), 0.6, "#c9533f");
  if (t) for (let j = 0; j < 3; j++) { const up = (t * 7 + j * 6.5) % 20; c.globalAlpha = 0.5 * (1 - up / 20); shape(c, el(k - 17 + Math.sin(up / 3 + j) * 2, b - 38 - up * 0.8, 1.6 + up * 0.12), "#fff7ea", 0); } c.globalAlpha = 1;
  // Tintero con pluma
  const n = PLACES.tinta.x + 16;
  at(c, n + 4, b - 26, 0.28 + Math.sin(t * 1.3) * 0.03, 1, () => { shape(c, d("M0 4C-1 -6 -7 -14 -3 -25C5 -21 9 -10 1.6 4Z"), "#fff3d6"); stroke(c, d("M0.6 6C0.6 -4 0 -12 -2 -22M0 -6L-3.4 -9M0.6 -8L4.4 -11M-0.6 -13L-3.6 -16"), 0.6, "#c9a878"); });
  shape(c, d(`M${n - 6} ${b - 25}C${n - 6} ${b - 21} ${n - 16} ${b - 20} ${n - 16} ${b - 10}C${n - 16} ${b - 2} ${n - 12} ${b} ${n} ${b}C${n + 12} ${b} ${n + 16} ${b - 2} ${n + 16} ${b - 10}C${n + 16} ${b - 20} ${n + 6} ${b - 21} ${n + 6} ${b - 25}Z`), "#a9cfe0");
  const wave = Math.sin(t * 2.2) * 0.8;
  shape(c, d(`M${n - 14.6} ${b - 12 + wave}C${n - 7} ${b - 14.6 + wave} ${n + 7} ${b - 9.6 - wave} ${n + 14.6} ${b - 12 - wave}C${n + 15} ${b - 3} ${n + 11} ${b - 1.4} ${n} ${b - 1.4}C${n - 11} ${b - 1.4} ${n - 15} ${b - 3} ${n - 14.6} ${b - 12 + wave}Z`), "#3b48a8", 0);
  stroke(c, d(`M${n - 11.6} ${b - 13}C${n - 11} ${b - 16.4} ${n - 9} ${b - 18} ${n - 7} ${b - 19}`), 1.5, "#fff"); shape(c, rr(n - 7.4, b - 28, 14.8, 4, 2), "#c58a55");
  // Se buscan monos
  const s = PLACES.mono.x;
  stroke(c, d(`M${s + 9} ${b - 14}L${s + 8} ${b}M${s + 53} ${b - 14}L${s + 54} ${b}`), 3, "#8a5939", 0.8);
  at(c, s + 31, b - 28, -0.015, 1, () => {
    shape(c, d("M-30 -16C-14 -18.6 14 -18.2 30 -16C32.6 -8 32.4 8 30 15.4C14 17.4 -14 17.8 -30 15.4C-32.4 8 -32.6 -8 -30 -16Z"), "#c58a55");
    shape(c, d("M-27 -13C-10 -15 10 -14 27 -13C26 -5 28 5 26.6 12.6C10 13.6 -10 14.4 -27 12.6C-26 5 -28 -5 -27 -13Z"), "#fdf0d2", 0.7);
    for (const [px, i] of [[-15, 0], [15, 2]] as const) at(c, px, -0.6, Math.sin(t * 1.5 + i) * 0.06, 0.72, () => head(c, i, [0, 0], "normal", (t + i) % 5 < 0.12));
    stroke(c, d("M0 -2.8L0 2.8M-2.8 0L2.8 0"), 1.8, "#c9533f");
  });
  // Imprenta
  const p = 306, hit = press ? 2 : 0;
  stroke(c, d(`M${p - 20} ${b - 2}C${p - 24} ${b - 20} ${p - 22} ${b - 36} ${p - 14} ${b - 42}C${p - 6} ${b - 45} ${p + 6} ${b - 45} ${p + 14} ${b - 42}C${p + 22} ${b - 36} ${p + 24} ${b - 20} ${p + 20} ${b - 2}`), 5, "#5b6f86", 0.9);
  stroke(c, d(`M${p - 18.8} ${b - 32}C${p - 16} ${b - 40} ${p - 8} ${b - 43} ${p} ${b - 43}`), 1.2, "#a3b8cc");
  stroke(c, d(`M${p} ${b - 41}L${p} ${b - 27 + hit}`), 4, "#dba443", 0.8); shape(c, rr(p - 14, b - 28 + hit, 28, 6, 2.6), "#5b6f86");
  shape(c, d(`M${p - 24} ${b - 12}C${p - 10} ${b - 14} ${p + 10} ${b - 14} ${p + 24} ${b - 12}C${p + 27} ${b - 8} ${p + 28} ${b - 4} ${p + 28} ${b}L${p - 28} ${b}C${p - 28} ${b - 4} ${p - 27} ${b - 8} ${p - 24} ${b - 12}Z`), "#445468");
  shape(c, d(`M${p - 12} ${b - 13.6}C${p - 4} ${b - 16} ${p + 4} ${b - 12.6} ${p + 12} ${b - 14.6}L${p + 13} ${b - 11}C${p + 4} ${b - 9} ${p - 4} ${b - 12.6} ${p - 13} ${b - 10}Z`), "#fff3d6", 0.7);
  at(c, p + 24, b - 26, t * 0.35, 1, () => { stroke(c, el(0, 0, 8.6), 2, "#c9533f", 0.7); stroke(c, d("M-8 0L8 0M0 -8L0 8"), 1.5, "#c9533f", 0.4); shape(c, el(0, 0, 2.2), "#ffd166", 0.6); });
  lights.push({ x: e + 31, y: b - 30, r: 40 }, { x: k, y: b - 30, r: 34 }, { x: n, y: b - 18, r: 30 }, { x: s + 31, y: b - 28, r: 42 }, { x: p, y: b - 26, r: 34 });
}

/** Papelito, cartel o placa: contorno suave y un poco irregular. */
export function scrap(c: C, x: number, y: number, w: number, h: number, seed: number, color: string, edge: string, line = 1) {
  const j = (n: number) => (hash(seed + n) - 0.5) * 1.6, [l, r, t, b] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2], q = Math.min(4, h / 2.6);
  shape(c, d(`M${l + q} ${t + j(1) * 0.4}C${x - w / 5} ${t - 0.8 + j(2)} ${x + w / 5} ${t + 0.4 + j(3)} ${r - q} ${t + j(4) * 0.4}C${r + 0.4} ${t} ${r + 0.8} ${t + 1.4} ${r + 0.4} ${y + j(5)}C${r + 0.8} ${b - 1.4} ${r + 0.4} ${b} ${r - q} ${b + j(6) * 0.4}C${x + w / 5} ${b + 0.8 + j(7)} ${x - w / 5} ${b - 0.4 + j(8)} ${l + q} ${b + j(9) * 0.4}C${l - 0.4} ${b} ${l - 0.8} ${b - 1.4} ${l - 0.4} ${y + j(10)}C${l - 0.8} ${t + 1.4} ${l - 0.4} ${t} ${l + q} ${t + j(1) * 0.4}Z`), color, line, edge);
}
export function drop(c: C, x: number, y: number, size: number, color = "#5a6be0") {
  at(c, x, y, 0, size, () => { shape(c, d("M0 -5C2.4 -1.8 3.6 0 3.6 1.8C3.6 4 2 5.2 0 5.2C-2 5.2 -3.6 4 -3.6 1.8C-3.6 0 -2.4 -1.8 0 -5Z"), color, 0.8); shape(c, el(-1.3, 1.8, 0.7, 1.2), "#dfe6ff", 0); });
}
