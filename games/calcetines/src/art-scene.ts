/** Las piezas quietas de la escena: portales, lata, puestos, personajes. Todas con el origen abajo, en el centro. */
import {
  box, BUTTER, button, DENIM, dot, GUM, hash, INK, LILAC, MINT, oval, Patch, path, poly, RED, SATIN, shade, stitch, strokePath, TAU, write, type Pen,
} from "./pen.ts";
import { ROOF } from "./layout.ts";
import type { UpgradeId, WorldId } from "./worlds.ts";

/** Dónde se abre el portal en cualquier aparato, y su tamaño. */
export const HOLE = { y: -27, r: 16 } as const;
const PORTAL: Record<WorldId, [string, string]> = { calcetines: ["#6a3df0", "#35d6d0"], tapas: ["#1246c9", "#ffd23f"], ligas: ["#c21f73", "#ffb3d1"], controles: ["#0e7a52", "#d4ff4a"] };

export function machine(p: Patch, world: WorldId, second: boolean): void {
  const hole = (rim: string, width = 4) => {
    p.fill(oval(0, HOLE.y, HOLE.r + width), rim, 0);
    p.fill(oval(0, HOLE.y, HOLE.r + 0.5), INK, 0);
  };
  if (world === "calcetines") {
    const color = second ? "#ffb84d" : "#e9e8f7";
    p.fill(box(-28, -59, 56, 57, 7), color, 90);
    p.fill(box(-22, -3, 9, 4, 1.5), INK, 0);
    p.fill(box(13, -3, 9, 4, 1.5), INK, 0);
    p.detail((c) => {
      c.fillStyle = second ? "#d97f1e" : "#c5c4e2";
      c.fill(box(-26, -57, 52, 8, [5, 5, 0, 0]));
      dot(c, 19, -53, 3, INK);
      dot(c, 19, -53, 1.9, second ? SATIN : RED);
      for (let i = 0; i < 3; i++) dot(c, -20 + i * 6, -53, 1.7, [MINT, BUTTER, GUM][i]!);
      if (second) for (let i = 0; i < 3; i++) stitch(c, "#a85d10", 1.4, [-22 + i * 5, -8], [-22 + i * 5, -5]);
    });
    hole(second ? "#fff0cf" : "#8d8bb8");
  } else if (world === "tapas") {
    if (second) {
      p.fill(box(-28, -46, 56, 44, 3), "#c98b4e", 0);
      p.fill(box(-31, -56, 62, 11, 2.5), "#a8683a", 0);
      p.detail((c) => stitch(c, "#7d4a24", 1.2, [-28, -6], [28, -6]));
      hole("#e0ab6d", 3);
      p.fill(box(-6, -8, 12, 5, 2), BUTTER, 0);
    } else {
      p.line(path("M-10 -54C-10 -66 10 -66 10 -54"), 4, "#1c3f94");
      p.fill(path("M-24 -8V-38C-24 -52 -14 -57 0 -57S24 -52 24 -38V-8Q24 0 16 0H-16Q-24 0 -24 -8Z"), "#2f66d8", 70);
      hole("#ffcf4a", 3);
      p.fill(box(-18, -10, 36, 9, 4), "#1c3f94", 0);
      p.detail((c) => { stitch(c, BUTTER, 1.4, [-14, -7.4], [14, -7.4]); dot(c, 14, -5.4, 1.8, BUTTER); });
    }
  } else if (world === "ligas") {
    if (second) {
      p.fill(box(-28, -56, 56, 55, 4), "#8fd3e8", 0);
      p.detail((c) => { for (let i = 1; i < 4; i++) { stitch(c, "#ffffffa0", 1.4, [-28 + i * 14, -56], [-28 + i * 14, -1]); stitch(c, "#ffffffa0", 1.4, [-28, -56 + i * 14], [28, -56 + i * 14]); } });
      hole("#c9cbe0");
      p.detail((c) => { for (let i = 0; i < 8; i++) dot(c, Math.cos((i / 8) * TAU) * 18.4, HOLE.y + Math.sin((i / 8) * TAU) * 18.4, 1.2, INK); });
    } else {
      p.line(path("M-15 -44C-15 -66 15 -66 15 -44"), 4, "#8e1f4b");
      p.fill(path("M-22 -47H22C28 -34 30 -14 27 -5Q26 0 20 0H-20Q-26 0 -27 -5C-30 -14 -28 -34 -22 -47Z"), "#e8447a", 60);
      hole("#ffd0e0", 3);
      p.fill(oval(-3, -47, 3.6), BUTTER, 0);
      p.fill(oval(3.4, -47, 3.6), BUTTER, 0);
    }
  } else {
    const color = second ? "#7a5bd0" : "#2f8f6b";
    p.fill(box(-24, -57, 48, 44, 10), color, 80);
    p.fill(box(-31, -36, 14, 34, 6), shadeOf(color), 80);
    p.fill(box(17, -36, 14, 34, 6), shadeOf(color), 80);
    p.fill(box(-20, -14, 40, 12, 4), shadeOf(color), 0);
    hole("#e8d9a8", 2.4);
    p.detail((c) => { for (const x of [-13, 13]) dot(c, x, -50, 1.8, "#0a044a80"); });
  }
}
const shadeOf = (color: string): string => ({ "#7a5bd0": "#5c3fae", "#2f8f6b": "#1f6d50" })[color] ?? color;

