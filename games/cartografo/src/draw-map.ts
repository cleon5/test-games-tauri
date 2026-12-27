import { coastlines, softPath } from "./coast.ts";
import { cellAt, COLS, distance, H, ROWS, W, wrap, type Point } from "./grid.ts";
import { perlin } from "./noise.ts";
import { at, HAND, INK, PAINT, sketch, type Pen } from "./pen.ts";
import { hash, seeded } from "./random.ts";
import { RUIN_ART } from "./art.ts";
import type { World } from "./world.ts";

/** Pigmentos planos para las islas, como en los portulanos. */
const LANDS = ["#dba93f", "#cf5b3e", "#6fa062", "#e6cf93", "#d9957d"] as const;
export const SEA = "#93c0b4";

/** Isla a isla, el color que menos se repita entre las vecinas. */
function colors(world: World): number[] {
  const out: number[] = [];
  for (const island of world.islands) {
    const score = LANDS.map((_, i) => hash(island.id * 7 + i) * 0.4);
    for (const other of world.islands.slice(0, island.id)) score[out[other.id]!]! += 160 / (60 + distance(island, other));
    out.push(score.indexOf(Math.min(...score)));
  }
  return out;
}

/** Manchas de pigmento desigual: nada pintado a mano queda liso. */
function mottle(seed: number): OffscreenCanvas {
  const [w, h] = [W / 12, Math.ceil(H / 12)];
  const canvas = new OffscreenCanvas(w, h);
  const c = canvas.getContext("2d")!;
  const image = c.createImageData(w, h);
  const noise = perlin(seed);
  const radius = w / (2 * Math.PI);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const angle = (x / w) * 2 * Math.PI;
    const [a, b] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    const v = noise(a / 9, y / 9, b / 9) + noise(a / 3, y / 3, b / 3) * 0.5;
    const i = (y * w + x) * 4;
    const tone = v > 0 ? 255 : 20;
    image.data.set([tone, tone, v > 0 ? 235 : 50, Math.min(255, Math.abs(v) * 120)], i);
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

const pine = (c: Pen, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -9);
  c.quadraticCurveTo(4.600, -2, 3.800, 1);
  c.quadraticCurveTo(0, 2.200, -3.800, 1);
  c.quadraticCurveTo(-4.600, -2, 0, -9);
  c.moveTo(0, 1.600);
  c.lineTo(0, 4);
  c.fill();
  c.stroke();
};
const palm = (c: Pen, color: string) => {
  c.beginPath();
  c.moveTo(0, 4);
  c.quadraticCurveTo(1.600, -1, 0.400, -5);
  c.stroke();
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of [[-6, -4], [-3.600, -8.600], [3.800, -8.800], [6.400, -4.400]] as const) {
    c.moveTo(0.400, -5);
    c.quadraticCurveTo(x * 0.6, y - 1.800, x, y + 1.400);
    c.quadraticCurveTo(x * 0.5, y + 1.400, 0.400, -5);
  }
  c.fill();
  c.stroke();
};
const peak = (c: Pen, color: string, tall: number) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-8, 4);
  c.quadraticCurveTo(-3, -tall * 0.4, -0.600, -tall);
  c.quadraticCurveTo(3.600, -tall * 0.5, 8, 4);
  c.fill();
  c.stroke();
  c.fillStyle = INK + "55";
  c.beginPath();
  c.moveTo(-0.600, -tall);
  c.quadraticCurveTo(3.600, -tall * 0.5, 8, 4);
  c.quadraticCurveTo(3, 4, 1.600, 3);
  c.quadraticCurveTo(2.200, -tall * 0.4, -0.600, -tall);
  c.fill();
};

function rose(c: Pen, x: number, y: number, r: number): void {
  at(c, x, y, 1, () => {
    c.lineWidth = 1;
    c.strokeStyle = INK;
    c.fillStyle = PAINT.b;
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fill();
    c.stroke();
    for (let i = 0; i < 32; i++) {
      const turn = (i * Math.PI) / 16, long = i % 8 === 0 ? 1.28 : i % 4 === 0 ? 0.98 : i % 2 === 0 ? 0.8 : 0.5;
      c.fillStyle = i % 8 === 0 ? PAINT.r : i % 4 === 0 ? PAINT.a : i % 2 === 0 ? PAINT.o : INK;
      c.beginPath();
      c.moveTo(Math.sin(turn) * r * long, -Math.cos(turn) * r * long);
      c.lineTo(Math.sin(turn + 0.17) * r * 0.32, -Math.cos(turn + 0.17) * r * 0.32);
      c.lineTo(Math.sin(turn - 0.17) * r * 0.32, -Math.cos(turn - 0.17) * r * 0.32);
      c.fill();
      if (i % 8 === 0) c.stroke();
    }
    c.fillStyle = PAINT.o;
    c.beginPath();
    c.arc(0, 0, r * 0.2, 0, 7);
    c.fill();
    c.stroke();
  });
}

