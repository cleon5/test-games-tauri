import type { Hits } from "@testgames/core";
import type { UpgradeId } from "./balance.ts";
import { FLOOR, H, homeOf, maxCam, PITCH, PLACES, SHELF_X, DESKS_X, TOP, topAt, UNIT, type View } from "./layout.ts";
import type { Line } from "./line.ts";
import { gripsOf, hangingBoxes, thingsOf } from "./things.ts";
import { BUBBLE_H, perchOf, type Box, type Bubble, type World } from "./world.ts";

/** Lo que se puede hacer con un cartel o una cosa de la biblioteca. */
export type Action =
  | UpgradeId | "ink" | "press" | "toPress" | "books" | "clip" | "home" | "left" | "right"
  /** La cuerda agacha la franja, el libro es el álbum y la campanilla manda leer. */
  | "duck" | "album" | "bananas" | "pull" | "keep";

/** Lo que se lleva en la mano, o de lo que se tira, y cuánto. */
export interface Hand {
  kind: "banana" | "duck" | "pull";
  x: number;
  y: number;
  pull: number;
}

export interface Offered {
  id: UpgradeId;
  name: string;
  effect: string;
  level: string;
  /** `null` cuando ya no se puede comprar más. */
  price: string | null;
  ready: boolean;
}

/** Lo que hay a la vista: con esto se dibujan los carteles y se sabe a qué se le da. */
export interface Stage {
  view: View;
  world: World;
  measure: (text: string, size: number) => number;
  ink: string;
  rate: string;
  bananas: number;
  offers: Offered[];
  press: { text: string; ready: boolean };
  phrase: { text: string; pays: string } | null;
  line: Line;
  hand: Hand | null;
  /** Lo que pide la lora, y cuántas lleva. */
  order: { say: string; got: number; left: number } | null;
  /** Dónde se acaba de cobrar o abrir algo. */
  cashed: { x: number; y: number } | null;
}

/** Un segundo clic así de seguido y de cerca es del mismo gesto. */
export const SAME_CLICK = { ms: 400, far: 12 };

export interface Sign extends Box {
  action: Action | null;
  text: string;
  size: number;
  look: "paper" | "gold" | "wood" | "round";
  icon?: "drop" | "scissors";
  /** Texto aparte, a la derecha: lo que paga la frase. */
  extra?: string;
}

export type Target =
  | { type: "action"; action: Action }
  | { type: "bubble"; bubble: Bubble }
  | { type: "monkey"; index: number }
  /** Una palabra colgada. */
  | { type: "gap"; gap: number }
  | { type: "thief" | "parrot" | "trunk" | "raise" };

const PRICES = TOP - 9;
const GAP = 5;
const COLUMN = 8;

/** Anchos a saltos: cada papel se pinta una vez y sirve para muchos números. */
const even = (w: number) => Math.ceil(w / 2) * 2;
const inside = (box: Box, x: number, y: number) => x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
const centered = (x: number, y: number, w: number, h: number): Box => ({ x: x - w / 2, y: y - h / 2, w, h });

/** Despierta y en pie: solo entonces cuelga algo por encima del tronco. */
const isUp = ({ view, world }: Stage): boolean => view.awake && view.drop === 0 && world.closing <= 0;