/** El otro mundo, visto por el agujero. Se pega girado. */
export function vortex(c: Pen, world: WorldId): void {
  const [deep, light] = PORTAL[world];
  const { r } = HOLE;
  const glow = c.createRadialGradient(0, 0, 1, 0, 0, r);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(0.22, light);
  glow.addColorStop(0.75, deep);
  glow.addColorStop(1, INK);
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.lineCap = "round";
  for (let arm = 0; arm < 3; arm++) {
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const a = (arm / 3) * TAU + t * 3.6;
      c.lineTo(Math.cos(a) * t * (r - 1.5), Math.sin(a) * t * (r - 1.5));
    }
    c.lineWidth = 1.8;
    c.strokeStyle = arm % 2 ? "#ffffffb8" : light;
    c.stroke();
  }
  for (let i = 0; i < 7; i++) dot(c, Math.cos(i * 2.4) * (4 + hash(i) * 10), Math.sin(i * 2.4) * (4 + hash(i) * 10), 0.8, "#ffffff");
}

/** El cristal de la puerta: un reflejo que no gira. */
export function glass(c: Pen): void {
  strokePath(c, path("M-10.5 -4.5A11.6 11.6 0 0 1 -2 -11.4"), "#ffffffd0", 3);
  dot(c, -11, 0.4, 1.5, "#ffffffd0");
  strokePath(c, path("M10.8 5A12 12 0 0 1 5 10.8"), "#ffffff70", 2);
}

/** Lo que se cobra en cada mundo. */
export function coin(c: Pen, world: WorldId, x: number, y: number, r: number, i = 0): void {
  const color = [BUTTER, GUM, "#6db7f0", MINT, "#ff8a5c"][i % 5]!;
  if (world === "calcetines") return button(c, x, y, r, color, 0.4 + i);
  c.save();
  c.translate(x, y);
  c.scale(r / 8, r / 8);
  if (world === "tapas") {
    c.rotate(0.5 + i);
    const clip = path("M-3 4V-4A3.4 3.4 0 0 1 3.8 -4V5A4.6 4.6 0 0 1 -5.4 5V-5");
    strokePath(c, clip, INK, 4.4);
    strokePath(c, clip, ["#c9cfe6", BUTTER, "#7fc4ff"][i % 3]!, 2.2);
  } else if (world === "ligas") {
    c.rotate(-0.5 + i);
    const pin = path("M-7 -1.6H4A2 2 0 0 1 4 2.4L1 1.4L-1.6 2.6L-4 1.4L-7 2.4");
    strokePath(c, pin, INK, 4.4);
    strokePath(c, pin, ["#ffb84d", GUM, "#c9cfe6"][i % 3]!, 2.2);
  } else {
    c.rotate(0.3 + i * 0.4);
    c.fillStyle = INK;
    c.fill(box(-8.6, -4.8, 17, 9.6, 2));
    c.fillStyle = "#2f8f5b";
    c.fill(box(-7.6, -3.8, 10, 7.6, 1));
    c.fillStyle = BUTTER;
    c.fill(box(1, -3.8, 5.6, 7.6, 1));
  }
  c.restore();
}

