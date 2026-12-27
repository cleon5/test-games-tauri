import type { Season, Species } from "./balance.ts";
import { seededRandom } from "./random.ts";
import type { Limb, Pad, Point, Skeleton } from "./shape.ts";

/** Tinta de la plancha clave: casi negra, tirando a azul. */
export const INK = "#1b2333";

export interface TreeLook {
  seed: number;
  species: Species;
  pot: number;
  leaves: number;
  blooming: boolean;
  season: Season | null;
  /** Rama donde anida el pájaro. */
  nest: number | null;
  /** Ramas que se irían con el corte. */
  marked?: ReadonlySet<number>;
}

type Tones = [dark: string, mid: string, light: string];

const FOLIAGE: Record<string, Tones> = {
  olmo: ["#2c5a45", "#4d8a57", "#a3c96f"],
  olmoOtoño: ["#8a5a1f", "#cf9433", "#f4d469"],
  pino: ["#153f40", "#22665a", "#6fae86"],
  cerezo: ["#3d6647", "#6a9a5c", "#b4cf83"],
  flor: ["#c4668b", "#f0a4bb", "#fff0f1"],
  arce: ["#8a1d2e", "#cc3930", "#f78d50"],
  arceOtoño: ["#a3231f", "#ea5524", "#ffbf4d"],
};
const BARK: Record<Species, Tones> = {
  olmo: ["#3b2f30", "#6d5647", "#a18468"],
  pino: ["#40262a", "#844f3c", "#bd8259"],
  cerezo: ["#33232f", "#65424a", "#9c7272"],
  arce: ["#373339", "#6d6764", "#a69e92"],
};

function tonesOf({ species, season, blooming }: TreeLook): Tones {
  if (species === "cerezo") return FOLIAGE[blooming || season === "primavera" ? "flor" : season === "otoño" ? "arce" : "cerezo"]!;
  if (species === "pino") return FOLIAGE.pino!;
  return FOLIAGE[season === "otoño" ? `${species}Otoño` : species]!;
}

/** Contorno festoneado de una copa, plana por abajo. */
function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, random: () => number): void {
  const lobes = Math.max(6, Math.round(5 + rx / 3));
  const turn = random() * 6.28;
  const at = (i: number, out: number): Point => {
    const a = turn + (i / lobes) * Math.PI * 2;
    const s = Math.sin(a);
    return [x + Math.cos(a) * rx * out, y + s * ry * out * (s > 0 ? 0.55 : 1)];
  };
  ctx.beginPath();
  ctx.moveTo(...at(0, 0.94));
  for (let i = 0; i < lobes; i++) ctx.quadraticCurveTo(...at(i + 0.5, 1.18 + random() * 0.24), ...at(i + 1, 0.94));
  ctx.closePath();
}

