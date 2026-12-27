/**
 * Todo es costura: parches bordados con su orillo, etiquetas tejidas e hilo.
 * Así se lee sobre cualquier ventana, clara u oscura.
 */
export type Pen = CanvasRenderingContext2D;
export type Point = readonly [number, number];

export const INK = "#201a4a";
export const SATIN = "#f5f4fb";
export const RED = "#e2322f";
export const DENIM = "#3461b3";
export const BUTTER = "#ffc93c";
export const MINT = "#54c9a5";
export const GUM = "#ff7fa8";
export const LILAC = "#a78bf0";
/** Subir y bajar, legibles sobre satén. */
export const UP = "#0b7a53";
export const DOWN = "#c4262b";
export const MUTED = "#5d5786";

export const SCRIPT = '"Segoe Script", "Segoe Print", cursive';
export const PLAIN = '"Trebuchet MS", "Segoe UI", sans-serif';

export const TAU = Math.PI * 2;
export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => t * t * (3 - 2 * t);
/** Azar fijo: el mismo número da siempre lo mismo. */
export const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 3.7) * 43758.5;
  return v - Math.floor(v);
};

export const path = (data: string): Path2D => new Path2D(data);
export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): Path2D => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, turn, 0, TAU);
  return p;
};
export const box = (x: number, y: number, w: number, h: number, r: number | number[] = 0): Path2D => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
export const poly = (...points: Point[]): Path2D => {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
};

/** Aclara u oscurece un color `#rrggbb`. */
export function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const to = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  const part = (shift: number) => Math.round(lerp((n >> shift) & 255, to, k));
  return `rgb(${part(16)} ${part(8)} ${part(0)})`;
}

let satin: HTMLCanvasElement | null = null;
/** Puntada de relleno: hilos finos en diagonal, con luz y sombra. */
function threads(c: Pen, turn: number, scale = 1): CanvasPattern {
  if (!satin) {
    satin = document.createElement("canvas");
    satin.width = satin.height = 12;
    const s = satin.getContext("2d")!;
    for (let y = 0; y < 12; y += 3) {
      s.fillStyle = "#0a044a2e";
      s.fillRect(0, y, 12, 1);
      s.fillStyle = "#ffffff30";
      s.fillRect(0, y + 1.4, 12, 1);
    }
    s.fillStyle = "#0a044a1c";
    s.fillRect(0, 0, 0.8, 6);
    s.fillRect(6, 6, 0.8, 6);
  }
  const pattern = c.createPattern(satin, "repeat")!;
  pattern.setTransform(new DOMMatrix().rotate(turn).scale(0.62 * scale));
  return pattern;
}

/**
 * Un parche se pinta tres veces con las mismas órdenes: línea de fuera, orillo y relleno.
 * Todas sus piezas comparten un solo orillo, como un bordado recortado.
 */
export class Patch {
  readonly c: Pen;
  private pass: "ink" | "edge" | "fill" = "fill";
  private width = 0;
  private color = SATIN;

  constructor(c: Pen) {
    this.c = c;
  }

  fill(p: Path2D, color: string, turn = 35): void {
    const { c } = this;
    if (this.pass === "fill") {
      c.fillStyle = color;
      c.fill(p);
      c.fillStyle = threads(c, turn);
      c.fill(p);
      return;
    }
    c.lineJoin = c.lineCap = "round";
    c.lineWidth = this.width;
    c.strokeStyle = this.pass === "ink" ? INK : this.color;
    c.stroke(p);
    if (this.pass === "edge") this.overlock(p, this.width);
  }

  line(p: Path2D, width: number, color: string): void {
    const { c } = this;
    c.lineJoin = c.lineCap = "round";
    c.lineWidth = width + (this.pass === "fill" ? 0 : this.width);
    c.strokeStyle = this.pass === "fill" ? color : this.pass === "ink" ? INK : this.color;
    c.stroke(p);
    if (this.pass === "edge") this.overlock(p, width + this.width);
  }

