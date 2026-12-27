/** Todas las aves salen de aquí: unas pocas siluetas, y la paleta y los adornos de cada especie. */
import { Brush, dash, dot, hull, INK, oval, path, poly, box, TAU, type Pen, type Point } from "./pen.ts";
import type { BeakType, Kind, Look, Species, TailType } from "./species.ts";

export interface Pose {
  /** 1 mira a la derecha, −1 a la izquierda. */
  turn: number;
  /** Segundos, para lo que se mueve solo. */
  time: number;
  /** Cuánto baja la cabeza a picotear, de 0 a 1. */
  peck: number;
  /** Pico abierto, de 0 a 1. */
  sing: number;
  /** Alas abiertas para presumir, de 0 a 1. */
  show: number;
  /** En el aire; `flap` va de −1 (abajo) a 1 (arriba). */
  fly: boolean;
  flap: number;
  /** Giro del cuerpo en vuelo. */
  tilt: number;
  /** Ojos: 1 abiertos, 0 cerrados. */
  eye: number;
  /** Hacia dónde mira, de −1 a 1 en cada eje. */
  lookX: number;
  lookY: number;
  tail: number;
  /** Aplastado al posarse, de 0 a 1. */
  squash: number;
}

export const REST: Pose = {
  turn: 1, time: 0, peck: 0, sing: 0, show: 0, fly: false, flap: 0, tilt: 0, eye: 1, lookX: 0, lookY: 0, tail: 0, squash: 0,
};

type Circle = [x: number, y: number, r: number];
interface Build {
  breast: Circle;
  rump: Circle;
  head: Circle;
  tail: [TailType, number];
  /** Hacia dónde cae la cola: negativo, abajo. */
  drop: number;
  wing: number;
  wingTurn: number;
  beak: [BeakType, number];
  leg: number;
}

const build = (
  breast: Circle, rump: Circle, head: Circle, tail: [TailType, number], drop: number, wing: number, wingTurn: number, beak: [BeakType, number], leg = 5,
): Build => ({ breast, rump, head, tail, drop, wing, wingTurn, beak, leg });

/** Medidas con las patas en (0, 0), mirando a la derecha. */
const BUILDS: Partial<Record<Kind, Build>> = {
  song: build([2, -13.5, 9], [-8, -10, 5], [6.5, -24, 7.2], ["plain", 14], -0.42, 1, -0.38, ["cone", 6]),
  slim: build([3, -14, 8.4], [-9, -9.5, 4.6], [9.5, -25.5, 6.4], ["plain", 23], -0.38, 1.05, -0.36, ["thin", 8]),
  dove: build([3, -13.5, 10], [-10, -8.5, 5.5], [9.5, -26.5, 5.6], ["plain", 17], -0.22, 1.18, -0.22, ["tiny", 5], 4),
  hummer: build([1, -11.5, 6.4], [-6, -6.5, 3.4], [5.5, -20.5, 5.7], ["fork", 9], -0.6, 0.86, -0.45, ["needle", 16], 3.5),
  swallow: build([2, -11.5, 7.8], [-9, -8, 3.8], [8.5, -18.5, 6.4], ["fork", 24], -0.24, 1.25, -0.2, ["tiny", 3.6], 3.5),
  pecker: build([0, -16, 8.8], [-6, -8, 4.8], [6.5, -28, 7.2], ["plain", 15], -0.95, 1.02, -0.72, ["chisel", 11], 5),
  parrot: build([1, -17, 10.4], [-6, -8, 5.8], [5, -30.5, 9], ["plain", 24], -0.85, 1.15, -0.66, ["hook", 8], 5),
  toucan: build([0, -16.5, 10], [-7, -8, 5.2], [5.5, -29.5, 8.4], ["square", 15], -0.8, 1.05, -0.62, ["toucan", 23], 5),
  trogon: build([1, -17, 9.8], [-5, -7, 5.4], [5, -30, 8], ["square", 24], -1.02, 1.05, -0.8, ["cone", 5.5], 4),
  jay: build([2, -14, 9.2], [-8, -9.5, 5], [7, -25.5, 7.4], ["plain", 18], -0.42, 1.04, -0.4, ["cone", 7]),
  wren: build([2, -12.5, 8.6], [-7, -11, 5], [7, -22.5, 6.8], ["up", 12], 0.85, 0.88, -0.2, ["curve", 9]),
  quail: build([0, -15.5, 11.6], [-8, -10.5, 7], [7, -28, 6.6], ["plain", 9], -0.5, 1, -0.36, ["cone", 5], 5),
  runner: build([5, -18, 8], [-9, -14.5, 5], [13, -28.5, 6.6], ["plain", 31], 0.18, 1.02, -0.12, ["curve", 12], 11),
  raptor: build([2, -19, 11.2], [-7, -10, 6.2], [7.5, -34, 7.8], ["square", 18], -0.75, 1.28, -0.62, ["raptor", 9], 8),
  gull: build([4, -16, 9.8], [-11, -12, 5], [12, -28, 7], ["plain", 14], -0.12, 1.36, -0.1, ["gull", 11], 7),
  booby: build([2, -18, 10], [-9, -10.5, 5.4], [8, -35, 7], ["plain", 16], -0.42, 1.3, -0.4, ["dagger", 15], 6),
  duck: build([2, -11, 11], [-10, -11, 6], [8, -26, 8.6], ["up", 8], 0.5, 0.92, 0.1, ["flat", 9], 2),
};

const curve = (points: Point[]): Path2D => {
  const p = new Path2D();
  p.moveTo(...points[0]!);
  for (let i = 1; i + 2 < points.length; i += 3) p.bezierCurveTo(...points[i]!, ...points[i + 1]!, ...points[i + 2]!);
  return p;
};

