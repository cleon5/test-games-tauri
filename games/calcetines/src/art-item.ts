/**
 * Lo que cae. Nada está dibujado a mano: una forma base, un patrón y unos hilos que salen de un número.
 * El mismo número da siempre el mismo calcetín, y por eso tiene gemelo.
 */
import { box, BUTTER, dot, hash, INK, oval, Patch, path, SATIN, shade, stitch, strokePath, TAU, type Pen } from "./pen.ts";
import { stamp } from "./sprites.ts";
import type { WorldId } from "./worlds.ts";
import { contrast, plain, roll, striped, YARNS, yarn } from "./yarns.ts";

// --- Calcetines ---
const SOCK = path("M-13 0H13V28C13 35 16 38 21 39.5C29 42 32 47 31 53C30 59 25 61.5 18 61.5H0C-10 61.5 -14.5 55 -14.5 46C-14.5 40 -13 36 -13 28Z");
const TOES = path("M-13 0H13V28C13 35 15 38 19 39C22 36.5 27 38 26.6 41.4C30.4 40.8 32.4 44.4 30 47C33.4 47.6 33.8 51.6 30.8 52.8C33 54.8 31.4 58.2 28 58C27.6 61.4 23 62 21 61.5H0C-10 61.5 -14.5 55 -14.5 46C-14.5 40 -13 36 -13 28Z");
const GAUGE = { w: 3.25, h: 2.9 } as const;

/** Teje el recorte punto a punto: cada punto es una «v», y `color` dice su hilo. */
function knit(c: Pen, shape: Path2D, base: string, color: (col: number, row: number) => string): void {
  c.save();
  c.clip(shape);
  c.fillStyle = shade(base, -0.28);
  c.fillRect(-20, -4, 60, 72);
  const lots = new Map<string, Path2D>();
  for (let row = 0; row < 23; row++) {
    for (let col = 0; col < 16; col++) {
      const tone = color(col, row);
      let p = lots.get(tone);
      if (!p) lots.set(tone, (p = new Path2D()));
      const [x, y] = [-16.2 + col * GAUGE.w, row * GAUGE.h - 1];
      p.moveTo(x + 0.55, y);
      p.lineTo(x + GAUGE.w / 2, y + GAUGE.h * 0.95);
      p.lineTo(x + GAUGE.w - 0.55, y);
    }
  }
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = 1.75;
  for (const [tone, p] of lots) {
    c.strokeStyle = tone;
    c.stroke(p);
  }
  // Volumen: el borde de atrás en sombra y el empeine con luz.
  const light = c.createLinearGradient(-15, 0, 15, 0);
  light.addColorStop(0, "#0a044a40");
  light.addColorStop(0.35, "#0a044a00");
  light.addColorStop(0.7, "#ffffff2b");
  light.addColorStop(1, "#ffffff00");
  c.fillStyle = light;
  c.fillRect(-20, 0, 60, 70);
  c.restore();
}

const FIGURES = [
  // Reno, copo y pino, a punto de cruz.
  ["#...#.#...#", "##.##.##.##", ".#########.", "....###....", "....##.....", "....####...", "...######..", "...#....#.."],
  ["...#...", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "...#..."],
  ["...#...", "..###..", "..###..", ".#####.", ".#####.", "#######", "...#..."],
] as const;

