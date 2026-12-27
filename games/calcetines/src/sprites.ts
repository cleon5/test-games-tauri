/** Dibujos ya hechos. Bordar una pieza cuesta mucho más que pegar su imagen: cada una se traza una vez. */
import type { Pen } from "./pen.ts";

const LIMIT = 260;
const store = new Map<string, HTMLCanvasElement>();
let ratio = 1;

export function setRatio(next: number): void {
  if (next !== ratio) store.clear();
  ratio = next;
}
export interface Frame {
  /** Dónde queda el origen del dibujo dentro del recuadro. */
  ox: number;
  oy: number;
  w: number;
  h: number;
}
export function sprite(key: string, { ox, oy, w, h }: Frame, paint: (c: Pen) => void): HTMLCanvasElement {
  const found = store.get(key);
  if (found) {
    store.delete(key);
    store.set(key, found);
    return found;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * ratio);
  canvas.height = Math.ceil(h * ratio);
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(ratio, 0, 0, ratio, ox * ratio, oy * ratio);
  paint(c);
  store.set(key, canvas);
  if (store.size > LIMIT) store.delete(store.keys().next().value!);
  return canvas;
}
/** Pega una pieza con su origen en (x, y). */
export function stamp(c: Pen, key: string, x: number, y: number, frame: Frame, paint: (c: Pen) => void, { turn = 0, sx = 1, sy = 1 } = {}): void {
  const image = sprite(key, frame, paint);
  const [w, h] = [image.width / ratio, image.height / ratio];
  if (!turn && sx === 1 && sy === 1) {
    // En píxeles enteros la puntada queda nítida.
    c.drawImage(image, Math.round((x - frame.ox) * ratio) / ratio, Math.round((y - frame.oy) * ratio) / ratio, w, h);
    return;
  }
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(sx, sy);
  c.drawImage(image, -frame.ox, -frame.oy, w, h);
  c.restore();
}