// --- Piezas ---
/** Cola en (0, 0), apuntando a la izquierda. */
function tail(b: Brush, [type, long]: [TailType, number], look: Look, pose: Pose): void {
  const color = look.tail;
  const tip = look.tips;
  if (type === "fork") {
    b.fill(path(`M3 -3C${-long * 0.5} -4 ${-long * 0.8} -5 ${-long} -7C${-long * 0.7} -1 ${-long * 0.45} 0 ${-long * 0.42} 0C${-long * 0.5} 1 ${-long * 0.7} 3 ${-long * 0.94} 6C${-long * 0.6} 5 -4 4 3 3Z`), color);
  } else if (type === "fan" || type === "up") {
    const wide = type === "fan" ? long * 0.34 : long * 0.3;
    const p = path(`M3 -2.6L${-long * 0.86} ${-wide}Q${-long * 1.06} ${-wide * 0.55} ${-long * 0.98} ${-wide * 0.3}Q${-long * 1.1} 0 ${-long * 0.98} ${wide * 0.32}Q${-long * 1.04} ${wide * 0.6} ${-long * 0.86} ${wide}L3 2.6Z`);
    b.fill(p, color);
    b.inside(p, (c) => {
      if (look.extra === "alebrije") for (let i = 0; i < 5; i++) dot(c, -7 - i * 5, i % 2 ? 2.4 : -2.4, 1.7, i % 2 ? "#25b3a7" : "#6a3fc4");
      if (tip) { c.fillStyle = tip; c.fillRect(-long * 1.2, -20, long * 0.42, 40); }
      dash(c, "#0000002e", 0.8, [0, 0], [-long, -wide * 0.3]);
      dash(c, "#0000002e", 0.8, [0, 0], [-long, wide * 0.32]);
    });
  } else if (type === "train") {
    const sway = Math.sin(pose.time * 1.3) * 3;
    for (const [side, len] of [[1, 0.86], [-1, 1]] as const) {
      const l = long * len;
      b.line(curve([[0, 0], [-l * 0.25, side * 3], [-l * 0.62, side * 4 + sway * 0.4], [-l, side * 2 + sway]]), 3.6, side > 0 ? "#0c9a68" : color);
    }
    b.fill(path("M4 -4L-15 -3.4Q-18 0 -15 3.4L4 4Z"), "#f4f1e6");
  } else if (type === "racket") {
    for (const side of [1, -1]) {
      b.line(path(`M-6 ${side}L${-long + 5} ${side * 2.6}`), 1.3, color);
      b.fill(oval(-long + 1, side * 3.4, 5, 2.9, side * -0.16), side > 0 ? "#1c6f8a" : color);
    }
    b.fill(path(`M4 -3.6L${-long * 0.6} -2.8Q${-long * 0.66} 0 ${-long * 0.6} 2.8L4 3.6Z`), color);
  } else if (type === "bolt") {
    b.fill(poly([4, -4], [-long * 0.42, -6], [-long * 0.36, -1.5], [-long, -3], [-long * 0.46, 7], [-long * 0.5, 2.6], [2, 4]), color);
  } else if (type === "flame") {
    const wave = (i: number) => Math.sin(pose.time * 5 + i * 1.7) * 3.2;
    const tongue = (l: number, y: number, w: number, i: number) =>
      path(`M4 ${-w}C${-l * 0.4} ${y - w * 1.5} ${-l * 0.7} ${y - w + wave(i)} ${-l} ${y + wave(i + 1)}C${-l * 0.66} ${y + w + wave(i)} ${-l * 0.36} ${y + w * 1.5} 4 ${w}Z`);
    b.fill(tongue(long, -5, 4, 0), "#e23b2b");
    b.fill(tongue(long * 0.92, 6, 4, 1), "#f0652b");
    b.fill(tongue(long * 0.72, 0.6, 3.6, 2), "#ffd23f");
  } else {
    const wide = type === "square" ? 4.6 : 3.1 + long * 0.045;
    const p = path(`M3 -3.4L${-long + 2} ${-wide}Q${-long - 1.2} ${-wide * 0.4} ${-long} 0Q${-long - 1.2} ${wide * 0.4} ${-long + 2} ${wide}L3 3.4Z`);
    b.fill(p, color);
    b.inside(p, (c) => {
      if (tip) { c.fillStyle = tip; c.fillRect(-long - 3, -9, type === "square" ? 6 : 10, 18); }
      if (tip && look.kind === "trogon") { c.fillStyle = tip; c.fillRect(-long * 0.62, -9, 3, 18); }
      dash(c, "#0000002a", 0.8, [0, 0.4], [-long, 0.4]);
    });
  }
}

/** Ala plegada, con el hombro en (0, 0) y la punta a la izquierda. */
function foldedWing(b: Brush, long: number, look: Look): void {
  const l = 21 * long;
  const p = path(`M4 -3C1 -7 -7 -6.6 ${-l * 0.55} -3.4C${-l * 0.8} -1.6 ${-l} 1 ${-l - 1.5} 3.2C${-l * 0.72} 4.6 ${-l * 0.5} 6.6 -5 6.4C2 6.2 6 1 4 -3Z`);
  b.fill(p, look.wing);
  b.inside(p, (c) => {
    if (look.extra === "glass") return glass(c, [look.bars!, "#4bb79a", "#e2493f"]);
    if (look.extra === "alebrije") {
      for (let i = 0; i < 4; i++) dash(c, look.bars!, 1.5, [-2 - i * 5, -5], [-4.6 - i * 5, 1], [-2 - i * 5, 6]);
      return;
    }
    if (look.extra === "scales") {
      for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(-1 - (i % 4) * 5 - (i > 3 && i < 8 ? 2.5 : 0), -3 + Math.floor(i / 4) * 3.4, 2.6, 0.2, 2.6); c.strokeStyle = "#5f4a40"; c.lineWidth = 0.8; c.stroke(); }
      return;
    }
    if (look.bars) {
      dash(c, look.bars, 2, [-4.5, -6], [-7.5, 5.6]);
      if (l > 20) dash(c, look.bars, 1.6, [-9.5, -5], [-11.6, 5]);
    }
    if (look.tips) { c.fillStyle = look.tips; c.beginPath(); c.moveTo(-l * 0.66, -9); c.lineTo(-l * 0.72, 9); c.lineTo(-l - 5, 9); c.lineTo(-l - 5, -9); c.fill(); }
    dash(c, "#00000026", 0.8, [-l * 0.42, 1.6], [-l * 0.94, 2.8]);
    dash(c, "#00000026", 0.8, [-l * 0.3, 4], [-l * 0.74, 4.2]);
  });
}

/** Ala abierta, con el hombro en (0, 0) y las plumas hacia arriba. */
function openWing(b: Brush, long: number, look: Look, far: boolean): void {
  const s = 1.12 * long;
  const q = (x: number, y: number) => `${x * s} ${y * s}`;
  const p = path(
    `M${q(6, 2)}C${q(10, -8)} ${q(7, -21)} ${q(-1, -31)}C${q(-3, -28)} ${q(-5, -26)} ${q(-6, -26.5)}C${q(-7, -23)} ${q(-9, -21)} ${q(-10.5, -21.5)}` +
    `C${q(-11, -18)} ${q(-12.5, -15.5)} ${q(-14, -16)}C${q(-14, -12)} ${q(-15, -10)} ${q(-16.4, -10)}C${q(-14, -3)} ${q(-7, 3)} ${q(6, 2)}Z`);
  b.fill(p, look.wing);
  b.inside(p, (c) => {
    if (far) { c.fillStyle = "#00000030"; c.fillRect(-60, -60, 120, 120); }
    if (look.extra === "glass") return glass(c, [look.bars!, "#4bb79a", "#e2493f"]);
    if (look.bars) dash(c, look.bars, 2.6 * s, [7 * s, -9 * s], [-3 * s, -12 * s], [-12 * s, -4 * s]);
    if (look.tips) dash(c, look.tips, 7 * s, [2 * s, -31 * s], [-9 * s, -25 * s], [-17 * s, -13 * s]);
    for (const [x, y] of [[-3.6, -26], [-8.2, -21], [-12, -15.6]] as const) dash(c, "#0000002c", 0.9, [x * s, y * s], [x * 0.3 * s + 1, y * 0.42 * s]);
  });
}

