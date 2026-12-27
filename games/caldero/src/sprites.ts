import { INK, LIGHTS } from "./palette.ts";
import { DRAW } from "./pieces.ts";
import { readSvg, type Paint } from "./svg.ts";

/** Todas las piezas están pintadas en una hoja, y de ahí se copian. Al cambiar la luz se repintan solo las que alumbra el caldero. */
interface Sprite {
  readonly box: readonly [w: number, h: number, ax: number, ay: number];
  readonly at: readonly [x: number, y: number];
  readonly paint: Paint;
  readonly lit: boolean;
}
const [WIDTH, GAP] = [1500, 2];
const sprites = new Map<string, Sprite>();
let sheet: CanvasRenderingContext2D;
let light = LIGHTS[0]![2];
/** Píxeles de la hoja por cada píxel de la escena. */
let scale = 1;
/** Lee las piezas y las pinta con el detalle que pide esta pantalla. */
export function loadSprites(): void {
  // Un poco más de lo justo: bajo la mano, las cosas crecen.
  scale = Math.min(1.75, devicePixelRatio * 1.15);
  let [x, y, shelf] = [0, 0, 0];
  // En baldas, de la más alta a la más baja.
  for (const [name, [w, h, ax, ay, body]] of [...DRAW].sort(([, a], [, b]) => b[1] - a[1] || b[0] - a[0])) {
    if (x + w > WIDTH) [x, y, shelf] = [0, y + shelf + GAP, 0];
    sprites.set(name, { box: [w, h, ax, ay], at: [x, y], paint: readSvg(body), lit: body.includes("LUZ") });
    x += w + GAP;
    shelf = Math.max(shelf, h);
  }
  sheet = slate(WIDTH, y + shelf);
  // Si la tarjeta gráfica se reinicia, el lienzo se queda en blanco.
  sheet.canvas.addEventListener("contextrestored", () => ink(() => true));
  ink(() => true);
}
function ink(which: (s: Sprite) => boolean): void {
  sheet.setTransform(scale, 0, 0, scale, 0, 0);
  for (const s of sprites.values()) {
    if (!which(s)) continue;
    const { box: [w, h], at: [x, y] } = s;
    sheet.save();
    sheet.clearRect(x, y, w, h);
    sheet.beginPath();
    sheet.rect(x, y, w, h);
    sheet.clip();
    sheet.translate(x, y);
    s.paint(sheet, light);
    sheet.restore();
  }
}
/** Cambia la luz de todas las piezas a la vez. */
export function setLight(color: string): void {
  if (color === light) return;
  light = color;
  ink((s) => s.lit);
}
let photo: string | null = null;
/** Pinta algo con otra luz, sin tocar la de la hoja: cada vez que cambia, la gráfica guarda otra copia de 11 MB. */
export function litBy(color: string, paint: () => void): void {
  photo = color;
  paint();
  photo = null;
}
/** Un lienzo aparte, con el detalle de las piezas. */
export function slate(w: number, h: number): CanvasRenderingContext2D {
  const c = Object.assign(document.createElement("canvas"), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) }).getContext("2d")!;
  c.scale(scale, scale);
  return c;
}

/** Pinta algo movido, girado y a otro tamaño, y lo deja todo como estaba. Lo que cambie de color o de trazo, se queda cambiado. */
export function place(c: CanvasRenderingContext2D, x: number, y: number, r: number, kx: number, ky: number, paint: () => void): void {
  if (!kx || !ky) return;
  // Sin `save()`: con cientos por cuadro, el navegador acumulaba 30 MB de basura mientras juegas.
  c.translate(x, y);
  c.rotate(r);
  c.scale(kx, ky);
  paint();
  c.scale(1 / kx, 1 / ky);
  c.rotate(-r);
  c.translate(-x, -y);
}

export interface Put {
  /** Giro en radianes, y escala. */
  r?: number;
  k?: number;
  sx?: number;
  sy?: number;
  /** Opacidad. */
  a?: number;
}
export function put(c: CanvasRenderingContext2D, name: string, x: number, y: number, { r = 0, k = 1, sx = 1, sy = 1, a = 1 }: Put = {}): void {
  const s = sprites.get(name);
  if (!s) throw new Error(`No hay ninguna pieza «${name}»`);
  const { box: [w, h, ax, ay], at: [px, py] } = s;
  const own = s.lit ? photo : null;
  const [kx, ky] = [k * sx, k * sy];
  if (a <= 0) return;
  const was = c.globalAlpha;
  if (a < 1) c.globalAlpha = was * a;
  const copy = (dx: number, dy: number, dw: number, dh: number) => c.drawImage(sheet.canvas, px * scale, py * scale, w * scale, h * scale, dx, dy, dw, dh);
  if (own) place(c, x, y, r, kx, ky, () => place(c, -ax, -ay, 0, 1, 1, () => s.paint(c, own)));
  else if (!r && kx > 0 && ky > 0) copy(x - ax * kx, y - ay * ky, w * kx, h * ky);
  else place(c, x, y, r, kx, ky, () => copy(-ax, -ay, w, h));
  if (a < 1) c.globalAlpha = was;
}
/** La sombra de contacto. */
export function shade(c: CanvasRenderingContext2D, x: number, y: number, rx: number, a = 0.3): void {
  c.fillStyle = `rgba(12,16,56,${a})`;
  c.beginPath();
  c.ellipse(x, y, rx, rx * 0.15, 0, 0, 7);
  c.fill();
}
/** Letras de rótulo. `edge`, con contorno. */
export function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = INK, edge = false): void {
  c.font = `800 ${size}px Rotulo`;
  c.textAlign = "center";
  if (edge) {
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.lineJoin = "round";
    c.strokeText(text, x, y);
  }
  c.fillStyle = color;
  c.fillText(text, x, y);
}