/**
 * La tierra en su propio lienzo. El color de cada isla va casilla a casilla en una imagen diminuta que se
 * estampa solo donde ya hay tierra: recortar con la costa miles de veces ahoga a la tarjeta gráfica.
 */
function paintLand(world: World, land: Path2D, pigment: number[], spots: OffscreenCanvas, scale: number): OffscreenCanvas {
  const tiny = new OffscreenCanvas(COLS, ROWS);
  const t = tiny.getContext("2d")!;
  const image = t.createImageData(COLS, ROWS);
  const rgb = LANDS.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)));
  const dye = new Int16Array(world.owner);
  // La costa dibujada se asoma un poco fuera de sus casillas: el color, también.
  for (let round = 0; round < 2; round++) {
    const before = dye.slice();
    before.forEach((owner, cell) => {
      if (owner < 0) return;
      const column = cell % COLS;
      for (const next of [cell - column + ((column + 1) % COLS), cell - column + ((column + COLS - 1) % COLS), cell - COLS, cell + COLS]) if (dye[next] === -1) dye[next] = owner;
    });
  }
  dye.forEach((owner, cell) => image.data.set([...rgb[owner >= 0 ? pigment[owner]! : 3]!, 255], cell * 4));
  t.putImageData(image, 0, 0);

  const canvas = new OffscreenCanvas(W * scale, H * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  c.lineJoin = "round";
  c.fillStyle = LANDS[3];
  c.fill(land);
  c.globalCompositeOperation = "source-atop";
  c.imageSmoothingEnabled = false;
  c.drawImage(tiny, 0, 0, W, H);
  c.imageSmoothingEnabled = true;
  c.globalAlpha = 0.3;
  c.drawImage(spots, -30, -8, W, H + 12);
  c.drawImage(spots, W - 30, -8, W, H + 12);
  c.globalAlpha = 1;
  c.strokeStyle = "rgba(90,40,20,.2)";
  c.lineWidth = 9;
  c.stroke(land);
  c.strokeStyle = "rgba(255,246,214,.35)";
  c.lineWidth = 4;
  c.stroke(land);
  return canvas;
}