/** Una línea que se afina de `from` a `to`. */
function taper(ctx: CanvasRenderingContext2D, points: Point[], from: number, to: number, flare = 0): void {
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = i / (points.length - 1);
    const w = (from + (to - from) * t ** 0.8) / 2 * (1 + flare * Math.max(0, 1 - t * 7) ** 2);
    const [nx, ny] = [(-(b[1] - a[1]) / length) * w, ((b[0] - a[0]) / length) * w];
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  const smooth = (line: Point[]) => {
    for (let i = 1; i < line.length - 1; i++) {
      const [p, q] = [line[i]!, line[i + 1]!];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.lineTo(...line.at(-1)!);
  };
  ctx.beginPath();
  ctx.moveTo(...left[0]!);
  smooth(left);
  ctx.lineTo(...right[0]!);
  smooth(right);
  ctx.closePath();
}

/** Mancha de hoja de cada especie, centrada en el origen. */
function leaf(ctx: CanvasRenderingContext2D, species: Species | "flor", size: number): void {
  if (species === "pino") {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.27;
      ctx.moveTo(0, size * 0.35);
      ctx.lineTo(Math.sin(a) * size * 1.25, size * 0.35 - Math.cos(a) * size * 1.25);
    }
    return;
  }
  const points = species === "flor" ? 5 : species === "arce" ? 5 : 0;
  if (!points) {
    ctx.ellipse(0, 0, size * 0.72, size * 0.4, -0.5, 0, 6.29);
    return;
  }
  for (let i = 0; i <= points * 2; i++) {
    const a = (i / points) * Math.PI - Math.PI / 2;
    const r = i % 2 ? size * (species === "flor" ? 0.44 : 0.3) : size * 0.78;
    if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
}

function drawPad(ctx: CanvasRenderingContext2D, pad: Pad, look: TreeLook, k: number, count: number, far: boolean, line: number): void {
  const random = seededRandom(look.seed ^ Math.imul(pad.branch + 2, 7919));
  const [dark, mid, light] = tonesOf(look);
  const flower = tonesOf(look) === FOLIAGE.flor;
  const bare = look.season === "invierno" && look.species !== "pino";
  const [x, y] = [pad.x * k, -pad.y * k];
  const [rx, ry] = [pad.rx * k, pad.ry * k * (look.species === "pino" ? 0.8 : 1)];
  if (!bare) {
    cloud(ctx, x, y, rx, ry, random);
    ctx.fillStyle = far ? dark : mid;
    ctx.fill();
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // La sombra de abajo, que en las estampas es un segundo tono plano.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(x + rx * 0.12, y + ry * 0.95, rx * 1.25, ry * 0.85, 0, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }
  // Una mancha por cada hoja que tiene de verdad.
  const shown = bare ? Math.ceil(count * 0.25) : count;
  const size = Math.max(1.5, k * 2.7);
  ctx.fillStyle = far ? mid : light;
  ctx.strokeStyle = far ? mid : light;
  ctx.lineWidth = Math.max(0.6, k * 0.42);
  for (let i = 0; i < shown; i++) {
    const a = i * 2.4 + random() * 0.7;
    const r = Math.sqrt((i + 0.6) / 11);
    ctx.save();
    ctx.translate(x + Math.cos(a) * rx * 0.86 * r, y - ry * 0.16 + Math.sin(a) * ry * 0.7 * r);
    ctx.rotate(look.species === "pino" ? (random() - 0.5) * 0.7 : random() * 6.28);
    ctx.beginPath();
    leaf(ctx, flower ? "flor" : look.species, size * (0.8 + random() * 0.4));
    if (look.species === "pino") ctx.stroke();
    else ctx.fill();
    ctx.restore();
  }
  if (look.season === "invierno") {
    ctx.beginPath();
    ctx.ellipse(x, y - ry * (bare ? 0 : 0.62), rx * (bare ? 0.4 : 0.74), Math.max(1.4, ry * (bare ? 0.16 : 0.36)), 0, Math.PI, 0);
    ctx.quadraticCurveTo(x, y - ry * (bare ? 0 : 0.42), x - rx * (bare ? 0.4 : 0.74), y - ry * (bare ? 0 : 0.62));
    ctx.fillStyle = "#f4f8fb";
    ctx.fill();
  }
}

function drawLimb(ctx: CanvasRenderingContext2D, limb: Limb, bark: Tones, k: number, line: number, marked: boolean): void {
  const points = limb.points.map(([x, y]): Point => [x * k, -y * k]);
  taper(ctx, points, Math.max(1.4, limb.width * k), Math.max(0.8, k * 0.8));
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = marked ? "#e0402f" : bark[1];
  ctx.fill();
}

function drawTrunk(ctx: CanvasRenderingContext2D, { trunk, trunkWidth }: Skeleton, look: TreeLook, k: number, line: number): void {
  const [dark, mid, light] = BARK[look.species];
  const points = trunk.map(([x, y]): Point => [x * k, -y * k]);
  points[0] = [points[0]![0], 1.5 * k];
  const width = trunkWidth * k;
  taper(ctx, points, width, Math.max(1.2, 1.7 * k), 0.75);
  ctx.lineWidth = line * 1.25;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = mid;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Luz por la izquierda, sombra por la derecha.
  const shifted = (by: number) => points.map(([x, y]): Point => [x + by, y]);
  taper(ctx, shifted(width * 0.42), width * 0.6, k * 0.8, 0.8);
  ctx.fillStyle = dark;
  ctx.fill();
  taper(ctx, shifted(-width * 0.4), width * 0.22, k * 0.5, 0.8);
  ctx.fillStyle = light;
  ctx.fill();
  const random = seededRandom(look.seed ^ 77);
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(0.5, k * 0.45);
  for (let i = 0; i < 16; i++) {
    const t = random() * 0.8;
    const [x, y] = points[Math.floor(t * (points.length - 1))]!;
    const w = width * (1 - t * 0.8);
    const at = x + (random() - 0.5) * w;
    ctx.beginPath();
    // El cerezo tiene la corteza rayada a lo ancho.
    if (look.species === "cerezo") {
      ctx.moveTo(at - w * 0.2, y);
      ctx.lineTo(at + w * 0.2, y + k * 0.4);
    } else {
      ctx.moveTo(at, y);
      ctx.quadraticCurveTo(at + k * (random() * 2 - 1), y - k * 3, at + k * (random() * 1.6 - 0.8), y - k * (4 + random() * 4));
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Medidas de cada maceta, en unidades de árbol: medio ancho arriba, medio ancho abajo y alto. */
export const POT_SIZE: [top: number, bottom: number, height: number][] = [[14, 10, 15], [18, 14, 16], [27, 23, 11], [31, 27, 12], [40, 30, 9]];

function drawPot(ctx: CanvasRenderingContext2D, pot: number, k: number, line: number, winter: boolean): void {
  const [top, bottom, height] = POT_SIZE[pot]!.map((v) => v * k) as [number, number, number];
  const [body, shade, glint] = ([
    ["#b5603f", "#8a3f32", "#d98a5f"], ["#4a5a78", "#303d5a", "#7287a6"], ["#2f6f9c", "#1f4c78", "#7db4cf"],
    ["#3f6a58", "#27483f", "#86ac8b"], ["#7b7f86", "#555a66", "#a9adae"],
  ] as Tones[])[pot]!;
  ctx.lineWidth = line * 1.25;
  ctx.strokeStyle = INK;
  if (pot === 4) {
    // La losa: una piedra partida, no una maceta.
    ctx.beginPath();
    ctx.moveTo(-top, 0);
    ctx.quadraticCurveTo(-top * 1.08, height * 0.7, -bottom, height);
    ctx.lineTo(bottom * 0.4, height * 0.92);
    ctx.lineTo(bottom, height);
    ctx.quadraticCurveTo(top * 1.1, height * 0.5, top, 0);
    ctx.closePath();
  } else {
    if (pot >= 2) {
      ctx.fillStyle = shade;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.rect(side * bottom * 0.72 - 2.6 * k, height * 0.9, 5.2 * k, 3 * k);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.moveTo(-top, 0);
    ctx.quadraticCurveTo(-top * 0.96, height * 0.75, -bottom, height);
    ctx.lineTo(bottom, height);
    ctx.quadraticCurveTo(top * 0.96, height * 0.75, top, 0);
    ctx.closePath();
  }
  ctx.fillStyle = body;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.fillRect(top * 0.35, 0, top, height);
  ctx.fillStyle = glint;
  ctx.fillRect(-top * 0.78, height * 0.3, top * 0.16, height * 0.45);
  ctx.restore();
  if (pot < 4) {
    ctx.beginPath();
    ctx.roundRect(-top * 1.06, -1.4 * k, top * 2.12, 3.6 * k, 1.4 * k);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.stroke();
  }
  // Musgo.
  ctx.beginPath();
  ctx.moveTo(-top * 0.92, -1 * k);
  ctx.bezierCurveTo(-top * 0.6, -4.6 * k, -top * 0.2, -2.6 * k, 0, -4 * k);
  ctx.bezierCurveTo(top * 0.3, -5 * k, top * 0.6, -2.8 * k, top * 0.92, -1 * k);
  ctx.closePath();
  ctx.fillStyle = winter ? "#eef4f7" : "#6f9a45";
  ctx.fill();
  ctx.lineWidth = line;
  ctx.stroke();
}

/** Un ojiblanco, el pájaro verde de las estampas de primavera. `size` es su largo; `facing`, -1 si mira a la izquierda. */
export function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, wing = 0, facing: 1 | -1 = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((facing * size) / 10, size / 10);
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(-7.5, 1.2);
  ctx.lineTo(-3.4, 2);
  ctx.fillStyle = "#4d7a35";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.4, 3.2, -0.2, 0, 6.29);
  ctx.fillStyle = "#8fb544";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0.8, 1.2, 3, 1.7, -0.2, 0, 6.29);
  ctx.fillStyle = "#f3eccb";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3.6, -2.4, 2.4, 0, 6.29);
  ctx.fillStyle = "#8fb544";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(5.8, -2.8);
  ctx.lineTo(8, -2);
  ctx.lineTo(5.7, -1.7);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4.3, -2.7, 1.05, 0, 6.29);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4.45, -2.7, 0.55, 0, 6.29);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-0.8, -0.6 - Math.abs(wing) * 2.4, 3.2, 1.3 + Math.abs(wing) * 1.8, -0.35 - wing, 0, 6.29);
  ctx.fillStyle = "#4d7a35";
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNest(ctx: CanvasRenderingContext2D, [x, y]: Point, k: number, line: number): void {
  const r = 5.4 * k;
  drawBird(ctx, x, y - r * 0.75, 11 * k);
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.35);
  ctx.quadraticCurveTo(x, y + r * 1.3, x + r, y - r * 0.35);
  ctx.closePath();
  ctx.fillStyle = "#a97a43";
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Punto de una rama donde se posa el nido, en unidades de árbol. */
export function nestSpot(skeleton: Skeleton, branch: number): Point | null {
  return skeleton.limbs.find((l) => l.id === branch)?.points[4] ?? null;
}

