import { fromCell, INSIDE, N, toCell, type Brew } from "./brew.ts";
import type { BrothId } from "./broths.ts";
import { CANVAS, LIQUID, POT, type Point } from "./layout.ts";

/** Pinta el líquido como tres tintas planas sobreimpresas, cada una con su trama y su filo. */

const [W, H] = [LIQUID.rx * 2, LIQUID.ry * 2];
/** El lienzo va al doble para que el filo salga limpio. */
export const SHARP = 2;
type Rgb = readonly [number, number, number];
const INK: Rgb = [23, 18, 14];
const COLORS: readonly Rgb[] = [[0, 0, 0], [207, 58, 36], [236, 182, 43], [36, 83, 148], [222, 115, 32], [63, 132, 72], [107, 58, 124], [255, 243, 201]];
/** La trama de una tinta sola va en un tono más claro. */
const TINTS: readonly Rgb[] = [[0, 0, 0], [234, 122, 98], [251, 227, 154], [122, 160, 210]];
/** El caldo de cada noche, y sus hebras. */
const BROTH_COLORS: Readonly<Record<BrothId, readonly [Rgb, Rgb]>> = {
  pozo: [[38, 31, 25], [78, 66, 50]], leche: [[240, 228, 198], [205, 184, 138]], ortigas: [[38, 58, 34], [88, 118, 68]], tormenta: [[27, 41, 66], [84, 110, 150]],
};
/** Qué tramas lleva cada color: rayas la roja, puntos la amarilla y ondas la azul. */
const WEARS: readonly (readonly number[])[] = [[], [1], [2], [3], [1, 2], [2, 3], [1, 3], [2]];
const [LINE, PAPER] = ["#17120e", "#f0dfb6"];
/** Las vecinas con las que se suaviza cada celda, y cuánto pesan. */
const NEAR = [[0, 4], [-1, 2], [1, 2], [-N, 2], [N, 2], [-N - 1, 1], [-N + 1, 1], [N - 1, 1], [N + 1, 1]] as const;
const HUES = 8;
/** Lo que le falta (o le sobra) a la mitad de la luna, de la creciente a la llena. */
const PHASES = [0.35, 0.01, -0.45, -1];
const BUBBLE_MS = 900;

const wave = (x: number, y: number, s: number) =>
  Math.sin(x * 0.061 + s) * Math.cos(y * 0.17 + s * 2) + 0.6 * Math.sin(x * 0.13 - y * 0.21 + s * 3) + 0.4 * Math.sin(x * 0.29 + y * 0.4 + s);

export interface Look {
  /** De 1 a 0 mientras se vacía. */
  level: number;
  broth: BrothId;
  moon: number;
  /** Cada cuántos milisegundos se repinta el líquido. */
  every: number;
  /** Dónde caería lo que llevas en la mano. */
  aim: Point | null;
  /** Marca el centro. */
  mark: boolean;
  /** Pompas. */
  lively: boolean;
}