/** Pinta el mundo entero, sin niebla, en un lienzo. Se hace una vez por mundo. */
export function paintWorld(world: World, scale: number): OffscreenCanvas {
  const canvas = new OffscreenCanvas(W * scale, H * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  c.lineJoin = c.lineCap = "round";
  const random = seeded(world.seed + 3);
  const land = softPath(coastlines(world));
  const spots = mottle(world.seed + 5);

  // Mar
  c.fillStyle = SEA;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.16;
  c.drawImage(spots, 0, 0, W, H);
  c.globalAlpha = 1;
  c.lineWidth = 1;
  for (let row = 0, y = 5; y < H; row++, y += 7) {
    // Cada fila lleva su mano: ni la misma altura ni el mismo paso. El paso cabe justo en el mundo, sin costura.
    const count = Math.round(W / (13 + hash(row) * 5)), step = W / count, high = 1.300 + hash(row + 50) * 0.8;
    c.strokeStyle = `rgba(34,104,112,${0.26 + hash(row + 9) * 0.16})`;
    c.beginPath();
    c.moveTo(-step, y);
    for (let i = -1; i <= count; i++) c.quadraticCurveTo((i + 0.5) * step, y + (i & 1 ? high : -high) * 1.600, (i + 1) * step, y);
    c.stroke();
  }

  // Rumbos: las líneas que salen de cada rosa de los vientos
  const roses = roseSpots(world);
  for (const { x, y } of roses) {
    for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * Math.PI * 2 + 0.0001;
      c.strokeStyle = i % 4 === 0 ? "rgba(27,26,51,.34)" : i % 2 ? "rgba(196,66,43,.34)" : "rgba(47,85,151,.34)";
      c.lineWidth = 0.8;
      for (const shift of [-W, 0, W]) {
        c.beginPath();
        c.moveTo(x + shift, y);
        c.lineTo(x + shift + Math.cos(turn) * 900, y + Math.sin(turn) * 900);
        c.stroke();
      }
    }
  }

  // Aguas someras y dos líneas que repiten la costa
  for (const [width, color] of [[22, "rgba(214,232,214,.55)"], [15, "rgba(27,60,80,.4)"], [13.4, "#a9cfc1"], [7.6, "rgba(27,60,80,.55)"], [6, "#bcdac9"]] as const) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(land);
  }

  // Tierra
  c.save();
  c.translate(1.4, 1.8);
  c.fillStyle = INK;
  c.fill(land);
  c.restore();
  const pigment = colors(world);
  c.drawImage(paintLand(world, land, pigment, spots, scale), 0, 0, W, H);
  c.strokeStyle = INK;
  c.lineWidth = 1.3;
  c.stroke(land);

  // Relieve: lo que se ve en cada isla es lo que da
  const glyphs: { x: number; y: number; paint: () => void }[] = [];
  for (let gy = 26; gy < H - 20; gy += 12) for (let gx = 0; gx < W; gx += 14) {
    const x = gx + (random() - 0.5) * 9 + (gy % 24 ? 7 : 0), y = gy + (random() - 0.5) * 6;
    const cell = cellAt(x, y), owner = world.owner[cell]!, turn = random(), tint = random();
    if (owner < 0 || world.shore[cell]! < 2 || !world.isLand(cellAt(x, y - 8)) || !world.isLand(cellAt(x - 6, y + 3)) || !world.isLand(cellAt(x + 6, y + 3))) continue;
    const { good, port, ruin: old, x: cx, y: cy } = world.islands[owner]!;
    if (distance({ x, y }, port) < 18 || (old && distance({ x, y }, { x: cx, y: cy }) < 17)) continue;
    const high = world.heightAt(x, y);
    const base = LANDS[pigment[owner]!]!;
    if (turn > 0.62 + high * 0.5) continue;
    if (good === "piedra" ? high > 0.1 : high > 0.55) {
      glyphs.push({ x, y, paint: () => peak(c, good === "piedra" ? (tint > 0.4 ? "#a9a08f" : "#c4b9a0") : base, 8 + high * 9) });
    } else if (good === "especias") glyphs.push({ x, y, paint: () => palm(c, tint > 0.7 ? "#8fae4a" : "#4d8b56") });
    else glyphs.push({ x, y, paint: () => pine(c, tint > 0.6 ? "#5f9a5c" : "#3f7650") });
  }
  glyphs.sort((a, b) => a.y - b.y);
  for (const { x, y, paint } of glyphs) {
    c.strokeStyle = INK;
    c.lineWidth = 0.9;
    at(c, x, y, 1, paint);
  }
  for (const { ruin: old, x, y } of world.islands) if (old) at(c, x, y, 0.62, () => sketch(c, RUIN_ART, 1.500));

  // Rosas de los vientos y nombre del mar, donde hay sitio
  roses.forEach(({ x, y }, i) => {
    if (i % 2 === 0) rose(c, x, y, 17);
  });
  c.textAlign = "center";
  c.fillStyle = "rgba(20,58,84,.8)";
  c.font = `34px ${HAND}`;
  roses.forEach(({ x, y }, i) => {
    if (i % 2) c.fillText(world.name, x, y + 8);
  });
  return canvas;
}

/** Dónde van las rosas de los vientos; en las impares se escribe el nombre del mar. */
export const roseSpots = (world: World): Point[] => [0, 1, 2, 3, 4, 5].map((i) => openSea(world, { x: W * ((i + 0.5) / 6), y: i % 2 ? 236 : 92 }));

/** El punto de mar más despejado cerca de `near`. */
function openSea(world: World, near: Point): Point {
  let best = near, most = -Infinity;
  for (let dx = -210; dx <= 210; dx += 18) for (let y = 48; y <= H - 48; y += 14) {
    const x = wrap(near.x + dx);
    let room = 0;
    for (let a = -84; a <= 84; a += 21) room += world.shore[cellAt(x + a, y)]! * (world.isLand(cellAt(x + a, y)) ? -3 : 1);
    room -= Math.abs(dx) / 40;
    if (room > most) [best, most] = [{ x, y }, room];
  }
  return best;
}

/** Copia un trozo del mundo, que puede cruzar el borde, en otro lienzo. */
export function copyWorld(c: Pen, from: CanvasImageSource, scale: number, x: number, y: number, w: number, h: number, toX: number, toY: number, zoom = 1): void {
  let left = wrap(x), done = 0;
  while (done < w - 0.001) {
    const part = Math.min(w - done, W - left);
    c.drawImage(from, left * scale, y * scale, part * scale, h * scale, toX + done * zoom, toY, part * zoom, h * zoom);
    done += part;
    left = 0;
  }
}