/**
 * Dibuja el árbol con la tierra en el origen. `k` son los píxeles por unidad.
 * Orden de estampa: ramas de atrás, tronco, ramas de delante y copas de arriba abajo.
 */
export function drawTree(ctx: CanvasRenderingContext2D, skeleton: Skeleton, look: TreeLook, k: number): void {
  const { limbs, pads } = skeleton;
  const line = Math.max(0.9, k * 0.5);
  const bark = BARK[look.species];
  ctx.lineJoin = ctx.lineCap = "round";
  // Una rama va detrás del tronco si lo va la primera de la que cuelga.
  const far = new Map<number, boolean>();
  for (const limb of limbs) far.set(limb.id, limb.parent < 0 ? limb.id % 3 === 1 : far.get(limb.parent) ?? false);
  const each = Math.floor(look.leaves / pads.length);
  const extra = look.leaves - each * pads.length;
  const layer = (back: boolean) => {
    for (const limb of limbs) if (far.get(limb.id) === back) drawLimb(ctx, limb, bark, k, line, look.marked?.has(limb.id) ?? false);
  };
  const crowns = (back: boolean) => {
    pads.map((pad, i) => ({ pad, count: each + (i < extra ? 1 : 0) }))
      .filter(({ pad }) => (far.get(pad.branch) ?? false) === back)
      .sort((a, b) => b.pad.y - a.pad.y)
      .forEach(({ pad, count }) => {
        ctx.globalAlpha = look.marked?.has(pad.branch) ? 0.45 : 1;
        drawPad(ctx, pad, look, k, count, back, line);
        ctx.globalAlpha = 1;
      });
  };
  drawPot(ctx, look.pot, k, line, look.season === "invierno");
  layer(true);
  crowns(true);
  drawTrunk(ctx, skeleton, look, k, line);
  layer(false);
  crowns(false);
  // Lo que se va a cortar se ve aunque lo tapen las copas.
  if (look.marked) for (const limb of limbs) if (look.marked.has(limb.id)) drawLimb(ctx, limb, bark, k, line, true);
  const spot = look.nest === null ? null : nestSpot(skeleton, look.nest);
  if (spot) drawNest(ctx, [spot[0] * k, -spot[1] * k], k, line);
}