/** La lata de galletas danesas. Dentro nunca hay galletas. */
export function tin(p: Patch, world: WorldId, heap: number): void {
  p.detail((c) => {
    for (let i = 0; i < Math.min(16, heap); i++) coin(c, world, -30 + (i % 8) * 8.6 + (i > 7 ? 4 : 0), -35 - (i > 7 ? 5 : 0) - hash(i) * 3, 5.4, i);
  });
  p.fill(path("M-40 -32V-7C-40 -1 -22 1 0 1S40 -1 40 -7V-32Z"), "#2448b0", 0);
  p.fill(path("M-42 -36C-20 -31 20 -31 42 -36V-28C20 -23 -20 -23 -42 -28Z"), "#3f6be0", 0);
  p.detail((c) => {
    c.fillStyle = SATIN;
    c.fill(oval(0, -12, 24, 9.5));
    strokePath(c, oval(0, -12, 21.6, 7.6), RED, 1, [2.2, 1.8]);
    write(c, "Galletas", 0, -8.6, 9, "#2448b0", { script: true });
    for (const x of [-32, 32]) { dot(c, x, -13, 4.6, "#e8b06a"); dot(c, x, -13, 1.8, "#c4262b"); }
  });
}

export function post(p: Patch, tall: number): void {
  p.line(path(`M0 0V${-tall}`), 5, "#c98b4e");
  p.line(path(`M-9 ${-tall + 5}H9`), 4, "#c98b4e");
}
/** Letrero de una ruta, en flecha. */
export function routeSign(p: Patch, text: string, on: boolean): void {
  p.fill(poly([-29, -9], [23, -9], [32, 0], [23, 9], [-29, 9]), on ? BUTTER : "#b8b5d4", 0);
  p.detail((c) => {
    write(c, text, -2, 4, 11.5, on ? INK : "#4e4977");
    if (on) dot(c, -23.5, 0, 2, RED);
  });
}

// --- Puestos ---
export const STALL = { h: ROOF, counter: 52, awning: 26 } as const;
export const TRADE = [RED, "#7b4fd6", "#12808c"] as const;
const AWNING = [[RED, SATIN], ["#7b4fd6", "#ffd9f0"], ["#12808c", BUTTER]] as const;
export function stallBack(p: Patch, w: number, i: number): void {
  p.fill(box(-w / 2 + 7, -STALL.h + 14, w - 14, STALL.h - 18, 2), ["#5a2036", "#2c1c5c", "#0f3a52"][i]!, 90);
  p.detail((c) => {
    // Una bombilla caliente dentro, y la barra de donde cuelga la mercancía.
    const glow = c.createRadialGradient(0, -STALL.h + 40, 4, 0, -STALL.h + 52, w * 0.52);
    glow.addColorStop(0, "#ffd98a80");
    glow.addColorStop(1, "#ffd98a00");
    c.fillStyle = glow;
    c.fillRect(-w / 2 + 7, -STALL.h + 14, w - 14, STALL.h - 40);
    stitch(c, INK, 4.4, [-w / 2 + 10, -STALL.h + 31], [w / 2 - 10, -STALL.h + 31]);
    stitch(c, "#d9a35c", 2.4, [-w / 2 + 10, -STALL.h + 31], [w / 2 - 10, -STALL.h + 31]);
  });
}
export function stallFront(p: Patch, w: number, i: number, open: boolean): void {
  const [a, b] = AWNING[i]!;
  p.fill(box(-w / 2 + 3, -STALL.counter, w - 6, STALL.counter - 1, 3), ["#b0603a", "#5a3aa8", "#1b6f8a"][i]!, 0);
  p.fill(box(-w / 2, -STALL.counter - 5, w, 8, 3), ["#d98a4e", "#8f6ae0", "#3aa0b5"][i]!, 0);
  if (!open) {
    // Cortina echada: aún no te conocen.
    p.fill(box(-w / 2 + 9, -STALL.h + 26, w - 18, STALL.h - STALL.counter - 30, 2), a, 90);
    p.detail((c) => {
      for (let x = -w / 2 + 18; x < w / 2 - 12; x += 11) stitch(c, "#0a044a3d", 3, [x, -STALL.h + 28], [x + 1, -STALL.counter - 8]);
    });
  }
  // Toldo: tiras alternas que acaban en onda.
  const n = Math.round(w / 21);
  const s = w / n;
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + k * s;
    p.fill(path(`M${x + (k === 0 ? 7 : 0)} ${-STALL.h}H${x + s - (k === n - 1 ? 7 : 0)}L${x + s} ${-STALL.h + 19}A${s / 2} 8 0 0 1 ${x} ${-STALL.h + 19}Z`), k % 2 ? b : a, 90);
  }
}

