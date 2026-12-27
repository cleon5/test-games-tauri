import type { DrinkerId, GuestId, ReactionId } from "./drinkers.ts";
import type { Point } from "./layout.ts";
import { COL, dim, INK } from "./palette.ts";
import type { Recipe } from "./recipes.ts";
import type { Bottle } from "./sim.ts";
import { place, put, shade } from "./sprites.ts";

type Eye = readonly [x: number, y: number, r: number];
interface Cast {
  body?: string;
  head?: string;
  /** Altura del centro de la cabeza, desde los pies. */
  neck: number;
  top?: string;
  topX?: number;
  topY: number;
  /** Lo que esconde el sombrero. */
  under?: string;
  /** Hasta dónde se le puede tocar. */
  tall: number;
  wide: number;
  /** Lo que ocupa en la cola. */
  half: number;
  size?: number;
  /** Desde el centro de la cabeza, como todo lo de la cara. */
  eyes: readonly [Eye, Eye];
  /** El color de la cara, para los párpados y el cuello. */
  skin: string;
  /** Cuánto le tapan los párpados. */
  lid?: number;
  /** Ojos de gato. */
  iris?: string;
  nose?: readonly [piece: string, x: number, y: number];
  mouth?: readonly [x: number, y: number, w: number, how: "line" | "tooth" | "tongue" | "grin"];
  /** Un brazo que se mueve, desde el hombro. */
  arm?: readonly [piece: string, x: number, y: number];
  /** Lleva en esa mano una botella de lo que hierve. */
  holds?: readonly [x: number, y: number];
  faceX?: number;
  stalks?: boolean;
  /** Las que están detrás de algo se suben para que se vea lo que les pasa abajo. */
  perch?: number;
}
export const CAST: Readonly<Record<DrinkerId, Cast>> = {
  retama: { body: "retama-body", head: "retama-head", neck: -112, top: "retama-hat", topX: -4, topY: -68, under: "shroom", tall: 316, wide: 72, half: 0, eyes: [[-4, -16, 20], [46, -18, 18]], skin: COL.peach, nose: ["retama-nose", 29, 10], mouth: [16, 32, 38, "tooth"], arm: ["retama-arm", 36, -52] },
  centella: { body: "centella-body", head: "centella-head", neck: -62, top: "centella-hat", topX: 4, topY: -60, under: "flame2", tall: 216, wide: 72, half: 0, size: 0.88, eyes: [[-22, -20, 22], [24, -22, 17]], skin: COL.lime, nose: ["centella-nose", 0, 1], mouth: [1, 32, 35, "grin"], perch: 60 },
  bruma: { body: "bruma-body", head: "bruma-head", neck: -214, top: "bruma-hat", topX: 2, topY: -76, under: "bat", tall: 392, wide: 56, half: 0, size: 0.88, eyes: [[-13, -22, 19], [24, -24, 17]], skin: COL.lilac, lid: 0.36, nose: ["bruma-nose", 0, 0], mouth: [0, 42, 17, "line"], arm: ["bruma-arm", -24, -118], holds: [-70, -64], perch: 20 },
  knight: { body: "knight-body", head: "knight-head", neck: -108, top: "knight-top", topY: -60, under: "heart", tall: 226, wide: 56, half: 52, size: 0.8, eyes: [[-16, -9, 14], [18, -9, 14]], skin: COL.steel, nose: ["knight-nose", 0, 4] },
  king: { body: "king-body", head: "king-head", neck: -108, top: "king-top", topY: -44, under: "food1", tall: 232, wide: 60, half: 58, size: 0.8, eyes: [[-20, -18, 18], [20, -18, 18]], skin: "#ffb98a", nose: ["king-nose", 0, 0], mouth: [0, 33, 12, "line"] },
  ghost: { body: "ghost-body", neck: -102, top: "ghost-top", topX: 8, topY: -40, under: "star", tall: 184, wide: 58, half: 50, size: 0.9, eyes: [[-18, -2, 23], [26, 2, 16]], skin: "#f2f7ff", mouth: [3, 36, 24, "tongue"] },
  snail: { body: "snail-body", neck: -78, faceX: -60, top: "snail-top", topX: 82, topY: -30, under: "coin", tall: 146, wide: 86, half: 64, size: 0.76, eyes: [[-19, -42, 17], [16, -46, 14]], skin: COL.hay, stalks: true, mouth: [-4, 14, 11, "line"] },
  cat: { neck: -50, topY: -22, tall: 78, wide: 44, half: 0, size: 0.84, eyes: [[-17, -2, 14], [19, -2, 14]], skin: COL.cat, iris: "#c8f23e" },
};