function glass(c: Pen, colors: string[]): void {
  for (let i = -7; i < 7; i++) {
    c.fillStyle = colors[((i % colors.length) + colors.length) % colors.length]!;
    c.beginPath();
    c.moveTo(i * 5, -40); c.lineTo(i * 5 + 5, -40); c.lineTo(i * 5 - 9, 14); c.lineTo(i * 5 - 14, 14);
    c.fill();
    dash(c, "#33313a", 1.1, [i * 5, -40], [i * 5 - 14, 14]);
  }
  dash(c, "#33313a", 1.1, [-40, -2], [40, 1]);
  dash(c, "#33313a", 1.1, [-40, -14], [40, -11]);
}

/** Pico en (0, 0), apuntando a la derecha. `open` de 0 a 1. */
function beak(b: Brush, [type, l]: [BeakType, number], look: Look, open: number): void {
  const { beak: color, beak2 = color } = look;
  const half = open * 0.32;
  const jaws = (upper: string, lower: string, lowerColor = color) => {
    b.at(-1, 0.4, half, 1, 1, () => b.fill(path(lower), lowerColor));
    b.at(-1, 0, -half, 1, 1, () => b.fill(path(upper), color));
  };
  if (type === "cone") jaws(`M0 -${l * 0.46}Q${l * 0.7} -${l * 0.36} ${l + 1} ${l * 0.12}L0 ${l * 0.14}Z`, `M0 0L${l * 0.86} ${l * 0.1}Q${l * 0.4} ${l * 0.46} 0 ${l * 0.42}Z`);
  else if (type === "thin") jaws(`M0 -1.7Q${l * 0.6} -1.6 ${l + 1} 0.7L0 0.7Z`, `M0 0L${l * 0.9} 0.6Q${l * 0.5} 1.9 0 1.7Z`);
  else if (type === "tiny") jaws(`M0 -1.6Q${l * 0.7} -1.8 ${l + 1} 0.8L0 0.6Z`, `M0 0L${l * 0.8} 0.6Q${l * 0.4} 1.6 0 1.5Z`);
  else if (type === "needle") jaws(`M0 -1.1L${l + 1} 0.6L0 0.6Z`, `M0 0L${l} 0.5L0 1.3Z`, beak2);
  else if (type === "stout") jaws(`M0 -2.6Q${l * 0.6} -2.4 ${l + 1} 1L0 0.8Z`, `M0 0L${l * 0.9} 0.9Q${l * 0.5} 2.5 0 2.3Z`);
  else if (type === "chisel") jaws(`M0 -2.2L${l + 1} -0.2L${l + 1} 0.7L0 0.8Z`, `M0 0L${l} 0.6L0 2.1Z`);
  else if (type === "dagger") {
    jaws(`M0 -3.4Q${l * 0.5} -2.2 ${l + 1} 0.8L0 0.8Z`, `M0 0L${l * 0.94} 0.8Q${l * 0.5} 2.8 0 2.9Z`, color);
    if (look.beak2) b.at(-1, 0, -half, 1, 1, () => b.fill(path(`M${l * 0.55} -1.6Q${l * 0.8} -0.8 ${l + 1} 0.8L${l * 0.55} 0.8Z`), beak2));
  } else if (type === "curve") jaws(`M0 -1.9Q${l * 0.7} -2.6 ${l + 1} 2.6Q${l * 0.55} 0.2 0 0.8Z`, `M0 0Q${l * 0.55} -0.2 ${l * 0.92} 2.6Q${l * 0.45} 2.4 0 1.9Z`);
  else if (type === "hook") {
    b.at(-1.6, 2.4, half * 1.3, 1, 1, () => b.fill(path(`M0 -1Q${l * 0.62} 0 ${l * 0.5} 2.6Q1.6 4.6 -1 2.6Z`), look.beak2 ?? color));
    b.at(-1.6, 0, -half * 0.5, 1, 1, () => b.fill(path(`M0 -4.6Q${l * 0.95} -5 ${l} 1.6Q${l * 0.98} 4.6 ${l * 0.72} 5.6Q${l * 0.68} 2 ${l * 0.4} 1.9L-1 1.8Z`), color));
  } else if (type === "raptor") {
    b.at(-1.4, 1.4, half, 1, 1, () => b.fill(path(`M0 0L${l * 0.62} 0.6Q3 3 0 2.4Z`), "#5a6b78"));
    b.at(-1.4, 0, -half * 0.4, 1, 1, () => b.fill(path(`M0 -3.4Q${l * 0.86} -3.8 ${l} 1Q${l} 3.4 ${l * 0.82} 4.4Q${l * 0.76} 1.8 ${l * 0.5} 1.6L0 1.6Z`), color));
  } else if (type === "gull") {
    jaws(`M0 -2.4L${l * 0.74} -2.3Q${l + 1.6} -1.4 ${l + 0.6} 1.8L${l * 0.8} 0.6L0 0.7Z`, `M0 0L${l * 0.82} 0.6Q${l * 0.6} 2.6 0 2.2Z`);
    if (look.beak2) b.at(-1, 0, -half, 1, 1, () => b.fill(path(`M${l * 0.72} -2.3Q${l + 1.6} -1.4 ${l + 0.6} 1.8L${l * 0.72} 0.7Z`), beak2));
  } else if (type === "flat") jaws(`M0 -2.6Q${l * 0.5} -1.2 ${l} -1.8Q${l + 2.6} -0.6 ${l + 0.6} 1L0 1.4Z`, `M0 0.6L${l * 0.92} 0.6Q${l * 0.6} 3.4 0 2.8Z`);
  else {
    // Tucán: canoa de colores.
    const upper = path(`M-1 -5.2Q${l * 0.62} -7.4 ${l} 0.2Q${l + 0.6} 3 ${l - 1.4} 3.6Q${l * 0.8} 0.8 -1 0.9Z`);
    b.at(-1.4, 0.6, half * 0.7, 1, 1, () => b.fill(path(`M-1 0Q${l * 0.7} 0 ${l * 0.88} 2.4Q${l * 0.4} 4.4 -1 3.6Z`), color));
    b.at(-1.4, 0, -half * 0.45, 1, 1, () => {
      b.fill(upper, color);
      b.inside(upper, (c) => {
        dot(c, l + 1, 3, l * 0.24, beak2);
        dash(c, "#f4a02c", 1.7, [1, -3.4], [l * 0.62, -2.6]);
      });
    });
  }
}

