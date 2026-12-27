/** Las cosas del cable: postes, comederos, puesto, letrero y adornos. */
import type { DecorId, UpgradeId } from "./balance.ts";
import { star } from "./art-bird.ts";
import { AGAVE, box, Brush, CEMPA, clamp, dash, dot, hash, INK, oval, PAPER, path, poly, ROSA, TALAVERA, TAU, WOOD, WOOD_DARK, type Pen } from "./pen.ts";
import type { Food } from "./species.ts";
import { piece } from "./sprites.ts";

export const SIGNS = 'Bahnschrift, "Arial Narrow", sans-serif';
export const BOOK = '"Sitka Text", "Sitka Small", Constantia, Georgia, serif';
export const PAGE_COLORS = ["#c8506a", "#3f7f5c", "#2f6fae", "#c9772f", "#6d4fa8"] as const;

export interface TextStyle {
  font?: string;
  weight?: number;
  align?: CanvasTextAlign;
  /** Filo de papel, para leerse sobre cualquier ventana. */
  halo?: boolean;
  condensed?: boolean;
}
export function write(c: Pen, text: string, x: number, y: number, size: number, color: string, { font = SIGNS, weight = 600, align = "center", halo, condensed }: TextStyle = {}): void {
  c.font = `${weight} ${condensed ? "condensed " : ""}${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  if (halo) {
    c.lineJoin = "round";
    c.lineWidth = 5.4;
    c.strokeStyle = INK;
    c.strokeText(text, x, y);
    c.lineWidth = 3.8;
    c.strokeStyle = PAPER;
    c.strokeText(text, x, y);
  }
  c.fillStyle = color;
  c.fillText(text, x, y);
}

export function wrap(c: Pen, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Contorno dentado de timbre postal. */
export function stampPath(x: number, y: number, w: number, h: number, bite = 2.4, gap = 7.4): Path2D {
  const p = new Path2D();
  const nx = Math.max(2, Math.round(w / gap));
  const ny = Math.max(2, Math.round(h / gap));
  const [sx, sy] = [w / nx, h / ny];
  p.moveTo(x, y);
  for (let i = 0; i < nx; i++) p.arc(x + sx * (i + 0.5), y, bite, Math.PI, 0, true);
  p.lineTo(x + w, y);
  for (let i = 0; i < ny; i++) p.arc(x + w, y + sy * (i + 0.5), bite, -Math.PI / 2, Math.PI / 2, true);
  p.lineTo(x + w, y + h);
  for (let i = nx - 1; i >= 0; i--) p.arc(x + sx * (i + 0.5), y + h, bite, 0, Math.PI, true);
  p.lineTo(x, y + h);
  for (let i = ny - 1; i >= 0; i--) p.arc(x, y + sy * (i + 0.5), bite, Math.PI / 2, -Math.PI / 2, true);
  p.closePath();
  return p;
}
export function stampPaper(c: Pen, x: number, y: number, w: number, h: number, color = PAPER): void {
  const p = stampPath(x, y, w, h);
  c.lineJoin = "round";
  c.lineWidth = 1.8;
  c.strokeStyle = INK;
  c.stroke(p);
  c.fillStyle = color;
  c.fill(p);
}

export function featherIcon(c: Pen, x: number, y: number, size: number, turn: number, color: string, outline = true): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  const vane = path("M-8 3C-7 -3 -1 -6.4 9 -5.6C8.4 0 3 5 -4 5Z");
  c.lineCap = c.lineJoin = "round";
  if (outline) {
    for (const [w, k] of [[5.4, INK], [3.8, PAPER]] as const) {
      c.lineWidth = w;
      c.strokeStyle = k;
      c.stroke(vane);
      c.beginPath(); c.moveTo(-6, 4); c.lineTo(-11, 7.4); c.stroke();
    }
  }
  c.fillStyle = color;
  c.fill(vane);
  dash(c, color, 1.5, [-5, 3.6], [-11, 7.4]);
  dash(c, "#ffffff8c", 0.9, [-7, 4.6], [5, -3.4]);
  dash(c, "#00000030", 0.8, [-1, 1.4], [-1.6, 4.4]);
  dash(c, "#00000030", 0.8, [2.6, -1.4], [4, 1.4]);
  c.restore();
}

// --- Postes ---
export function post(b: Brush, x: number, bottom: number, wires: number[]): void {
  const top = Math.min(...wires) - 15;
  b.fill(poly([x - 4.6, top], [x + 4.6, top], [x + 6.6, bottom + 6], [x - 6.6, bottom + 6]), WOOD);
  b.detail((c) => {
    dash(c, WOOD_DARK, 1, [x - 1.6, top + 8], [x - 2.4, bottom - 20]);
    dash(c, WOOD_DARK, 1, [x + 2, top + 30], [x + 2.6, bottom - 6]);
    dash(c, "#9a7860", 1.2, [x - 3.6, top + 3], [x - 4.8, bottom]);
    c.strokeStyle = WOOD_DARK;
    c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(x + 0.6, top + 44 + hash(x) * 20, 1.5, 2.6, 0, 0, TAU); c.stroke();
  });
  b.fill(path(`M${x - 6} ${top}Q${x} ${top - 6} ${x + 6} ${top}Z`), "#6f7b86");
  for (const y of wires) {
    b.fill(box(x - 16, y + 5, 32, 5, 1.6), WOOD_DARK);
    // Aisladores de porcelana.
    b.fill(box(x - 4, y - 4.4, 8, 5, 2), "#7fc4b4");
    b.fill(box(x - 5.4, y - 0.4, 10.8, 5.6, 2.4), "#5aa899");
    b.detail((c) => dash(c, "#ffffffa0", 1.1, [x - 3, y - 2.6], [x - 3, y + 2.6]));
  }
}

// --- Comederos: el cable pasa por (0, 0) ---
const SEEDS = ["#d9a441", "#8a5a34", "#e9d08a", "#3c3430"];
export function feeder(b: Brush, food: Food, full: number, time: number): void {
  b.line(path("M0 0L0 12"), 1.6, "#3a3b46");
  if (food === "semillas") {
    const glass = box(-12, 21, 24, 25, 2);
    b.fill(glass, "#e3eef0");
    b.inside(glass, (c) => {
      const h = 24 * full;
      c.fillStyle = "#c98f3c";
      c.fillRect(-12, 46 - h, 24, h + 1);
      for (let i = 0; i < 46; i++) {
        const y = 45 - hash(i) * 24;
        if (y > 46 - h) dot(c, -11 + hash(i + 60) * 22, y, 1.3, SEEDS[i % 4]!);
      }
      dash(c, "#ffffffb0", 2, [-8.4, 23], [-8.4, 44]);
    });
    b.fill(path("M-18 22L0 9L18 22L15 24.6L-15 24.6Z"), AGAVE);
    b.detail((c) => { dash(c, "#ffffff48", 1.2, [-13, 21.4], [0, 12]); dash(c, "#00000030", 1, [-14, 23.4], [14, 23.4]); });
    b.fill(box(-25, 45.4, 50, 5, 2), "#a8743f");
  } else if (food === "nectar") {
    const bottle = path("M-8 18Q-10 24 -10 30L-7 42L7 42L10 30Q10 24 8 18Z");
    b.fill(bottle, "#eaf3f6");
    b.inside(bottle, (c) => {
      c.fillStyle = "#ec4b8b";
      c.beginPath();
      const y = 42 - 23 * full;
      c.moveTo(-14, y); c.lineTo(14, y); c.lineTo(14, 46); c.lineTo(-14, 46); c.fill();
      dash(c, "#ffffffb8", 2, [-6.4, 22], [-6, 36]);
    });
    b.fill(box(-6, 11, 12, 8, 2.4), "#c9302f");
    b.fill(path("M-24 45Q-22 41 -8 41L8 41Q22 41 24 45Q22 51 0 51Q-22 51 -24 45Z"), "#d9382f");
    b.detail((c) => {
      for (const x of [-14, 0, 14]) {
        for (let i = 0; i < 5; i++) dot(c, x + Math.cos((i / 5) * TAU) * 2.4, 46 + Math.sin((i / 5) * TAU) * 2.1, 1.5, "#ffd84a");
        dot(c, x, 46, 1.1, "#7a1f18");
      }
    });
  } else if (food === "fruta") {
    b.line(path("M0 12Q-17 14 -17 30L-17 46"), 2.2, "#8b5e3a");
    b.line(path("M0 12Q17 14 17 30L17 46"), 2.2, "#8b5e3a");
    b.fill(box(-25, 45.4, 50, 5, 2), "#8b5e3a");
    // Tres piezas que se van acabando.
    const left = full * 3;
    if (left > 0.05) b.at(-8, 45.6, 0, 1, clamp(left, 0.35, 1), () => orange(b));
    if (left > 1) b.at(9, 45.6, 0, 1, clamp(left - 1, 0.35, 1), () => melon(b));
    if (left > 2) b.at(0, 34, 0.12, 0.86, clamp(left - 2, 0.4, 1) * 0.86, () => orange(b));
  } else {
    b.line(path("M0 12L-20 40M0 12L20 40M0 12L0 38"), 1.3, "#5a5b66");
    // Los gusanos asoman mientras queden.
    const count = Math.ceil(full * 6);
    for (let i = 0; i < count; i++) {
      const x = -13 + i * 5.2;
      const w = Math.sin(time + i * 1.9) * 2.4;
      b.line(path(`M${x} 44Q${x + w} ${38 - (i % 2) * 3} ${x + w * 1.6 + 1.6} ${35 - (i % 3) * 2}`), 3, i % 2 ? "#e58f9c" : "#cf6f7f");
    }
    const bowl = path("M-24 41L24 41Q21 53 0 53Q-21 53 -24 41Z");
    b.fill(bowl, "#f6f1e4");
    b.inside(bowl, (c) => {
      dash(c, TALAVERA, 2.2, [-26, 42.6], [26, 42.6]);
      for (let i = -3; i <= 3; i++) { dot(c, i * 7, 47.4, 1.9, TALAVERA); dot(c, i * 7, 47.4, 0.8, CEMPA); }
    });
  }
}
function orange(b: Brush): void {
  const p = path("M-9 0A9 9 0 0 1 9 0Z");
  b.fill(p, "#f28c28");
  b.inside(p, (c) => {
    c.fillStyle = "#ffc463";
    c.beginPath(); c.arc(0, 0, 7.2, Math.PI, 0); c.fill();
    for (let i = 1; i < 5; i++) dash(c, "#f28c28", 0.9, [0, 0], [-Math.cos((i / 5) * Math.PI) * 8, -Math.sin((i / 5) * Math.PI) * 8]);
  });
}
function melon(b: Brush): void {
  const p = path("M-8 0L8 0L0 -14Z");
  b.fill(p, "#e8475a");
  b.inside(p, (c) => {
    c.fillStyle = "#3f9a55"; c.fillRect(-10, -3, 20, 4);
    c.fillStyle = "#f4f0d8"; c.fillRect(-10, -4, 20, 1.4);
    for (const [x, y] of [[-2, -6], [2, -6.4], [0, -9.4]] as const) dot(c, x, y, 0.8, INK);
  });
}

// --- El puesto: cada cosa apoyada en (0, 0) ---
export function ware(b: Brush, id: UpgradeId): void {
  if (id === "cable") {
    b.line(path("M9 -8Q20 -8 18 -1"), 2, INK);
    b.fill(box(-10, -26, 20, 21, 1), "#3c4052");
    b.detail((c) => { for (let y = -23; y < -6; y += 3.2) dash(c, "#6a7088", 1.1, [-9, y], [9, y + 1]); });
    b.fill(oval(0, -27, 14, 4), "#b98550");
    b.fill(oval(0, -4, 14, 4), "#a06f3f");
    b.detail((c) => dot(c, 0, -27, 2, WOOD_DARK));
  } else if (id === "comedero") {
    b.fill(box(-9, -20, 18, 16, 1.4), "#e3eef0");
    b.detail((c) => { c.fillStyle = "#c98f3c"; c.fillRect(-7.6, -13, 15.2, 9); });
    b.fill(path("M-15 -19L0 -32L15 -19L12 -16.4L-12 -16.4Z"), ROSA);
    b.fill(box(-15, -5, 30, 4.6, 1.8), "#a8743f");
  } else if (id === "costal") {
    b.fill(path("M-13 -2Q-17 -14 -9 -23L-11 -30Q0 -26.4 11 -30L9 -23Q17 -14 13 -2Q0 1.6 -13 -2Z"), "#d7b67e");
    b.fill(box(-10, -24.6, 20, 3.6, 1.8), "#8a5a34");
    b.detail((c) => {
      dash(c, "#a98752", 1, [-10, -8], [-6, -18]);
      dash(c, "#a98752", 1, [10, -6], [8, -17]);
      write(c, "10 kg", 0, -8, 8.4, "#7a5227", { condensed: true, weight: 700 });
    });
  } else if (id === "camara") {
    b.fill(box(-8, -27, 13, 7, 2), "#3a3d4c");
    b.fill(box(-15, -22, 30, 21, 3), "#3a3d4c");
    b.fill(box(-15, -16.4, 30, 9, 0), "#a5673f");
    b.fill(oval(0, -11, 8.4), "#d9dde2");
    b.detail((c) => { dot(c, 0, -11, 6.2, "#22242f"); dot(c, 0, -11, 3.6, "#3f6fae"); dot(c, -1.6, -12.8, 1.4, "#ffffffd0"); dot(c, 11, -19, 1.4, "#ffd84a"); });
  } else {
    for (const s of [-1, 1]) {
      b.fill(path(`M${s * 2.4} -25L${s * 8.4} -26L${s * 14} -5Q${s * 8} -1 ${s * 2} -5Z`), "#33505a");
      b.fill(oval(s * 8, -4.6, 6.6, 3.4), "#5f8f99");
      b.fill(box(s * 5.4 - 4, -30, 8, 5, 1.6), "#22363d");
    }
    b.fill(box(-3, -20, 6, 9, 2), "#22363d");
    b.detail((c) => { for (const s of [-1, 1]) { dot(c, s * 8, -4.6, 2.4, "#a8d8e4"); dash(c, "#ffffff40", 1.2, [s * 6, -22], [s * 9, -10]); } });
  }
}

export function counter(b: Brush, x: number, top: number, w: number, bottom: number): void {
  b.fill(box(x, top + 4, w, bottom - top, 2), "#b8743c");
  b.detail((c) => { for (let i = 1; i < 5; i++) dash(c, "#8f5528", 1.1, [x + 5 + i * ((w - 10) / 5), top + 7], [x + 5 + i * ((w - 10) / 5), bottom]); });
  b.fill(box(x - 4, top, w + 8, 6, 2.4), "#d6975a");
  b.detail((c) => dash(c, "#f0bd86", 1.2, [x, top + 1.8], [x + w, top + 1.8]));
}

// --- Letrero ---
export function board(b: Brush, x: number, y: number, w: number, h: number): void {
  b.line(path(`M${x - 14} ${y - 3}L${x + w - 4} ${y - 3}`), 2.6, "#3a3b46");
  for (const dx of [14, w - 14]) b.line(path(`M${x + dx} ${y - 3}L${x + dx} ${y + 3}`), 1.4, "#3a3b46");
  b.fill(box(x, y + 2, w, h, 4), "#1f5f7a");
  b.detail((c) => {
    c.strokeStyle = "#ffffff70";
    c.lineWidth = 1;
    c.stroke(box(x + 3, y + 5, w - 6, h - 6, 2.6));
  });
}
export function notebook(b: Brush): void {
  b.line(path("M0 -20L0 -13"), 1.4, "#3a3b46");
  b.at(0, 0, 0.05, 1, 1, () => {
    b.fill(box(-11, -14, 23, 27, 2), "#fdf8ea");
    b.fill(box(-12, -14, 21, 27, [3, 1, 1, 3]), ROSA);
    b.detail((c) => {
      c.fillStyle = "#ffffff30"; c.fillRect(-12, -14, 4, 27);
      c.fillStyle = PAPER; c.fill(box(-5, -8, 11, 9, 1));
      c.fillStyle = INK; c.fill(path("M-3 -1.4Q-2 -5.6 2 -5.4L4.6 -4.2L2.6 -3.6Q2.4 -0.8 -1 -0.8Z"));
    });
  });
}
export function whistle(b: Brush, ready: boolean): void {
  b.line(path("M0 -20Q-2 -14 -4 -8"), 1.4, "#3a3b46");
  b.at(0, 0, -0.12, 1, 1, () => {
    b.fill(path("M-9 -6L13 -6L13 0L5 0A8.4 8.4 0 1 1 -9 -1Z"), ready ? CEMPA : "#a9aeb8");
    b.fill(oval(-2.2, 3, 3.1), ready ? "#8a4f12" : "#6b7080");
    b.detail((c) => dash(c, "#ffffff90", 1.4, [-6, -4], [9, -4]));
  });
}
export function arrow(b: Brush, up: boolean): void {
  if (!up) b.line(path("M0 -20L0 -10"), 1.4, "#3a3b46");
  b.fill(oval(0, 0, 11), "#5b8f7f");
  b.detail((c) => {
    const s = up ? -1 : 1;
    dash(c, PAPER, 2.6, [0, -5 * s], [0, 5 * s]);
    dash(c, PAPER, 2.6, [-4.6, 0.6 * s], [0, 5.2 * s], [4.6, 0.6 * s]);
  });
}

// --- Adornos: apoyados o colgados en (0, 0) ---
export function decoration(b: Brush, id: DecorId, time: number): void {
  if (id === "maceta") {
    // Trepa por el poste.
    b.line(path("M2 -18Q-12 -34 2 -46Q14 -58 2 -72"), 2, "#4f7a45");
    b.line(path("M-4 -20Q-16 -30 -20 -42M6 -20Q18 -28 20 -38"), 1.8, "#4f7a45");
    for (let i = 0; i < 21; i++) {
      const [x, y] = i < 11 ? [Math.sin(i * 1.3) * 9 + 1, -24 - i * 4.8] : [(i % 2 ? 1 : -1) * (12 + hash(i) * 10), -20 - hash(i + 5) * 24];
      b.at(x, y, hash(i) * 6, 1, 1, () => b.fill(path("M0 -4.6Q4.6 -3 3 1.6Q0 4.6 -3 1.6Q-4.6 -3 0 -4.6Z"), i % 4 === 3 ? "#5c9a52" : i % 3 ? "#d6246e" : "#ee4f95"));
    }
    b.fill(path("M-14 -18L14 -18L10.6 0L-10.6 0Z"), "#c4622f");
    b.fill(box(-16, -21, 32, 6, 2), "#d9783f");
  } else if (id === "casita") {
    b.line(path("M4 8L28 8"), 3, WOOD_DARK);
    b.fill(box(-9, -2, 26, 28, 2), "#e8b13a");
    b.fill(path("M-14 1L4 -14L22 1L19 4L-11 4Z"), "#c13c3c");
    b.fill(oval(4, 12, 4.6), "#3a2a20");
    b.line(path("M4 20L4 24"), 2.2, WOOD_DARK);
    b.detail((c) => { dash(c, "#ffffff50", 1.2, [-9, -1.4], [4, -11.6]); dash(c, "#c08a22", 1, [-8, 19], [16, 19]); });
  } else if (id === "bebedero") {
    b.fill(path("M-5 -18L5 -18L7 -5L12 0L-12 0L-7 -5Z"), "#f6f1e4");
    const bowl = path("M-26 -30L26 -30Q22 -16 0 -16Q-22 -16 -26 -30Z");
    b.fill(bowl, "#f6f1e4");
    b.inside(bowl, (c) => {
      for (let i = -3; i <= 3; i++) { dot(c, i * 7.4, -22.6, 2.6, TALAVERA); dot(c, i * 7.4, -22.6, 1.1, CEMPA); }
      dash(c, TALAVERA, 1.6, [-22, -17.4], [22, -17.4]);
    });
    b.fill(oval(0, -30, 26, 4.4), "#7cc4dc");
    b.detail((c) => {
      dash(c, TALAVERA, 1, [-6, -4], [6, -4]);
      const t = time % 1;
      c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - t)})`;
      c.lineWidth = 1.1;
      c.beginPath(); c.ellipse(4, -30, 3 + t * 15, 0.6 + t * 2.6, 0, 0, TAU); c.stroke();
    });
  } else if (id === "tronco") {
    const log = path("M-22 -20Q0 -24 21 -20L21 0Q0 1 -22 0Z");
    b.line(path("M-8 -19L-13 -29L-19 -31"), 4, WOOD);
    b.fill(log, WOOD);
    b.inside(log, (c) => {
      for (const [y, from, to] of [[-15, -20, 4], [-10, -14, 12], [-5, -20, -2], [-3, 4, 14]] as const) dash(c, WOOD_DARK, 1.2, [from, y], [to, y - 0.8]);
    });
    b.fill(oval(21, -10, 6, 10.4), "#d9b07c");
    b.fill(oval(21.4, -10, 4, 7.6), "#33231b");
    // Musgo, y un hongo que se instaló.
    b.fill(path("M-20 -20Q-15 -25 -8 -22Q-1 -26 6 -21.6Q1 -17 -4 -19Q-10 -15 -20 -20Z"), "#5c9a52");
    b.fill(box(8.4, -28, 4, 8, 1.6), "#f6e7cb");
    b.fill(path("M2.6 -26.6Q4 -34.6 10.4 -34.6Q16.8 -34.6 18.2 -26.6Z"), "#d8432f");
    b.detail((c) => { dot(c, 8, -30, 1.3, PAPER); dot(c, 12.8, -31.4, 1.2, PAPER); dot(c, 13.8, -28.4, 1, PAPER); });
  } else if (id === "hamaca") {
    for (const s of [-1, 1]) {
      b.line(path(`M${s * 26} 0L${s * 31} -36`), 3.4, WOOD);
      b.line(path(`M${s * 34} 0L${s * 29.4} -24`), 2.6, WOOD_DARK);
    }
    const cloth = path("M-24 -26Q-12 -13 0 -13Q12 -13 24 -26Q18 -3 0 -3Q-18 -3 -24 -26Z");
    for (const s of [-1, 1]) for (const end of [[24, -26], [20, -16], [13, -14]] as const) b.line(path(`M${s * 30.6} -33L${s * end[0]} ${end[1]}`), 1.1, "#e9dcc0");
    b.fill(cloth, "#e4572e");
    b.inside(cloth, (c) => {
      ["#f2a516", "#2f9a86", "#d6246e", "#f2a516", "#2f6fae", "#d6246e", "#2f9a86", "#f2a516"].forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect(-23 + i * 6, -30, 3, 30);
      });
    });
    for (let i = -3; i <= 3; i++) b.line(path(`M${i * 5} ${-3.4 - Math.abs(i) * 0.9}L${i * 5} ${0.4 - Math.abs(i) * 0.9}`), 1.3, "#f6e7cb");
  } else if (id === "faro") {
    b.fill(path("M-15 0Q-14 -7 -6 -6Q0 -10 7 -6Q14 -7 15 0Z"), "#7f8a96");
    const tower = path("M-8.4 -4L-5.4 -44L5.4 -44L8.4 -4Z");
    b.fill(tower, "#f8f1e2");
    b.inside(tower, (c) => { c.fillStyle = "#c13c3c"; for (const y of [-41, -26, -11]) c.fillRect(-10, y, 20, 7.6); });
    b.fill(box(-8, -46.6, 16, 3.4, 1.4), "#33505a");
    b.fill(box(-4.6, -55, 9.2, 8.6, 1.4), "#ffd976");
    b.fill(path("M-7 -54.6Q0 -63 7 -54.6Z"), "#c13c3c");
    b.fill(box(-2.4, -9.6, 4.8, 6.6, [2.4, 2.4, 0, 0]), "#33505a");
    b.detail((c) => { dash(c, "#e08a2c", 1, [0, -54], [0, -47]); dash(c, "#ffffff70", 1.2, [-4.4, -40], [-6.4, -8]); });
  } else if (id === "luna") {
    b.line(path("M0 0L0 -12"), 2.2, "#3a3b46");
    b.at(0, -26, -0.32, 1, 1, () => {
      b.fill(path("M5 -17.4A17.4 17.4 0 1 0 14.6 9.4A14.6 14.6 0 0 1 5 -17.4Z"), "#ffe08a");
      b.fill(path("M-2.6 -2.4L4.6 1L-1.8 3.4Z"), "#f2b53c");
      b.detail((c) => {
        dash(c, INK, 1.5, [-9.4, -4.6], [-7.2, -3.4], [-4.8, -4.4]);
        dash(c, "#b8541f", 1.4, [-6, 7.4], [-3, 8.6], [0.4, 7.6]);
        dot(c, -8.6, 2.8, 2.1, "#ee8f6a88");
      });
    });
    b.at(14, -36, 0, 1, 1, () => { b.line(path("M0 -4L0 4M-4 0L4 0"), 1.8, CEMPA); });
  } else if (id === "buzon") {
    b.line(path("M0 0L0 -8"), 4, WOOD_DARK);
    const body = path("M-17 -8L-17 -20Q-17 -29 -8 -29L12 -29Q19 -29 19 -20L19 -8Z");
    b.fill(body, TALAVERA);
    b.fill(path("M-17 -8L-17 -20Q-17 -29 -9.4 -29Q-2 -29 -2 -20L-2 -8Z"), "#17386f");
    b.fill(poly([-14, -21], [-5, -21], [-5, -14.4], [-14, -14.4]), PAPER);
    b.line(path("M11 -21L11 -36"), 1.8, "#3a3b46");
    b.fill(path("M11 -37L21 -33.6L11 -30Z"), "#d8432f");
    b.detail((c) => {
      dash(c, "#8a7f70", 0.9, [-14, -21], [-9.5, -17.4], [-5, -21]);
      dash(c, "#ffffff50", 1.3, [2, -26.4], [13, -26.4]);
      star(c, 9, -14.6, 3.6, CEMPA);
    });
  } else if (id === "veleta") {
    b.line(path("M0 0L0 -30"), 2.2, "#3a3b46");
    b.line(path("M-13 -9L13 -9"), 1.6, "#3a3b46");
    b.at(0, -26, 0, Math.cos(time * 1.2), 1, () => {
      b.line(path("M-19 0L19 0"), 2, "#3a3b46");
      b.fill(poly([19, -5], [27, 0], [19, 5]), "#c13c3c");
      b.fill(path("M-12 -1Q-13 -13 -20 -14Q-9 -17 -3 -9Q2 -7 4 -12L3 -17L7 -18.4L11 -15L8.6 -13Q9 -4 2 -1Z"), "#c13c3c");
    });
  }
}