export type Mood = "smile" | "oh" | "flat" | "laugh";
/** Lo que le pasa ahora. `dur` infinita: se va así. */
export interface Fx {
  id: ReactionId;
  t: number;
  dur: number;
  whiskers: boolean;
}
export interface Actor extends Point {
  kind: DrinkerId;
  sq: number;
  vs: number;
  hat: Point & { vx: number; vy: number };
  blink: number;
  mood: Mood;
  /** Cuándo se le pasa la cara. */
  moodUntil: number;
  fx: Fx | null;
  /** Lo que le queda de trago, y de qué. */
  drink: number;
  bottle: Bottle | null;
  dent: (Point & { t: number }) | null;
  /** Lo que se levanta del suelo, y lo que se ha formado al asomar de la tierra. */
  lifted: number;
  formed: number;
  walk: boolean;
}
export const actor = <K extends DrinkerId>(kind: K, x: number, y: number): Actor & { kind: K } => ({
  kind, x, y, sq: 0, vs: 0, hat: { x: 0, y: 0, vx: 0, vy: 0 }, blink: 1 + (x % 3), mood: "smile", moodUntil: 0, fx: null, drink: 0, bottle: null, dent: null, lifted: 0, formed: 1, walk: false,
});
export interface Guest extends Actor {
  kind: GuestId;
  state: "in" | "wait" | "show" | "out";
  stay: number;
  /** Lo que ha pedido. */
  wish: Recipe | null;
  /** Ya tiene su botella de camino: no pide nada. */
  served: boolean;
}
export interface CatActor extends Actor {
  state: "nap" | "chase" | "walk" | "fly" | "held" | "rim";
  dir: 1 | -1;
  vx: number;
  vy: number;
  swing: number;
  /** Le acarician. */
  pet: boolean;
  /** Acaba de salir del caldero: no vuelve a caer dentro. */
  out: boolean;
}

/** Lo que dicen mientras les dura. */
export const SAYS: Readonly<Record<ReactionId, readonly string[]>> = {
  humo: ["¡PICA!", "¡Aguaaa!"], luz: ["¿A que brillo?", "Me veo hasta yo."], nieve: ["B-b-buenas.", "¿Quién ha abierto?"], barba: ["¡Hala, qué barba!", "Me tapa los pies."], sapo: ["Croac.", "¿Croac?"], flota: ["¡Uy, que subo!", "Desde aquí se ve mi casa."],
  fuego: ["¡Que quemo!", "Perdón. ¡Achís!"], risa: ["¡Ja, ja, ja! ¡Para!", "¡No puedo más!"], brote: ["Me ha salido jardín.", "Riégame, porfa."], pez: ["Hay un pez. ¿Lo ves?", "Huele a mar."], gemela: ["¿Y este quién es?", "Yo. No, yo."], siesta: ["Zzz...", "Cinco minutos más."],
  encoge: ["¡Eh, aquí abajo!", "¡Qué grande es todo!"], estira: ["¿Qué tal por ahí?", "Hace fresco arriba."], reves: ["¿Quién ha girado esto?", "Se me caen las cosas."], rombos: ["¿Voy bien así?", "¡Tachán!"],
  calabaza: ["Me noto hueco.", "¿Truco o trato?"], sombra: ["¡Vuelve aquí!", "Se me ha ido la sombra."], volador: ["¡Que se me va!", "¡Agárralo!"], plumas: ["Mírame bien.", "Sí, son mías."],
  ausente: ["Aquí no hay nadie.", "¿Dónde estoy?"], cohete: ["¡Tres, dos, uno...!", "¡Ahora vuelvo!"], oro: ["...", "No puedo ni moverme."], luna: ["Tengo visita.", "Pasa, pasa."], plano: ["Soy una tortita.", "¡Hip! Mejunje."],
};