function crest(b: Brush, look: Look, r: number, pose: Pose): void {
  if (!look.crest) return;
  const [type, color] = look.crest;
  const lift = pose.show * 0.35 + pose.sing * 0.2;
  if (type === "peak") b.at(-r * 0.1, -r * 0.5, -lift, 1, 1, () => b.fill(path(`M${r * 0.72} ${-r * 0.3}Q${r * 0.1} ${-r * 1.2} ${-r * 0.95} ${-r * 1.25}Q${-r * 0.75} ${-r * 0.3} ${-r * 0.8} ${r * 0.4}Z`), color));
  else if (type === "swept") b.at(-r * 0.1, -r * 0.4, lift * 0.8, 1, 1, () => b.fill(path(`M${r * 0.75} ${-r * 0.35}Q0 ${-r * 1.1} ${-r * 1.75} ${-r * 0.85}Q${-r * 1.05} ${-r * 0.1} ${-r * 0.7} ${r * 0.5}Z`), color));
  else if (type === "topknot") {
    b.line(path(`M${r * 0.2} ${-r * 0.85}Q${r * 0.3} ${-r * 1.7} ${r * 0.95} ${-r * 1.75}`), 1.2, color);
    b.fill(path(`M${r * 0.7} ${-r * 1.95}Q${r * 1.75} ${-r * 1.9} ${r * 1.35} ${-r * 1.05}Q${r * 0.85} ${-r * 1.15} ${r * 0.7} ${-r * 1.95}Z`), color);
  } else if (type === "spikes") {
    for (const [i, a] of [-0.75, -0.35, 0.1].entries()) b.at(-r * 0.2, -r * 0.55, a - lift * 0.7, 1, 1, () => b.fill(poly([-1.9, 1], [-0.6 - i * 0.3, -r * (1.28 - i * 0.12)], [2, 0.6]), color));
  } else if (type === "horns") {
    for (const side of [-0.55, 0.35]) b.at(side * r, -r * 0.7, side * 0.7, 1, 1, () => b.fill(path(`M-2 1Q-2.6 -5 1.4 -8.4Q2.6 -4 2 1Z`), color));
  } else if (type === "flame") {
    for (const [i, a] of [-0.95, -0.35, 0.2].entries()) {
      const l = r * (1.35 - Math.abs(i - 1) * 0.25) + Math.sin(pose.time * 7 + i * 2) * 1.1;
      b.at(-r * 0.1, -r * 0.55, a - lift * 0.5, 1, 1, () => b.fill(path(`M-2.6 1Q-3 ${-l * 0.6} 0.4 ${-l}Q3.4 ${-l * 0.5} 2.6 1Z`), i === 1 ? color : "#f7842d"));
    }
  }
}

function eye(b: Brush, x: number, y: number, r: number, look: Look, pose: Pose): void {
  b.detail((c) => {
    if (look.ring) dot(c, x, y, r + 1.5, look.ring);
    if (pose.eye < 0.35) {
      c.strokeStyle = isDark(look.mask ?? look.head ?? look.body) && !look.ring ? "#ffffffcc" : INK;
      c.lineWidth = 1.2;
      c.lineCap = "round";
      c.beginPath();
      c.arc(x, y - 0.8, r * 0.9, 0.35, Math.PI - 0.35);
      c.stroke();
      return;
    }
    // Sobre cabeza oscura, un aro claro para que se vea hacia dónde mira.
    if (look.eye) dot(c, x, y, r + 0.55, look.eye);
    else if (isDark(look.mask ?? look.head ?? look.body)) dot(c, x, y, r + 0.55, "#fdf6e6");
    const px = x + pose.lookX * 0.55;
    const py = y + pose.lookY * 0.45;
    dot(c, px, py, look.eye ? r * 0.68 : r * 0.88, "#14121a");
    dot(c, px + 0.55, py - 0.6, r * 0.3, "#ffffff");
  });
}

