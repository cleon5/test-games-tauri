/** Dibujo animado: color plano, una sombra dura y contorno de tinta. */
export type Ctx = CanvasRenderingContext2D;
export type Tone = readonly [light: string, dark: string];
export const INK = "#2b1638";
export const TAU = Math.PI * 2;

/** Color entre `a` y `b`, los dos como `#rrggbb`. */
export function mix(a: string, b: string, t: number): string {
  const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t)).join(",")})`;
}

interface InkOptions {
  w?: number;
  dx?: number;
  dy?: number;
  line?: string;
}
/** Forma con contorno. Con `dark`, la luz va corrida hacia `dx`, `dy` y lo que deja es la sombra. */
export function ink(c: Ctx, path: Path2D, light: string, dark: string | null = null, { w = 3.4, dx = -3.5, dy = -3.5, line = INK }: InkOptions = {}): void {
  if (dark) {
    c.save();
    c.clip(path);
    c.fillStyle = dark;
    c.fill(path);
    c.translate(dx, dy);
    c.fillStyle = light;
    c.fill(path);
    c.restore();
  } else {
    c.fillStyle = light;
    c.fill(path);
  }
  outline(c, path, w, line);
}
export function outline(c: Ctx, path: Path2D, w = 3.4, line = INK): void {
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = w;
  c.strokeStyle = line;
  c.stroke(path);
}

export function circle(x: number, y: number, r: number): Path2D {
  return oval(x, y, r, r);
}
export function oval(x: number, y: number, rx: number, ry: number, angle = 0): Path2D {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, angle, 0, TAU);
  return p;
}
export function box(x: number, y: number, w: number, h: number, r = 4): Path2D {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}
export function poly(...points: (readonly [number, number])[]): Path2D {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
export function starPath(x: number, y: number, r: number, inner = 0.54, turn = 0, n = 5): Path2D {
  const points = Array.from({ length: n * 2 }, (_, i): [number, number] => {
    const angle = turn - Math.PI / 2 + (i * Math.PI) / n;
    const far = i % 2 ? r * inner : r;
    return [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
  });
  const p = new Path2D();
  const [first, last] = [points[0]!, points.at(-1)!];
  p.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
  points.forEach((v, i) => {
    const next = points[(i + 1) % points.length]!;
    p.arcTo(v[0], v[1], next[0], next[1], i % 2 ? r * 0.08 : r * 0.2);
  });
  p.closePath();
  return p;
}

export function dot(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
/** Un trazo curvo de punta a punta, tirando hacia el punto del medio. */
export function curve(c: Ctx, color: string, w: number, x0: number, y0: number, mx: number, my: number, x1: number, y1: number): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(mx, my, x1, y1);
  c.stroke();
}
export function line(c: Ctx, color: string, w: number, x0: number, y0: number, x1: number, y1: number): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}
/** Un lienzo aparte donde pintar una vez lo que no cambia. */
export function layer(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return [canvas, canvas.getContext("2d")!];
}
