/** Las reglas, sin página: se pueden probar solas. */
import {
  ART_IDS, GRIND, isArticle, ODD_IDS, ORDERS, PLACE_IDS, PLACES, POTION_IDS, POTIONS, productName, STILL, UPGRADE_IDS, UPGRADES, WHO_IDS,
  type Form, type IngId, type Item, type OddId, type Order, type PlaceId, type PotionId, type ProductId, type UpgradeId, type WhoId,
} from "./data.ts";

export type Random = () => number;
export type Quality = "good" | "over";
/** Cómo acabó un pedido. */
export type Ending = "news" | "over" | "other" | "none";
export interface Visit {
  id: WhoId;
  order: 0 | 1;
}
export interface Entry extends Visit {
  how: Ending;
  got?: ProductId;
}
export const orderOf = ({ id, order }: Visit): Order => ORDERS[id][order];

// --- Caldero ---
export const POT_MAX = 3;
/** Con menos, el fuelle no hace nada. */
export const POT_MIN = 2;
const same = (a: Item, b: Item) => a.id === b.id && a.form === b.form;
/** La poción que sale de eso, o ninguna. */
export function potionFrom(items: readonly Item[]): PotionId | null {
  return POTION_IDS.find((id) => {
    const { need } = POTIONS[id];
    return need.length === items.length && need.every((n) => items.some((i) => same(i, n)));
  }) ?? null;
}
export const hasItem = (items: readonly Item[], item: Item): boolean => items.some((i) => same(i, item));
/** Por qué algo no entra al caldero. `null`, entra. */
export function potRefuses(items: readonly Item[], { id, form }: Item): "full" | "whole" | "twice" | null {
  if (items.length >= POT_MAX) return "full";
  if (GRIND[id] && form !== "polvo") return "whole";
  return hasItem(items, { id, form }) ? "twice" : null;
}
/** Entre qué alturas la espuma está en su punto, de 0 a 1. */
export function bandOf(potion: PotionId | null, wide: boolean): [low: number, high: number] {
  const [a, b] = (potion ? POTIONS[potion].band : "high") === "low" ? [0.36, 0.56] : [0.66, 0.87];
  return wide ? [a - 0.055, b + 0.04] : [a, b];
}
/** Con el fuelle apretado la espuma sube cada vez más deprisa; suelta, baja. */
export const foamAfter = (foam: number, held: number, dt: number, pumping: boolean): number =>
  pumping ? Math.min(1, foam + (0.2 + 0.34 * held) * dt) : Math.max(0, foam - 0.2 * dt);

export const poundsFor = (id: IngId, iron: boolean): number => (GRIND[id] ? (iron ? 2 : GRIND[id]) : 0);
export const turnsFor = (id: IngId): number => STILL[id] ?? 0;
export const formOf = (id: IngId): Form => (GRIND[id] ? "polvo" : "entero");

// --- Regateo ---
export class Haggle {
  offer: number;
  asked = 0;
  private readonly floor: number;
  private readonly random: Random;
  constructor(owed: number, random: Random) {
    this.floor = Math.max(2, owed - 5);
    this.offer = Math.max(2, owed - 4);
    this.random = random;
  }
  /** Pide más. `false`: se ha plantado y baja. */
  more(): boolean {
    const risk = 0.12 + 0.17 * this.asked++;
    if (this.random() < risk) {
      this.offer = this.floor;
      return false;
    }
    this.offer += this.asked > 2 ? 3 : 2;
    return true;
  }
}

// --- El negocio ---
const FIRST_DAY: readonly WhoId[] = ["rem", "fal", "con", "bru", "cic", "eva", "rem", "fal"];
const BASE: readonly WhoId[] = ["rem", "bru", "eva", "con", "cic", "fal"];
export const FAME_FOR_MUMMY = 8;
/** Lo que gana la fama. */
const FAME: Readonly<Record<Ending, number>> = { news: 2, over: 1, other: 0, none: 0 };
const ODD_FROM_DAY = 3;
const ODD_CHANCE = 0.6;

export type Pet = "egg" | "dragon" | null;
export interface SaveData {
  day: number;
  coins: number;
  earned: number;
  fame: number;
  place: PlaceId;
  odd: OddId | null;
  closed: boolean;
  up: UpgradeId[];
  turns: Partial<Record<WhoId, number>>;
  queue: Visit[];
  total: number;
  log: Entry[];
  stories: string[];
  pet: Pet;
  known: string[];
  sound: boolean;
}