const isDark = (color: string): boolean => {
  const n = parseInt(color.slice(1, 7), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 92;
};

function legs(b: Brush, look: Look, pose: Pose, height: number): void {
  if (pose.fly) return;
  const color = look.leg ?? "#5a4a48";
  for (const x of [-2.4, 2.6]) {
    b.line(path(`M${x - 0.6} ${-height - 2}L${x} -0.6`), 1.5, color);
    b.line(path(`M${x - 1.4} -0.5L${x + 2} -0.4`), look.kind === "booby" ? 3.2 : 1.7, color);
  }
}

// --- Aves de perfil ---
function profile(b: Brush, look: Look, pose: Pose, body: Build): void {
  const [bx, by, br] = body.breast;
  const [rx, ry, rr] = body.rump;
  const stretch = pose.show * 1.6 + pose.sing * 1.2;
  const hr = body.head[2];
  const hx = body.head[0] + pose.lookX * 1.1 + pose.peck * 5;
  const hy = body.head[1] - stretch * 0.7 + pose.peck * 9;
  const tailType = look.tailType ?? body.tail;

  const trunk = new Path2D();
  hull(trunk, bx, by, br, rx, ry, rr);
  const neck = new Path2D();
  hull(neck, bx, by, br * 0.92, hx, hy, hr * 0.96);
  const shape = new Path2D(trunk);
  shape.addPath(neck);

  // Ala lejana, solo si están abiertas.
  const spread = pose.fly ? pose.flap : pose.show;
  const open = pose.fly || pose.show > 0.02;
  const wing = (far: boolean) => {
    const sy = pose.fly ? pose.flap * 0.95 : 0.25 + 0.75 * spread;
    const flat = Math.abs(sy) < 0.12 ? 0.12 * (sy < 0 ? -1 : 1) : sy;
    b.at(bx - 5 + (far ? 5 : 0), by - br * 0.35 - (far ? 1.6 : 0), pose.fly ? -0.2 : far ? 0.2 : -0.42, far ? 0.92 : 1, flat, () => openWing(b, body.wing, look, far));
  };
  if (open) wing(true);

  legs(b, look, pose, body.leg);
  const swing = tailType[0] === "racket" ? Math.sin(pose.time * 2.6) * 0.3 : 0;
  b.at(rx, ry, body.drop * (pose.fly ? 0.2 : 1) + pose.tail * 0.22 + swing, 1, 1, () => tail(b, tailType, look, pose));
  b.fill(shape, look.body);

  b.inside(trunk, (c) => {
    if (look.rump) dot(c, rx - 1, ry, rr * 1.5, look.rump);
    if (look.belly) { c.fillStyle = look.belly; c.beginPath(); c.ellipse(bx + 1.5, by + br * 0.62, br * 1.22, br * 0.86, 0.28, 0, TAU); c.fill(); }
    if (look.breast) { c.fillStyle = look.breast; c.beginPath(); c.ellipse(bx + br * 0.6, by - br * 0.1, br * 0.78, br * 0.78, 0, 0, TAU); c.fill(); }
    if (look.streaks) for (let i = 0; i < 9; i++) dash(c, look.streaks, 1, [bx - 6 + (i % 3) * 5 + (i > 5 ? 1.5 : 0), by + 1 + Math.floor(i / 3) * 3.4], [bx - 6.4 + (i % 3) * 5 + (i > 5 ? 1.5 : 0), by + 3 + Math.floor(i / 3) * 3.4]);
    if (look.spots) for (let i = 0; i < 11; i++) dot(c, bx - 4 + (i % 4) * 3.8 + (Math.floor(i / 4) % 2) * 1.8, by - 2 + Math.floor(i / 4) * 3.8, 0.95, look.spots);
    if (look.extra === "glass") glass(c, [look.breast!, look.belly!, look.body]);
    if (look.extra === "alebrije") for (let i = 0; i < 7; i++) dot(c, bx - 5 + (i % 3) * 5.4 + (i > 2 ? 2 : 0), by + 1 + Math.floor(i / 3) * 4.6, 1.5, i % 2 ? "#6a3fc4" : "#e8347e");
    if (look.extra === "scales") for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(bx - 3 + (i % 4) * 4, by + 1 + Math.floor(i / 4) * 4, 2.2, 0.2, 2.6); c.strokeStyle = "#a08a7a"; c.lineWidth = 0.7; c.stroke(); }
  });

  // El ala abierta pasa por detrás de la cabeza: la cara siempre se ve.
  if (open) wing(false);
  // Cabeza: el cuello del mismo tono hasta media altura.
  const skull = new Path2D();
  hull(skull, hx, hy, hr, (hx * 2 + bx) / 3, (hy * 2 + by) / 3, hr * 0.8);
  b.fill(skull, look.head ?? look.body);
  b.inside(skull, (c) => {
    if (look.throat) { c.fillStyle = look.throat; c.beginPath(); c.ellipse(hx + hr * 0.45, hy + hr * 0.95, hr * 0.92, hr * 0.8, 0.2, 0, TAU); c.fill(); }
    if (look.cheek) dot(c, hx + (look.kind === "raptor" ? hr * 0.55 : -hr * 0.05), hy + hr * 0.34, hr * 0.56, look.cheek);
    if (look.mask) { c.fillStyle = look.mask; c.beginPath(); c.ellipse(hx + hr * 0.4, hy - hr * 0.05, hr * 1.02, hr * 0.42, 0.12, 0, TAU); c.fill(); }
    if (look.cap) { c.fillStyle = look.cap; c.beginPath(); c.ellipse(hx - hr * 0.08, hy - hr * 0.82, hr * 1.06, hr * 0.6, 0.06, 0, TAU); c.fill(); }
    if (look.brow) dash(c, look.brow, 1.5, [hx - hr * 0.7, hy - hr * 0.26], [hx + hr * 0.2, hy - hr * 0.56], [hx + hr * 0.9, hy - hr * 0.3]);
    if (look.extra === "alebrije") for (let i = 0; i < 4; i++) dot(c, hx - hr * 0.6 + i * 2.2, hy + hr * 0.62 - (i % 2) * 2, 1.2, "#f7e03c");
  });

  const nod = pose.peck * 0.9 - pose.sing * 0.34 - pose.lookY * -0.1;
  b.at(hx + Math.cos(nod) * hr * 0.86, hy + hr * 0.1 + Math.sin(nod) * hr * 0.86, nod, 1, 1, () => beak(b, look.beakType ?? body.beak, look, pose.sing));
  b.at(hx, hy, 0, 1, 1, () => crest(b, look, hr, pose));
  eye(b, hx + hr * 0.26, hy - hr * 0.12, look.kind === "hummer" ? 1.7 : 1.95, look, pose);

  if (!open) b.at(bx - 1, by - br * 0.14, body.wingTurn, 1, 1, () => foldedWing(b, body.wing, look));

  if (look.extra === "key") {
    b.at(rx + 3, ry - 8, 0, 1, 1, () => {
      b.line(path("M0 5L-3 -3"), 2, "#9aa0a8");
      b.at(-3.6, -5, 0, Math.cos(pose.time * 3), 1, () => {
        b.fill(oval(-3.4, 0, 3.4, 2.8), "#c9cdd3");
        b.fill(oval(3.4, 0, 3.4, 2.8), "#c9cdd3");
        b.detail((c) => { dot(c, -3.6, 0, 1.2, "#7c8088"); dot(c, 3.6, 0, 1.2, "#7c8088"); });
      });
    });
    b.detail((c) => { for (const [x, y] of [[bx + 5, by + 3], [bx + 6, by - 3], [bx + 1, by + 7]] as const) dot(c, x, y, 0.9, "#fff3c4"); });
  }
}