/** Quien atiende cada puesto, de busto. */
export type Mood = "mira-1" | "mira0" | "mira1" | "parpadea" | "feliz";
export function keeper(p: Patch, i: number, mood: Mood = "mira0"): void {
  const look = mood === "mira-1" ? -1 : mood === "mira1" ? 1 : 0;
  const gaze = (c: Pen, y: number, gap: number, r: number) => {
    if (mood === "parpadea" || mood === "feliz") {
      const bend = mood === "feliz" ? -r * 1.1 : r * 0.5;
      for (const side of [-1, 1]) strokePath(c, path(`M${side * gap - r * 0.8} ${y}Q${side * gap} ${y + bend * 1.6} ${side * gap + r * 0.8} ${y}`), INK, 2);
    } else eyes(c, 0, y, gap, r, look, 0);
  };
  if (i === 0) {
    // Doña Pinza.
    p.fill(path("M-13 -50H13L11 2H-11Z"), "#e3b36b", 88);
    p.detail((c) => { stitch(c, "#9c6a33", 1.6, [0, -22], [0, 2]); stitch(c, "#9aa0b8", 3, [-12, -19], [12, -19]); });
    p.fill(path("M-17 -42C-17 -60 17 -60 17 -42C10 -47 -10 -47 -17 -42Z"), "#c4262b", 20);
    p.fill(path("M14 -46L25 -42L17 -37Z"), "#c4262b", 20);
    p.detail((c) => {
      for (const [x, y] of [[-9, -48], [0, -51], [9, -48]] as const) dot(c, x, y, 1.5, SATIN);
      gaze(c, -35, 5.6, 3.8);
      stitch(c, INK, 1.4, [-9.4, -40], [-7.4, -37.4]); stitch(c, INK, 1.4, [9.4, -39], [7.4, -37.4]);
      if (mood === "feliz") { c.fillStyle = "#8e1f2b"; c.fill(path("M-6 -28.4H6Q5 -20.6 0 -20.6T-6 -28.4Z")); }
      else strokePath(c, path("M-5 -27Q0 -23.6 5 -27"), "#8e1f2b", 2.2);
      dot(c, -9.6, -29, 2.2, "#ff8a7a90"); dot(c, 9.6, -29, 2.2, "#ff8a7a90");
    });
  } else if (i === 1) {
    // Madame Polilla, con monóculo y ganas de lana.
    p.fill(path("M-6 -26C-22 -46 -40 -40 -36 -24C-34 -10 -18 -2 -4 -6Z"), "#c9a7d8", 60);
    p.fill(path("M6 -26C22 -46 40 -40 36 -24C34 -10 18 -2 4 -6Z"), "#c9a7d8", 120);
    p.line(path("M-5 -46Q-12 -58 -20 -56"), 1.8, "#6b4a86");
    p.line(path("M5 -46Q12 -58 20 -56"), 1.8, "#6b4a86");
    p.fill(oval(0, -10, 14, 14), "#e9dcc8", 0);
    p.fill(oval(0, -34, 14, 13.4), "#d7bfa6", 20);
    p.detail((c) => {
      dot(c, -26, -25, 5, "#6b4a86"); dot(c, -26, -25, 2.4, BUTTER);
      dot(c, 26, -25, 5, "#6b4a86"); dot(c, 26, -25, 2.4, BUTTER);
      for (let k = 0; k < 13; k++) stitch(c, k % 2 ? "#ffffff" : "#cbb79a", 2, [-12 + k * 2, -19 + Math.abs(k - 6) * -0.5], [-13 + k * 2.2, -12 + (k % 3)]);
      gaze(c, -35, 6, 4.4);
      strokePath(c, oval(6, -35, 6.6), BUTTER, 1.8);
      stitch(c, BUTTER, 1.1, [11, -30.6], [14, -16]);
      strokePath(c, path("M-4 -27Q-1 -25 2 -27.4"), "#6b2a4e", 1.8);
    });
  } else {
    // Don Títere: un calcetín que compra calcetines. Mejor no preguntar.
    p.fill(path("M-9 2V-28C-9 -46 2 -54 15 -52C25 -50 29 -44 28 -38H8C6 -36 6 -34 8 -32H26C27 -26 20 -23 11 -24V2Z"), "#e4572e", 80);
    p.detail((c) => {
      for (let y = 0; y > -26; y -= 9) { c.fillStyle = "#ffe0b0"; c.fillRect(-8.4, y - 4, 18.6, 4); }
      c.fillStyle = "#7a1530"; c.fill(path("M8 -38H27C27 -35 26 -33 26 -32H8C6 -34 6 -36 8 -38Z"));
      button(c, 10, -46, 4.4, SATIN, 0.2); button(c, 20, -47, 3.4, "#6db7f0", 0.8);
      stitch(c, INK, 1.8, [5, -53], [13, -51.4]); stitch(c, INK, 1.8, [18, -52.6], [24, -51]);
    });
    for (let k = 0; k < 6; k++) p.line(path(`M${-4 + k * 3} ${-48 - k * 0.8}Q${-8 + k * 3} ${-58} ${-3 + k * 4} ${-61 - hash(k) * 4}`), 2.2, "#5b3a8a");
  }
}
export function eyes(c: Pen, x: number, y: number, gap: number, r: number, lookX = 0, lookY = 0): void {
  for (const side of [-1, 1]) {
    dot(c, x + side * gap, y, r, "#ffffff");
    dot(c, x + side * gap + lookX * r * 0.4, y + lookY * r * 0.4, r * 0.56, INK);
    dot(c, x + side * gap + lookX * r * 0.4 + r * 0.2, y + lookY * r * 0.4 - r * 0.2, r * 0.18, "#ffffff");
  }
}

