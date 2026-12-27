import { SACHETS } from "./art.ts";
import type { CupId } from "./balance.ts";
import { LIQUID } from "./layout.ts";
import { fromCell, INSIDE, MAX_LEVEL, N, toCell, type Mold } from "./mold.ts";
import { seededRandom } from "./random.ts";

/** Pinta la mancha y el líquido vistos desde arriba. Las celdas nunca se ven: el borde sale de ruido. */

const W = LIQUID.rx * 2;
const H = LIQUID.ry * 2;
type Color = readonly [r: number, g: number, b: number];

/** Moho, tribus, ciudades, industria y cohetes: cada vez más noche, y con más luces. */
const GROUND: readonly Color[] = [[0, 0, 0], [139, 160, 116], [176, 156, 98], [74, 82, 98], [84, 68, 66], [46, 66, 96]];
const MOTTLE: readonly Color[] = [[0, 0, 0], [102, 128, 98], [140, 120, 76], [54, 62, 80], [62, 50, 52], [32, 48, 76]];
const FRINGE: Color = [231, 232, 210];
const COOKIE: Color = [222, 165, 94];
const COOKIE_EDGE: Color = [168, 108, 52];
const LEAF: Color = [112, 122, 60];
const LEAF_EDGE: Color = [70, 80, 38];
/** Parte de las celdas con luz, y su color, por nivel. */
const LIT = [0, 0, 0.028, 0.34, 0.46, 0.62];
const LIGHT: readonly Color[] = [[0, 0, 0], [0, 0, 0], [255, 138, 44], [255, 206, 112], [255, 170, 82], [206, 230, 255]];
const EASE = 0.3;

function layer(w = W, h = H) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d")! };
}

/** Ruido suave entre 0 y 1. `size` es el tamaño de la mancha en píxeles; en vertical se aplasta como la taza. */
function noise(size: number, seed: number): Float32Array {
  const random = seededRandom(seed);
  const cols = Math.ceil(W / size) + 3;
  const rows = Math.ceil(H / (size * 0.36)) + 3;
  const knots = Float32Array.from({ length: cols * rows }, random);
  const out = new Float32Array(W * H);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) {
    const fy = y / (size * 0.36);
    const [y0, ty] = [Math.floor(fy), smooth(fy % 1)];
    for (let x = 0; x < W; x++) {
      const fx = x / size;
      const [x0, tx] = [Math.floor(fx), smooth(fx % 1)];
      const at = y0 * cols + x0;
      const top = knots[at]! * (1 - tx) + knots[at + 1]! * tx;
      const bottom = knots[at + cols]! * (1 - tx) + knots[at + cols + 1]! * tx;
      out[y * W + x] = top * (1 - ty) + bottom * ty;
    }
  }
  return out;
}

const hash = (i: number): number => {
  const t = Math.imul(i ^ (i >>> 7), 0x9e3779b1);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
};

