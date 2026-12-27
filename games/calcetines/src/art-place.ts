/** El lugar: el suelo de retazos con el ducto dentro, los farolillos y lo que adorna la calle. */
import { box, BUTTER, dot, GUM, hash, INK, LILAC, MINT, oval, path, patch, poly, RED, shade, star, stitch, strokePath, TAU, type Pen } from "./pen.ts";
import type { WorldId } from "./worlds.ts";

/** Fieltro de encima y retazos de cada mundo. */
const GROUND: Record<WorldId, { felt: string; rags: string[] }> = {
  calcetines: { felt: "#34b283", rags: ["#4b3a9b", "#3461b3", "#7a4fc4", "#2c2a72", "#a1447f"] },
  tapas: { felt: "#ffb63d", rags: ["#1c3f94", "#2f66d8", "#17306f", "#2a7fae", "#4b3a9b"] },
  ligas: { felt: "#ff8fb4", rags: ["#8e1f4b", "#b3326a", "#6b2a7e", "#c2475a", "#7a2350"] },
  controles: { felt: "#c9d94a", rags: ["#1f6d50", "#2f8f6b", "#17473f", "#3b7d3f", "#245a78"] },
};
/** Una tira de suelo desde (0, 0) hacia abajo. */
export function ground(c: Pen, world: WorldId, width: number, deep: number): void {
  const { felt, rags } = GROUND[world];
  c.fillStyle = INK;
  c.fillRect(0, -3, width, deep + 3);
  let last = -1;
  for (let x = 0, i = 0; x < width; i++) {
    const w = 34 + Math.floor(hash(i + 3) * 40);
    let tone = Math.floor(hash(i * 5 + 1) * rags.length);
    if (tone === last) tone = (tone + 1) % rags.length;
    last = tone;
    rag(c, x, w, deep, rags[tone]!, Math.floor(hash(i * 3 + 2) * 5));
    x += w;
    // La costura entre retazos.
    for (let y = 8; y < deep; y += 4) stitch(c, "#f5f4fbb0", 1.2, [x - 2.4, y], [x + 2.4, y + 1.6]);
  }
  const dusk = c.createLinearGradient(0, 0, 0, deep);
  dusk.addColorStop(0.35, "#120a4500");
  dusk.addColorStop(1, "#120a4580");
  c.fillStyle = dusk;
  c.fillRect(0, 0, width, deep);
  // Fieltro recortado en ondas.
  const edge = new Path2D(`M0 -1.6H${width}V4${Array.from({ length: Math.ceil(width / 14) }, () => "a7 4.6 0 0 1 -14 0").join("")}Z`);
  strokePath(c, edge, INK, 3);
  c.fillStyle = felt;
  c.fill(edge);
  c.fillStyle = "#ffffff70";
  c.fillRect(0, -1.6, width, 1.8);
  strokePath(c, path(`M0 3.2H${width}`), shade(felt, -0.4), 1.2, [4, 4]);
}
function rag(c: Pen, x: number, w: number, h: number, color: string, kind: number): void {
  c.save();
  c.beginPath();
  c.rect(x, 0, w, h);
  c.clip();
  c.fillStyle = color;
  c.fillRect(x, 0, w, h);
  const light = shade(color, 0.28);
  if (kind === 1) for (let i = 0; i < w; i += 10) for (let y = 0; y < h; y += 10) dot(c, x + i + (y % 20 ? 5 : 0) + 3, y + 4, 1.8, light);
  else if (kind === 2) {
    c.fillStyle = "#ffffff2b";
    for (let i = 0; i < w; i += 9) c.fillRect(x + i, 0, 4.5, h);
    for (let y = 0; y < h; y += 9) c.fillRect(x, y, w, 4.5);
  } else if (kind === 3) for (let i = -h; i < w; i += 9) stitch(c, light, 2.4, [x + i, h], [x + i + h, 0]);
  c.restore();
}

/** El ducto, metido en el suelo: de la boca junto al poste hasta debajo de los puestos. */
export function pipe(c: Pen, from: number, to: number, ground: number, y: number): void {
  const p = path(`M${from} ${ground - 6}V${y - 7}Q${from} ${y} ${from + 7} ${y}H${to}`);
  strokePath(c, p, INK, 12);
  strokePath(c, p, "#aeb3d6", 9);
  strokePath(c, p, "#7f84ae", 9, [2, 4]);
  strokePath(c, path(`M${from + 9} ${y - 2.4}H${to}`), "#ffffffb8", 1.4);
  c.fillStyle = INK;
  c.fill(box(from - 11, ground - 15, 22, 10, 3));
  c.fillStyle = "#c7cbe6";
  c.fill(box(from - 9, ground - 13, 18, 6, 2));
  c.fillStyle = INK;
  c.fill(oval(from, ground - 13.4, 6.6, 1.8));
}