// --- Búhos: de frente ---
function owl(b: Brush, look: Look, pose: Pose): void {
  const hx = pose.lookX * 1.8;
  const hy = -29.5 + pose.peck * 7 - pose.show;
  const wing = (side: number) => {
    const sy = pose.fly ? pose.flap : 0.3 + 0.7 * pose.show;
    b.at(side * 7, -20, side * (pose.fly ? 0.35 : 0.5), -side, Math.abs(sy) < 0.12 ? 0.12 : sy, () => openWing(b, 1.02, look, false));
  };
  const open = pose.fly || pose.show > 0.02;
  if (open) { wing(-1); wing(1); }
  b.fill(path("M-5 -7L-4 6Q0 8.4 4 6L5 -7Z"), look.tail);
  legs(b, look, pose, 4);
  const trunk = new Path2D();
  hull(trunk, 0, -15.5, 10.8, 0, -7.5, 7.6);
  b.fill(trunk, look.body);
  b.inside(trunk, (c) => {
    c.fillStyle = look.belly ?? look.body;
    c.beginPath(); c.ellipse(0, -9, 7.4, 10, 0, 0, TAU); c.fill();
    if (look.streaks) for (let i = 0; i < 8; i++) dash(c, look.streaks, 1.1, [-4.6 + (i % 4) * 3, -14 + Math.floor(i / 4) * 6 + (i % 2) * 2], [-4.6 + (i % 4) * 3, -11.4 + Math.floor(i / 4) * 6 + (i % 2) * 2]);
  });
  if (!open) for (const side of [-1, 1]) b.fill(path(`M${side * 6} -21C${side * 14} -20 ${side * 14.4} -8 ${side * 8} -2.4C${side * 7} -8 ${side * 7.4} -14 ${side * 6} -21Z`), look.wing);

  if (look.crest?.[0] === "tufts") for (const side of [-1, 1]) b.fill(path(`M${hx + side * 3} ${hy - 7}L${hx + side * (9.6 + pose.show * 1.5)} ${hy - 14.6 - pose.show * 1.5}Q${hx + side * 11.4} ${hy - 7} ${hx + side * 10} ${hy - 1}Z`), look.crest[1]);
  const skull = new Path2D();
  hull(skull, hx - 2.6, hy, 8.6, hx + 2.6, hy, 8.6);
  b.fill(skull, look.head ?? look.body);
  b.inside(skull, (c) => {
    if (look.throat) { c.fillStyle = look.throat; c.beginPath(); c.ellipse(hx, hy + 8.4, 6, 3.4, 0, 0, TAU); c.fill(); }
    for (const side of [-1, 1]) dot(c, hx + side * 4.6, hy + 0.6, 5.5, look.cheek ?? look.body);
    if (look.brow) for (const side of [-1, 1]) dash(c, look.brow, 2, [hx + side * 0.6, hy + 1], [hx + side * 3.4, hy - 5], [hx + side * 10, hy - 6]);
  });
  b.detail((c) => {
    for (const side of [-1, 1]) {
      const x = hx + side * 4.4;
      if (pose.eye < 0.35) {
        c.strokeStyle = isDark(look.cheek ?? look.body) ? "#ffffffcc" : INK;
        c.lineWidth = 1.4; c.lineCap = "round";
        c.beginPath(); c.arc(x, hy - 1, 2.8, 0.3, Math.PI - 0.3); c.stroke();
        continue;
      }
      dot(c, x, hy + 0.3, 3.7, look.eye ?? "#ffd23d");
      dot(c, x + pose.lookX * 0.9, hy + 0.3 + pose.lookY * 0.8, 2.1, "#14121a");
      dot(c, x + pose.lookX * 0.9 + 0.8, hy - 0.6 + pose.lookY * 0.8, 0.75, "#ffffff");
    }
  });
  b.fill(path(`M${hx - 1.8} ${hy + 2.4}Q${hx} ${hy + 1.2} ${hx + 1.8} ${hy + 2.4}Q${hx + 1.2} ${hy + 5.4 + pose.sing * 2} ${hx} ${hy + 6.6 + pose.sing * 2.4}Q${hx - 1.2} ${hy + 5.4 + pose.sing * 2} ${hx - 1.8} ${hy + 2.4}Z`), look.beak);
}

// --- Zancudas ---
function wader(b: Brush, look: Look, pose: Pose, pelican: boolean): void {
  const lift = pelican ? 0 : -15;
  const wing = (far: boolean) => {
    const sy = pose.fly ? pose.flap : 0.25 + 0.75 * pose.show;
    b.at(-1 + (far ? 4 : 0), -17 + lift, far ? 0.35 : -0.25, 1, Math.abs(sy) < 0.12 ? 0.12 : sy, () => openWing(b, pelican ? 1.35 : 1.1, look, far));
  };
  const open = pose.fly || pose.show > 0.02;
  if (open) wing(true);
  const color = look.leg!;
  if (pose.fly) b.line(path(pelican ? "M-8 -10L-16 -7" : "M-8 -26L-30 -22"), 1.8, color);
  else if (pelican) legs(b, look, pose, 5);
  else {
    b.line(path("M0 -24L0.6 -12L0 -0.6"), 1.9, color);
    b.line(path("M-3 -0.4L3.4 -0.4"), 1.9, color);
    b.line(path("M-3 -24L5 -17L-3 -13.4"), 1.8, color);
  }
  const trunk = new Path2D();
  hull(trunk, 3, -15 + lift, 9, -10, -13 + lift, 5);
  b.at(-13, -13 + lift, -0.3, 1, 1, () => tail(b, ["plain", 8], look, pose));
  b.fill(trunk, look.body);
  const dip = pose.peck * 12;
  const hx = (pelican ? 11 : 13) + pose.lookX * 1.5;
  const hy = (pelican ? -35 : -57) + dip - pose.show * 2;
  b.line(curve([[8, -18 + lift], [18, -23 + lift], [pelican ? 3 : 2, (hy + lift - 18) / 2 + 2], [hx - 1, hy]]), pelican ? 6.4 : 5, look.nape ?? look.body);
  if (pelican) {
    b.at(hx + 4, hy + 1, 0.66 - pose.sing * 0.5, 1, 1, () => {
      b.fill(path(`M-1 1Q9 ${9 + pose.sing * 5} 23 2.4L-1 0Z`), look.beak2!);
      b.fill(path("M-2 -2.4L23 0.4Q25.4 1.4 23.6 3.4L-2 1.6Z"), look.beak);
    });
    b.fill(oval(hx, hy, 6, 5.6), look.head!);
  } else {
    b.at(hx + 3.4, hy + 0.6, 0.5 - pose.sing * 0.3, 1, 1, () => {
      const bill = path("M-1 -3Q6 -4 10 1.6Q11.4 5.6 8.4 7.4Q7.4 3.6 -1 2.6Z");
      b.fill(bill, look.beak);
      b.inside(bill, (c) => { c.fillStyle = look.beak2!; c.fillRect(6.8, -5, 9, 16); });
    });
    b.fill(oval(hx, hy, 5.2, 4.8), look.body);
  }
  eye(b, hx + 1.2, hy - 0.8, 1.6, look, pose);
  if (open) wing(false);
  else b.at(2, -17 + lift, pelican ? -0.12 : -0.08, 1, 1, () => foldedWing(b, pelican ? 1.12 : 0.98, look));
}