function sock(p: Patch, kind: number, seed: number): void {
  const { c } = p;
  const a = kind === 0 ? plain("calcetines", seed) : yarn(seed);
  const b = contrast(seed, 2, a);
  const d = contrast(seed, 3, a, b);
  const shape = kind === 4 ? TOES : SOCK;
  p.fill(shape, a[1]);
  if (kind === 3) p.fill(box(-15.5, -4, 31, 11, 5.5), SATIN, 0);
  p.detail(() => {
    const [A, B, D] = [a[1], b[1], d[1]];
    const wide = 2 + Math.floor(roll(seed, 5) * 3);
    const three = roll(seed, 6) > 0.45;
    const sporty = striped(seed);
    const figure = FIGURES[seed % 3]!;
    const night = seed % 6 < 3 ? "#c42a33" : "#1f7a4d";
    const heel = (col: number, row: number) => (col - 1.5) ** 2 / 9 + (row - 18.5) ** 2 / 14 < 1;
    const toe = (col: number, row: number) => col > 11 && row > 13;
    knit(c, shape, kind === 3 ? night : kind === 5 ? "#e0a100" : A, (col, row) => {
      if (kind === 0) {
        if (row < 3) return sporty ? (row === 1 ? B : A) : shade(A, -0.14);
        if (sporty && row === 5) return B;
        return heel(col, row) || toe(col, row) ? shade(A, sporty ? -0.2 : -0.12) : A;
      }
      if (kind === 1) {
        const turn = Math.floor(row / wide) % (three ? 3 : 2);
        return turn === 0 ? A : turn === 1 ? B : D;
      }
      if (kind === 2) {
        if (row < 2) return B;
        if (heel(col, row) || toe(col, row)) return D;
        const [x, y] = [(col + 3) % 8, (row + 2) % 12];
        const inside = Math.abs(x - 3.5) / 4 + Math.abs(y - 5.5) / 6;
        const cross = Math.abs((((col + 7) % 8) - 3.5) / 4) + Math.abs((((row + 8) % 12) - 5.5) / 6);
        if (Math.abs(cross - 0.98) < 0.1) return D;
        return inside < 0.92 ? B : A;
      }
      if (kind === 3) {
        if (row > 18 || row === 4) return (col + row) % 2 ? SATIN : night;
        const [x, y] = [col - (figure[0].length > 8 ? 1 : 3), row - 7];
        if (figure[y]?.[x] === "#") return SATIN;
        return heel(col, row) || toe(col, row) ? SATIN : night;
      }
      if (kind === 4) {
        if (row < 3) return row % 2 ? B : A;
        if (col > 11) return [B, D, A, B, D][Math.floor((row - 13) / 1.8) % 5] ?? B;
        return heel(col, row) ? B : A;
      }
      return row < 3 || toe(col, row) || heel(col, row) ? "#fff0a8" : (col + row) % 7 === 0 ? "#fff0a8" : "#ffc21f";
    });
    if (kind === 5) {
      // Trébol de cuatro hojas.
      c.translate(0, 19);
      c.rotate(0.2);
      for (let i = 0; i < 4; i++) dot(c, Math.cos((i + 0.5) * TAU / 4) * 4.4, Math.sin((i + 0.5) * TAU / 4) * 4.4, 4, "#1c8a4e");
      stitch(c, "#1c8a4e", 1.8, [0, 2], [3, 11]);
    } else strokePath(c, path("M-12 3.4H12"), "#0a044a2b", 0.9, [1.4, 1.4]);
    if (kind === 3) {
      for (let i = 0; i < 9; i++) dot(c, -13 + i * 3.3, 0.6 + hash(i) * 2.6, 1.5, i % 2 ? "#ffffff" : "#dcdaf0");
    }
  });
}