  /** Las puntadas del orillo, atravesadas a la línea. */
  private overlock(p: Path2D, width: number): void {
    const { c } = this;
    c.lineCap = "butt";
    c.lineWidth = width;
    c.strokeStyle = "#1a0f5533";
    c.setLineDash([0.7, 1.5]);
    c.stroke(p);
    c.setLineDash([]);
  }

  /** Detalles por encima: no llegan al orillo. */
  detail(paint: (c: Pen) => void): void {
    if (this.pass !== "fill") return;
    this.c.save();
    paint(this.c);
    this.c.restore();
  }
  inside(p: Path2D, paint: (c: Pen) => void): void {
    this.detail((c) => {
      c.clip(p);
      paint(c);
    });
  }

  at(x: number, y: number, turn: number, sx: number, sy: number, paint: () => void): void {
    const { c } = this;
    c.save();
    c.translate(x, y);
    if (turn) c.rotate(turn);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
    paint();
    c.restore();
  }

  sew(paint: () => void, { edge = 2.4, ink = 0.9, color = SATIN } = {}): void {
    this.color = color;
    this.pass = "ink";
    this.width = 2 * (edge + ink);
    paint();
    this.pass = "edge";
    this.width = 2 * edge;
    paint();
    this.pass = "fill";
    paint();
  }
}
/** Atajo para una pieza suelta. */
export function patch(c: Pen, paint: (p: Patch) => void, options: { edge?: number; ink?: number; color?: string; /** Alto de la pieza: le da luz arriba y sombra abajo. */ tall?: number } = {}): void {
  const p = new Patch(c);
  p.sew(() => paint(p), options);
  const { tall } = options;
  if (!tall) return;
  const light = c.createLinearGradient(0, -tall, 0, 0);
  light.addColorStop(0, "#ffffff52");
  light.addColorStop(0.4, "#ffffff00");
  light.addColorStop(0.55, "#120a4500");
  light.addColorStop(1, "#120a4560");
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = light;
  c.fillRect(-400, -tall - 10, 800, tall + 24);
  c.restore();
}

export function dot(c: Pen, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
export function stitch(c: Pen, color: string, width: number, ...points: Point[]): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
export function strokePath(c: Pen, p: Path2D, color: string, width: number, dash?: number[]): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = dash ? "butt" : "round";
  c.lineJoin = "round";
  if (dash) c.setLineDash(dash);
  c.stroke(p);
  if (dash) c.setLineDash([]);
}

export interface TextOptions {
  align?: CanvasTextAlign;
  weight?: number;
  script?: boolean;
  /** Filo claro para leerse fuera de una etiqueta. */
  halo?: boolean;
  fit?: number;
}
export function write(c: Pen, text: string, x: number, y: number, size: number, color: string, { align = "center", weight = 700, script = false, halo = false, fit }: TextOptions = {}): void {
  c.font = `${weight} ${size}px ${script ? SCRIPT : PLAIN}`;
  c.textAlign = align;
  if (halo) {
    c.lineJoin = "round";
    c.lineWidth = 5.4;
    c.strokeStyle = INK;
    c.strokeText(text, x, y, fit);
    c.lineWidth = 3.8;
    c.strokeStyle = SATIN;
    c.strokeText(text, x, y, fit);
  }
  c.fillStyle = color;
  c.fillText(text, x, y, fit);
}
export const measure = (c: Pen, text: string, size: number, options: TextOptions = {}): number => {
  c.font = `${options.weight ?? 700} ${size}px ${options.script ? SCRIPT : PLAIN}`;
  return c.measureText(text).width;
};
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
  return [...lines, line];
}