// --- Las que nadie cree ---
function origami(b: Brush, look: Look, pose: Pose): void {
  const flap = pose.fly ? pose.flap : pose.show > 0.02 ? 0.35 + 0.65 * pose.show : 0.42 + Math.sin(pose.time * 1.8) * 0.05;
  b.line(path("M0 -9L0 -0.5"), 1.4, look.leg!);
  b.fill(poly([1, -14], [-7, -18], [-6 + 3, -18 - 26 * flap], [6, -15]), look.belly!);
  b.fill(poly([-4, -12], [-26, -28 - pose.tail * 2], [-8, -17]), look.tail);
  b.fill(poly([-9, -17], [0, -8], [9, -17], [0, -20]), look.body);
  b.fill(poly([4, -12], [15 + pose.peck * 4, -35 + pose.peck * 12], [9, -18]), look.body);
  const [hx, hy] = [15 + pose.peck * 4, -35 + pose.peck * 12];
  b.fill(poly([hx - 1.4, hy - 1], [hx + 10, hy + 6 - pose.sing * 5], [hx - 1.6, hy + 6]), look.wing);
  b.fill(poly([-8, -16], [6, -15], [-12, -16 - 31 * flap]), look.wing);
  b.detail((c) => {
    dash(c, "#ffffff66", 0.8, [0, -8], [0, -20]);
    dash(c, "#ffffff55", 0.8, [-1, -15.6], [-12, -16 - 30 * flap]);
    dot(c, hx + 2, hy + 2.6, pose.eye < 0.35 ? 0.5 : 1.2, "#fff7e8");
  });
}

function cloud(b: Brush, look: Look, pose: Pose): void {
  const puff = Math.sin(pose.time * 1.6) * 0.6;
  legs(b, look, pose, 5);
  const wing = (side: number) => {
    const sy = pose.fly ? pose.flap : 0.4 + 0.6 * pose.show;
    b.at(side * 10, -17, side * 0.8, 1, 1, () => b.fill(oval(side * 5, -3 * sy, 6.6, 4.6, -side * sy * 0.8), look.wing));
  };
  wing(-1);
  const p = new Path2D();
  for (const [x, y, r] of [[-9, -12, 7], [0, -11, 8], [9, -12, 6.6], [-6, -20, 8 + puff], [4, -23, 9 + puff], [10, -18, 6]] as Circle[]) {
    p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU);
  }
  b.fill(p, look.body);
  b.inside(p, (c) => { c.fillStyle = look.belly!; c.beginPath(); c.ellipse(0, -2, 20, 8, 0, 0, TAU); c.fill(); });
  wing(1);
  b.detail((c) => {
    for (const x of [1, 9]) pose.eye < 0.35 ? dash(c, INK, 1.2, [x - 1.6, -20], [x + 1.6, -20]) : dot(c, x + pose.lookX, -20 + pose.lookY, 1.7, INK);
    dot(c, -2, -16.6, 1.7, "#f3a9b8"); dot(c, 12, -16.6, 1.7, "#f3a9b8");
    for (let i = 0; i < 3; i++) { const t = (pose.time * 0.9 + i / 3) % 1; c.globalAlpha = 1 - t; c.fillStyle = "#5aa2e0"; c.beginPath(); c.ellipse(-8 + i * 7, -2 + t * 12, 1, 2.1, 0, 0, TAU); c.fill(); }
  });
  b.fill(poly([3.4, -18.4], [7.4, -18.4], [5.6, -14.6 + pose.sing * 2]), look.beak);
}

function moon(b: Brush, look: Look, pose: Pose): void {
  legs(b, look, pose, 4);
  const wing = (far: boolean) => {
    const sy = pose.fly ? pose.flap : 0.25 + 0.75 * pose.show;
    b.at(-3 + (far ? 4 : 0), -19, far ? 0.4 : -0.3, 1, Math.abs(sy) < 0.12 ? 0.12 : sy, () => openWing(b, 0.86, look, far));
  };
  const open = pose.fly || pose.show > 0.02;
  if (open) wing(true);
  // Creciente: el cuerpo es la luna y la punta de arriba, el copete.
  const p = path("M10 -36C-6 -39 -17 -28 -15.4 -16C-14 -6 -4 -1.6 6 -4.4C13 -6.4 17 -12 17 -18C12 -11.6 3.4 -12.4 0.6 -19C-1.8 -25 2.4 -33 10 -36Z");
  b.fill(p, look.body);
  b.inside(p, (c) => { for (const [x, y, r] of [[-9, -14, 2.4], [-3, -7.6, 1.7], [-9.4, -24, 1.5], [6, -7.4, 1.4]] as Circle[]) dot(c, x, y, r, look.belly!); });
  b.fill(poly([-0.2, -23.4], [7.6, -20.6 - pose.sing * 2], [0.8, -18.4]), look.beak);
  eye(b, -3.6, -25, 1.9, { ...look, mask: undefined }, pose);
  if (open) wing(false);
  else b.at(-4, -14, -0.4, 1, 1, () => foldedWing(b, 0.6, look));
  b.detail((c) => { for (let i = 0; i < 3; i++) { c.globalAlpha = 0.45 + 0.55 * Math.sin(pose.time * 2.4 + i * 2.1); star(c, [15, 20, 9][i]!, [-32, -24, -26][i]!, 2.1, "#fdf0b8"); } });
}

export function star(c: Pen, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}

function ghost(b: Brush, look: Look, pose: Pose): void {
  const w = (i: number) => Math.sin(pose.time * 2.6 + i * 1.5) * 1.6;
  const lift = -3 + Math.sin(pose.time * 1.5) * 1.8;
  b.at(0, lift, 0, 1, 1, () => {
    const p = path(`M-11 -20C-11 -34 11 -34 11 -20L11.6 ${-3 + w(0)}Q8.6 ${-7 + w(1)} 5.6 ${-1.6 + w(1)}Q2.8 ${-6 + w(2)} 0 ${-1 + w(2)}Q-3 ${-6 + w(3)} -5.8 ${-1.6 + w(3)}Q-8.8 ${-7 + w(4)} -11.8 ${-3 + w(4)}Z`);
    for (const side of [-1, 1]) {
      const up = pose.fly ? pose.flap * 6 : pose.show * 8;
      b.fill(path(`M${side * 9} -19Q${side * 17} ${-21 - up} ${side * 19.4} ${-13 - up}Q${side * 14} ${-12 - up * 0.4} ${side * 9} -11Z`), look.wing);
    }
    b.fill(p, look.body);
    b.inside(p, (c) => { c.fillStyle = look.belly!; c.globalAlpha = 0.6; c.fillRect(-14, -9, 28, 12); });
    b.fill(poly([1 + pose.lookX, -20.6], [9 + pose.lookX, -18.4 - pose.sing * 2], [1.6 + pose.lookX, -16]), look.beak);
    b.detail((c) => {
      for (const x of [-3.4, 4]) {
        c.fillStyle = "#3b3f6b";
        c.beginPath(); c.ellipse(x + pose.lookX, -23, 1.7, pose.eye < 0.35 ? 0.5 : 2.5, 0, 0, TAU); c.fill();
      }
    });
  });
}