/** Como los dibujos animados: doce poses por segundo. */
export const pose = (t: number): number => Math.floor(t * 12) / 12;
/** Llega pasándose un poco. */
const spring = (t: number): number => 1 - Math.exp(-6 * t) * Math.cos(9 * t);
const TINTS: Partial<Record<ReactionId, string>> = {
  humo: "grayscale(.85) sepia(1) hue-rotate(-42deg) saturate(5)",
  nieve: "grayscale(.85) sepia(1) hue-rotate(165deg) saturate(2.6) brightness(1.2)",
  oro: "grayscale(.85) sepia(1) saturate(4.5) brightness(1.2)",
};

const [OFF_W, OFF_H, OFF_K] = [480, 600, 1.5];
let off: CanvasRenderingContext2D | null = null;
/** Un lienzo aparte, para teñir a uno sin teñir lo de detrás. El origen, en sus pies. */
function aside(): CanvasRenderingContext2D {
  off ??= Object.assign(document.createElement("canvas"), { width: OFF_W * OFF_K, height: OFF_H * OFF_K }).getContext("2d")!;
  off.setTransform(1, 0, 0, 1, 0, 0);
  off.clearRect(0, 0, off.canvas.width, off.canvas.height);
  off.setTransform(OFF_K, 0, 0, OFF_K, (OFF_W / 2) * OFF_K, (OFF_H - 40) * OFF_K);
  return off;
}
const stamp = (c: CanvasRenderingContext2D): void => c.drawImage(off!.canvas, -OFF_W / 2, 40 - OFF_H, OFF_W, OFF_H);

export interface Air {
  now: number;
  /** Hacia dónde miran. */
  look: Point | null;
  calm: boolean;
  boss?: DrinkerId | null;
  /** El color de lo que hierve. */
  brew?: number;
  /** Para la foto: con los pies en el suelo. */
  posed?: boolean;
}
interface Pose {
  mood: Mood;
  shut: boolean;
  /** Cuánto se le estira el cuello. */
  stretch: number;
  pumpkin: boolean;
  /** Solo se le ven los ojos y el sombrero. */
  absent: boolean;
  hat: Point;
}

