/** Trazos comunes de la ilustración: todo son curvas con contorno oscuro. */
export type Pen = CanvasRenderingContext2D;
export const INK = "#2b1613";

/** Azar fijo: el mismo número da siempre lo mismo. */
export const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 3.7) * 43758.5;
  return v - Math.floor(v);
};

export const d = (path: string): Path2D => new Path2D(path);
export const ellipse = (x: number, y: number, rx: number, ry = rx): Path2D => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, 7);
  return p;
};
export const rounded = (x: number, y: number, w: number, h: number, r: number | number[]): Path2D => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};

/** Relleno con contorno; con `line` 0, solo relleno. */
export function shape(c: Pen, p: Path2D, color: string | CanvasGradient, line = 0.9, edge = INK): void {
  c.fillStyle = color;
  c.fill(p);
  if (!line) return;
  c.lineWidth = line;
  c.strokeStyle = edge;
  c.lineJoin = "round";
  c.stroke(p);
}

export function stroke(c: Pen, p: Path2D, width: number, color: string, outline = 0): void {
  c.lineCap = c.lineJoin = "round";
  if (outline) {
    c.lineWidth = width + outline * 2;
    c.strokeStyle = INK;
    c.stroke(p);
  }
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(p);
}

export function fade(c: Pen, y0: number, y1: number, from: string, to: string): CanvasGradient {
  const gradient = c.createLinearGradient(0, y0, 0, y1);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  return gradient;
}

export function at(c: Pen, x: number, y: number, turn: number, size: number, paint: () => void): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  paint();
  c.restore();
}

/** Una lámpara encendida, para iluminar después lo que tiene cerca. */
export interface Light {
  x: number;
  y: number;
  r: number;
}

/** Papelito, cartel o placa: contorno suave y un poco irregular. */
export function scrap(c: Pen, x: number, y: number, w: number, h: number, seed: number, color: string, edge: string, line = 1) {
  const j = (n: number) => (hash(seed + n) - 0.5) * 1.6, [l, r, t, b] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2], q = Math.min(4, h / 2.6);
  shape(c, d(`M${l + q} ${t + j(1) * 0.4}C${x - w / 5} ${t - 0.8 + j(2)} ${x + w / 5} ${t + 0.4 + j(3)} ${r - q} ${t + j(4) * 0.4}C${r + 0.4} ${t} ${r + 0.8} ${t + 1.4} ${r + 0.4} ${y + j(5)}C${r + 0.8} ${b - 1.4} ${r + 0.4} ${b} ${r - q} ${b + j(6) * 0.4}C${x + w / 5} ${b + 0.8 + j(7)} ${x - w / 5} ${b - 0.4 + j(8)} ${l + q} ${b + j(9) * 0.4}C${l - 0.4} ${b} ${l - 0.8} ${b - 1.4} ${l - 0.4} ${y + j(10)}C${l - 0.8} ${t + 1.4} ${l - 0.4} ${t} ${l + q} ${t + j(1) * 0.4}Z`), color, line, edge);
}
export function drop(c: Pen, x: number, y: number, size: number, color = "#5a6be0") {
  at(c, x, y, 0, size, () => { shape(c, d("M0 -5C2.4 -1.8 3.6 0 3.6 1.8C3.6 4 2 5.2 0 5.2C-2 5.2 -3.6 4 -3.6 1.8C-3.6 0 -2.4 -1.8 0 -5Z"), color, 0.8); shape(c, ellipse(-1.3, 1.8, 0.7, 1.2), "#dfe6ff", 0); });
}