/** Todos los carteles que se ven ahora, en unidades de la ventana. */
export function signs(stage: Stage): Sign[] {
  const { view, world, measure, press, phrase } = stage;
  if (!isUp(stage)) return [];
  const { cam, width } = view;
  const { edge } = thingsOf(stage);
  const out: Sign[] = [];

  // Compras e imprenta, si están a la vista.
  const wares = [
    ...stage.offers.map((o) => ({ action: o.id, text: o.price ?? "Completo", ready: o.ready, icon: o.price ? ("drop" as const) : undefined })),
    { action: "press" as const, text: press.text, ready: press.ready, icon: undefined },
  ];
  wares.sort((a, b) => PLACES[a.action].x - PLACES[b.action].x);
  for (const { action, text, ready, icon } of wares) {
    const place = PLACES[action];
    const w = even(measure(text, 9) + (icon ? 20 : 11));
    const box = centered(Math.max(w / 2 + 2, place.x + place.w / 2 - cam), PRICES, w, 14);
    if (place.x + place.w - cam > 14 && box.x + w < width) out.push({ ...box, action, text, size: 9, look: ready ? "gold" : "wood", icon });
  }
  // Con la vista a medio camino, los de la izquierda se apartan para no taparse.
  for (let i = out.length - 2; i >= 0; i--) out[i]!.x = Math.min(out[i]!.x, out[i + 1]!.x - out[i]!.w - 2);
  while (out.length && out[0]!.x < edge) out.shift();
  const last = out.at(-1);
  const free = last ? last.x + last.w + GAP : edge + 4;

  if (phrase) {
    const pays = measure(phrase.pays, 9);
    const w = even(measure(phrase.text, 9) + pays + 30);
    // Cuelga junto a la imprenta; si la vista se aleja, se queda en la orilla.
    const at = Math.max(SHELF_X + 9 - cam, free);
    out.push({ action: "clip", text: phrase.text, extra: phrase.pays, size: 9, look: "paper", icon: "scissors", x: at, y: PRICES - 7.5, w, h: 15 });
  }
  const top = TOP + 20;
  if (cam > 4) out.push({ action: "left", text: "◀", size: 9, look: "round", x: 4, y: top, w: 18, h: 18 });
  if (cam < maxCam(world.monkeys.length, width) - 4) out.push({ action: "right", text: "▶", size: 9, look: "round", x: width - 22, y: top, w: 18, h: 18 });
  return out;
}

const bubbleBox = (b: Bubble, cam: number): Box => centered(b.x - cam, b.y, b.width, BUBBLE_H);

/** El bocadillo de la lora. */
export function orderBox(stage: Stage): (Box & { text: string }) | null {
  const { view, world, measure, order } = stage;
  const { parrot } = world;
  // En reposo solo está ella: el globo taparía la ventana de debajo.
  if (!view.awake || !parrot || parrot.state === "comes") return null;
  const text = parrot.say || order?.say;
  if (!text || (parrot.state === "goes" && parrot.wait < 0)) return null;
  const h = parrot.say ? 17 : 27;
  const w = measure(text, 10) + 20;
  // A la izquierda de la lora está la horquilla de la campanilla: el globo empieza después.
  const x = Math.max(thingsOf(stage).post + 10, Math.min(view.width - w - 4, parrot.x - w / 2));
  return { x, y: TOP - 39 - h, w, h, text };
}

const thiefBox = ({ world, view }: Stage): Box | null => {
  const { thief } = world;
  return thief && !thief.caught && !view.ducked ? { x: thief.x - 20, y: topAt(thief.x + view.cam) - 46, w: 40, h: 50 } : null;
};
const parrotBox = ({ world, view }: Stage): Box | null => {
  const { parrot } = world;
  return parrot?.state === "sits" && !view.ducked ? { x: parrot.x - 12, y: topAt(parrot.x + view.cam) - 32, w: 24, h: 32 } : null;
};

/** Zonas que ninguna palabra puede tapar. */
export function busyBoxes(stage: Stage): Box[] {
  // El sitio de la lora se guarda desde que viene.
  const perch = stage.world.parrot?.state === "comes" ? { x: perchOf(stage.view.width) - 80, y: TOP - 70, w: 160, h: 70 } : null;
  return [...signs(stage), ...(isUp(stage) ? hangingBoxes(stage) : []), orderBox(stage), parrotBox(stage), perch].filter((b) => b !== null);
}