/** Banderitas y faroles que cuelgan del cable: `y` da su altura en cada punto. Con `flat`, solo la silueta. */
export function garland(c: Pen, id: "faroles" | "papel", from: number, to: number, y: (x: number) => number, skip: number[], time: number, night: boolean, flat: string | null = null): void {
  const step = id === "papel" ? 25 : 36;
  let i = 0;
  for (let x = from; x < to; x += step, i++) {
    if (skip.some((s) => Math.abs(s - x) < 34)) continue;
    const n = i % FIESTA.length;
    piece(c, `${id}${n}${night}${flat ?? ""}`, x, y(x) + 1, Math.sin(time * 1.7 + i * 0.7) * 0.1, { ox: 15, oy: 5, w: 30, h: 34 }, (k) => {
      const b = new Brush(k);
      b.flat = flat;
      b.cut(() => (id === "papel" ? flag(b, FIESTA[n]!) : lantern(b, FIESTA[n]!, night)));
    });
  }
}
const FIESTA = ["#d6246e", "#f2a516", "#2f9a86", "#6d4fa8", "#e4572e"];
function flag(b: Brush, color: string): void {
  b.fill(path("M-10.4 0L10.4 0L10.4 15L7 12.4L3.5 16L0 12.4L-3.5 16L-7 12.4L-10.4 15Z"), color);
  b.detail((c) => {
    c.fillStyle = PAPER;
    for (const [px, py] of [[-6, 4], [6, 4], [-6, 9], [6, 9]] as const) c.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
    star(c, 0, 6.6, 4.2, PAPER);
  });
}
function lantern(b: Brush, color: string, night: boolean): void {
  b.line(path("M0 0L0 5"), 1.2, "#3a3b46");
  b.fill(oval(0, 13, 7.4, 8), night ? "#ffd976" : color);
  b.detail((c) => {
    c.strokeStyle = night ? "#e08a2c" : "#00000030";
    c.lineWidth = 0.9;
    for (const rx of [2.6, 5.6]) { c.beginPath(); c.ellipse(0, 13, rx, 8, 0, 0, TAU); c.stroke(); }
  });
  b.fill(box(-3, 4, 6, 2.4, 1), "#3a3b46");
  b.fill(box(-3, 20, 6, 2.4, 1), "#3a3b46");
}
