/** Lo que pasa ahora mismo en la barra. Lo que se guarda está en `Shop`. */
import type { ArtId, IngId, Item, PotionId, ProductId } from "./data.ts";
import type { Quality, Shop, Visit } from "./rules.ts";

export type Mood = "ok" | "bored" | "angry" | "glad" | "wow" | "sleep";
export interface Guest {
  visit: Visit;
  slot: number;
  x: number;
  state: "in" | "wait" | "busy" | "out";
  /** Paciencia que queda, de 1 a 0, y segundos que dura entera. */
  candle: number;
  life: number;
  el: HTMLElement;
  hands: HTMLElement | null;
  cand: HTMLElement | null;
  tick: HTMLElement | null;
  /** El sapo o el yerno, sobre la barra. */
  extra: HTMLElement | null;
  kind: "frog" | "son" | null;
  bub: HTMLElement | null;
  bubUntil: number;
  asking: boolean;
  tall: boolean;
  warned: boolean;
  tea: boolean;
  wowUntil: number;
  pokedAt: number;
  onPuff: (() => void) | null;
  onBone: (() => void) | null;
}
export interface Product {
  id: ProductId;
  quality: Quality;
  x: number;
  v: number;
  /** Se ha soltado en la barra: cuando pare, lo coge quien esté delante. */
  sent: boolean;
  el: HTMLElement;
}
export type Held =
  | { kind: "item"; item: Item }
  | { kind: "blank"; id: ArtId }
  | { kind: "tea" }
  | { kind: "product"; product: Product };
export interface Coin {
  x: number;
  y: number;
  el: HTMLElement;
}
export interface Moth {
  a: number;
  r: number;
  s: number;
  w: number;
  el: HTMLElement;
}

export const G = {
  running: false,
  /** Ya se ha subido la persiana alguna vez en esta sesión. */
  started: false,
  mini: false,
  clock: 0,
  /** Segundos sin tocar nada. */
  idle: 0,
  gap: 0.4,
  chat: 12,
  mouseIn: 50,
  bar: [null, null, null, null, null] as (Guest | null)[],
  sel: null as Guest | null,
  held: null as (Held & { fromX: number; fromY: number; stuck: boolean }) | null,
  mortar: null as { id: IngId; hits: number; need: number; loose: number } | null,
  pot: { items: [] as Item[], foam: 0, held: 0, pouring: false },
  still: null as { id: IngId; turned: number; need: number } | null,
  mat: null as { id: ArtId; i: number; done: boolean } | null,
  products: [] as Product[],
  coins: [] as Coin[],
  moths: [] as Moth[],
  mouse: null as { el: HTMLElement; x: number; dir: 1 | -1; loot: number; scared: boolean } | null,
  pumping: false,
  tracing: false,
  pulling: null as number | null,
  cranking: null as number | null,
  tugs: 0,
  /** La mandrágora ha rebrotado. */
  grown: true,
  ending: false,
  onHaggle: null as ((more: boolean) => void) | null,
  onBarter: null as ((what: string) => void) | null,
};

export let shop: Shop;
export const openShop = (current: Shop): void => {
  shop = current;
};
export const people = (): Guest[] => G.bar.filter((c) => c !== null);
export const waiting = (): Guest[] => people().filter((c) => c.state === "wait");
/** Los que volverían a entrar si se cerrara la app ahora. */
export const pending = (): Visit[] => people().filter((c) => c.state === "in" || c.state === "wait").map((c) => c.visit);
export const learn = (step: string): void => void shop.known.add(step);
export type Brew = PotionId | null;