// --- Tapas de bolígrafo ---
function cap(p: Patch, kind: number, seed: number): void {
  const color = kind === 0 ? plain("tapas", seed)[1] : kind === 5 ? "#23233a" : yarn(seed)[1];
  const fat = kind === 4 ? 10 : kind === 5 ? 9 : 7.5;
  const body = path(`M${-fat} 8C${-fat} 2 ${-fat * 0.6} 0 0 0S${fat} 2 ${fat} 8L${fat * 0.86} 54H${-fat * 0.86}Z`);
  const clip = path(`M${fat - 1} 5H${fat + 4.6}V${kind === 4 ? 30 : 39}Q${fat + 4.6} ${kind === 4 ? 34 : 43} ${fat + 1.4} ${kind === 4 ? 32 : 41}`);
  p.line(clip, 3.4, kind === 5 ? "#e8b52e" : shade(color, -0.18));
  p.fill(body, color, 80);
  p.detail((c) => {
    c.fillStyle = "#ffffff52";
    c.fill(box(-fat * 0.66, 9, 3, 38, 1.5));
    if (kind === 0) dot(c, 0, 5, 1.9, INK);
    if (kind === 0 && striped(seed)) { c.fillStyle = SATIN; c.fillRect(-fat, 40, fat * 2, 7); }
    if (kind === 1) {
      // Mordidas: la tapa contó cada examen.
      for (let i = 0; i < 7; i++) {
        const [x, y] = [(hash(seed % 977 + i) - 0.5) * fat * 1.5, 14 + i * 5];
        c.fillStyle = "#0a044a66";
        c.fill(oval(x, y, 2.6, 1.5, hash(i) * 3));
        c.fillStyle = "#ffffff66";
        c.fill(oval(x + 0.6, y + 1.5, 2, 0.7, hash(i) * 3));
      }
    }
    if (kind === 2) {
      c.fillStyle = "#ffffff59";
      c.fillRect(-fat, 30, fat * 2, 14);
      for (let i = 0; i < 6; i++) dot(c, -4 + hash(i + seed % 71) * 9, 33 + hash(i + 9) * 9, 1, "#ffffff");
      stitch(c, shade(color, -0.35), 1.2, [-fat * 0.86, 30], [fat * 0.86, 30]);
    }
    if (kind === 4) for (const y of [38, 42, 46]) stitch(c, shade(color, -0.3), 1.6, [-fat * 0.84, y], [fat * 0.84, y]);
    if (kind === 5) {
      c.fillStyle = "#e8b52e";
      c.fillRect(-fat, 46, fat * 2, 6);
      dot(c, 0, 10, 4.2, "#fff6d8");
      for (let i = 0; i < 6; i++) stitch(c, "#e8b52e", 1.2, [0, 10], [Math.cos((i * TAU) / 6) * 4, 10 + Math.sin((i * TAU) / 6) * 4]);
    }
  });
  if (kind === 3) {
    p.fill(path("M-9 4C-6 -8 2 -12 12 -4C9 -5 7 -2 9 4Z"), "#d3262f", 60);
    p.fill(box(-11, 2, 22, 6, 3), SATIN, 0);
    p.fill(oval(12.5, -3, 3), SATIN, 0);
  }
}

