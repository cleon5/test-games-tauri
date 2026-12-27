import type { DecorId, UpgradeId } from "./balance.ts";
import { heightOf } from "./art-bird.ts";
import { CART, CART_W, H, WIRE } from "./layout.ts";
import { clamp } from "./pen.ts";
import type { Env, Feeder } from "./sim.ts";
import type { Food, Species } from "./species.ts";
import type { World } from "./world.ts";

export interface Offer<T> {
  id: T;
  name: string;
  effect: string;
  level: string;
  price: string | null;
  can: boolean;
}
export interface FoodOffer {
  food: Food;
  name: string;
  effect: string;
  price: string;
  can: boolean;
  current: boolean;
}

/** Todo lo que la escena necesita saber del juego. */
export interface Stage {
  world: World;
  env: Env;
  night: boolean;
  amount: string;
  found: string;
  /** La página está completa: el cuaderno llama. */
  ready: boolean;
  offers: Offer<UpgradeId>[];
  decor: ReadonlySet<DecorId>;
  nextDecor: (Offer<DecorId> & { near: boolean }) | null;
  feeders: Feeder[];
  capacity: number;
  picker: { feeder: number; foods: FoodOffer[] } | null;
  /** Lo que dejan ver los binoculares. */
  coming: { species: Species; known: boolean; seconds: number } | null;
  binoculars: number;
  /** Cuánto falta para volver a silbar, de 0 a 1. */
  whistle: number;
  stormIn: string | null;
}

export type Target =
  | { type: "bird"; id: number }
  | { type: "letter"; id: number }
  | { type: "feeder"; index: number }
  | { type: "food"; index: number; food: Food }
  | { type: "upgrade"; id: UpgradeId }
  | { type: "decor"; id: DecorId }
  | { type: "album" | "whistle" | "duck" | "raise" | "lens" };

export type Rect = [x: number, y: number, w: number, h: number];
export interface Hit {
  target: Target;
  rect: Rect;
}

export const CHIP = { w: 58, h: 52 } as const;
export function pickerRect(stage: Stage, feeder: number): Rect {
  const w = CHIP.w * 4 + 12;
  const x = clamp(stage.world.layout.feeders[feeder]! - w / 2, 6, stage.world.layout.width - w - 6);
  return [x, WIRE - CHIP.h - 22, w, CHIP.h + 10];
}
export const feederRect = (stage: Stage, i: number): Rect => [stage.world.layout.feeders[i]! - 30, WIRE + 12, 60, 64];

/** Dónde va cada adorno: x, y, ancho y alto. */
export function decorRect(id: DecorId, world: World): Rect {
  const x = world.layout.decor[id];
  if (id === "maceta") return [x - 30, H - 50, 60, 50];
  if (id === "casita") return [x - 42, WIRE + 16, 38, 46];
  if (id === "bebedero") return [x - 27, H - 38, 54, 38];
  if (id === "tronco") return [x - 29, H - 32, 58, 32];
  if (id === "hamaca") return [x - 36, H - 40, 72, 40];
  if (id === "faro") return [x - 17, H - 66, 34, 66];
  // Encima de un poste.
  if (id === "veleta" || id === "luna" || id === "buzon") return [x - 26, WIRE - (world.hasSecond ? 58 : 0) - 58, 52, 42];
  const at = id === "faroles" ? world.layout.sign.x + 142 : x + 40;
  return [at, WIRE + 4, 58, 34];
}

/** Lo que se puede tocar, de encima a debajo. Las alturas ya cuentan si está agachado. */
export function hitsOf(stage: Stage): Hit[] {
  const { world, picker } = stage;
  const { sign, posts } = world.layout;
  const hits: Hit[] = [];
  const add = (target: Target, x: number, y: number, w: number, h: number) => hits.push({ target, rect: [x, y + world.drop, w, h] });

  if (picker && !world.ducked) {
    const [x, y] = pickerRect(stage, picker.feeder);
    picker.foods.forEach((f, i) => add({ type: "food", index: picker.feeder, food: f.food }, x + 6 + i * CHIP.w, y + 5, CHIP.w, CHIP.h));
  }
  for (const a of [...world.actors].reverse()) {
    if (a.state !== "perch" && a.state !== "eat") continue;
    const { species, id, letter, shots } = a.visit;
    if (!shots && !letter) continue;
    const h = heightOf(species) + 8;
    const w = 44 * species.look.size + 8;
    add(letter ? { type: "letter", id } : { type: "bird", id }, a.x - w / 2, a.y - h, w, h + 8);
  }
  if (world.ducked) {
    // Agachado queda una pestaña sobre el primer poste para levantarlo.
    add({ type: "raise" }, posts[0]! - 17, WIRE - 40, 34, 28);
    return hits;
  }
  add({ type: "album" }, sign.x + 2, sign.y + 36, 38, 40);
  add({ type: "whistle" }, sign.x + 42, sign.y + 36, 34, 40);
  add({ type: "duck" }, sign.x + 78, sign.y + 36, 32, 40);
  stage.offers.forEach((o, i) => add({ type: "upgrade", id: o.id }, CART.x + 5 + i * CART.item, CART.top - 40, CART.item, H - CART.top + 40));
  stage.feeders.forEach((_, i) => add({ type: "feeder", index: i }, ...feederRect(stage, i)));
  if (stage.nextDecor?.near) add({ type: "decor", id: stage.nextDecor.id }, ...decorRect(stage.nextDecor.id, world));
  if (stage.binoculars) add({ type: "lens" }, posts.at(-1)! - 62, WIRE + 26, 44, 44);
  return hits;
}

/** Zonas que no hacen nada, pero tapan: el mostrador y el letrero. */
export const solidRects = (stage: Stage): Rect[] => (stage.world.ducked ? [] : [[CART.x, CART.top, CART_W, H - CART.top], [stage.world.layout.sign.x, stage.world.layout.sign.y, 114, 34]]);

export function targetAt(hits: Hit[], x: number, y: number): Hit | null {
  return hits.find(({ rect: [l, t, w, h] }) => x >= l && x < l + w && y >= t && y < t + h) ?? null;
}