// --- Pelusas y policía ---
const FLUFF = ["#b9b3d6", "#f2a9c4", "#9cc9e8", "#c5d69a", "#ead2a0"];
/** Pelusa: una maraña con ojos. Las patas van aparte, que corren. */
export function fluff(c: Pen, i: number): void {
  const color = FLUFF[i % FLUFF.length]!;
  const spikes = (r0: number, r1: number, width: number, tone: string) => {
    c.lineCap = "round";
    c.lineWidth = width;
    c.strokeStyle = tone;
    c.beginPath();
    for (let k = 0; k < 34; k++) {
      const a = (k / 34) * TAU;
      const r = r1 * (0.86 + hash(k + i * 7) * 0.2);
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      c.quadraticCurveTo(Math.cos(a + 0.2) * r * 0.9, Math.sin(a + 0.2) * r * 0.9, Math.cos(a + 0.32) * r, Math.sin(a + 0.32) * r);
    }
    c.stroke();
  };
  spikes(6, 14, 5.4, INK);
  spikes(6, 14, 3.6, SATIN);
  dot(c, 0, 0, 11, color);
  spikes(5, 13.6, 1.5, color);
  spikes(2, 11, 0.9, shade(color, -0.25));
  eyes(c, 2.4, -1.4, 4.2, 3.5, 0.5, 0);
  strokePath(c, path("M0 5Q2.6 6.8 5 5"), INK, 1.2);
}
/** Hatillo de cuadros: crece con lo que lleva. */
export function bundle(p: Patch, size: number): void {
  const r = 7 + size * 1.5;
  p.fill(path(`M${-r * 0.4} ${-r * 1.7}L${-r * 0.9} ${-r * 2.2}L0 ${-r * 1.8}L${r * 0.9} ${-r * 2.2}L${r * 0.4} ${-r * 1.7}C${r * 1.3} ${-r * 1.4} ${r * 1.1} 0 0 0S${-r * 1.3} ${-r * 1.4} ${-r * 0.4} ${-r * 1.7}Z`), "#e2322f", 45);
  p.detail((c) => {
    c.clip(oval(0, -r * 0.85, r, r * 0.9));
    for (let k = -4; k < 5; k++) { stitch(c, "#ffffff8c", 1.6, [k * 5, -r * 2], [k * 5, 0]); stitch(c, "#ffffff8c", 1.6, [-r, k * 5 - r], [r, k * 5 - r]); }
  });
}
/** Agentes Izquierdo y Derecho: un par de zapatos, siempre juntos. Miran a la izquierda. */
export function agent(p: Patch, i: number): void {
  p.fill(path("M14 -22C15 -12 18 -8 18 -2V0H-18C-24 0 -25 -8 -18 -12C-10 -15 -4 -18 -3 -24Z"), "#2b2a48", 20);
  p.fill(box(-23, -3.4, 42, 4.4, 1.6), "#8a5a3c", 0);
  p.detail((c) => {
    strokePath(c, path("M-17 -9Q-12 -12 -7 -13"), "#ffffff90", 1.8);
    for (let k = 0; k < 3; k++) stitch(c, SATIN, 1.4, [-6 + k * 3, -15 - k * 2.6], [-1 + k * 3, -13 - k * 2.6]);
    eyes(c, -6, -7.6, 4.2, 3.2, -0.6, 0);
    strokePath(c, i ? path("M-8 -12.6L-1 -12") : path("M-12 -11L-6 -12.6"), INK, 1.5);
  });
  // Gorra.
  p.fill(path("M-7 -23C-9 -34 18 -36 19 -24Z"), DENIM, 0);
  p.fill(path("M-13 -21Q-6 -26 20 -25V-21Q2 -21 -13 -21Z"), "#1d2f6b", 0);
  p.detail((c) => { dot(c, 5, -28, 2.6, BUTTER); write(c, i ? "D" : "I", 5, -26.2, 5, INK); });
}

