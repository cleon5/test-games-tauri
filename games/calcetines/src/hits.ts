import { G, H, LINE, ROOF, ropeAt, waitX } from "./layout.ts";
import { clamp } from "./pen.ts";
import type { Escape, Game } from "./sim.ts";
import { nextGoal } from "./shop.ts";
import type { Yard } from "./yard.ts";

export type Target =
  | { type: "item"; id: number }
  | { type: "join"; id: number }
  | { type: "bag" }
  | { type: "route" }
  | { type: "stall"; market: number }
  | { type: "portal"; index: number }
  | { type: "dryer" | "tin" | "goal" | "celeb" | "duck" | "raise" }
  | { type: "escape"; courier: number; how: Escape };
export type Rect = [x: number, y: number, w: number, h: number];
export interface Hit {
  target: Target;
  rect: Rect;
}

export const OPTIONS: Escape[] = ["senuelo", "corre", "mordida"];
export const BUBBLE = { w: 252, row: 25, head: 30 } as const;
/** El globo de la policía, encima de la pelusa parada. */
export function bubbleRect(yard: Yard, x: number): Rect {
  const h = BUBBLE.head + BUBBLE.row * OPTIONS.length + 6;
  return [clamp(x - BUBBLE.w / 2 + 20, 6, yard.layout.width - BUBBLE.w - 6), G - 66 - h, BUBBLE.w, h];
}
export const celebX = ({ layout: { posts: [a, b] } }: Yard): number => Math.round(a + (b - a) * 0.36);
export const TAG = { w: 114, h: 40 } as const;
export const tagRect = ({ layout }: Yard): Rect => [layout.tin - TAG.w / 2, G - 126, TAG.w, TAG.h];

/** Parejas sueltas que ya se pueden juntar, con el sitio de su alfiler. */
export function joins(game: Game, yard: Yard): { id: number; x: number; y: number }[] {
  const { here } = game;
  const seen = new Set<string>();
  return here.items.flatMap((item) => {
    const key = `${item.kind}|${item.seed}`;
    if (item.set || seen.has(key)) return [];
    seen.add(key);
    const mates = here.matesOf(item);
    const spots = mates.map((it) => yard.hung.get(it.id)).filter((h) => h && !h.fly);
    // Si ya van todos en el bulto, es que los quieres sueltos.
    if (!mates.length || spots.length < mates.length || mates.every((it) => here.bag.includes(it.id))) return [];
    const x = spots.reduce((sum, h) => sum + h!.x, 0) / spots.length;
    return [{ id: item.id, x: x + 2, y: ropeAt(yard.layout, x) + 22 }];
  });
}

/** Lo que se puede tocar, de encima a debajo. Las alturas ya cuentan si está agachado. */
export function hitsOf(game: Game, yard: Yard): Hit[] {
  const { here } = game;
  const { layout } = yard;
  const hits: Hit[] = [];
  const add = (target: Target, x: number, y: number, w: number, h: number) => hits.push({ target, rect: [x, y + yard.drop, w, h] });
  if (yard.ducked) {
    add({ type: "raise" }, layout.posts[0] - 18, LINE - 34, 36, 34);
    return hits;
  }
  for (const courier of game.stopped) {
    const [x, y, w] = bubbleRect(yard, yard.courierX(courier));
    OPTIONS.forEach((how, i) => add({ type: "escape", courier: courier.id, how }, x + 8, y + BUBBLE.head + i * BUBBLE.row, w - 16, BUBBLE.row - 2));
  }
  for (const j of joins(game, yard)) add({ type: "join", id: j.id }, j.x - 15, j.y - 13, 30, 26);
  const wide = clamp(layout.step, 24, 42);
  for (const item of [...here.items].reverse()) {
    const h = yard.hung.get(item.id);
    if (h && !h.fly) add({ type: "item", id: item.id }, h.x - wide / 2 - (layout.step < 42 ? 6 : 0), ropeAt(layout, h.x) - 8, wide, 74);
  }
  if (game.happening?.celeb && yard.celeb > 0.5) add({ type: "celeb" }, celebX(yard) - 42, LINE - 84, 250, 80);
  if (here.bag.length && here.idle > 0) add({ type: "bag" }, waitX(layout, 0) - 16, G - 46, 56, 46);
  add({ type: "route" }, layout.posts[1] - 32, G - 100, 66, 50);
  add({ type: "duck" }, layout.posts[0] - 14, LINE - 30, 28, 32);
  layout.stalls.forEach((x, market) => add({ type: "stall", market }, x - layout.stallWidth / 2, G - ROOF - 2, layout.stallWidth, H - G + ROOF + 2));
  layout.portals.forEach(({ x, y }, index) => add({ type: "portal", index }, x - 30, y - 60, 60, 60));
  if (layout.dryer) add({ type: "dryer" }, layout.dryer.x - 30, layout.dryer.y - 60, 60, 60);
  if (nextGoal(game)) add({ type: "goal" }, ...tagRect(yard));
  add({ type: "tin" }, layout.tin - 43, G - 76, 86, 78);
  return hits;
}
export function targetAt(hits: Hit[], x: number, y: number): Hit | null {
  return hits.find(({ rect: [l, t, w, h] }) => x >= l && x < l + w && y >= t && y < t + h) ?? null;
}