/** Retazo de satén cosido por todo el borde: el fondo de fichas y carteles. */
export function label(c: Pen, x: number, y: number, w: number, h: number, { color = SATIN, thread = RED, sewn = true } = {}): void {
  slab(c, x, y, w, h, 7, color, 3);
  const p = box(x, y, w, h, 7);
  // Trama del satén: canto brillante arriba y vetas casi invisibles.
  c.save();
  c.clip(p);
  c.fillStyle = "#ffffffa0";
  c.fillRect(x, y, w, 2);
  c.fillStyle = "#2a1f7a0d";
  for (let i = 3; i < h; i += 3) c.fillRect(x, y + i, w, 1);
  c.restore();
  if (sewn) strokePath(c, box(x + 4, y + 4, w - 8, h - 8, 4), thread, 1.5, [4, 3]);
}
/** Pieza gruesa: contorno de tinta y un canto por debajo. */
export function slab(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string, deep: number, side = "#120a45"): void {
  c.lineJoin = "round";
  c.lineWidth = 4;
  c.strokeStyle = INK;
  c.stroke(box(x, y, w, h + deep, r));
  c.fillStyle = side;
  c.fill(box(x, y, w, h + deep, r));
  c.fillStyle = color;
  c.fill(box(x, y, w, h, r));
}
/** Botón que se hunde al señalarlo. `y` y `h` son los de la cara levantada. */
export function key(c: Pen, x: number, y: number, w: number, h: number, color: string, down = false): number {
  const deep = 4;
  const sink = down ? 2 : 0;
  slab(c, x, y + sink, w, h, 8, color, deep - sink, shade(color, -0.38));
  c.fillStyle = "#ffffff66";
  c.fill(box(x + 4, y + sink + 2, w - 8, 3, 1.5));
  return sink;
}
/** Cinta de color con el título de una ficha. */
export function ribbon(c: Pen, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fill(box(x, y, w, h, [7, 7, 0, 0]));
  c.fillStyle = "#ffffff2e";
  c.fill(box(x, y, w, h * 0.42, [7, 7, 0, 0]));
  c.fillStyle = INK;
  c.fillRect(x, y + h, w, 2);
  strokePath(c, path(`M${x + 5} ${y + h - 3.4}H${x + w - 5}`), "#ffffff9c", 1.2, [4, 3]);
}
/** Números y gritos del juego: gordos, con contorno y canto. */
export const HEAVY = '"Segoe UI Black", "Arial Black", "Trebuchet MS", sans-serif';
export function shout(c: Pen, text: string, x: number, y: number, size: number, color = BUTTER, align: CanvasTextAlign = "center"): void {
  c.font = `900 ${size}px ${HEAVY}`;
  c.textAlign = align;
  c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = INK;
  c.lineWidth = size * 0.27;
  c.strokeText(text, x, y);
  c.strokeText(text, x, y + size * 0.1);
  const glow = c.createLinearGradient(0, y - size * 0.75, 0, y);
  glow.addColorStop(0.2, "#ffffff");
  glow.addColorStop(0.75, color);
  c.fillStyle = glow;
  c.fillText(text, x, y);
}
export const shoutWidth = (c: Pen, text: string, size: number): number => {
  c.font = `900 ${size}px ${HEAVY}`;
  return c.measureText(text).width;
};
export function star(x: number, y: number, r: number, points = 5, inner = 0.48, turn = -Math.PI / 2): Path2D {
  return poly(...Array.from({ length: points * 2 }, (_, i): Point => {
    const a = turn + (i * Math.PI) / points;
    const k = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k];
  }));
}

/** Botón de coser: la moneda del primer mundo. */
export function button(c: Pen, x: number, y: number, r: number, color = BUTTER, turn = 0.4): void {
  dot(c, x, y, r + 1, INK);
  dot(c, x, y, r, color);
  c.lineWidth = Math.max(0.8, r * 0.16);
  c.strokeStyle = "#1a0f5540";
  c.beginPath();
  c.arc(x, y, r * 0.7, 0, TAU);
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * TAU) / 4;
    dot(c, x + Math.cos(a) * r * 0.32, y + Math.sin(a) * r * 0.32, Math.max(0.7, r * 0.14), INK);
  }
}

/** Aguja con el ojo atrás y punta hacia donde va el precio. */
export function needle(c: Pen, x: number, y: number, turn: number, long: number, color: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  const p = path(`M-1 -1.5Q-2.6 0 -1 1.5L3 1.7L${long} 0L3 -1.7Z`);
  c.lineJoin = "round";
  c.lineWidth = 2;
  c.strokeStyle = INK;
  c.stroke(p);
  c.fillStyle = "#eef1fb";
  c.fill(p);
  stitch(c, color, 1, [0.4, 0], [2.6, 0]);
  c.restore();
}