// --- Ligas ---
function band(p: Patch, kind: number, seed: number): void {
  const a = yarn(seed);
  const b = contrast(seed, 2, a);
  const [cy, rx, ry] = [27, 15, 24];
  const ring = (grow = 0) => oval(0, cy, rx + grow, ry + grow, 0.1);
  if (kind === 1) {
    // De resorte, como cable de teléfono.
    const coil = new Path2D();
    for (let i = 0; i <= 150; i++) {
      const t = (i / 150) * TAU;
      const r = Math.sin(t * 17) * 4.6;
      const [x, y] = [Math.cos(t + Math.cos(t * 17) * 0.09) * (rx + r), cy + Math.sin(t + Math.cos(t * 17) * 0.09) * (ry + r)];
      if (i) coil.lineTo(x, y);
      else coil.moveTo(x, y);
    }
    p.line(coil, 3, a[1]);
    p.detail((c) => strokePath(c, coil, "#ffffff70", 0.9));
    return;
  }
  if (kind === 2 || kind === 5) {
    const frill = new Path2D();
    for (let i = 0; i <= 26; i++) {
      const t = (i / 26) * TAU;
      const r = i % 2 ? 6.4 : 3.6;
      const [x, y] = [Math.cos(t) * (rx + r), cy + Math.sin(t) * (ry + r)];
      if (i) frill.quadraticCurveTo(Math.cos(t - 0.12) * (rx + 7.4), cy + Math.sin(t - 0.12) * (ry + 7.4), x, y);
      else frill.moveTo(x, y);
    }
    const tone = kind === 5 ? BUTTER : a[1];
    p.line(ring(), 10, tone);
    p.line(frill, 1.4, tone);
    p.detail((c) => {
      for (let i = 0; i < 26; i++) {
        const t = (i / 26) * TAU;
        stitch(c, i % 2 ? shade(tone, -0.24) : shade(tone, 0.3), 1.3, [Math.cos(t) * (rx - 4), cy + Math.sin(t) * (ry - 4)], [Math.cos(t + 0.06) * (rx + 4.6), cy + Math.sin(t + 0.06) * (ry + 4.6)]);
      }
      if (kind === 2) for (let i = 0; i < 9; i++) dot(c, Math.cos((i / 9) * TAU) * rx, cy + Math.sin((i / 9) * TAU) * ry, 1.9, b[1]);
    });
    if (kind === 5) {
      p.fill(box(-10, 44, 24, 13, 2), SATIN, 0);
      p.detail((c) => { c.font = '700 8px "Segoe Script", cursive'; c.textAlign = "center"; c.fillStyle = "#c4262b"; c.fillText("¡volvió!", 2, 53); });
    }
    return;
  }
  p.line(ring(), 6, kind === 0 ? plain("ligas", seed)[1] : kind === 3 ? ["#c9303a", "#1f8a52", "#f1efe6", BUTTER][seed % 4]! : a[1]);
  p.detail((c) => (kind === 0 && striped(seed) ? strokePath(c, ring(), "#ffd34d", 6, [5, 9]) : strokePath(c, ring(), "#ffffff59", 1.6, [2.4, 2.2])));
  if (kind === 0) p.fill(box(-4, 47.5, 8, 6, 1.6), "#c9cbe0", 0);
  if (kind === 3) {
    p.fill(path("M0 50C-4 44 -14 42 -14 48C-14 54 -5 54 0 51C5 54 14 54 14 48C14 42 4 44 0 50Z"), "#1f8a52", 20);
    p.fill(path("M-5 60C-5 53 -2 51 0 51S5 53 5 60Z"), BUTTER, 0);
    p.detail((c) => dot(c, 0, 60, 1.6, INK));
  }
  if (kind === 4) {
    p.line(path("M-6 56Q-4 48 2 46Q6 50 7 54"), 1.8, "#2f7d3c");
    p.fill(oval(-6, 57, 5), "#d81e3c", 20);
    p.fill(oval(7, 55, 5), "#d81e3c", 20);
    p.fill(oval(4, 45, 6, 2.6, -0.5), "#46a852", 20);
    p.detail((c) => { dot(c, -7.6, 55.2, 1.3, "#ffffffb0"); dot(c, 5.4, 53.2, 1.3, "#ffffffb0"); });
  }
}