/** Qué hay en un punto de la ventana; `null` si el clic es para lo de abajo. */
export function targetAt(stage: Stage, x: number, y: number): Target | null {
  const { view, world } = stage;
  const { cam } = view;
  const trunk = view.overTrunk(x, y);
  if (view.ducked) return trunk ? { type: "raise" } : null;
  if (world.closing > 0) return trunk ? { type: "trunk" } : null;
  const thief = thiefBox(stage);
  if (thief && inside(thief, x, y)) return { type: "thief" };
  if (isUp(stage)) {
    const grip = gripsOf(stage).find(({ box }) => inside(box, x, y));
    if (grip) return grip.target;
  }
  const sign = signs(stage).find((s) => s.action && inside(s, x, y));
  if (sign) return { type: "action", action: sign.action! };
  if (view.awake) {
    const bubble = world.bubbles.filter((b) => inside(bubbleBox(b, cam), x, y)).at(-1);
    if (bubble) return { type: "bubble", bubble };
  }
  const parrot = parrotBox(stage);
  if (parrot && inside(parrot, x, y)) return { type: "parrot" };
  const at = x + cam;
  const monkey = world.monkeys.find((m) => {
    const seated = m.mode === "desk";
    return m.mode !== "leave" && Math.abs(m.x - at) < 13 && y > m.y - 44 && y < m.y - (seated ? 12 : 0) && (!seated || trunk);
  });
  if (monkey) return { type: "monkey", index: monkey.index };
  if (!trunk) return null;
  // La etiqueta del tintero dice cuánta hay; el resto del tintero, qué se compra.
  if (Math.abs(at - PLACES.tinta.x - 18) < 25 && y > FLOOR - 19) return { type: "action", action: "ink" };
  for (const [action, { x: from, w }] of Object.entries(PLACES)) {
    if (at >= from - 3 && at <= from + w + 3) return { type: "action", action: action as Action };
  }
  if (at > SHELF_X + 6 && at < DESKS_X - 6) return { type: "action", action: "books" };
  if (Math.abs(at - homeOf(world.monkeys.length) - 3) < PITCH / 2 && y > FLOOR - 16) return { type: "action", action: "mono" };
  return { type: "trunk" };
}

/** El contorno de todo lo que recibe el ratón, en píxeles CSS. `shift` es dónde empieza el dibujo en la ventana. */
export function outline(stage: Stage, shift = 0): Hits {
  const { view, world } = stage;
  const { cam, width, drop } = view;
  const skyline: number[] = [];
  // En cada columna, el punto más alto: ni un clic en el musgo se pierde.
  for (let x = 0; x <= width * UNIT; x += COLUMN) {
    const [a, b] = [x / UNIT + cam, (x + COLUMN) / UNIT + cam];
    skyline.push(Math.floor((Math.min(topAt(a), topAt((a + b) / 2), topAt(b)) + drop) * UNIT) + shift);
  }
  const loose = world.monkeys.filter((m) => m.mode !== "desk" && m.mode !== "leave").map((m) => ({ x: m.x - cam - 14, y: m.y - 45, w: 28, h: 46 }));
  // La palabra ya no está, pero el segundo clic de un doble clic no es para la ventana de abajo.
  const { cashed } = stage;
  const boxes = [
    cashed && centered(cashed.x, cashed.y, SAME_CLICK.far * 2, SAME_CLICK.far * 2),
    ...signs(stage), ...(isUp(stage) ? gripsOf(stage).map(({ box }) => box) : []), orderBox(stage), thiefBox(stage), parrotBox(stage),
    ...(view.awake ? world.bubbles.map((b) => bubbleBox(b, cam)) : []),
    ...(view.ducked ? [] : loose),
  ].filter((b) => b !== null && b.x < width && b.x + b.w > 0 && b.y < H);
  return {
    skyline,
    step: COLUMN,
    rects: boxes.map((b) => [Math.floor(b!.x * UNIT), Math.floor(b!.y * UNIT) + shift, Math.ceil(b!.w * UNIT) + 1, Math.ceil(b!.h * UNIT) + 1]),
  };
}