/** Las bocas abiertas, de 70 de ancho y con el centro en medio. */
const OPEN = new Path2D("M-34 -21C-20 -15 22 -15 36 -23C34 5 16 21 0 21C-18 21 -32 5 -34 -21Z");
const TEETH = new Path2D("M-30 -19C-18 -14 18 -14 32 -20L28 -9C14 -5 -14 -5 -27 -8Z");
const TONGUE = new Path2D("M-18 11C-10 1 10 1 16 11C8 21 -10 21 -18 11Z");
/** Con el centro en el origen: la coloca quien la llama, igual que los ojos. */
function mouth(c: CanvasRenderingContext2D, [, , w, how]: NonNullable<Cast["mouth"]>, mood: Mood): void {
  c.strokeStyle = INK;
  c.lineCap = c.lineJoin = "round";
  if (mood === "oh") {
    c.fillStyle = "#6b1238";
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(0, 0, w * 0.36 + 2, w * 0.42 + 4, 0, 0, 7);
    c.fill();
    c.stroke();
  } else if (mood === "laugh" || (mood === "smile" && how === "grin")) {
    const k = Math.max(0.5, w / 35);
    place(c, 0, 0, 0, k, k, () => {
      c.fillStyle = "#6b1238";
      c.fill(OPEN);
      c.fillStyle = "#ff6f8a";
      c.fill(TONGUE);
      c.fillStyle = "#fff";
      c.fill(TEETH);
      c.lineWidth = 5.5 / k;
      c.stroke(OPEN);
    });
  } else {
    c.lineWidth = 5.5;
    if (how === "tongue" && mood === "smile") {
      c.fillStyle = "#ff6f8a";
      c.lineWidth = 4.5;
      c.beginPath();
      c.moveTo(-3, 2);
      c.bezierCurveTo(-8, 28, 20, 28, 15, 2);
      c.fill();
      c.stroke();
      c.lineWidth = 5.5;
    }
    if (how === "tooth" && mood === "smile") {
      c.fillStyle = "#fff";
      c.lineWidth = 4;
      c.beginPath();
      for (const [px, py] of [[-14, 6], [-12, 19], [1, 19], [2, 7]] as const) c.lineTo(px, py);
      c.closePath();
      c.fill();
      c.stroke();
      c.lineWidth = 5.5;
    }
    c.beginPath();
    c.moveTo(-w, mood === "flat" ? 0 : -w * 0.1);
    if (mood === "flat") c.lineTo(w, 0);
    else c.bezierCurveTo(-w * 0.5, w * 0.36, w * 0.5, w * 0.36, w, -w * 0.14);
    c.stroke();
  }
}
function eye(c: CanvasRenderingContext2D, [, , r]: Eye, look: Point, k: Pick<Cast, "skin" | "lid" | "iris">, shut: boolean, wide: boolean): void {
  const skin = dim(k.skin);
  c.strokeStyle = INK;
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = Math.min(5, r * 0.32);
  c.fillStyle = shut ? skin : (k.iris ?? "#fff3cf");
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fill();
  if (shut) {
    c.stroke();
    c.beginPath();
    c.arc(0, -r * 0.35, r * 0.75, 0.35, 2.8);
    c.stroke();
    return;
  }
  const far = Math.hypot(look.x, look.y) || 1;
  const by = (Math.min(1, far / 90) * r * (k.iris ? 0.3 : 0.4)) / far;
  const [px, py] = [look.x * by, look.y * by];
  c.fillStyle = INK;
  c.beginPath();
  if (k.iris) c.ellipse(px, py, r * (wide ? 0.6 : 0.28), r * 0.74, 0, 0, 7);
  else c.arc(px, py, r * (wide ? 0.38 : 0.56), 0, 7);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(px - r * 0.2, py - r * 0.22, r * (k.iris ? 0.13 : 0.2), 0, 7);
  c.fill();
  if (k.lid && !wide) {
    // El párpado: lo que queda del círculo por encima de una raya.
    const at = -r + 2 * r * k.lid;
    const turn = Math.asin(at / r);
    c.fillStyle = skin;
    c.beginPath();
    c.arc(0, 0, r, turn, Math.PI - turn, true);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.stroke();
}
function face(c: CanvasRenderingContext2D, a: Actor, { x, y }: Point, k: Pick<Cast, "eyes" | "skin" | "lid" | "iris" | "nose" | "mouth" | "stalks">, p: Pose, air: Air): void {
  c.translate(x, y);
  if (k.stalks) for (const [width, color] of [[17, INK], [7, dim(k.skin)]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    for (const [ex, ey] of k.eyes) {
      c.moveTo(ex * 0.4 - 4, -4);
      c.lineTo(ex, ey);
    }
    c.stroke();
  }
  for (const e of k.eyes) place(c, e[0], e[1], 0, 1, 1, () => eye(c, e, air.look ? { x: air.look.x - a.x - x - e[0], y: air.look.y - a.y - y - e[1] } : { x: 24, y: 14 }, k, p.shut || a.blink < 0, p.mood === "oh"));
  const lips = k.mouth;
  if (lips) place(c, lips[0], lips[1], 0, 1, 1, () => mouth(c, lips, p.mood));
  if (k.nose) put(c, k.nose[0], k.nose[1], k.nose[2]);
  c.translate(-x, -y);
}
function whiskers(c: CanvasRenderingContext2D, { x, y }: Point, k: number): void {
  c.strokeStyle = "#fff3cf";
  c.lineWidth = 3 * k;
  c.lineCap = "round";
  c.beginPath();
  for (const s of [-1, 1]) for (const d of [-7, 0, 7]) {
    c.moveTo(x + s * 18 * k, y + 14 * k + d * 0.4 * k);
    c.lineTo(x + s * 58 * k, y + (12 + d) * k);
  }
  c.stroke();
}

/** Dónde tiene la cabeza, y a qué tamaño le van las cosas. */
export function headOf(a: Actor, stretch = 0): Point & { top: number; k: number } {
  const k = CAST[a.kind];
  if (a.kind !== "cat") return { x: k.faceX ?? 0, y: k.neck - stretch, top: k.neck - stretch + k.topY * (k.head ? 1 : 1 - stretch / k.neck), k: 1 };
  const cat = a as CatActor;
  if (cat.state === "held" || cat.state === "fly") return { x: 0, y: -68, top: -98, k: 0.7 };
  const lying = asleep(cat);
  return { x: lying ? 26 : (30 + stretch * 0.5) * cat.dir, y: lying ? -30 : -58, top: lying ? -60 : -88, k: 0.7 };
}
export const asleep = (a: CatActor): boolean => a.state === "nap" && !a.pet && !a.fx;

function figure(c: CanvasRenderingContext2D, a: Actor, p: Pose, air: Air): void {
  const k = CAST[a.kind];
  const t = pose(air.now);
  if (a.kind === "cat") return cat(c, a as CatActor, p, air, t);
  /** Quien no tiene cuello se estira entero. */
  const tall = k.head ? 1 : 1 - p.stretch / k.neck;
  const [fx, neck, tx, top] = [k.faceX ?? 0, k.neck - p.stretch, k.topX ?? 0, k.neck - p.stretch + k.topY * tall];
  if (!p.absent) {
    if (k.body) put(c, k.body, 0, 0, { sy: tall });
    if (p.stretch && k.head) {
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(0, k.neck + 44);
      c.quadraticCurveTo(Math.sin(t * 2) * 10, (k.neck + neck) / 2, 0, neck + 20);
      for (const [width, color] of [[37, INK], [26, dim(k.skin)]] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      }
    }
    if (p.pumpkin) put(c, "pumpkin", fx, neck, { k: 0.92 });
    else if (k.head) put(c, k.head, 0, neck);
  }
  const loose = Math.hypot(p.hat.x, p.hat.y) > 26;
  if (k.top && k.under && loose) put(c, k.under, fx + tx, top + 2, { k: k.under === "bat" ? 0.7 : k.under === "flame2" ? 0.6 : 1 });
  if (!p.pumpkin) face(c, a, { x: fx, y: neck }, p.absent ? { ...k, nose: undefined } : k, p, air);
  const { arm, holds } = k;
  if (arm && !p.absent) place(c, arm[1], arm[2], Math.sin(t * 1.7 + a.x) * 0.05 + Math.max(-0.5, Math.min(0.5, a.sq * 1.6)), 1, 1, () => {
    if (holds) put(c, `bottle${air.brew ?? 0}`, holds[0], holds[1] + 26, { r: -0.24 });
    put(c, arm[0], 0, 0);
  });
  if (k.top) {
    put(c, k.top, fx + tx + p.hat.x, top + p.hat.y, { r: p.hat.x * 0.004 });
    if (air.boss === a.kind) put(c, "crown", fx + tx + p.hat.x, top + p.hat.y + 14, { k: 1.15 });
  }
}
function cat(c: CanvasRenderingContext2D, a: CatActor, p: Pose, air: Air, t: number): void {
  const at = headOf(a, p.stretch);
  const eyes = (shut: boolean, mood: Mood = p.mood) => {
    if (p.pumpkin) put(c, "pumpkin", at.x, at.y, { k: 0.74 });
    else face(c, a, at, CAST.cat, { ...p, shut, mood }, air);
  };
  const part = (name: string, x: number, y: number, how = {}) => p.absent || put(c, name, x, y, how);
  if (a.state === "held" || a.state === "fly") {
    const turn = a.swing + (a.state === "fly" ? Math.sin(t * 14) * 0.3 : 0);
    c.rotate(turn);
    part("cat-tail", 0, -2, { r: 2.9 + Math.sin(t * 5) * 0.3 });
    part("cat-body", 0, -24, { r: 1.57, k: 0.92 });
    for (const [x, q] of [[-15, 0.5], [15, -0.5]] as const) {
      part("cat-leg", x, -46, { r: q + Math.sin(t * 9) * 0.2 });
      part("cat-leg", x * 0.8, 2, { r: q * 0.5 });
    }
    part("cat-head", at.x, at.y);
    eyes(p.shut, "oh");
    c.rotate(-turn);
    return;
  }
  if (asleep(a)) {
    part("cat-tail", -34, -6, { r: -1.2 + Math.sin(t * 1.5) * 0.12 });
    part("cat-body", 0, -20);
    part("cat-head", at.x, at.y, { r: 0.1 });
    // Duerme con un ojo pendiente de tu mano.
    eyes(!(air.look && Math.hypot(air.look.x - a.x, air.look.y - a.y + 30) < 170));
    return;
  }
  const d = a.dir;
  const legs = a.walk ? Math.sin(t * 16) * 0.6 : 0;
  // Estirado, es un gato salchicha.
  const long = p.stretch * 0.5;
  part("cat-tail", -(36 + long) * d, -26, { sx: d, r: Math.sin(t * 3) * 0.2 });
  for (const [x, q] of [[-24 - long, 1], [-12 - long, -1], [12 + long, 1], [24 + long, -1]] as const) part("cat-leg", x, -20, { r: q * legs });
  part("cat-body", 0, -30, { sx: 1 + long / 40 });
  part("cat-head", at.x, at.y + (a.pet ? 4 : 0), { r: a.pet ? 0.2 * d : 0 });
  eyes(p.shut || a.pet);
  if (p.hat.x || p.hat.y) put(c, "ghost-top", at.x + p.hat.x * 0.7, at.y - 26 + p.hat.y * 0.7, { k: 0.8, r: p.hat.x * 0.004 });
}

/** Uno entero, con lo que le esté pasando. Lo que suelta por el aire no va aquí. */
export function drawActor(c: CanvasRenderingContext2D, a: Actor, air: Air): void {
  const k = CAST[a.kind];
  const { fx } = a;
  const id = fx?.id;
  const t = pose(air.now);
  const age = fx?.t ?? 0;
  /** De 0 a 1 según le va haciendo efecto, y de vuelta al acabar. */
  const p = fx ? Math.min(1, Math.max(0, fx.dur - age) / 0.4) * (air.calm ? 1 : Math.max(0, Math.min(1.15, spring(age)))) : 0;
  const calm = air.calm || id === "oro";
  let [x, y, sx, sy, r] = [a.x, a.y + a.lifted, (1 + a.sq * 0.5) * (k.size ?? 1), (1 - a.sq * 0.5) * (k.size ?? 1), 0];
  if ((id === "sapo" || id === "plano" || id === "encoge") && k.perch && !air.posed) y -= k.perch * p;
  if (!calm) sy *= 1 + Math.sin(t * 2.2 + a.x) * 0.012;
  if (a.walk && a.kind !== "cat") {
    y -= Math.abs(Math.sin(t * 9)) * 9;
    r = Math.sin(t * 9) * 0.05;
  }
  if (id === "nieve" && !calm) x += Math.sin(air.now * 60) * 1.6;
  if (id === "plano") [sx, sy] = [sx * (1 + 0.42 * p), sy * (1 - 0.66 * p)];
  if (id === "encoge") [sx, sy] = [sx * (1 - 0.56 * p), sy * (1 - 0.56 * p)];
  if (id === "flota") r = Math.sin(t * 1.7) * 0.09;
  if (id === "siesta") r = 0.12 * p;
  if (id === "risa" && !calm) [r, sy] = [Math.sin(t * 16) * 0.05, sy * (1 + Math.sin(t * 26) * 0.05)];
  if (id === "cohete" && age < 0.5) [sx, sy] = [sx * (1 + age * 0.4), sy * (1 - age * 0.6)];

  const airborne = a.kind === "cat" && ["fly", "held", "rim"].includes((a as CatActor).state);
  if (a.kind !== "centella" && !airborne) shade(c, a.x, a.y + 2, k.wide * (a.lifted ? 0.7 : 1) * a.formed, a.lifted < -200 ? 0 : a.lifted ? 0.14 : 0.26);
  if (a.formed < 0.55) {
    put(c, "mound", a.x, a.y + 6, { k: Math.min(1, a.formed * 2.4), sx: 1 + Math.sin(t * 14) * 0.06 });
    return;
  }
  const body = () => {
    const how: Pose = {
      mood: id === "humo" || id === "fuego" || id === "volador" ? "oh" : id === "risa" ? "laugh" : id === "plano" || id === "oro" ? "flat" : a.mood,
      shut: id === "siesta", stretch: id === "estira" ? (k.head || a.kind === "cat" ? 76 : 52) * p : 0, pumpkin: id === "calabaza", absent: id === "ausente",
      hat: id === "volador" ? { x: a.hat.x + Math.cos(t * 2.4) * 92 * p, y: a.hat.y - (64 + Math.sin(t * 4.8) * 22) * p } : a.hat,
    };
    const head = headOf(a, how.stretch);
    if (id === "luz" || id === "oro") put(c, "rays", head.x, head.y, { r: calm ? 0 : t * 0.7, k: (a.kind === "cat" ? 0.74 : Math.min(1.5, k.wide / 46)) * p, a: id === "oro" ? 0.55 : 1 });
    if (id === "plumas") put(c, "fan", 0, a.kind === "cat" ? -14 : -34, { k: (a.kind === "cat" ? 0.55 : 0.95) * p, r: Math.sin(t * 1.4) * 0.05 });
    if (id === "sombra") {
      const to = aside();
      figure(to, a, how, air);
      c.save();
      c.translate((68 + Math.sin(t * 2.6) * 14) * p, 0);
      c.rotate(Math.sin(t * 5.2) * 0.12);
      c.scale(-1, 1);
      c.globalAlpha *= 0.6;
      c.filter = "brightness(0)";
      stamp(c);
      c.restore();
    }
    const tint = id && TINTS[id];
    if (tint || id === "rombos") {
      const to = aside();
      figure(to, a, how, air);
      if (id === "rombos") {
        to.globalCompositeOperation = "source-atop";
        to.globalAlpha = 0.62 * Math.min(1, p);
        for (let row = -16; row < 2; row++) for (let col = -5; col < 6; col++) {
          const [dx, dy] = [col * 34 + (row & 1) * 17, row * 24];
          to.fillStyle = [COL.red, COL.yellow, COL.blue, COL.green][(row * 3 + col * 2 + 80) % 4]!;
          to.beginPath();
          to.moveTo(dx, dy - 24);
          to.lineTo(dx + 17, dy);
          to.lineTo(dx, dy + 24);
          to.lineTo(dx - 17, dy);
          to.fill();
        }
        to.globalAlpha = 1;
        to.globalCompositeOperation = "source-over";
        stamp(c);
        // Los contornos, por encima de los rombos.
        figure(aside(), a, how, air);
        c.save();
        c.globalCompositeOperation = "multiply";
        // Solo la tinta queda negra: el gato es casi igual de oscuro.
        c.filter = "grayscale(1) brightness(3.3) contrast(10)";
        stamp(c);
        c.restore();
      } else {
        if (p < 1) stamp(c);
        c.save();
        c.globalAlpha *= Math.min(1, p);
        c.filter = tint!;
        stamp(c);
        c.restore();
      }
    } else if (id === "sapo") {
      const q = a.kind === "cat" ? 0.66 : 1;
      put(c, "frog", 0, 0, { k: q * p });
      face(c, a, { x: 0, y: -80 * q }, { eyes: [[-26 * q, 0, 15 * q], [26 * q, 0, 15 * q]], skin: COL.green }, { ...how, shut: false }, air);
      if (k.top) put(c, k.top, a.hat.x, -98 + a.hat.y, { k: 0.66 });
    } else if (id === "gemela") {
      for (const s of [-1, 1]) place(c, s * k.wide * 0.62 * p, 0, 0, 0.84, 0.84, () => figure(c, a, how, { ...air, look: { x: a.x - s * 200, y: a.y - 100 } }));
    } else figure(c, a, how, air);

    const { k: q } = head;
    if (id === "barba") {
      put(c, "beard", head.x, head.y + (a.kind === "cat" ? 12 : (k.mouth?.[1] ?? 26) - 4), { k: 0.9 * q, sy: Math.min(1, age / 1.4) });
    }
    if (id === "nieve") put(c, "snowcap", head.x + (k.topX ?? 0) + a.hat.x, head.top - 12 * q + a.hat.y, { k: p * q });
    if (id === "brote") for (const [dx, s, turn] of [[-26, 0.8, -0.3], [0, 1.1, 0], [28, 0.75, 0.35]] as const) put(c, "flower", head.x + (k.topX ?? 0) + dx * q, head.top - (k.top ? 14 : -4) * q, { k: s * q * p, r: turn + Math.sin(t * 2 + dx) * 0.08 });
    if (id === "pez") put(c, "fish", head.x + (k.topX ?? 0), head.top - (k.top ? 40 : -4) * q, { k: q * p, r: calm ? 0 : Math.sin(t * 9) * 0.22 });
    if (id === "siesta") put(c, "bubble", head.x + 12 * q, head.y + 16 * q, { k: (0.42 + 0.26 * Math.sin(t * 2.4)) * q });
    if (id === "luna") put(c, "moon5", head.x + (a.kind === "cat" ? 46 : 74), head.y - 40 - (1 - Math.min(1, p)) * 160 + Math.sin(t * 1.6) * 5, { k: 0.8 });
    if (id === "cohete" && age > 0.5 && age < 1.8) for (const s of [-1, 1]) put(c, "flame2", s * 14, 4, { sy: -1.2 - Math.sin(t * 30) * 0.2, k: 0.8 });
    if (fx?.whiskers && id !== "sapo" && id !== "calabaza") whiskers(c, head, q);
    if (a.dent) {
      c.fillStyle = `rgba(12,16,56,${0.32 * (1 - a.dent.t / 1.6)})`;
      c.beginPath();
      c.ellipse(a.dent.x, a.dent.y, 11, 13, 0.3, 0, 7);
      c.fill();
    }
    if (a.drink > 0 && a.bottle) put(c, bottlePiece(a.bottle), head.x - 26 * q, head.y + 16 * q, { r: 1.9, k: 0.72 });
  };
  // Del revés, gira por la mitad.
  const middle = k.tall * 0.42;
  place(c, x, y, r, sx, sy, id === "reves" ? () => place(c, 0, -middle, Math.PI * p, 1, 1, () => place(c, 0, middle, 0, 1, 1, body)) : body);
}
/** La botella que toca: la de su receta, la del mejunje o la vacía. */
export const bottlePiece = (bottle: Bottle | null): string => (!bottle ? "bottle0" : bottle.recipe ? `potion-${bottle.recipe.id}` : "bottle8");