function clock(b: Brush, look: Look, pose: Pose): void {
  const swing = Math.sin(pose.time * 3.2) * 0.5;
  const out = Math.max(pose.sing, pose.show);
  if (pose.fly) for (const side of [-1, 1]) b.at(side * 12, -20, side * 0.5, -side, Math.abs(pose.flap) < 0.12 ? 0.12 : pose.flap, () => openWing(b, 0.72, { ...look, wing: "#4aa3d8" }, false));
  b.at(0, -5, swing, 1, 1, () => {
    b.line(path("M0 0L0 13"), 1.2, look.tail);
    b.fill(oval(0, 14.6, 2.9), look.tail);
  });
  b.fill(box(-11, -26, 22, 24, 2), look.body);
  b.fill(poly([-16, -24], [0, -40], [16, -24], [12.4, -21.6], [0, -33.6], [-12.4, -21.6]), look.wing);
  b.fill(oval(0, -12, 6.6), look.belly!);
  b.detail((c) => {
    const now = new Date();
    const m = (now.getMinutes() / 60) * TAU;
    const h = ((now.getHours() % 12) / 12) * TAU + m / 12;
    for (let i = 0; i < 12; i++) dot(c, Math.sin((i / 12) * TAU) * 5.2, -12 - Math.cos((i / 12) * TAU) * 5.2, 0.45, "#7a5a44");
    dash(c, INK, 1, [0, -12], [Math.sin(m) * 4.4, -12 - Math.cos(m) * 4.4]);
    dash(c, INK, 1.4, [0, -12], [Math.sin(h) * 2.9, -12 - Math.cos(h) * 2.9]);
    c.fillStyle = "#3a1f12";
    c.beginPath(); c.arc(0, -23, 4.6, Math.PI, 0); c.lineTo(4.6, -20.4); c.lineTo(-4.6, -20.4); c.fill();
  });
  // El pájaro vive en la ventanita y sale a cantar.
  b.at(out * 6, -23, 0, 1, 1, () => {
    if (out > 0.05) b.line(path(`M${-out * 6} 1.6L0 1.6`), 1.4, "#c9cdd3");
    b.fill(oval(0, 0, 3.6), look.head!);
    b.fill(poly([2.8, -1.4], [7.4, 0.2 - out], [2.8, 1.8]), look.beak);
    b.detail((c) => { dot(c, 1.2, -1, 1, "#fff"); dot(c, 1.4, -1, 0.6, INK); });
  });
}

function serpent(b: Brush, look: Look, pose: Pose): void {
  const t = pose.time * 1.6;
  const y = (x: number) => (pose.fly ? -14 : -5) + Math.sin(x * 0.2 + t) * (pose.fly ? 6 : 7);
  const points: Point[] = [];
  for (let x = -34; x <= 12; x += 2) points.push([x, y(x)]);
  // Penacho del cuello, detrás.
  const [nx, ny] = [14, -22 - pose.show * 3 + pose.peck * 8];
  points.push([13, (y(12) + ny) / 2], [nx, ny]);
  const spread = 0.8 + 0.35 * pose.show;
  for (let i = 0; i < 7; i++) {
    const a = -2.7 + i * 0.44 * spread;
    b.at(nx - 1, ny + 1, a, 1, 1, () => b.fill(path("M0 -2.6Q12 -5 17 0Q12 5 0 2.6Z"), ["#dd3a4a", "#f3cf45", "#2bc79a"][i % 3]!));
  }
  const body = new Path2D();
  points.forEach(([px, py], i) => (i ? body.lineTo(px, py) : body.moveTo(px, py)));
  b.line(body, 8.4, look.body);
  for (const [dx, a] of [[0, 2.5], [0, 3.1], [0, 3.7]] as const) b.at(-34 + dx, y(-34), a, 1, 1, () => b.fill(path("M0 -2Q9 -3.4 13 0Q9 3.4 0 2Z"), a > 3 && a < 3.2 ? "#f3cf45" : look.wing));
  b.detail((c) => {
    for (let i = 1; i < points.length - 3; i += 2) dot(c, points[i]![0], points[i]![1] + 1.6, 1.5, i % 4 === 1 ? look.belly! : "#0c7f5f");
  });
  b.at(nx, ny, -pose.sing * 0.2, 1, 1, () => {
    b.fill(path(`M-1 1L15 ${3 + pose.sing * 4}Q10 ${7 + pose.sing * 3} 0 6Z`), "#dd3a4a");
    b.fill(path("M-6 -5Q4 -9.4 12 -3.6Q17.4 -1.8 16.6 2.4L-3 4.4Q-8 2 -6 -5Z"), look.head!);
    b.at(0, 0, 0, 1, 1, () => crest(b, look, 6, pose));
    b.detail((c) => { dot(c, 14, -1, 0.7, INK); });
  });
  eye(b, nx + 4, ny - 2.8, 2, { ...look, eye: "#f3cf45" }, pose);
}

function paint(b: Brush, look: Look, pose: Pose): void {
  switch (look.kind) {
    case "owl": return owl(b, look, pose);
    case "flamingo": return wader(b, look, pose, false);
    case "pelican": return wader(b, look, pose, true);
    case "origami": return origami(b, look, pose);
    case "cloud": return cloud(b, look, pose);
    case "moon": return moon(b, look, pose);
    case "ghost": return ghost(b, look, pose);
    case "clock": return clock(b, look, pose);
    case "serpent": return serpent(b, look, pose);
    default: return profile(b, look, pose, BUILDS[look.kind]!);
  }
}

export interface BirdOptions {
  scale?: number;
  /** Silueta de una sola tinta. */
  flat?: string | null;
  paper?: number;
  ink?: number;
  /** Color del filo; dorado al enfocar en plena pose. */
  edge?: string;
}

/** Traza un ave con las patas en el origen, mirando a la derecha. */
export function paintBird(c: Pen, species: Species, pose: Pose, { scale = 1, flat = null, paper = 2, ink = 0.8, edge }: BirdOptions = {}): void {
  const s = species.look.size * scale;
  const brush = new Brush(c);
  brush.flat = flat;
  c.save();
  c.scale(s, s);
  brush.cut(() => paint(brush, species.look, pose), { scale: s, paper, ink, ...(edge ? { paperColor: edge } : {}) });
  c.restore();
}

/** Alto aproximado, para etiquetas y clics. */
export const heightOf = ({ look }: Species): number => {
  const tall: Partial<Record<Kind, number>> = { flamingo: 66, pelican: 44, raptor: 46, booby: 45, parrot: 42, toucan: 40, trogon: 40, hummer: 28, swallow: 27, wren: 31, owl: 44, clock: 42, serpent: 40, runner: 40 };
  return (tall[look.kind] ?? 36) * look.size;
};
