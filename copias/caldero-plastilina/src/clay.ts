import MAP from "./piezas.json" with { type: "json" };

/** Todo es plastilina. Las piezas se dibujan en `scripts/piezas.ts` y salen horneadas en una sola imagen, con `pnpm hornear`. */
export const COL = {
  moss: "#86a540", moss2: "#64843a", earth: "#8a5c3e", bark: "#7d5138", cut: "#dcae73", iron: "#4c4560", iron2: "#756a8c",
  red: "#dd4630", yellow: "#efb42c", blue: "#3f74c9", orange: "#ec7f2b", green: "#55a24c", purple: "#8450a4", cream: "#f6e7c8", mud: "#8d7a4f",
  peach: "#f0b98f", pale: "#f7cfae", sage: "#abc98e", grey: "#b9b3b6", steel: "#8f98a8", black: "#38323f", gold: "#f4c02f", pink: "#ef8f8a", wine: "#97313f", navy: "#33477f", olive: "#5c7540", hay: "#d9b25a",
};
/** 0 vacía, 1 roja, 2 amarilla, 3 azul, 4 naranja, 5 verde, 6 morada, 7 luz, 8 mejunje. */
export const HUES: readonly string[] = ["#d9d2c4", COL.red, COL.yellow, COL.blue, COL.orange, COL.green, COL.purple, "#ffeb9a", COL.mud];

/** Ancho, alto, el punto por el que se coloca, y dónde está cada una de sus versiones en la imagen. */
type Sprite = readonly [w: number, h: number, ax: number, ay: number, ...spots: (readonly [x: number, y: number])[]];
const { sprites: SPRITES, details } = MAP as unknown as { details: readonly number[]; sprites: Record<string, Sprite> };
let sheet: ImageBitmap;
/** Píxeles de la imagen por cada píxel de la escena. */
let scale = 1;
/** Carga la imagen del tamaño que pide esta pantalla. */
export async function loadClay(): Promise<void> {
  scale = details.find((d) => d > devicePixelRatio * 1.1) ?? details.at(-1)!;
  sheet = await createImageBitmap(await (await fetch(`/piezas/${scale}.webp`)).blob());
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
let boil = 0;
/** Qué versión de cada pieza toca ahora. */
export const setBoil = (frame: number): void => void (boil = frame);
export function put(c: CanvasRenderingContext2D, name: string, x: number, y: number, { r = 0, k = 1, sx = 1, sy = 1, a = 1 }: Put = {}): void {
  const s = SPRITES[name];
  if (!s) throw new Error(`No hay ninguna pieza «${name}»`);
  const [w, h, ax, ay, ...spots] = s;
  const [px, py] = spots[boil % spots.length]!;
  c.save();
  c.translate(x, y);
  if (r) c.rotate(r);
  c.scale(k * sx, k * sy);
  if (a < 1) c.globalAlpha *= Math.max(0, a);
  c.drawImage(sheet, px * scale, py * scale, w * scale, h * scale, -ax, -ay, w, h);
  c.restore();
}
/** Lo que ocupa el fundido entre las dos mitades. */
const SEAM = 60;
/** Una placa de `w` de ancho: su mitad izquierda y su mitad derecha, fundidas en medio. */
export function plate(w: number, rows: number): HTMLCanvasElement {
  const [full, h, , , [px, py]] = SPRITES[`placa${rows}`]! as [number, number, number, number, [number, number]];
  /** Una mitad, que se va borrando al llegar a la costura. */
  const half = (x: number, from: string, to: string): CanvasRenderingContext2D => {
    const c = slate(w, h);
    c.drawImage(sheet, px * scale, py * scale, full * scale, h * scale, x, 0, full, h);
    c.globalCompositeOperation = "destination-in";
    const mask = c.createLinearGradient((w - SEAM) / 2, 0, (w + SEAM) / 2, 0);
    mask.addColorStop(0, from);
    mask.addColorStop(1, to);
    c.fillStyle = mask;
    c.fillRect(0, 0, w, h);
    return c;
  };
  const left = half(0, "#000", "transparent");
  left.globalCompositeOperation = "lighter";
  left.drawImage(half(w - full, "transparent", "#000").canvas, 0, 0, w, h);
  return left.canvas;
}
/** La sombra de contacto. */
export function shade(c: CanvasRenderingContext2D, x: number, y: number, rx: number, a = 0.26): void {
  c.fillStyle = `rgba(30,20,40,${a})`;
  c.beginPath();
  c.ellipse(x, y, rx, rx * 0.17, 0, 0, 7);
  c.fill();
}
/** Letras apretadas con el dedo: el canto de abajo, claro. */
export function press(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = "#4a2a22"): void {
  c.font = `700 ${size}px Rotulo`;
  c.textAlign = "center";
  c.fillStyle = "rgba(255,255,255,.65)";
  c.fillText(text, x + 0.8, y + 1.3);
  c.fillStyle = color;
  c.fillText(text, x, y);
}