// --- Famosos: asoman por detrás del tendedero ---
export function celebrity(p: Patch, id: string): void {
  if (id === "piegrande") {
    p.fill(path("M-40 6C-42 -22 -30 -32 -22 -34C-26 -66 -12 -82 0 -82S26 -66 22 -34C30 -32 42 -22 40 6Z"), "#7d5236", 75);
    p.fill(path("M-15 -44C-17 -66 17 -66 15 -44C14 -34 -14 -34 -15 -44Z"), "#c99a72", 0);
    p.detail((c) => {
      for (let i = 0; i < 26; i++) { const x = -34 + hash(i) * 68; const y = -26 + hash(i + 40) * 28; stitch(c, "#5a3823", 1.5, [x, y], [x + 1.6, y + 6]); }
      c.fillStyle = INK; c.fill(box(-15, -58, 13, 9, 3)); c.fill(box(2, -58, 13, 9, 3)); c.fillRect(-3, -56.6, 6, 2.4);
      stitch(c, "#ffffffb0", 1.6, [-12, -52], [-9, -55.6]); stitch(c, "#ffffffb0", 1.6, [5, -52], [8, -55.6]);
      strokePath(c, path("M-6 -41Q0 -44 6 -41"), INK, 2);
    });
  } else if (id === "flamenco") {
    p.line(path("M2 8C-20 -8 18 -28 4 -48C0 -54 -4 -56 -6 -60"), 12, "#ff7fa8");
    p.fill(oval(-8, -66, 13, 11.5, -0.2), "#ff7fa8", 20);
    p.fill(path("M-17 -72C-32 -72 -38 -60 -33 -48C-28 -54 -22 -58 -15 -60Z"), "#fff1e0", 0);
    p.detail((c) => { c.fillStyle = INK; c.fill(path("M-34.6 -61C-37 -56 -36 -51 -33 -48C-30 -52 -27 -55 -24.6 -56.6Z")); dot(c, -10, -69, 3.4, "#fff"); dot(c, -11, -69, 1.8, INK); });
    p.fill(path("M2 -76C8 -90 16 -82 10 -72Z"), RED, 0);
    p.fill(oval(5, -74, 4), "#c4262b", 0);
    p.fill(path("M-2 -44C10 -50 20 -44 22 -36C12 -34 4 -36 -2 -44Z"), INK, 0);
  } else if (id === "cenicienta") {
    p.fill(path("M-26 8C-26 -18 -14 -24 0 -24S26 -18 26 8Z"), "#7fc0f0", 80);
    p.fill(oval(0, -66, 14, 12), "#a34a24", 20);
    p.fill(path("M-20 -40C-24 -70 24 -70 20 -40C20 -26 -20 -26 -20 -40Z"), "#a34a24", 90);
    p.fill(oval(0, -40, 15, 16), "#f0c4a0", 0);
    p.detail((c) => {
      c.fillStyle = "#a34a24"; c.fill(path("M-16 -42C-14 -60 12 -62 16 -44C8 -46 0 -50 -3 -53C-6 -48 -12 -44 -16 -42Z"));
      eyes(c, 0, -38, 6, 3.4);
      dot(c, -10, -31, 2.6, "#ff9a9a90"); dot(c, 10, -31, 2.6, "#ff9a9a90");
      strokePath(c, path("M-4 -29Q0 -26 4 -29"), "#a32a3c", 1.8);
    });
    // La calabaza, de prendedor.
    p.fill(oval(14, -62, 8, 6.4), "#ff8a2b", 90);
    p.line(path("M14 -68L16 -72"), 2, "#3c8a4a");
  } else {
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
      p.line(path(`M${side * 12} ${-8 - k * 15}Q${side * 26} ${-14 - k * 15} ${side * 30} ${-3 - k * 15}`), 3, "#3c7a2e");
      p.fill(box(side * 30 - 3.6, -6 - k * 15, 7.2, 10, 3), [RED, BUTTER, LILAC][k]!, 0);
    }
    for (let k = 0; k < 3; k++) p.fill(oval(0, 2 - k * 15, 15, 11), k % 2 ? "#8ccf4d" : "#a8e060", 0);
    p.fill(oval(0, -52, 18, 16.5), "#a8e060", 20);
    p.fill(box(-12, -70, 24, 4.4, 2), INK, 0);
    p.fill(box(-8.5, -86, 17, 18, 1.5), INK, 90);
    p.detail((c) => { c.fillStyle = RED; c.fillRect(-8.5, -73, 17, 3.4); eyes(c, 0, -54, 7, 5); strokePath(c, path("M-6 -44Q0 -40 6 -44"), "#2c5a1e", 2); });
  }
}