export const storyKey = ({ id, order }: Visit, how: Ending): string => `${id}${order}:${how}`;
/** Todas las que se pueden reunir. Irse con las manos vacías no cuenta. */
export const ALL_STORIES: readonly string[] = WHO_IDS.flatMap((id) =>
  ([0, 1] as const).flatMap((order) => [storyKey({ id, order }, "news"), ...(ORDERS[id][order].over ? [storyKey({ id, order }, "over")] : []), storyKey({ id, order }, "other")]));

function shuffle<T>(list: readonly T[], random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export class Shop {
  day = 1;
  coins = 0;
  earned = 0;
  fame = 0;
  place: PlaceId = "pantano";
  odd: OddId | null = null;
  /** El día ha terminado y falta elegir adónde ir. */
  closed = false;
  readonly up = new Set<UpgradeId>();
  private readonly turns: Partial<Record<WhoId, number>> = {};
  queue: Visit[] = [];
  total = 0;
  log: Entry[] = [];
  readonly stories = new Set<string>();
  pet: Pet = null;
  /** Gestos que ya sabe hacer: no hace falta señalárselos. */
  readonly known = new Set<string>();
  sound = true;
  private readonly random: Random;

  constructor(random: Random, saved?: unknown) {
    this.random = random;
    if (saved === undefined) this.plan();
    else this.load(saved);
  }

  /** Quién puede venir. */
  get guests(): WhoId[] {
    return [...BASE, ...(this.fame >= FAME_FOR_MUMMY ? (["mom"] as const) : []), ...(this.up.has("alambique") ? (["sir", "lob"] as const) : [])];
  }

  private plan(): void {
    const who = this.day === 1 ? [...FIRST_DAY] : this.crowd();
    this.queue = who.map((id) => {
      const turn = this.turns[id] ?? 0;
      this.turns[id] = turn + 1;
      return { id, order: (turn % 2) as 0 | 1 };
    });
    this.total = this.queue.length;
  }
  private crowd(): WhoId[] {
    const count = PLACES[this.place].guests + (this.up.has("cartel") ? 2 : 0);
    const out: WhoId[] = [];
    // Tandas completas: nadie repite hasta que han venido todos, ni va dos veces seguidas.
    while (out.length < count) {
      const round = shuffle(this.guests, this.random);
      if (round[0] === out[out.length - 1]) round.push(round.shift()!);
      out.push(...round);
    }
    return out.slice(0, count);
  }

  /** El siguiente que no esté ya en la barra. */
  next(present: readonly WhoId[]): Visit | null {
    const i = this.queue.findIndex(({ id }) => !present.includes(id));
    return i < 0 ? null : this.queue.splice(i, 1)[0]!;
  }
  /** Cuántos han entrado hoy. */
  get seen(): number {
    return this.total - this.queue.length;
  }
  /** Segundos hasta que llega el siguiente. */
  get gap(): number {
    if (this.day === 1) return [0, 26, 24, 17, 14, 12, 11, 10][this.seen] ?? 12;
    return Math.max(8, 16 - this.day * 0.7) * PLACES[this.place].gap;
  }
  /** Segundos que dura la vela de quien acaba de llegar. */
  get patience(): number {
    const base = this.day === 1 ? (this.seen <= 3 ? 210 : 135) : Math.max(75, 118 - this.day * 4);
    return base * PLACES[this.place].patience * (this.up.has("velas") ? 1.6 : 1);
  }

  /** Lo que paga por lo que se lleva. `candle` es lo que le quedaba de paciencia. */
  owes(visit: Visit, got: ProductId, candle: number, loved = false): number {
    if (got !== orderOf(visit).want && !loved) return 2;
    const base = isArticle(got) ? 6 : 4 + (POTIONS[got].need.length > 2 ? 2 : 0) + (POTIONS[got].need.some((n) => n.form === "esencia") ? 2 : 0);
    const quick = candle > 0.55 ? 2 : candle > 0.25 ? 1 : 0;
    return Math.round((base + quick * (this.up.has("tarro") ? 2 : 1) + (this.odd === "luna" ? 2 : 0)) * PLACES[this.place].pays);
  }
  /** Apunta cómo acabó. Devuelve si es una historia nueva. */
  finish(visit: Visit, got: ProductId | null, quality: Quality = "good"): { how: Ending; fresh: boolean } {
    const order = orderOf(visit);
    const how: Ending = got === null ? "none" : got !== order.want ? "other" : quality === "over" && order.over ? "over" : "news";
    this.log.push(got === null ? { ...visit, how } : { ...visit, how, got });
    this.fame += FAME[how];
    const key = storyKey(visit, how);
    const fresh = how !== "none" && !this.stories.has(key);
    if (fresh) this.stories.add(key);
    return { how, fresh };
  }
  earn(coins: number): void {
    this.coins += coins;
    this.earned += coins;
  }
  /** Lo que se lleva un ratón. */
  steal(): number {
    const loot = Math.min(3, this.coins);
    this.coins -= loot;
    return loot;
  }

  // --- Al cerrar ---
  close(): void {
    this.closed = true;
  }
  /** Las tres mejoras más baratas que faltan. */
  get offers(): UpgradeId[] {
    return UPGRADE_IDS.filter((id) => !this.up.has(id)).sort((a, b) => UPGRADES[a].cost - UPGRADES[b].cost).slice(0, 3);
  }
  buy(id: UpgradeId): boolean {
    const { cost } = UPGRADES[id];
    if (this.up.has(id) || this.coins < cost) return false;
    this.coins -= cost;
    this.up.add(id);
    return true;
  }
  isOpen(place: PlaceId): boolean {
    const { opens } = PLACES[place];
    return this.day + 1 >= opens.day && this.fame >= opens.fame;
  }
  travel(place: PlaceId): boolean {
    if (!this.closed || !this.isOpen(place)) return false;
    this.day++;
    this.place = place;
    this.odd = this.day >= ODD_FROM_DAY && this.random() < ODD_CHANCE ? ODD_IDS[Math.floor(this.random() * ODD_IDS.length)]! : null;
    this.closed = false;
    this.earned = 0;
    this.log = [];
    if (this.pet === "egg") this.pet = "dragon";
    this.plan();
    return true;
  }

  // --- Guardar ---
  /** `pending`: quienes están en la barra sin atender. Al volver, entran otra vez. */
  toSave(pending: readonly Visit[] = []): SaveData {
    const { day, coins, earned, fame, place, odd, closed, turns, total, log, pet, sound } = this;
    return { day, coins, earned, fame, place, odd, closed, up: [...this.up], turns, queue: [...pending.map(({ id, order }) => ({ id, order })), ...this.queue], total, log, stories: [...this.stories], pet, known: [...this.known], sound };
  }
  private load(saved: unknown): void {
    const d = saved as Partial<SaveData> | null;
    const count = (n: unknown, least = 0): number => {
      if (typeof n !== "number" || !Number.isInteger(n) || n < least) throw new Error("La partida tiene un número que no vale");
      return n;
    };
    const oneOf = <T extends string>(list: readonly T[], value: unknown): T => {
      if (!list.includes(value as T)) throw new Error(`La partida nombra algo que no existe: ${String(value)}`);
      return value as T;
    };
    if (!d || !Array.isArray(d.queue) || !Array.isArray(d.log) || !Array.isArray(d.up) || !Array.isArray(d.stories) || !Array.isArray(d.known)) throw new Error("La partida está incompleta");
    const visit = (v: Visit): Visit => ({ id: oneOf(WHO_IDS, v?.id), order: v.order === 1 ? 1 : 0 });
    this.day = count(d.day, 1);
    this.coins = count(d.coins);
    this.earned = count(d.earned);
    this.fame = count(d.fame);
    this.total = count(d.total);
    this.place = oneOf(PLACE_IDS, d.place);
    this.odd = d.odd == null ? null : oneOf(ODD_IDS, d.odd);
    this.closed = d.closed === true;
    for (const id of d.up) this.up.add(oneOf(UPGRADE_IDS, id));
    for (const id of WHO_IDS) if (d.turns?.[id] !== undefined) this.turns[id] = count(d.turns[id]);
    this.queue = d.queue.map(visit);
    this.log = d.log.map((e) => ({ ...visit(e), how: oneOf(["news", "over", "other", "none"] as const, e.how), ...(e.got === undefined ? {} : { got: oneOf([...POTION_IDS, "mejunje", ...ART_IDS] as ProductId[], e.got) }) }));
    for (const key of d.stories) if (ALL_STORIES.includes(key)) this.stories.add(key);
    this.pet = d.pet === "egg" || d.pet === "dragon" ? d.pet : null;
    for (const step of d.known) this.known.add(String(step));
    this.sound = d.sound !== false;
  }
}

/** Lo que se cuenta de un cliente al cerrar. */
export function newsOf(entry: Entry): string {
  const order = orderOf(entry);
  if (entry.how === "other" && entry.got) return `Pidió «${productName(order.want)}», se llevó «${productName(entry.got)}» y repite.`;
  return entry.how === "over" ? order.over ?? order.news : entry.how === "none" ? order.none : order.news;
}