export function createBrewView(canvas: HTMLCanvasElement, brew: Brew) {
  [canvas.width, canvas.height] = [CANVAS.w * SHARP, CANVAS.h * SHARP];
  const ctx = canvas.getContext("2d")!;
  const flat = document.createElement("canvas");
  [flat.width, flat.height] = [W, H];
  const flatCtx = flat.getContext("2d")!;
  const image = flatCtx.createImageData(W, H);

  const inside = new Uint8Array(N * N);
  for (const i of INSIDE) inside[i] = 1;
  const pixels: number[] = [];
  const masks = [new Uint8Array(W * H), new Uint8Array(W * H), new Uint8Array(W * H), new Uint8Array(W * H)] as const;
  const base = new Int32Array(W * H);
  const [partX, partY] = [new Float32Array(W * H), new Float32Array(W * H)];
  const hue = new Uint8Array(W * H);
  const chief = new Uint8Array(N * N);
  const fields = Array.from({ length: HUES }, () => new Float32Array(N * N));

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [u, v] = [(x + 0.5 - LIQUID.rx) / LIQUID.rx, (y + 0.5 - LIQUID.ry) / LIQUID.ry];
      const far = u * u + v * v;
      if (far >= 1) continue;
      const p = y * W + x;
      pixels.push(p);
      // El caldo quieto lleva unas hebras; las tintas, su trama.
      masks[0][p] = (Math.sqrt(far) * 9 + 0.12 * wave(x, y, 1) + 9) % 1 < 0.1 && wave(x, y, 4) > 0.1 ? 1 : 0;
      masks[1][p] = (x + 2.4 * y + 400) % 12 < 2.4 ? 1 : 0;
      const [dx, dy] = [((x + (Math.floor(y / 5) % 2) * 6) % 12) - 6, (y % 5) - 2.5];
      masks[2][p] = (dx / 2.3) ** 2 + (dy / 1.3) ** 2 < 1 ? 1 : 0;
      masks[3][p] = (y + 1.5 * Math.sin(x * 0.42) + 60) % 6.5 < 1.5 ? 1 : 0;
      // El borde de cada mancha tiembla un poco, como cortado a mano.
      const at = (c: number, s: number) => Math.max(0, Math.min(N - 2, toCell(c) + 0.42 * wave(x, y, s)));
      const [cx, cy] = [at(u, 0), at(v, 5)];
      base[p] = Math.floor(cy) * N + Math.floor(cx);
      partX[p] = cx % 1;
      partY[p] = cy % 1;
    }
  }

  /** Acerca lo que se ve a lo que hay. */
  function ease(by: number): void {
    const { cells } = brew;
    const sum = new Float32Array(HUES);
    for (const i of INSIDE) {
      sum.fill(0);
      let all = 0;
      for (const [step, weight] of NEAR) {
        if (!inside[i + step]) continue;
        sum[cells[i + step]!]! += weight;
        all += weight;
      }
      for (let h = 0; h < HUES; h++) fields[h]![i]! += (sum[h]! / all - fields[h]![i]!) * by;
    }
    // Fuera del disco se copia la de dentro, para que la orilla no se deshaga.
    for (const i of INSIDE) for (const step of [-1, 1, -N, N]) if (!inside[i + step]) for (const field of fields) field[i + step] = field[i]!;
  }

  function paint(): void {
    const present = fields.flatMap((field, h) => (field.some((v) => v > 0.06) ? [h] : []));
    for (let i = 0; i < chief.length; i++) {
      let top = -1;
      for (const h of present) {
        if (fields[h]![i]! <= top) continue;
        top = fields[h]![i]!;
        chief[i] = h;
      }
    }
    for (const p of pixels) {
      const b = base[p]!;
      const own = chief[b]!;
      // Rodeado de un solo color no hay nada que calcular.
      if (own === chief[b + 1] && own === chief[b + N] && own === chief[b + N + 1]) {
        hue[p] = own;
        continue;
      }
      const [tx, ty] = [partX[p]!, partY[p]!];
      let [best, top] = [0, -1];
      for (const h of present) {
        const f = fields[h]!;
        const v = (f[b]! * (1 - tx) + f[b + 1]! * tx) * (1 - ty) + (f[b + N]! * (1 - tx) + f[b + N + 1]! * tx) * ty;
        if (v > top) [best, top] = [h, v];
      }
      hue[p] = best;
    }
    const { data } = image;
    const [plain, threads] = BROTH_COLORS[broth];
    for (const p of pixels) {
      const h = hue[p]!;
      let color = h ? COLORS[h]! : plain;
      if ((h !== hue[p + 1] && p % W < W - 2) || (h !== hue[p + W] && p < W * (H - 1))) color = INK;
      else if (!h) {
        if (masks[0][p]) color = threads;
      } else for (const m of WEARS[h]!) if (masks[m]![p]) color = WEARS[h]!.length > 1 ? COLORS[m]! : TINTS[m]!;
      const q = p * 4;
      [data[q], data[q + 1], data[q + 2], data[q + 3]] = [color[0], color[1], color[2], 255];
    }
    flatCtx.putImageData(image, 0, 0);
  }

  let painted = -Infinity;
  /** Un caldero vacío y asentado no se repinta. */
  let calm = 0;
  const bubbles: { x: number; y: number; since: number; size: number }[] = [];

  function ellipse(x: number, y: number, rx: number, ry: number, from = 0, to = 7): void {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, from, to);
  }
  /** Un aro de papel con filo, para apuntar. */
  function hoop(x: number, y: number, r: number): void {
    ctx.setLineDash([9, 6]);
    for (const [width, color] of [[5, LINE], [2.4, PAPER]] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ellipse(x, y, r, r * 0.28);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  /** La luna de esta noche, reflejada en el caldo. */
  function moonlight(moon: number): void {
    const [x, y, rx, ry] = [592, 158, 17, 6.5];
    if (moon < 2) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = PAPER;
      ellipse(x, y, rx, ry, 0.5, 4.4);
      return ctx.stroke();
    }
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
    const bulge = PHASES[moon - 2]!;
    ctx.ellipse(x, y, rx * Math.abs(bulge), ry, 0, Math.PI / 2, -Math.PI / 2, bulge > 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  function froth(now: number): void {
    if (bubbles.length < 5 && Math.random() < 0.05) {
      const [angle, far] = [Math.random() * 7, Math.sqrt(Math.random()) * 0.85];
      bubbles.push({ x: LIQUID.x + LIQUID.rx * far * Math.cos(angle), y: LIQUID.y + LIQUID.ry * far * Math.sin(angle), since: now, size: 4 + Math.random() * 5 });
    }
    for (let i = bubbles.length; i--;) if (now - bubbles[i]!.since > BUBBLE_MS) bubbles.splice(i, 1);
    ctx.lineWidth = 2;
    ctx.strokeStyle = LINE;
    ctx.fillStyle = PAPER;
    for (const { x, y, since, size } of bubbles) {
      const s = size * Math.min(1, ((now - since) / BUBBLE_MS) * 2);
      ellipse(x, y - s * 0.4, s, s * 0.8);
      ctx.stroke();
      ellipse(x - s * 0.35, y - s * 0.7, s * 0.28, s * 0.2);
      ctx.fill();
    }
  }

  let broth: BrothId = "pozo";
  ease(1);
  paint();
  return {
    /** Al abrir una partida o vaciarse el caldero, de golpe. */
    reset(): void {
      ease(1);
      paint();
    },
    draw(now: number, { level, broth: tonight, moon, every, aim, mark, lively }: Look): void {
      if (tonight !== broth) [broth, calm, painted] = [tonight, 0, -Infinity];
      if (level === 1 && now - painted >= every) {
        painted = now;
        calm = brew.filled ? 0 : calm + 1;
        if (calm < 8) {
          ease(every > 150 ? 1 : 0.5);
          paint();
        }
      }
      ctx.setTransform(SHARP, 0, 0, SHARP, -CANVAS.left * SHARP, -CANVAS.top * SHARP);
      ctx.clearRect(CANVAS.left, CANVAS.top, CANVAS.w, CANVAS.h);
      if (level <= 0) return;
      ctx.save();
      ellipse(POT.x, POT.y + 2, POT.rx - 16, POT.ry - 9);
      ctx.clip();
      const k = 0.5 + 0.5 * level;
      const y = LIQUID.y + 30 * (1 - level);
      ctx.drawImage(flat, LIQUID.x - LIQUID.rx * k, y - LIQUID.ry * k, W * k, H * k);
      ctx.lineWidth = 3;
      ctx.strokeStyle = LINE;
      ellipse(LIQUID.x, y, LIQUID.rx * k, LIQUID.ry * k);
      ctx.stroke();
      if (level === 1) {
        moonlight(moon);
        if (lively) froth(now);
        if (mark) hoop(LIQUID.x, LIQUID.y, 40 + 4 * Math.sin(now / 200));
        if (aim) hoop(aim.x, aim.y, 30);
      }
      ctx.restore();
    },
  };
}

/** De celdas a la mesa. */
export const spotOf = ({ x, y }: Point): Point => ({ x: LIQUID.x + fromCell(x) * LIQUID.rx, y: LIQUID.y + fromCell(y) * LIQUID.ry });
