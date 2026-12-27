import { FLOOR, hash, INK, magnet, marble, RED, traceRays, YELLOW } from "./art.ts";
import { CELL, COLS, HIGH, HOLE_SECONDS, ROWS, SUPERNOVA_MASS, WIDEST } from "./balance.ts";
import type { Spot } from "./dust.ts";
import { GRIP, starSize, toBox, TUCKED, UNIT } from "./layout.ts";
import type { Game, Planet, Star } from "./sim.ts";

export const SPACE = { width: Math.ceil(WIDEST * UNIT), height: Math.ceil(HIGH * UNIT) };
const DOT_GAP = 6;
/** Radio de cada planeta y lo que separa sus órbitas. */
const MARBLE = 6;
const ORBIT_GAP = 10;
const HINT = { font: '27px "Ink Free", "Segoe Print", cursive', line: 30, bottom: 226 };
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Lo que el dibujo recuerda de cada estrella. */
interface Look {
  seed: number;
  /** Cuándo apareció, y brillo de haber comido. */
  since: number;
  mass: number;
  fed: number;
}

export interface Scene {
  mini: boolean;
  /** Píxeles reales por cada uno del dibujo. */
  zoom: number;
  finger: Spot | null;
  magnet: Spot | null;
}

/** Un color como lo guarda el lienzo, y sus partes. */
const color = (r: number, g: number, b: number) => ({ r, g, b, solid: (255 << 24) | (b << 16) | (g << 8) | r });
const WHITE = color(244, 243, 234);
const TINTED = color(255, 167, 184);
const HOT = color(255, 179, 71);
const THIN = color(121, 171, 230);
const THICK = color(255, 211, 77);
/** Pone `share` de un color, de 0 a 1, sobre un píxel opaco. */
function blend(under: number, { r, g, b }: typeof WHITE, share: number): number {
  const keep = 1 - share;
  const red = (under & 255) * keep + r * share;
  const green = ((under >> 8) & 255) * keep + g * share;
  const blue = ((under >> 16) & 255) * keep + b * share;
  return (255 << 24) | (blue << 16) | (green << 8) | red;
}
/** Radios de punto que se distinguen en la trama. */
const DOT_SIZES = 16;
const DOT_MOST = 2.7;

/**
 * El fondo del cajón: polvo de tiza, estrellas impresas, canicas y una quemadura.
 * El papel, la trama y el polvo se escriben píxel a píxel: pedírselos al lienzo eran miles de órdenes por cuadro
 * y más de 60 MB. Lo demás son pocas formas y se dibuja encima. Todo sin tarjeta gráfica.
 */
