import { UNIT } from "./layout.ts";
import type { Pen } from "./pen.ts";

/** Lo que lleva este rato sin verse deja su sitio a otro dibujo. */
const FORGET_MS = 5000;
/** Lado de cada hoja, en unidades del dibujo: cabe el papel más ancho. */
const PAGE = 512;
/** Los huecos van a saltos, para que el de una palabra sirva para otras. */
const STEP = 32;

/** Lo que ocupa un dibujo alrededor de su origen: izquierda, arriba, ancho y alto. */
export type Bounds = readonly [x: number, y: number, w: number, h: number];

/** Un hueco de una hoja, en píxeles. */
interface Slot {
  page: HTMLCanvasElement;
  left: number;
  top: number;
  w: number;
  h: number;
}
interface Sticker {
  slot: Slot;
  /** Lo que ocupa el dibujo dentro del hueco. */
  w: number;
  h: number;
  usedAt: number;
}

/**
 * Dibujos ya pintados. Pegar una imagen cuesta mucho menos que repetir sus trazos en cada cuadro.
 * Van juntos en hojas grandes: un lienzo suelto ocupa más de 100 KB por pequeño que sea.
 */
export class Stickers {
  private readonly made = new Map<string, Sticker>();
  private readonly now: () => number;
  private px = UNIT;
  /** Filas a medio llenar, por alto. */
  private rows = new Map<number, Slot>();
  private page: HTMLCanvasElement | null = null;
  private filled = 0;

  constructor(now: () => number = () => performance.now()) {
    this.now = now;
  }

  /** Al cambiar la escala, todo se vuelve a pintar. */
  resize(px: number): void {
    this.px = px;
    this.made.clear();
    this.rows.clear();
    this.page = null;
  }

  /** Pega con su origen en (x, y), clavado a los píxeles de la pantalla: para lo que no se mueve. */
  pin(c: Pen, key: string, bounds: Bounds, paint: (c: Pen) => void, x: number, y: number): void {
    const { px } = this;
    this.paste(c, this.get(key, bounds, paint), Math.round((x + bounds[0]) * px) / px, Math.round((y + bounds[1]) * px) / px);
  }

  /** Igual, pero sin clavarlo: para lo que se balancea. */
  float(c: Pen, key: string, bounds: Bounds, paint: (c: Pen) => void, x: number, y: number, turn = 0): void {
    const sticker = this.get(key, bounds, paint);
    if (!turn) return this.paste(c, sticker, x + bounds[0], y + bounds[1]);
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    this.paste(c, sticker, bounds[0], bounds[1]);
    c.restore();
  }

  private paste(c: Pen, { slot, w, h }: Sticker, x: number, y: number): void {
    c.drawImage(slot.page, slot.left, slot.top, w, h, x, y, w / this.px, h / this.px);
  }

  private get(key: string, [x, y, width, height]: Bounds, paint: (c: Pen) => void): Sticker {
    const now = this.now();
    const known = this.made.get(key);
    if (known) {
      known.usedAt = now;
      return known;
    }
    const [w, h] = [Math.ceil(width * this.px), Math.ceil(height * this.px)];
    const slot = this.room(w, h, now);
    const c = slot.page.getContext("2d")!;
    c.save();
    c.beginPath();
    c.rect(slot.left, slot.top, slot.w, slot.h);
    c.clip();
    c.clearRect(slot.left, slot.top, slot.w, slot.h);
    c.translate(slot.left, slot.top);
    c.scale(this.px, this.px);
    c.translate(-x, -y);
    paint(c);
    c.restore();
    const sticker = { slot, w, h, usedAt: now };
    this.made.set(key, sticker);
    return sticker;
  }

  /** El hueco de algo olvidado del mismo tamaño o, si no hay, uno nuevo. */
  private room(width: number, height: number, now: number): Slot {
    // Un par de píxeles de más separan a los vecinos.
    const [w, h] = [width, height].map((size) => Math.ceil((size + 2) / STEP) * STEP) as [number, number];
    for (const [key, { slot, usedAt }] of this.made) {
      if (now - usedAt < FORGET_MS || slot.w !== w || slot.h !== h) continue;
      this.made.delete(key);
      return slot;
    }
    const side = Math.ceil(PAGE * this.px);
    let row = this.rows.get(h);
    if (!row || row.left + w > side) {
      if (!this.page || this.filled + h > side) {
        this.page = document.createElement("canvas");
        this.page.width = this.page.height = side;
        this.filled = 0;
      }
      row = { page: this.page, left: 0, top: this.filled, w: 0, h };
      this.rows.set(h, row);
      this.filled += h;
    }
    const slot = { page: row.page, left: row.left, top: row.top, w, h };
    row.left += w;
    return slot;
  }
}