// --- Controles remotos ---
function remote(p: Patch, kind: number, seed: number): void {
  const wide = kind === 4 ? 16 : kind === 1 ? 11 : 12;
  const tall = kind === 1 ? 48 : 60;
  const color = kind === 0 ? plain("controles", seed)[1] : kind === 5 ? BUTTER : kind === 3 ? ["#1d5c3c", "#a8262f", "#2b3f8c", "#efeef6"][seed % 4]! : kind === 1 ? "#f1efe6" : shadeHex(yarn(seed)[1]);
  const body = box(-wide, 0, wide * 2, tall, 7);
  p.fill(body, color, 85);
  p.detail((c) => {
    c.fillStyle = "#ffffff30";
    c.fill(box(-wide + 2, 2, 2.4, tall - 6, 1.2));
    dot(c, 0, 1.4, 2.2, "#7a1530");
    if (kind === 1) {
      c.fillStyle = yarn(seed)[1];
      c.fill(box(-7.5, 7, 15, 12, 2));
      c.font = '700 9px "Trebuchet MS"';
      c.textAlign = "center";
      c.fillStyle = INK;
      c.fillText(`${16 + (seed % 14)}°`, 0.5, 16.4);
      for (let i = 0; i < 6; i++) { c.fillStyle = i ? "#9a9bb5" : "#e4572e"; c.fill(box(-7 + (i % 2) * 8, 24 + Math.floor(i / 2) * 7, 6, 4.4, 2)); }
      return;
    }
    dot(c, -wide + 6, 8, 3, "#e4322f");
    const [cols, rows, gap] = kind === 4 ? [5, 8, 5.4] : [3, 5, 6.6];
    for (let i = 0; i < cols * rows; i++) {
      const [x, y] = [((i % cols) - (cols - 1) / 2) * gap, 15 + Math.floor(i / cols) * (kind === 4 ? 5.1 : 6.4)];
      dot(c, x, y, kind === 4 ? 1.8 : 2.2, kind === 4 ? YARNS[(i * 5 + seed) % YARNS.length]![1] : kind === 0 && striped(seed) ? BUTTER : "#d9d9ea");
    }
    if (kind === 0) { c.fillStyle = striped(seed) ? BUTTER : "#ffffff26"; c.fillRect(-7, 51, 14, 3); }
  });
  if (kind === 2) {
    // La tapa de las pilas se perdió en 2009.
    p.at(0, 50, -0.16, 1, 1, () => p.fill(box(-wide - 4, -5, wide * 2 + 8, 10, 1), "#d9c27f", 0));
    p.at(0, 51, 0.12, 1, 1, () => p.fill(box(-wide - 3, -3, wide * 2 + 6, 7, 1), "#e7d59b", 0));
  }
  if (kind === 3) {
    const wire = path("M-15 12Q0 22 14 14Q2 32 -14 30Q0 44 15 40");
    p.line(wire, 1.6, "#0d3a24");
    p.detail((c) => [[-9, 15], [1, 18.6], [9, 17], [4, 27.4], [-7, 31], [0, 38], [9, 41]].forEach(([x, y], i) => dot(c, x!, y!, 2.6, ["#ff4d4d", BUTTER, "#58c7ff", "#ff8fbe"][i % 4]!)));
  }
  if (kind === 5) {
    p.fill(box(-5, 40, 4.6, 15, 1), "#2f8f5b", 0);
    p.fill(box(1.4, 40, 4.6, 15, 1), "#2f8f5b", 0);
    p.detail((c) => { c.fillStyle = INK; c.fillRect(-5, 40, 4.6, 4); c.fillRect(1.4, 40, 4.6, 4); });
  }
}
const shadeHex = (color: string): string => {
  const n = parseInt(color.slice(1), 16);
  const part = (shift: number) => Math.round(((n >> shift) & 255) * 0.82).toString(16).padStart(2, "0");
  return `#${part(16)}${part(8)}${part(0)}`;
};

const PAINTERS: Record<WorldId, (p: Patch, kind: number, seed: number) => void> = { calcetines: sock, tapas: cap, ligas: band, controles: remote };
/** Orillo dorado para el legendario. */
const edgeOf = (kind: number): string => (kind === 5 ? "#fff3b0" : SATIN);

/** Pinza de madera, vista de frente. */
export function peg(p: Patch, color = "#e3b36b"): void {
  p.fill(path("M-3.4 -9H3.4L2.8 7Q0 9.4 -2.8 7Z"), color, 88);
  p.detail((c) => {
    stitch(c, "#8a5a2a", 1, [0, -8], [0, 7]);
    stitch(c, "#9aa0b8", 1.8, [-3.4, -1.6], [3.4, -1.6]);
  });
}

export const ITEM = { ox: 26, oy: 20, w: 72, h: 92 } as const;
/** Una pieza, con su origen en el punto de donde cuelga. */
export function paintItem(c: Pen, world: WorldId, kind: number, seed: number, count = 1): void {
  const p = new Patch(c);
  const draw = PAINTERS[world];
  const gap = world === "calcetines" ? 9 : 8;
  // Los de atrás asoman por detrás, un poco girados.
  for (let i = count - 1; i >= 0; i--) {
    c.save();
    c.translate(i * gap - ((count - 1) * gap) / 2 - (world === "calcetines" ? 4 : 0), i * -1.5);
    c.rotate((i - (count - 1) / 2) * -0.07);
    p.sew(() => draw(p, kind, seed), { edge: 1.9, ink: 0.8, color: edgeOf(kind) });
    c.restore();
  }
}
export function drawItem(c: Pen, world: WorldId, item: { kind: number; seed: number; set: boolean }, count: number, x: number, y: number, pose: { turn?: number; sx?: number; sy?: number } = {}): void {
  stamp(c, `${world}${item.kind}|${item.seed}|${count}`, x, y, ITEM, (k) => paintItem(k, world, item.kind, item.seed, count), pose);
}