export function createSpace(canvas: HTMLCanvasElement, game: Game) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const paper = document.createElement("canvas");
  const page = document.createElement("canvas");
  const ink = page.getContext("2d", { willReadFrequently: true })!;
  /** Papel con la pista; lo mismo con la trama encima; y el cuadro, con el polvo. */
  let blank = new Uint32Array(0);
  let sheet = new Uint32Array(0);
  let shot = new ImageData(1, 1);
  let pixels = new Uint32Array(shot.data.buffer);
  /** Cuánto cubre cada punto de la trama los píxeles que lo rodean, por radio. */
  let dots: { side: number; cover: Float32Array }[] = [];
  let written = "";
  const fog = new Float32Array(ROWS * COLS);
  const half = new Float32Array(ROWS * COLS);
  const looks = new WeakMap<Star, Look>();
  const marbles = new WeakMap<Planet, Spot>();
  let scale = 0;
  let movedAt = 0;
  let movedFor = 100;
  let stale = true;
  let holeSeed = 1;
  let hint: string[] = [];
  let chalk = 0;

  /** Papel azul rayado y restos de tiza: se pinta una vez por tamaño. */
  function layPaper(): void {
    const f = paper.getContext("2d", { willReadFrequently: true })!;
    f.setTransform(scale, 0, 0, scale, 0, 0);
    f.fillStyle = FLOOR;
    f.fillRect(0, 0, SPACE.width, SPACE.height);
    const pick = (i: number, top: number) => hash(i) * top;
    for (let i = 0; i < 900; i++) {
      const [x, y, angle, long] = [pick(i, SPACE.width), pick(i + 1000, SPACE.height), pick(i + 2000, 6.3), 2 + pick(i + 3000, 5)];
      f.strokeStyle = i % 3 ? "#234c94" : "#3868b8";
      f.lineWidth = 0.8;
      f.beginPath();
      f.moveTo(x, y);
      f.lineTo(x + long * Math.cos(angle), y + long * Math.sin(angle));
      f.stroke();
    }
    f.strokeStyle = "#ffffff14";
    f.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const [x, y] = [pick(i + 50, SPACE.width), pick(i + 60, SPACE.height)];
      f.lineWidth = 8 + pick(i + 70, 14);
      f.beginPath();
      f.moveTo(x, y);
      f.quadraticCurveTo(x - 60 + pick(i + 80, 120), y - 30 + pick(i + 90, 60), x - 120 + pick(i + 100, 240), y - 50 + pick(i + 110, 100));
      f.stroke();
    }
  }

  function resize(zoom: number): void {
    if (Math.abs(zoom - scale) < 1e-3) return;
    scale = zoom;
    for (const each of [canvas, paper, page]) {
      each.width = Math.round(SPACE.width * scale);
      each.height = Math.round(SPACE.height * scale);
    }
    layPaper();
    shot = new ImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(shot.data.buffer);
    sheet = new Uint32Array(pixels.length);
    dots = Array.from({ length: DOT_SIZES }, (_, i) => dotOf(((i + 1) / DOT_SIZES) * DOT_MOST * scale));
    written = "-";
    stale = true;
  }

  function dotOf(r: number): { side: number; cover: Float32Array } {
    const side = 2 * Math.ceil(r + 0.5) + 1;
    const middle = (side - 1) / 2;
    const cover = Float32Array.from({ length: side * side }, (_, k) =>
      Math.min(1, Math.max(0, r + 0.5 - Math.hypot((k % side) - middle, Math.floor(k / side) - middle))));
    return { side, cover };
  }

  /** El polvo de cada celda, difuminado: la nube sale redonda y no a cuadros. */
  function blur(): void {
    fog.set(game.density);
    const mix = (from: Float32Array, to: Float32Array, step: number, first: (r: number, c: number) => boolean, last: (r: number, c: number) => boolean) => {
      for (let r = 0, k = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++, k++) to[k] = (from[first(r, c) ? k : k - step]! + 2 * from[k]! + from[last(r, c) ? k : k + step]!) / 4;
      }
    };
    for (let pass = 0; pass < 2; pass++) {
      mix(fog, half, 1, (_, c) => c === 0, (_, c) => c === COLS - 1);
      mix(half, fog, COLS, (r) => r === 0, (r) => r === ROWS - 1);
    }
  }
  function thickness(x: number, y: number): number {
    const u = Math.min(COLS - 1.001, Math.max(0, x / UNIT / CELL - 0.5));
    const v = Math.min(ROWS - 1.001, Math.max(0, y / UNIT / CELL - 0.5));
    // Sin arreglos intermedios: se llama miles de veces por cuadro y cada uno sería basura.
    const c = Math.floor(u);
    const r = Math.floor(v);
    const s = u - c;
    const t = v - r;
    const k = r * COLS + c;
    return ((fog[k]! * (1 - s) + fog[k + 1]! * s) * (1 - t) + (fog[k + COLS]! * (1 - s) + fog[k + COLS + 1]! * s) * t) / 6.5;
  }

  /** La trama de puntos: solo cambia cuando el polvo se mueve. */
  function print(across: number): void {
    stale = false;
    blur();
    writeHint();
    sheet.set(blank);
    const wide = canvas.width;
    const high = canvas.height;
    for (let j = 0, y = 3; y < SPACE.height; y += DOT_GAP, j++) {
      for (let x = j % 2 ? 6 : 3; x < across; x += DOT_GAP) {
        const d = thickness(x, y);
        if (d < 0.16) continue;
        // Cuanto más polvo junto, más gordo el punto. Amarillo cuando está a punto de prender.
        const tint = d < 0.7 ? THIN : THICK;
        const { side, cover } = dots[Math.min(DOT_SIZES - 1, Math.floor(((0.5 + d * 2.6) / DOT_MOST) * DOT_SIZES))]!;
        const left = Math.round(x * scale) - (side - 1) / 2;
        const top = Math.round(y * scale) - (side - 1) / 2;
        for (let k = 0, row = top; row < top + side; row++) {
          for (let col = left; col < left + side; col++, k++) {
            const share = cover[k]!;
            if (!share || col < 0 || row < 0 || col >= wide || row >= high) continue;
            const at = row * wide + col;
            sheet[at] = blend(sheet[at]!, tint, share);
          }
        }
      }
    }
  }

  /** Las pistas están escritas con tiza en el fondo, y se borran cuando haces lo que piden. */
  function writeHint(): void {
    const next = !game.born ? ["Aprieta y junta el polvo"]
      : !game.supernovas ? ["Llévale más polvo:", `con ${SUPERNOVA_MASS} estalla`]
        : game.planetsOpen && !game.levels.planeta ? ["Suelta una canica", "en una estrella"] : [];
    const same = next.join() === hint.join();
    if (!same && chalk <= 0) hint = next;
    chalk = Math.min(1, Math.max(0, chalk + (hint.length && same ? 0.08 : -0.08)));
    const width = game.width * UNIT;
    const text = chalk > 0 && width >= 270 ? hint : [];
    const now = text.length ? `${text.join()} ${chalk.toFixed(2)} ${width.toFixed(0)}` : "";
    if (now === written) return;
    written = now;
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.drawImage(paper, 0, 0);
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    ink.fillStyle = `rgb(244 243 234 / ${0.6 * chalk})`;
    ink.font = HINT.font;
    ink.textAlign = "center";
    text.forEach((line, i) => ink.fillText(line, width / 2, HINT.bottom + (i - text.length + 1) * HINT.line, width - 20));
    blank = new Uint32Array(ink.getImageData(0, 0, page.width, page.height).data.buffer);
  }

  function lookOf(star: Star, now: number): Look {
    let look = looks.get(star);
    if (!look) {
      look = { seed: Math.floor(hash(star.x + star.y * 7) * 1000), since: now, mass: star.mass, fed: 0 };
      looks.set(star, look);
    }
    look.fed = Math.max(0, look.fed - 0.05);
    if (star.mass > look.mass) look.fed = 1;
    look.mass = star.mass;
    return look;
  }

  // Se traza en cada cuadro a propósito: guardar la silueta y moverla ensucia más memoria que volver a trazarla.
  function rays(color: string, x: number, y: number, r: number, count: number, long: number, seed: number, turn: number): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    traceRays(ctx, x, y, r, count, long, seed, turn);
    ctx.closePath();
    ctx.fill();
  }
  const disc = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  };

  function drawStar(star: Star, now: number): void {
    const { seed, since, fed } = lookOf(star, now);
    const beat = calm.matches ? 0 : Math.floor(now / 170);
    const { mass, fixed } = star;
    const big = mass >= SUPERNOVA_MASS;
    // Al final de su vida, las grandes se hinchan y tiemblan; las pequeñas se apagan.
    const dying = star.spent > 0.72 && !fixed ? (star.spent - 0.72) / 0.28 : 0;
    const r = starSize(mass) * (1 + 0.3 * dying * (big ? 1 : -0.6)) * Math.min(1, ((now - since) / 1000) * 4 + 0.2);
    let [x, y] = [star.x * UNIT, star.y * UNIT];
    if (dying && big && !calm.matches) {
      x += Math.sin(beat * 9 + seed) * 1.6 * dying;
      y += Math.cos(beat * 7) * 1.2 * dying;
    }
    const count = mass < 100 ? 9 : big ? 16 : 12;
    const long = 1.45 + 0.25 * fed + (game.under(star) ? 0.4 : 0);
    const wobble = seed + (fixed ? 0 : beat * 31);
    rays(RED, x + 1.8, y + 1.8, r * 1.08, count, long, wobble, seed);
    rays(mass < 100 ? "#ff8a3d" : big ? "#fffbe0" : "#ffcf3a", x, y, r, count, long, wobble, seed);
    disc(x, y, r * 0.86, big ? YELLOW : mass < 100 ? "#ffb44a" : "#ffe27a");
    if (mass >= 120) drawFace(x, y, r, seed, now, dying);
    if (!fixed) return;
    const top = y - r * 0.6;
    ctx.fillStyle = "#18224655";
    ctx.beginPath();
    ctx.ellipse(x + 5, top + 7, 7, 5, 0.6, 0, 7);
    ctx.fill();
    disc(x, top, 7, RED);
    disc(x - 1.5, top - 1.5, 3.8, "#f0705f");
  }

  function drawFace(x: number, y: number, r: number, seed: number, now: number, dying: number): void {
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = Math.max(1.1, r * 0.09);
    ctx.lineCap = "round";
    const shut = dying > 0.45 || (!calm.matches && hash(seed + Math.floor(now / 180)) > 0.965);
    for (const side of [-1, 1]) {
      const eye = x + side * r * 0.33;
      ctx.beginPath();
      if (shut) {
        ctx.moveTo(eye - r * 0.13, y - r * 0.08);
        ctx.lineTo(eye + r * 0.13, y - r * 0.08);
        ctx.stroke();
      } else {
        ctx.ellipse(eye, y - r * 0.1, r * 0.075, r * 0.11, 0, 0, 7);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.05);
    ctx.lineTo(x - r * 0.07, y + r * 0.16);
    ctx.lineTo(x + r * 0.05, y + r * 0.16);
    ctx.stroke();
    ctx.beginPath();
    if (dying > 0) {
      // Aguanta la respiración: boca pequeña y mofletes.
      ctx.arc(x, y + r * 0.43, r * 0.09, 0, 7);
      ctx.stroke();
      for (const side of [-1, 1]) disc(x + side * r * 0.52, y + r * 0.24, r * (0.14 + 0.12 * dying), "#e0523a99");
    } else {
      ctx.arc(x, y + r * 0.22, r * 0.27, 0.35, Math.PI - 0.35);
      ctx.stroke();
    }
  }

  function drawPlanets(now: number, after: boolean): void {
    const rings = new Map<Star, number>();
    if (!after) {
      ctx.strokeStyle = "#ffffff80";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
    }
    game.planets.forEach((planet, i) => {
      const { star } = planet;
      if (planet.held) return;
      let to = { x: planet.x * UNIT, y: planet.y * UNIT };
      if (star) {
        const ring = rings.get(star) ?? 0;
        rings.set(star, ring + 1);
        const r = starSize(star.mass) * 1.75 + 8 + ring * ORBIT_GAP;
        const [x, y] = [star.x * UNIT, star.y * UNIT];
        if (!after) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 7);
          ctx.stroke();
          return;
        }
        const angle = i * 2.4 + (calm.matches ? 0 : (now / 1000) * (0.5 + 0.5 * hash(i)) * (i % 2 ? 1 : -1));
        to = { x: x + r * Math.cos(angle), y: y + r * Math.sin(angle) };
      }
      if (!after) return;
      // Al cambiar de estrella va rodando, no salta.
      const at = marbles.get(planet) ?? { ...to };
      const far = Math.hypot(to.x - at.x, to.y - at.y);
      const share = far < 4 ? 1 : 0.18;
      at.x += (to.x - at.x) * share;
      at.y += (to.y - at.y) * share;
      marbles.set(planet, at);
      disc(at.x + 2, at.y + 2.5, MARBLE, "#18224666");
      marble(ctx, at.x, at.y, MARBLE, i);
    });
    ctx.setLineDash([]);
  }

  /** El agujero negro es una quemadura: por él se ve tu escritorio. */
  function drawHole(now: number): void {
    const { hole } = game;
    if (!hole) return void (holeSeed = Math.floor(now) % 997);
    const grow = Math.min(1, (HOLE_SECONDS - hole.left) * 3 + 0.05, hole.left * 2);
    const [x, y] = [hole.x * UNIT, hole.y * UNIT];
    const edge = (r: number, seed: number) => {
      ctx.beginPath();
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * 2 * Math.PI;
        const reach = r * Math.max(0, grow) * (0.86 + 0.28 * hash(seed + i));
        ctx.lineTo(x + reach * Math.cos(angle), y + reach * Math.sin(angle));
      }
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = "#1a2c57";
    edge(28, holeSeed);
    ctx.fillStyle = "#4a2413";
    edge(22, holeSeed + 9);
    ctx.fillStyle = "#ff7a2d";
    edge(18, holeSeed + (calm.matches ? 0 : Math.floor(now / 120)));
    ctx.globalCompositeOperation = "destination-out";
    edge(16, holeSeed + 9);
    ctx.globalCompositeOperation = "source-over";
  }

  function drawDust(k: number, across: number): void {
    const { dust, levels } = game;
    pixels.set(sheet);
    // Cada nivel de la tiza de color tiñe parte del polvo que aún era blanco.
    const tinted = 1 - 0.9 ** levels.denso;
    const wide = canvas.width;
    const high = canvas.height;
    const edge = Math.min(wide, across * scale);
    for (let i = 0; i < dust.count; i++) {
      const tint = dust.hot[i]! > 0 ? HOT : (i * 0.618034) % 1 < tinted ? TINTED : WHITE;
      const size = (1.2 + (i % 5) * 0.26) * scale;
      // En la caja guardada un grano no llega a un píxel: se pone más tenue.
      const side = Math.max(1, Math.round(size));
      const share = Math.min(1, (size * size) / (side * side));
      const left = Math.round((dust.fromX[i]! + (dust.x[i]! - dust.fromX[i]!) * k) * UNIT * scale - side / 2);
      const top = Math.round((dust.fromY[i]! + (dust.y[i]! - dust.fromY[i]!) * k) * UNIT * scale - side / 2);
      for (let row = Math.max(0, top); row < top + side && row < high; row++) {
        for (let col = Math.max(0, left); col < left + side && col < edge; col++) {
          const at = row * wide + col;
          pixels[at] = share === 1 ? tint.solid : blend(pixels[at]!, tint, share);
        }
      }
    }
    ctx.putImageData(shot, 0, 0);
  }

  const progress = (now: number) => Math.min(1, Math.max(0, (now - movedAt) / movedFor));

  return {
    /** Tras cada movimiento del polvo, con lo que duró en segundos. */
    moved(now: number, seconds: number): void {
      movedAt = now;
      movedFor = Math.max(16, seconds * 1000);
      stale = true;
    },
    /** Ancho del cajón a la vista, entre los dos últimos movimientos. */
    width: (now: number): number => game.fromWidth + (game.width - game.fromWidth) * progress(now),
    draw(now: number, { mini, zoom, finger, magnet: tool }: Scene): void {
      resize(zoom);
      const across = mini ? TUCKED.slit : SPACE.width;
      if (stale) print(Math.min(across, game.width * UNIT));
      drawDust(progress(now), across);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (tool) magnet(ctx, tool.x * UNIT - GRIP.iman[0], tool.y * UNIT - GRIP.iman[1]);
      drawPlanets(now, false);
      for (const star of game.stars) if (star.x * UNIT < across + 60) drawStar(star, now);
      drawPlanets(now, true);
      drawHole(now);
      if (!finger) return;
      ctx.strokeStyle = "#ffffff80";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.arc(finger.x * UNIT, finger.y * UNIT, 15, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    /** Lo que se ve por la lupa, cuyo centro está en `at`, en unidades de la caja. */
    glass(lens: CanvasRenderingContext2D, at: Spot | null): void {
      const { width: side } = lens.canvas;
      lens.clearRect(0, 0, side, side);
      lens.fillStyle = "#e9f4f755";
      lens.fillRect(0, 0, side, side);
      if (!at) return;
      const reach = 27;
      const [x, y] = [at.x * UNIT, at.y * UNIT];
      const [left, top] = [Math.max(0, x - reach), Math.max(0, y - reach)];
      const [right, bottom] = [Math.min(game.width * UNIT, x + reach), Math.min(SPACE.height, y + reach)];
      if (right <= left || bottom <= top) return;
      const k = side / (2 * reach);
      lens.drawImage(canvas, left * scale, top * scale, (right - left) * scale, (bottom - top) * scale, (left - x + reach) * k, (top - y + reach) * k, (right - left) * k, (bottom - top) * k);
    },
    /** La estrella en ese punto de la mesa, con `margin` píxeles de más. */
    pick(x: number, y: number, margin = 8): Star | null {
      const at = toBox(x, y, game.width);
      let best: Star | null = null;
      let least = Infinity;
      for (const star of game.stars) {
        const away = Math.hypot(star.x - at.x, star.y - at.y) * UNIT;
        if (away < starSize(star.mass) * 1.4 + margin && away < least) [best, least] = [star, away];
      }
      return best;
    },
  };
}
