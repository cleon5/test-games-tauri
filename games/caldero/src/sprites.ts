import { INK, LIGHTS } from "./palette.ts";
import MAP from "./piezas.json" with { type: "json" };

/** Las piezas se dibujan en `scripts/piezas.ts` y salen horneadas en dos imágenes iguales: el dibujo, y lo que alumbra el caldero. */
/** Ancho, alto, el punto por el que se coloca y dónde está en la imagen. */
type Sprite = readonly [w: number, h: number, ax: number, ay: number, x: number, y: number];
const { sprites: SPRITES, details } = MAP as unknown as { details: readonly number[]; sprites: Record<string, Sprite> };
let drawing: ImageBitmap;
let light: ImageBitmap;
/** Las dos juntas, con la luz ya teñida. Pintar cada pieza en dos capas costaba el doble en reposo. */
let sheet: CanvasRenderingContext2D;
let lit = "";
/** Píxeles de la imagen por cada píxel de la escena. */
let scale = 1;
/** Carga las imágenes del tamaño que pide esta pantalla. */
export async function loadSprites(): Promise<void> {
  scale = details.find((d) => d > devicePixelRatio * 1.1) ?? details.at(-1)!;
  const get = async (name: string) => createImageBitmap(await (await fetch(`/piezas/${name}.webp`)).blob());
  [drawing, light] = await Promise.all([get(`${scale}`), get(`${scale}-luz`)]);
  sheet = Object.assign(document.createElement("canvas"), { width: drawing.width, height: drawing.height }).getContext("2d")!;
  // Si la tarjeta gráfica se reinicia, el lienzo se queda en blanco.
  sheet.canvas.addEventListener("contextrestored", () => tint(lit));
  tint(lit || LIGHTS[0]![2]);
}
function tint(color: string): void {
  const { width, height } = sheet.canvas;
  lit = sheet.fillStyle = color;
  sheet.globalCompositeOperation = "copy";
  sheet.drawImage(light, 0, 0);
  sheet.globalCompositeOperation = "source-in";
  sheet.fillRect(0, 0, width, height);
  // El dibujo, por debajo de la luz.
  sheet.globalCompositeOperation = "destination-over";
  sheet.drawImage(drawing, 0, 0);
}
/** Tiñe la luz de todas las piezas a la vez. */
export function setLight(color: string): void {
  if (color !== lit) tint(color);
}
/** Pinta algo con otra luz, y vuelve a la que había. */
export function litBy(color: string, paint: () => void): void {
  const was = lit;
  setLight(color);
  paint();
  setLight(was);
}
/** Un lienzo aparte, con el detalle de las piezas. */
export function slate(w: number, h: number): CanvasRenderingContext2D {
  const c = Object.assign(document.createElement("canvas"), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) }).getContext("2d")!;
  c.scale(scale, scale);
  return c;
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
  const s = SPRITES[name];
  if (!s) throw new Error(`No hay ninguna pieza «${name}»`);
  const [w, h, ax, ay, px, py] = s;
  c.save();
  c.translate(x, y);
  if (r) c.rotate(r);
  c.scale(k * sx, k * sy);
  if (a < 1) c.globalAlpha *= Math.max(0, a);
  c.drawImage(sheet.canvas, px * scale, py * scale, w * scale, h * scale, -ax, -ay, w, h);
  c.restore();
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