const PAPER = [RED, BUTTER, MINT, GUM, LILAC];
/** Farolillos de feria colgados entre dos puntos. */
export function lanterns(c: Pen, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]): void {
  const long = bx - ax;
  const sag = Math.min(30, long * 0.07);
  const at = (t: number): [number, number] => [ax + long * t, ay + (by - ay) * t + 4 * t * (1 - t) * sag];
  const cord = new Path2D();
  for (let i = 0; i <= 30; i++) cord.lineTo(...at(i / 30));
  strokePath(c, cord, INK, 3.6);
  strokePath(c, cord, "#8a78c9", 1.6);
  const n = Math.floor(long / 82);
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    const color = PAPER[i % PAPER.length]!;
    const big = i % 2 ? 0.82 : 1;
    const cy = y + 15 * big;
    const glow = c.createRadialGradient(x, cy, 4, x, cy, 30 * big);
    glow.addColorStop(0, "#ffd56b80");
    glow.addColorStop(1, "#ffd56b00");
    c.fillStyle = glow;
    c.fillRect(x - 32, cy - 32, 64, 64);
    c.save();
    c.translate(x, cy);
    c.scale(big, big);
    c.fillStyle = INK;
    c.fill(oval(0, 0, 13, 11.6));
    c.fill(box(-5, -14, 10, 28, 2));
    const lit = c.createRadialGradient(0, 1, 1, 0, 0, 12);
    lit.addColorStop(0, "#fffbe0");
    lit.addColorStop(0.55, color);
    lit.addColorStop(1, shade(color, -0.22));
    c.fillStyle = lit;
    c.fill(oval(0, 0, 11, 9.6));
    for (const rx of [3.6, 7.8]) strokePath(c, oval(0, 0, rx, 9.6), "#201a4a3a", 1);
    c.fillStyle = BUTTER;
    c.fillRect(-3.2, -12.2, 6.4, 3);
    c.fillRect(-3.2, 9.2, 6.4, 3);
    c.restore();
  }
}

/** Cesta de ovillos, para que la calle no quede vacía. */
export function basket(c: Pen): void {
  patch(c, (p) => {
    for (const [x, y, r, color] of [[-13, -27, 10, GUM], [12, -28, 11, "#6db7f0"], [0, -33, 10, BUTTER]] as const) {
      p.fill(oval(x, y, r), color, 20);
      p.detail((k) => { for (let i = 0; i < 3; i++) strokePath(k, oval(x, y, r - 1, 2.6 + i * 2.6, 0.6 + i * 0.5), shade(color, -0.24), 1); });
    }
    p.fill(path("M-27 -24H27L22 -2Q0 2 -22 -2Z"), "#d98f4a", 0);
    p.detail((k) => {
      for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) stitch(k, (row + i) % 2 ? "#9c5a24" : "#ffd08a", 2.4, [-22 + i * 5.4, -19 + row * 5], [-18.6 + i * 5.4, -19 + row * 5]);
    });
    p.fill(box(-30, -27, 60, 6, 3), "#b56c30", 0);
    p.line(path("M20 -10C32 -4 34 -2 46 -2"), 2, GUM);
  }, { edge: 1.8, tall: 44 });
}

/** Estallido de «¡vende ya!» sobre el puesto que está en su pico. */
export function burst(c: Pen, text: string, size: (text: string) => void): void {
  c.fillStyle = INK;
  c.lineJoin = "round";
  c.lineWidth = 5;
  c.strokeStyle = INK;
  const out = star(0, 0, 30, 12, 0.76);
  c.stroke(out);
  c.fillStyle = RED;
  c.fill(out);
  c.fillStyle = BUTTER;
  c.fill(star(0, 0, 24.5, 12, 0.78));
  size(text);
}
/** Destello de cuatro puntas. */
export function glint(c: Pen, x: number, y: number, r: number): void {
  if (r < 0.6) return;
  const p = star(x, y, r, 4, 0.28);
  strokePath(c, p, INK, 2.4);
  c.fillStyle = "#fff6c2";
  c.fill(p);
}
/** Pompa de jabón. */
export function soap(c: Pen, x: number, y: number, r: number, k: number): void {
  c.globalAlpha = Math.min(1, (1 - k) * 3);
  dot(c, x, y, r, "#bfe9ff66");
  strokePath(c, oval(x, y, r), "#3f8fd0", 1.5);
  strokePath(c, oval(x, y, r - 1.2), "#ffffffc0", 1);
  dot(c, x - r * 0.35, y - r * 0.38, r * 0.24, "#ffffff");
  c.globalAlpha = 1;
}
/** Rayos que giran detrás de lo legendario. */
export function rays(c: Pen): void {
  const glow = c.createRadialGradient(0, 0, 4, 0, 0, 58);
  glow.addColorStop(0, "#ffcf3fd0");
  glow.addColorStop(1, "#ffcf3f00");
  c.fillStyle = glow;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    c.fill(poly([0, 0], [Math.cos(a) * 58, Math.sin(a) * 58], [Math.cos(a + 0.32) * 58, Math.sin(a + 0.32) * 58]));
  }
}
/** Lo raro que es algo, en estrellas. */
export function stars(c: Pen, right: number, y: number, count: number, of = 6): void {
  for (let i = 0; i < of; i++) {
    const p = star(right - (of - 1 - i) * 12, y, 5.6);
    strokePath(c, p, INK, 2.2);
    c.fillStyle = i < count ? BUTTER : "#ffffff40";
    c.fill(p);
  }
}
export const RARITY = ["#77749f", "#1f8f69", "#2f62c9", "#c4262b", "#7d3fd0", "#d98a00"] as const;