export function createMoldView() {
  // Todo lo que no cambia de un repintado a otro.
  const fine = noise(9, 1);
  const wide = noise(34, 2);
  const roads = noise(46, 3);
  const edge = Float32Array.from(fine, (f, i) => (f - 0.5) * 0.55 + (wide[i]! - 0.5) * 0.45);
  const pixels: number[] = [];
  const cellAt = new Int32Array(W * H);
  const mixX = new Float32Array(W * H);
  const mixY = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [u, v] = [(x + 0.5 - W / 2) / LIQUID.rx, (y + 0.5 - H / 2) / LIQUID.ry];
      if (u * u + v * v >= 1) continue;
      const [cx, cy] = [Math.min(N - 2, Math.max(0, toCell(u))), Math.min(N - 2, Math.max(0, toCell(v)))];
      const p = y * W + x;
      pixels.push(p);
      cellAt[p] = Math.floor(cy) * N + Math.floor(cx);
      mixX[p] = cx % 1;
      mixY[p] = cy % 1;
    }
  }

  const world = layer();
  const top = layer();
  const wall = layer();
  const shadow = layer();
  const liquid = layer();
  const image = top.ctx.createImageData(W, H);
  const wallImage = wall.ctx.createImageData(W, H);
  /** Lo que se ve de cada celda, que va detrás de lo que hay. */
  const level = new Float32Array(N * N);
  const land = new Float32Array(N * N);
  /** Lo mismo, sin escalones: vistas de lado, las celdas son tres veces más anchas que altas. */
  const softLevel = new Float32Array(N * N);
  const softLand = new Float32Array(N * N);
  /** Luces a la vista, para que algunas parpadeen. */
  let lamps: { x: number; y: number; level: number }[] = [];

  function sample(field: Float32Array, p: number): number {
    const [c, tx, ty] = [cellAt[p]!, mixX[p]!, mixY[p]!];
    return (field[c]! * (1 - tx) + field[c + 1]! * tx) * (1 - ty) + (field[c + N]! * (1 - tx) + field[c + N + 1]! * tx) * ty;
  }

  function soften(from: Float32Array, to: Float32Array): void {
    for (const i of INSIDE) {
      const row = (at: number) => from[at - 1]! + 2 * from[at]! + from[at + 1]!;
      // Las filas de arriba y abajo pueden caer fuera de la rejilla.
      const far = (at: number) => (at > 0 && at < N * N - 1 ? row(at) : 0);
      to[i] = (3 * row(i) + 2 * (far(i - N) + far(i + N)) + far(i - 2 * N) + far(i + 2 * N)) / 36;
    }
  }

  /** Acerca lo que se ve a lo que hay. Devuelve si queda camino. */
  function ease(mold: Mold, jump: boolean): boolean {
    let moving = false;
    for (const i of INSIDE) {
      for (const [shown, real] of [[level, mold.level], [land, mold.land]] as const) {
        const gap = real[i]! - shown[i]!;
        if (!gap) continue;
        if (jump || Math.abs(gap) < 0.03) shown[i] = real[i]!;
        else {
          shown[i] = shown[i]! + gap * EASE;
          moving = true;
        }
      }
    }
    return moving;
  }

  const put = (data: Uint8ClampedArray, p: number, [r, g, b]: Color, shade = 1) => {
    data[p * 4] = r * shade;
    data[p * 4 + 1] = g * shade;
    data[p * 4 + 2] = b * shade;
    data[p * 4 + 3] = 255;
  };
  const glow = (data: Uint8ClampedArray, p: number, [r, g, b]: Color, by: number) => {
    if (!data[p * 4 + 3]) return;
    data[p * 4]! += r * by;
    data[p * 4 + 1]! += g * by;
    data[p * 4 + 2]! += b * by;
  };

  function paint(leaves: boolean): void {
    const { data } = image;
    data.fill(0);
    wallImage.data.fill(0);
    soften(level, softLevel);
    soften(land, softLand);
    const [ground, rim] = leaves ? [LEAF, LEAF_EDGE] : [COOKIE, COOKIE_EDGE];
    for (const p of pixels) {
      const lv = sample(softLevel, p);
      const dry = sample(softLand, p) + edge[p]! * 0.35;
      if (dry > 0.5) {
        const hole = !leaves && (cellAt[p]! % N) % 6 === 2 && Math.floor(cellAt[p]! / N) % 6 === 2;
        put(data, p, dry < 0.62 || hole ? rim : ground, 0.94 + fine[p]! * 0.12);
        put(wallImage.data, p, rim, 0.72);
      }
      const alive = Math.min(1, lv) + edge[p]! * 0.7;
      if (alive <= 0.42) continue;
      const rough = lv + edge[p]! * 0.8;
      const own = Math.max(1, Math.min(MAX_LEVEL, Math.round(rough)));
      if (alive < 0.58 && lv < 1.2) {
        put(data, p, FRINGE, 0.86 + fine[p]! * 0.2);
        continue;
      }
      put(data, p, wide[p]! + fine[p]! * 0.5 > 0.82 ? MOTTLE[own]! : GROUND[own]!, 0.9 + fine[p]! * 0.2);
      // El frente de cada era se ve como un cerco claro.
      if (own > 1 && Math.abs(rough - own + 0.5) < 0.07) glow(data, p, LIGHT[own]!, 0.3);
      if (own >= 3) {
        const road = Math.abs(roads[p]! - 0.5);
        if (road < 0.012 && hash(p) > 0.3) glow(data, p, LIGHT[own]!, 0.62);
      }
    }
    lamps = [];
    for (const i of INSIDE) {
      const own = Math.round(level[i]!);
      if (own < 2) continue;
      const at = hash(i);
      const u = fromCell((i % N) + hash(i + 7919) - 0.5);
      const v = fromCell(Math.floor(i / N) + hash(i + 104_729) - 0.5);
      if (u * u + v * v > 0.97) continue;
      const [x, y] = [Math.floor((u + 1) * LIQUID.rx), Math.floor((v + 1) * LIQUID.ry)];
      const p = y * W + x;
      // Las luces se juntan en barrios, como de noche desde un avión.
      if (at > LIT[own]! * (own > 2 ? 0.35 + 1.3 * wide[p]! : 1)) continue;
      const color = LIGHT[own]!;
      const power = 0.55 + 0.45 * hash(i + 31);
      glow(data, p, color, power);
      for (const q of [p - 1, p + 1]) glow(data, q, color, power * 0.45);
      for (const q of [p - W, p + W]) glow(data, q, color, power * 0.3);
      if (power > 0.85) for (const q of [p - 2, p + 2, p - W - 1, p - W + 1, p + W - 1, p + W + 1]) glow(data, q, color, 0.2);
      if (at < (own === 2 ? 0.012 : 0.02)) lamps.push({ x: x - LIQUID.rx, y: y - LIQUID.ry, level: own });
    }
    top.ctx.putImageData(image, 0, 0);
    wall.ctx.putImageData(wallImage, 0, 0);
    shadow.ctx.globalCompositeOperation = "copy";
    shadow.ctx.drawImage(top.canvas, 0, 0);
    shadow.ctx.globalCompositeOperation = "source-in";
    shadow.ctx.fillStyle = "rgb(0 0 0 / .42)";
    shadow.ctx.fillRect(0, 0, W, H);
    world.ctx.clearRect(0, 0, W, H);
    world.ctx.drawImage(shadow.canvas, 1, 4);
    for (const down of [7, 5, 3, 1]) world.ctx.drawImage(wall.canvas, 0, down);
    world.ctx.drawImage(top.canvas, 0, 0);
  }

  function pour(cup: CupId): void {
    const hex = SACHETS[cup].liquid;
    const base = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Color;
    const { ctx } = liquid;
    const picture = ctx.createImageData(W, H);
    const foam: Color = cup === "mate" ? [128, 140, 66] : cup === "te" ? [170, 96, 40] : cup === "chocolate" ? [150, 98, 66] : [128, 80, 46];
    for (const p of pixels) {
      const [u, v] = [((p % W) + 0.5) / LIQUID.rx - 1, (Math.floor(p / W) + 0.5) / LIQUID.ry - 1];
      const r = Math.hypot(u, v);
      const vein = Math.abs(roads[p]! + (wide[p]! - 0.5) * 0.35 - 0.5);
      const ring = Math.max(0, r + edge[p]! * 0.05 - 0.93) * 9;
      const swirl = vein < 0.03 ? (0.03 - vein) * 9 : 0;
      const by = Math.min(0.85, ring + swirl + 0.1 * (1 - r));
      put(picture.data, p, [0, 1, 2].map((c) => base[c]! + (foam[c]! - base[c]!) * by) as unknown as Color);
    }
    ctx.putImageData(picture, 0, 0);
    // La ventana de la cocina, reflejada.
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgb(255 246 222 / .13)";
    for (const [x, w] of [[96, 34], [136, 20]] as const) {
      ctx.beginPath();
      ctx.moveTo(x + 26, 22);
      ctx.quadraticCurveTo(x + 6, 40, x - 6, 62);
      ctx.lineTo(x - 6 + w, 64);
      ctx.quadraticCurveTo(x + w + 6, 42, x + 26 + w, 25);
      ctx.fill();
    }
    ctx.restore();
  }

  return {
    world: world.canvas,
    liquid: liquid.canvas,
    lamps: () => lamps,
    pour,
    ease,
    paint,
  };
}
