/** Papel recortado: tintas planas, un filo de papel crema y una línea oscura fina por fuera. */
export type Pen = CanvasRenderingContext2D;
export type Point = [number, number];

export const INK = "#1f2233";
export const PAPER = "#fbf4e2";
export const ROSA = "#d6246e";
export const CEMPA = "#f2a516";
export const AGAVE = "#2f7a63";
export const TALAVERA = "#1f4e9c";
export const WOOD = "#7a5a44";
export const WOOD_DARK = "#54392b";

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

/** Añade a `p` la envolvente de dos círculos: con dos o tres se arma un cuerpo sin esquinas. */
export function hull(p: Path2D, ax: number, ay: number, ar: number, bx: number, by: number, br: number): void {
  const d = Math.hypot(bx - ax, by - ay);
  if (d <= Math.abs(ar - br) + 1e-6) {
    const [x, y, r] = ar > br ? [ax, ay, ar] : [bx, by, br];
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, TAU);
    p.closePath();
    return;
  }
  const turn = Math.atan2(by - ay, bx - ax);
  const k = Math.acos((ar - br) / d);
  p.moveTo(ax + ar * Math.cos(turn + k), ay + ar * Math.sin(turn + k));
  p.arc(ax, ay, ar, turn + k, turn - k + TAU);
  p.arc(bx, by, br, turn - k, turn + k);
  p.closePath();
}

/**
 * Un dibujo se pinta tres veces con las mismas órdenes: línea de fuera, filo de papel y tintas.
 * Así todo lo que se toca comparte un solo contorno, como un recorte.
 */
export class Brush {
  readonly c: Pen;
  /** Grosor del borde en esta pasada; 0 al poner las tintas. */
  edge = 0;
  private edgeColor = INK;
  /** Una sola tinta: la silueta de quien aún no conoces. */
  flat: string | null = null;

  constructor(c: Pen) {
    this.c = c;
  }

  get inking(): boolean {
    return this.edge === 0;
  }

  fill(p: Path2D, color: string | CanvasGradient): void {
    const { c } = this;
    if (this.edge) {
      c.lineWidth = this.edge;
      c.lineJoin = "round";
      c.strokeStyle = this.edgeColor;
      c.stroke(p);
    } else {
      c.fillStyle = this.flat ?? color;
      c.fill(p);
    }
  }

  line(p: Path2D, width: number, color: string): void {
    const { c } = this;
    c.lineCap = c.lineJoin = "round";
    c.lineWidth = width + this.edge;
    c.strokeStyle = this.edge ? this.edgeColor : (this.flat ?? color);
    c.stroke(p);
  }

  /** Detalles dentro de una pieza: no llegan al borde ni se ven en la silueta. */
  inside(p: Path2D, paint: (c: Pen) => void): void {
    if (this.edge || this.flat) return;
    this.c.save();
    this.c.clip(p);
    paint(this.c);
    this.c.restore();
  }

  /** Detalles sueltos por encima. */
  detail(paint: (c: Pen) => void): void {
    if (this.edge || this.flat) return;
    this.c.save();
    paint(this.c);
    this.c.restore();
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

  /** `scale` es la escala con la que ya se dibuja: el borde mide siempre lo mismo en pantalla. */
  cut(paint: () => void, { paper = 2.2, ink = 0.9, scale = 1, paperColor = PAPER, inkColor = INK } = {}): void {
    if (ink) {
      this.edge = (2 * (paper + ink)) / scale;
      this.edgeColor = inkColor;
      paint();
    }
    if (paper) {
      this.edge = (2 * paper) / scale;
      this.edgeColor = paperColor;
      paint();
    }
    this.edge = 0;
    paint();
  }
}

export function dot(c: Pen, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

export function dash(c: Pen, color: string, width: number, ...points: Point[]): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
