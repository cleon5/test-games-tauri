/**
 * Dibujos ya hechos. En una gráfica integrada, trazar un pájaro cuesta más de cien veces lo que pegar su imagen,
 * así que cada uno se traza una vez por postura y luego solo se pega.
 */
import { heightOf, REST, paintBird, type BirdOptions, type Pose } from "./art-bird.ts";
import { clamp, type Pen } from "./pen.ts";
import type { Species } from "./species.ts";

const LIMIT = 180;
interface Sprite {
  canvas: HTMLCanvasElement;
  key: string;
}
const store = new Map<string, Sprite>();
let ratio = 1;

export function setRatio(next: number): void {
  if (next !== ratio) store.clear();
  ratio = next;
}

/** `slot` dice qué lienzo se reutiliza y `key`, cuándo hay que repintarlo. `paint` empieza en la esquina. */
export function sprite(slot: string, key: string, w: number, h: number, paint: (c: Pen) => void): HTMLCanvasElement {
  let it = store.get(slot);
  if (it) {
    store.delete(slot);
    store.set(slot, it);
    if (it.key === key) return it.canvas;
  } else {
    it = { canvas: document.createElement("canvas"), key: "" };
    store.set(slot, it);
    if (store.size > LIMIT) store.delete(store.keys().next().value!);
  }
  it.key = key;
  const { canvas } = it;
  const [pw, ph] = [Math.ceil(w * ratio), Math.ceil(h * ratio)];
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  // Se pinta en la CPU: con trazos pequeños gana a la gráfica.
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, pw, ph);
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  paint(c);
  return canvas;
}

export function blit(c: Pen, image: HTMLCanvasElement, x: number, y: number): void {
  c.drawImage(image, x, y, image.width / ratio, image.height / ratio);
}

/** Una pieza quieta de la escena, con su origen en (ox, oy) dentro del recuadro. */
export function piece(c: Pen, key: string, x: number, y: number, turn: number, box: { ox: number; oy: number; w: number; h: number }, paint: (c: Pen) => void): void {
  const image = sprite(key, key, box.w, box.h, (k) => {
    k.translate(box.ox, box.oy);
    paint(k);
  });
  if (!turn) return blit(c, image, x - box.ox, y - box.oy);
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  blit(c, image, -box.ox, -box.oy);
  c.restore();
}

/** Estas nunca están quietas del todo: se repintan unas pocas veces por segundo. */
const alive = ({ look }: Species): boolean =>
  look.extra === "key" || ["train", "racket", "flame"].includes(look.tailType?.[0] ?? "") || look.crest?.[0] === "flame" ||
  ["origami", "cloud", "moon", "ghost", "clock", "serpent"].includes(look.kind);
const ALIVE_FPS = 8;

const step = (value: number, levels: number): number => Math.round(value * levels) / levels;

/** Como `drawBird`, pero pega la imagen. Lo que es solo mover, girar o aplastar no la repinta. */
export function blitBird(c: Pen, owner: string, species: Species, x: number, y: number, pose: Pose, options: BirdOptions = {}): void {
  const { scale = 1, flat = null, paper = 2, ink = 0.8, edge = "" } = options;
  if (scale <= 0.04) return;
  const { look } = species;
  const moves = alive(species);
  const q: Pose = {
    ...REST, fly: pose.fly, eye: pose.eye < 0.35 ? 0 : 1,
    time: moves ? Math.floor(pose.time * ALIVE_FPS) / ALIVE_FPS : 0,
    peck: step(pose.peck, 5), sing: step(pose.sing, 3), show: step(pose.show, 5), flap: step(pose.flap, 5),
    lookX: step(pose.lookX, 3), lookY: step(pose.lookY, 2), tail: step(pose.tail, 4),
  };
  const s = look.size;
  const long = look.tailType?.[1] ?? 24;
  const hangs = ["parrot", "toucan", "trogon", "pecker", "raptor"].includes(look.kind);
  const [ox, oy] = [(44 + long) * s, (heightOf(species) / s + 34) * s];
  const [w, h] = [ox + 54 * s, oy + (hangs || pose.fly ? 14 + long : 24) * s];
  const key = `${species.id}|${flat ?? ""}|${paper}|${ink}|${edge}|${q.fly}|${q.eye}|${q.time.toFixed(2)}|${q.peck}|${q.sing}|${q.show}|${q.flap}|${q.lookX}|${q.lookY}|${q.tail}`;
  const image = sprite(moves ? `${owner}|${flat ?? ""}` : key, key, w, h, (k) => {
    k.translate(ox, oy);
    paintBird(k, species, q, { flat, paper, ink, ...(edge ? { edge } : {}) });
  });

  c.save();
  c.translate(x, y);
  const squash = clamp(pose.squash, 0, 1);
  const breathe = pose.fly ? 0 : Math.sin(pose.time * 2.1) * 0.012;
  c.scale(scale * pose.turn * (1 + squash * 0.1), scale * (1 - squash * 0.16 + breathe));
  if (pose.tilt) {
    c.translate(0, -14 * s);
    c.rotate(pose.tilt);
    c.translate(0, 14 * s);
  }
  if (look.kind === "ghost") c.globalAlpha *= 0.86;
  blit(c, image, -ox, -oy);
  c.restore();
}