// --- Lo que se compra ---
/** La cara de quien atiende un puesto, para el botón de conocerlo. */
export function portrait(c: Pen, i: number): void {
  c.save();
  c.scale(0.62, 0.62);
  c.translate(i === 2 ? -8 : 0, 28);
  const p = new Patch(c);
  p.sew(() => keeper(p, i), { edge: 2 });
  c.restore();
}
export function ware(c: Pen, id: UpgradeId, world: WorldId): void {
  const p = new Patch(c);
  if (id === "portal" || id === "secadora") {
    c.save();
    c.scale(0.62, 0.62);
    c.translate(0, 30);
    p.sew(() => machine(p, world, id === "secadora"));
    c.translate(0, HOLE.y);
    vortex(c, world);
    c.restore();
  } else if (id === "pelusas") {
    c.save();
    c.scale(1.2, 1.2);
    fluff(c, 1);
    c.restore();
  } else p.sew(() => {
    if (id === "almacen") {
      p.fill(box(-9, -12, 18, 24, 2), RED, 0);
      p.fill(box(-13, -17, 26, 6, 2), "#d9a35c", 0);
      p.fill(box(-13, 11, 26, 6, 2), "#d9a35c", 0);
      p.line(path("M9 6C20 8 14 16 22 14"), 1.6, RED);
      p.detail((k) => { for (let y = -9; y < 11; y += 3) stitch(k, "#9c1b22", 1, [-9, y], [9, y + 1.4]); });
    } else if (id === "informantes") {
      // Un ojo con sombrero.
      p.fill(oval(0, 6, 15, 10.5), "#ffffff", 0);
      p.fill(oval(0, 6, 6), "#12808c", 0);
      p.fill(path("M-19 -3Q0 -9 19 -3Q0 2 -19 -3Z"), "#5a4a3a", 0);
      p.fill(path("M-11 -4C-11 -19 -4 -16 0 -14C4 -16 11 -19 11 -4Q0 -7 -11 -4Z"), "#5a4a3a", 60);
      p.detail((k) => { dot(k, 0, 6, 2.8, INK); dot(k, 2, 4, 1.2, "#fff"); stitch(k, RED, 2, [-10, -6], [10, -6]); });
    } else {
      p.fill(path("M-10 -8C-14 -2 -13 16 -12 17H12C13 16 14 -2 10 -8C8 -11 5 -11 5 -13H-5C-5 -11 -8 -11 -10 -8Z"), GUM, 80);
      p.fill(box(-5.5, -20, 11, 7.6, 2), "#2448b0", 0);
      p.detail((k) => { k.fillStyle = SATIN; k.fill(oval(0, 5, 8, 7)); write(k, "Mmm", 0, 8, 7.5, "#c21f73", { script: true }); });
    }
  });
}
