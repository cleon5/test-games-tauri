import {
  BAG, BRIBE, CHARM, COURIERS, DAY_BOOST, DEPUTY, DRYER_S, DUCT, EVENT_GAP_MIN, EVENTS, FAME, FIRST_EVENTS, FIRST_EVERY, FIRST_KINDS, FIRST_NEWS_S, GLUT, HISTORY, KICK_S, KICKS,
  LUCK, MARKETS, MAX_AWAY_H, MAX_BOOST, NOSE, POOL, POOL_LIFE, RAGMAN, REPEATED, REPEATED_MEMORY, RUN, SLOTS, SLOTS_PER_LEVEL, STOP_S, TICK_S, TIDY_LEVEL, UPGRADES, WORLD_COST,
  type EventId, type Route,
} from "./balance.ts";
import { CELEBRITIES, HEADLINES, type News } from "./news.ts";
import { Prices } from "./prices.ts";
import { between, hashText, pick, weighted, type Rng } from "./random.ts";
import { FESTIVE, HUES, LEGEND, UPGRADE_IDS, WORLDS, type UpgradeId, type WorldDef } from "./worlds.ts";

/** Lo que el juego toma del reloj de verdad. */
export interface Env {
  day: string;
  hour: string;
  /** Diciembre y Reyes: la Navidad cae más a menudo. */
  xmas: boolean;
}
export function envAt(now: Date): Env {
  const two = (n: number) => String(n).padStart(2, "0");
  const [month, date] = [now.getMonth() + 1, now.getDate()];
  const day = `${now.getFullYear()}-${two(month)}-${two(date)}`;
  return { day, hour: `${day} ${two(now.getHours())}`, xmas: month === 12 || (month === 1 && date <= 6) };
}

export interface Item {
  id: number;
  kind: number;
  /** De aquí salen los colores y el dibujo: dos con el mismo hacen juego. */
  seed: number;
  set: boolean;
  /** Segundos colgado. */
  hung: number;
}
export interface Courier {
  id: number;
  market: number;
  route: Route;
  items: Item[];
  /** Avance de 0 a 1, de ida o de vuelta. */
  at: number;
  state: "ida" | "parada" | "vuelta";
  /** Dónde le sale al paso la policía. */
  trap: number | null;
  left: number;
  /** Escapó: le pagan más por la hazaña. */
  hero: boolean;
}
export interface Celeb {
  who: number;
  kind: number;
  /** Lo que falta por darle. */
  wants: number;
}
export interface Happening {
  id: EventId;
  left: number;
  kind: number;
  celeb: Celeb | null;
}
export type Escape = "senuelo" | "corre" | "mordida";

export type Event =
  | { type: "drop"; item: Item; from: number }
  | { type: "ragman"; item: Item; pay: number; from: number }
  | { type: "joined"; item: Item; gone: number[] }
  | { type: "tick" }
  | { type: "peak"; market: number; kind: number }
  | { type: "news" }
  | { type: "happening"; id: EventId; on: boolean }
  | { type: "stop"; courier: number }
  | { type: "free"; courier: number; how: Escape | "par"; ok: boolean; cost: number; items: Item[] }
  | { type: "sold"; courier: number; market: number; pay: number; times: number; nose: number }
  | { type: "home"; courier: number };

/** Tipo y dibujo en un número. */
export const printKey = ({ kind, seed }: Pick<Item, "kind" | "seed">): number => kind * 1000 + seed;

type Levels = Record<UpgradeId, number>;
interface Print {
  seed: number;
  left: number;
}
const noLevels = (): Levels => Object.fromEntries(UPGRADE_IDS.map((id) => [id, 0])) as Levels;
const number = (value: unknown, fallback: number, min = 0, max = Infinity): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null ? (value as Raw) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** El negocio en uno de los mundos. */
export class Business {
  readonly def: WorldDef;
  money = 0;
  total = 0;
  levels = noLevels();
  /** Mercados que ya te compran. */
  contacts = 1;
  items: Item[] = [];
  /** Lo que lleva la próxima pelusa. */
  bag: number[] = [];
  couriers: Courier[] = [];
  route: Route = "calle";
  prices: Prices;
  /** Cuánto le falta a cada portal, cuánto dura su vuelta y las patadas que lleva. */
  portals: { left: number; long: number; kicks: number }[] = [];
  dryer = 0;
  dropped = 0;
  legends = 0;
  /** Lo que Madame Polilla ya tiene. */
  owned: number[] = [];
  private pool: Print[][];
  private nextId = 1;

  constructor(def: WorldDef, rng: Rng, data?: unknown) {
    this.def = def;
    this.prices = new Prices(def.kinds.length, def.nerves, rng);
    this.pool = POOL.map(() => []);
    POOL.forEach((n, kind) => {
      for (let i = 0; i < n; i++) this.pool[kind]!.push(this.print(kind, rng));
    });
    if (data !== undefined) this.load(record(data));
    this.addPortals(rng, true);
  }

  private load(data: Raw): void {
    this.money = number(data.money, 0);
    this.total = number(data.total, 0);
    const levels = record(data.levels);
    for (const id of UPGRADE_IDS) this.levels[id] = Math.floor(number(levels[id], 0, 0, UPGRADES[id].max));
    this.contacts = Math.floor(number(data.contacts, 1, 1, MARKETS.length));
    this.route = data.route === "ducto" ? "ducto" : "calle";
    this.dropped = Math.floor(number(data.dropped, 0));
    this.legends = Math.floor(number(data.legends, 0));
    this.owned = list(data.owned).filter((n) => typeof n === "number").slice(-REPEATED_MEMORY);
    for (const raw of list(data.items).slice(0, this.slots + 40)) {
      const it = record(raw);
      if (typeof it.seed !== "number" || typeof it.kind !== "number" || !this.def.kinds[it.kind]) continue;
      this.items.push({ id: this.nextId++, kind: it.kind, seed: it.seed, set: it.set === true, hung: number(it.hung, 0) });
    }
    list(data.pool).forEach((raw, kind) => {
      const prints = list(raw).map(record).filter((p) => typeof p.seed === "number");
      if (kind < POOL.length && prints.length === POOL[kind]) this.pool[kind] = prints.map((p) => ({ seed: p.seed as number, left: number(p.left, 1, 1) }));
    });
  }
  /** Lo que va de camino vuelve al tendedero: al cerrar no se pierde nada. */
  toSave(): unknown {
    const { money, total, levels, contacts, route, dropped, legends, owned, pool } = this;
    const items = [...this.items, ...this.couriers.flatMap((c) => c.items)].map(({ kind, seed, set, hung }) => ({ kind, seed, set, hung: Math.round(hung) }));
    return { money, total, levels, contacts, route, dropped, legends, owned, pool, items };
  }

  private print(kind: number, rng: Rng): Print {
    const size = this.def.set.size;
    const looks = this.def.looks[kind]!;
    let seed = Math.floor(rng() * looks);
    // Los que circulan a la vez no comparten color.
    const taken = this.pool?.[kind]?.map((p) => p.seed % HUES) ?? [];
    for (let i = 0; i < looks && taken.includes(seed % HUES); i++) seed = (seed + 1) % looks;
    return { seed, left: kind === LEGEND ? size : size * POOL_LIFE - Math.floor(rng() * size) };
  }

  get slots(): number {
    return SLOTS + this.levels.almacen * SLOTS_PER_LEVEL;
  }
  get bagSize(): number {
    return BAG + this.levels.pelusas;
  }
  get hands(): number {
    return COURIERS + this.levels.pelusas;
  }
  get idle(): number {
    return this.hands - this.couriers.length;
  }
  get full(): boolean {
    return this.items.length >= this.slots;
  }
  find(id: number): Item | undefined {
    return this.items.find((it) => it.id === id);
  }

  /** Los sueltos iguales a este, contándolo, si ya alcanzan para un juego. */
  matesOf(item: Item): Item[] {
    if (item.set) return [];
    const same = this.items.filter((it) => !it.set && it.kind === item.kind && it.seed === item.seed);
    return same.length >= this.def.set.size ? same.slice(0, this.def.set.size) : [];
  }
  join(id: number): Event | null {
    const item = this.find(id);
    const mates = item ? this.matesOf(item) : [];
    if (!mates.length) return null;
    const [first, ...rest] = mates as [Item, ...Item[]];
    first.set = true;
    first.hung = mates.reduce((sum, it) => sum + it.hung, 0) / mates.length;
    const gone = rest.map((it) => it.id);
    this.items = this.items.filter((it) => !gone.includes(it.id));
    this.bag = this.bag.filter((it) => !gone.includes(it) && it !== first.id);
    return { type: "joined", item: first, gone };
  }

  /** Pone o quita algo del bulto. `null` si ya no cabe. */
  pack(id: number): boolean | null {
    if (this.bag.includes(id)) {
      this.bag = this.bag.filter((it) => it !== id);
      return false;
    }
    if (!this.find(id) || this.bag.length >= this.bagSize) return null;
    this.bag.push(id);
    return true;
  }

  /** Suerte: el suavizante, y cada legendario que te guardas. */
  get luck(): number {
    return this.levels.suavizante + (this.items.some((it) => it.kind === LEGEND) ? CHARM : 0);
  }
  weights(festive: boolean): number[] {
    return this.def.kinds.map((k, i) => k.weight * (1 + LUCK * this.luck) ** i * (festive && i === FESTIVE ? EVENTS.navidad.drops : 1));
  }

  /** Cae algo de un portal; `twin`, si la secadora devuelve el gemelo de algo colgado. */
  private fall(rng: Rng, festive: boolean, twin: boolean): Item {
    const loose = twin ? this.items.filter((it) => !it.set && !this.matesOf(it).length) : [];
    let kind: number;
    let seed: number;
    if (loose.length) ({ kind, seed } = loose[weighted(rng, loose.map((it) => (it.kind === LEGEND ? 0.25 : 1)))]!);
    else {
      const first = FIRST_KINDS[this.dropped];
      kind = first ?? weighted(rng, this.weights(festive));
      const prints = this.pool[kind]!;
      const index = first === undefined ? Math.floor(rng() * prints.length) : 0;
      const print = prints[index]!;
      seed = print.seed;
      if (--print.left <= 0) prints[index] = this.print(kind, rng);
    }
    this.dropped++;
    if (kind === LEGEND) this.legends++;
    return { id: this.nextId++, kind, seed, set: false, hung: 0 };
  }

  /** Lo cuelga junto a su gemelo, o se lo lleva el ropavejero si no hay sitio. */
  hang(from: number, rng: Rng, festive: boolean, fame: number, twin = false): Event[] {
    const item = this.fall(rng, festive, twin);
    const { full } = this;
    // El legendario siempre encuentra sitio.
    if (full && item.kind !== LEGEND) {
      const mates = this.items.filter((it) => !it.set && it.kind === item.kind && it.seed === item.seed);
      // Con su gemelo ya colgado se junta y no ocupa más.
      if (mates.length + 1 < this.def.set.size) {
        const pay = this.def.kinds[item.kind]!.base * RAGMAN * fame;
        this.earn(pay);
        return [{ type: "ragman", item, pay, from }];
      }
    }
    const beside = this.items.reduce((last, it, i) => (!it.set && it.kind === item.kind && it.seed === item.seed ? i : last), -1);
    this.items.splice(beside >= 0 ? beside + 1 : this.items.length, 0, item);
    const out: Event[] = [{ type: "drop", item, from }];
    // Sin sitio, el que completa un juego se junta solo: así no ocupa más.
    const tidy = full || (this.levels.pelusas >= TIDY_LEVEL && item.kind <= 1);
    if (tidy && this.matesOf(item).length) out.push(this.join(item.id)!);
    return out;
  }

  earn(amount: number): void {
    this.money += amount;
    this.total += amount;
  }

  /** Segundos de la vuelta que empieza. Los primeros caen seguidos. */
  private lap(portal: number): number {
    return portal === 0 ? FIRST_EVERY[this.dropped] ?? this.def.every : this.def.every;
  }
  private addPortals(rng: Rng, loading = false): void {
    while (this.portals.length <= this.levels.portal) {
      const long = this.portals.length ? this.def.every : this.lap(0);
      this.portals.push({ left: loading && this.portals.length ? between(rng, 2, long) : Math.min(long, 3), long, kicks: 0 });
    }
  }
  turn(dt: number, rng: Rng, festive: boolean, fame: number): Event[] {
    const out: Event[] = [];
    this.portals.forEach((p, i) => {
      p.left -= dt;
      if (p.left > 0) return;
      out.push(...this.hang(i, rng, festive, fame));
      p.long = this.lap(i);
      p.left += p.long;
      p.kicks = 0;
    });
    const every = DRYER_S[this.levels.secadora]!;
    if (every && (this.dryer += dt) >= every) {
      this.dryer = 0;
      out.push(...this.hang(-1, rng, festive, fame, true));
    }
    return out;
  }
  /** Una patada adelanta la vuelta, pero no más de unas pocas veces. */
  kick(portal: number): boolean {
    const p = this.portals[portal];
    if (!p || p.kicks >= KICKS) return false;
    p.kicks++;
    p.left = Math.max(0.35, p.left - KICK_S);
    return true;
  }

  price(id: UpgradeId): number | null {
    const { base, growth, max } = UPGRADES[id];
    const level = this.levels[id];
    return level >= max ? null : Math.ceil(base * growth ** level * this.def.costs);
  }
  buy(id: UpgradeId, rng: Rng): boolean {
    const price = this.price(id);
    if (price === null || this.money < price) return false;
    this.money -= price;
    this.levels[id]++;
    this.addPortals(rng);
    if (id === "secadora" && this.levels.secadora === 1) this.dryer = DRYER_S[1] - 5;
    return true;
  }
  get contactPrice(): number | null {
    const next = MARKETS[this.contacts];
    return next ? next.price * this.def.costs : null;
  }
  meet(): boolean {
    const price = this.contactPrice;
    if (price === null || this.money < price) return false;
    this.money -= price;
    this.contacts++;
    return true;
  }

  /** Lo que da por segundo el encargado mientras miras otro mundo. */
  deputyRate(fame: number): number {
    const weights = this.weights(false);
    const sum = weights.reduce((a, b) => a + b, 0);
    const mean = weights.reduce((a, w, i) => a + (w / sum) * this.def.kinds[i]!.base, 0);
    return (this.portals.length / this.def.every) * mean * RAGMAN * DEPUTY * fame;
  }
}

/** La partida: los mundos abiertos, y lo que pasa a su alrededor. */
export class Game {
  worlds: Business[];
  current = 0;
  sound = true;
  savedAt: number | null = null;
  /** Ventas buenas seguidas. */
  nose = 0;
  news: News | null = null;
  /** La que viene, para el informante que la lee antes. */
  nextNews: News;
  happening: Happening | null = null;
  nextEvent: EventId;
  eventIn: number;
  sales = 0;
  best = 0;
  private newsIn = FIRST_NEWS_S;
  private newsHour = "";
  private firsts = 0;
  private minute = TICK_S;
  /** Cambios de precio desde que se abrió el juego. */
  minutes = 0;
  private nextCourier = 1;
  private readonly rng: Rng;

  constructor(rng: Rng, data?: unknown, env = envAt(new Date())) {
    this.rng = rng;
    this.env = env;
    const raw = record(data);
    const saved = list(raw.worlds);
    if (data !== undefined && !saved.length) throw new Error("La partida no tiene mundos");
    this.worlds = (saved.length ? saved.slice(0, WORLDS.length) : [undefined]).map((world, i) => new Business(WORLDS[i]!, rng, world));
    this.current = Math.floor(number(raw.current, 0, 0, this.worlds.length - 1));
    this.sound = raw.sound !== false;
    this.savedAt = typeof raw.savedAt === "number" ? raw.savedAt : null;
    this.nose = Math.floor(number(raw.nose, 0, 0, NOSE.max));
    this.sales = Math.floor(number(raw.sales, 0));
    this.best = number(raw.best, 0);
    this.firsts = Math.floor(number(raw.firsts, 0, 0, FIRST_EVENTS.length));
    if (data !== undefined) this.newsIn = 20;
    this.nextNews = this.drawNews();
    const first = FIRST_EVENTS[this.firsts];
    this.nextEvent = first?.id ?? "famoso";
    this.eventIn = data === undefined || !this.firsts ? first?.after ?? 0 : between(rng, 4 * 60, 9 * 60);
    for (let i = 0; i < HISTORY; i++) {
      this.here.prices.tick(rng);
      this.refresh();
    }
  }
  toSave(now: number): unknown {
    const { current, sound, nose, sales, best, firsts } = this;
    return { worlds: this.worlds.map((w) => w.toSave()), current, sound, nose, sales, best, firsts, savedAt: now };
  }

  get here(): Business {
    return this.worlds[this.current]!;
  }
  /** Cada mundo abierto sube los precios de todos. */
  get fame(): number {
    return 1 + FAME * (this.worlds.length - 1);
  }
  get noseBonus(): number {
    return 1 + NOSE.step * this.nose;
  }

  // --- Precios ---
  /** El tipo de moda hoy: sale de la fecha, así que es el mismo todo el día. */
  dayKind(env: Env, world = this.here): number {
    return hashText(`${env.day}${world.def.id}`) % LEGEND;
  }
  env: Env;

  /** Cuántas veces lo normal se paga un tipo en un mercado ahora, con todo lo que lo mueve. */
  boost(market: number, kind: number, soon = false): number {
    const { here, news, happening } = this;
    let times = soon ? here.prices.soon(market, kind) : here.prices.quote(market, kind);
    if (this.dayKind(this.env) === kind) times *= DAY_BOOST;
    if (news) {
      const { on, boost } = HEADLINES[news.headline]!;
      if (on === "todo" || (on === "tipo" && news.kind === kind) || (on === "mercado" && news.market === market)) times *= boost;
    }
    if (happening?.id === "moda" && happening.kind === kind) times *= EVENTS.moda.boost;
    if (happening?.id === "navidad" && kind === FESTIVE) times *= EVENTS.navidad.boost;
    if (happening?.id === "redada") times *= EVENTS.redada.boost;
    return Math.min(MAX_BOOST, times);
  }

  /** Lo que vale por colgar: solo las ligas se estiran. */
  stretch(item: Item): number {
    if (this.here.def.rule.id !== "estiron") return 1;
    const minutes = item.hung / 60;
    if (minutes < 12) return 1 + (1.6 * minutes) / 12;
    return minutes < 15 ? 2.6 : Math.max(1, 2.6 - (1.6 * (minutes - 15)) / 15);
  }
  /** Lo que vale en un mercado en un día normal. */
  normal(item: Item, market: number): number {
    const { def } = this.here;
    const { pays, sets, loose } = MARKETS[market]!;
    return def.kinds[item.kind]!.base * pays * (item.set ? def.set.pay * sets : loose[item.kind]!) * this.fame;
  }
  /** Lo que daría ahora mismo. */
  worth(item: Item, market: number): number {
    const repeated = market === 1 && !item.set && this.here.owned.includes(printKey(item)) ? REPEATED : 1;
    return this.normal(item, market) * repeated * this.stretch(item) * this.boost(market, item.kind) * this.noseBonus;
  }
  /** Lo que pagaría un mercado por un bulto. */
  offer(items: readonly Item[], market: number): number {
    const mayoreo = this.here.def.rule.id === "mayoreo";
    const seen = new Set<number>();
    return items.reduce((sum, it) => {
      const same = mayoreo ? items.filter((other) => other.kind === it.kind).length - 1 : 0;
      const again = market === 1 && !it.set && seen.has(printKey(it)) ? REPEATED : 1;
      seen.add(printKey(it));
      return sum + this.worth(it, market) * again * (1 + 0.12 * same);
    }, 0);
  }
  get packed(): Item[] {
    return this.here.bag.map((id) => this.here.find(id)!).filter(Boolean);
  }

  // --- Envíos ---
  risk(market: number, route = this.here.route): number {
    let risk = MARKETS[market]!.risk * (route === "ducto" ? DUCT.risk : 1);
    if (this.happening?.id === "redada") risk *= EVENTS.redada.risk;
    const headline = this.news && HEADLINES[this.news.headline]!;
    if (headline?.on === "policia") risk *= headline.boost;
    return Math.min(0.85, risk);
  }
  long(market: number, route = this.here.route): number {
    return MARKETS[market]!.long * (route === "ducto" ? DUCT.slow : 1);
  }
  send(market: number): Courier | null {
    const { here, rng } = this;
    const items = this.packed;
    if (!items.length || here.idle <= 0 || market >= here.contacts) return null;
    here.items = here.items.filter((it) => !here.bag.includes(it.id));
    here.bag = [];
    const trap = rng() < this.risk(market) ? between(rng, 0.3, 0.75) : null;
    const courier: Courier = { id: this.nextCourier++, market, route: here.route, items, at: 0, state: "ida", trap, left: 0, hero: false };
    here.couriers.push(courier);
    return courier;
  }

  /** Los juegos completos son legales: la Policía de los Pares solo persigue sueltos. En redada, a todos. */
  isLegal(courier: Courier): boolean {
    return courier.items.every((it) => it.set) && this.happening?.id !== "redada";
  }
  /** La pelusa a la que la policía tiene parada y espera tu respuesta. */
  get stopped(): Courier[] {
    return this.here.couriers.filter((c) => c.state === "parada" && !this.isLegal(c));
  }

  /** El suelto que menos vale: el que se tira para distraer a la policía. */
  get bait(): Item | null {
    const loose = this.here.items.filter((it) => !it.set && it.kind !== LEGEND && !this.here.bag.includes(it.id));
    return loose.sort((a, b) => this.normal(a, 0) - this.normal(b, 0))[0] ?? null;
  }
  bribe(courier: Courier): number {
    return Math.ceil(this.offer(courier.items, courier.market) * BRIBE);
  }
  /** Resuelve la inspección. `null` si no se puede. */
  escape(id: number, how: Escape): Event | null {
    const { here } = this;
    const courier = here.couriers.find((c) => c.id === id && c.state === "parada");
    if (!courier) return null;
    const { bait } = this;
    if (how === "senuelo") {
      if (!bait) return null;
      here.items = here.items.filter((it) => it !== bait);
      return this.release(courier, how, true, 0, [bait]);
    }
    if (how === "corre") {
      const ok = this.rng() < RUN.chance;
      courier.hero = ok;
      const lost = ok ? [] : courier.items;
      if (!ok) courier.items = [];
      return this.release(courier, how, ok, 0, lost);
    }
    // Se la cobran de lo que saque: nadie se queda sin poder pagar.
    const cost = this.bribe(courier);
    this.fines.set(courier.id, cost);
    return this.release(courier, how, true, cost, []);
  }
  private fines = new Map<number, number>();
  private release(courier: Courier, how: Escape | "par", ok: boolean, cost: number, items: Item[]): Event {
    courier.state = courier.items.length ? "ida" : "vuelta";
    courier.trap = null;
    return { type: "free", courier: courier.id, how, ok, cost, items };
  }

  private travel(courier: Courier, dt: number, quick: boolean): Event[] {
    const { here } = this;
    const long = this.long(courier.market, courier.route);
    if (courier.state === "vuelta") {
      // Sin carga corre el doble, y nunca vuelve por el ducto.
      courier.at -= (dt * 2) / MARKETS[courier.market]!.long;
      if (courier.at > 0) return [];
      here.couriers = here.couriers.filter((c) => c !== courier);
      return [{ type: "home", courier: courier.id }];
    }
    if (courier.state === "parada") {
      courier.left -= dt;
      if (courier.left > 0 && !quick) return [];
      return [this.isLegal(courier) ? this.release(courier, "par", true, 0, []) : this.escape(courier.id, "mordida")!];
    }
    courier.at += dt / long;
    if (courier.trap !== null && courier.at >= courier.trap) {
      courier.at = courier.trap;
      courier.state = "parada";
      courier.left = this.isLegal(courier) ? 3 : STOP_S;
      return [{ type: "stop", courier: courier.id }];
    }
    return courier.at >= 1 ? [this.sell(courier)] : [];
  }
  private sell(courier: Courier): Event {
    const { here } = this;
    const { items, market } = courier;
    const fine = this.fines.get(courier.id) ?? 0;
    this.fines.delete(courier.id);
    const pay = Math.max(1, Math.round(this.offer(items, market) * (courier.hero ? RUN.pay : 1) - fine));
    const times = items.reduce((sum, it) => sum + this.normal(it, market) * this.boost(market, it.kind), 0) / items.reduce((sum, it) => sum + this.normal(it, market), 0);
    here.earn(pay);
    this.sales++;
    this.best = Math.max(this.best, pay);
    if (times >= NOSE.good) this.nose = Math.min(NOSE.max, this.nose + 1);
    else if (times < NOSE.bad) this.nose = 0;
    for (const it of items) {
      here.prices.sold(market, it.kind, it.set ? GLUT.set : GLUT.loose);
      if (market === 1 && !it.set) here.owned.push(printKey(it));
    }
    here.owned = here.owned.slice(-REPEATED_MEMORY);
    courier.items = [];
    courier.state = "vuelta";
    courier.at = 1;
    return { type: "sold", courier: courier.id, market, pay, times, nose: this.nose };
  }

  // --- Lo que pasa alrededor ---
  private drawNews(): News {
    const { rng } = this;
    const headline = Math.floor(rng() * HEADLINES.length);
    return { headline, kind: Math.floor(rng() * LEGEND), market: Math.floor(rng() * this.here.contacts) };
  }
  private refresh(): void {
    this.here.prices.record((m, k) => this.boost(m, k));
  }
  private startEvent(): Event {
    const { rng, here } = this;
    const id = this.nextEvent;
    let kind = weighted(rng, [3, 4, 4, 2, 1.5]);
    let celeb: Celeb | null = null;
    if (id === "famoso") {
      const who = Math.floor(rng() * CELEBRITIES.length);
      const { sets, count } = CELEBRITIES[who]!;
      // Casi siempre pide algo que ya tienes colgado; si no, algo que cae a menudo.
      const have = here.items.filter((it) => (sets ? it.set || here.matesOf(it).length : !it.set) && it.kind <= FESTIVE);
      kind = have.length && rng() < 0.6 ? pick(rng, have).kind : weighted(rng, [3, 3, 1.5]);
      celeb = { who, kind, wants: count };
    }
    if (id === "navidad") kind = FESTIVE;
    this.happening = { id, left: EVENTS[id].lasts, kind, celeb };
    return { type: "happening", id, on: true };
  }
  private endEvent(): Event {
    const { id } = this.happening!;
    this.happening = null;
    this.firsts = Math.min(FIRST_EVENTS.length, this.firsts + 1);
    const first = FIRST_EVENTS[this.firsts];
    const { rng, env } = this;
    this.nextEvent = first?.id ?? pick(rng, (["famoso", "moda", "redada", "navidad", "famoso", ...(env.xmas ? (["navidad", "navidad"] as const) : [])] as EventId[]).filter((next) => next === "famoso" || next !== id));
    this.eventIn = first ? Math.max(120, first.after - EVENTS[id].lasts) : between(rng, EVENT_GAP_MIN[0], EVENT_GAP_MIN[1]) * 60;
    return { type: "happening", id, on: false };
  }

  /** ¿Sirve para el famoso que espera? */
  fits(item: Item): boolean {
    const celeb = this.happening?.celeb;
    return !!celeb && celeb.kind === item.kind && CELEBRITIES[celeb.who]!.sets === item.set;
  }
  celebPay(): number {
    const { here } = this;
    const { kind, who } = this.happening!.celeb!;
    const { base } = here.def.kinds[kind]!;
    return Math.round(base * (CELEBRITIES[who]!.sets ? here.def.set.pay : 1) * EVENTS.famoso.boost * this.fame);
  }
  /** Le da al famoso lo que pide, si lo hay. Paga en mano. */
  gift(): { item: Item; pay: number; done: boolean } | null {
    const { here, happening } = this;
    const item = here.items.find((it) => this.fits(it));
    if (!item || !happening?.celeb) return null;
    const pay = this.celebPay();
    here.items = here.items.filter((it) => it !== item);
    here.bag = here.bag.filter((id) => id !== item.id);
    here.earn(pay);
    this.best = Math.max(this.best, pay);
    const done = --happening.celeb.wants <= 0;
    if (done) happening.left = Math.min(happening.left, 2.5);
    return { item, pay, done };
  }

  /** `idle`, si nadie puede contestar a la policía. */
  step(dt: number, env: Env, idle = false): Event[] {
    const { here, rng } = this;
    this.env = env;
    const out: Event[] = [];
    for (const it of here.items) it.hung += dt;
    out.push(...here.turn(dt, rng, this.happening?.id === "navidad", this.fame));
    for (const courier of [...here.couriers]) out.push(...this.travel(courier, dt, idle));
    this.worlds.forEach((world, i) => {
      if (i !== this.current) world.earn(world.deputyRate(this.fame) * dt);
    });

    if (this.happening) {
      this.happening.left -= dt;
      if (this.happening.left <= 0) out.push(this.endEvent());
    } else if ((this.eventIn -= dt) <= 0) out.push(this.startEvent());

    // La primera llega pronto; luego, con cada hora del reloj.
    if (this.newsIn > 0) {
      this.newsIn -= dt;
      if (this.newsIn <= 0) this.newsHour = "";
    }
    if (this.newsIn <= 0 && this.newsHour !== env.hour) {
      this.newsHour = env.hour;
      this.news = this.nextNews;
      this.nextNews = this.drawNews();
      out.push({ type: "news" });
    }
    if ((this.minute -= dt) <= 0) {
      this.minute += TICK_S;
      here.prices.tick(rng);
      if (++this.minutes % 5 === 0) {
        // El pico cae casi siempre en algo que tienes: así hay qué decidir.
        const own = here.items.filter((it) => it.kind !== LEGEND);
        const kind = own.length && rng() < 0.7 ? pick(rng, own).kind : weighted(rng, [3, 3, 2, 1, 1]);
        here.prices.peak = { market: Math.floor(rng() * here.contacts), kind, tick: 0 };
        out.push({ type: "peak", market: here.prices.peak.market, kind });
      }
      this.refresh();
      out.push({ type: "tick" });
    }
    return out;
  }
  /** Segundos para que cambien los precios. */
  get toTick(): number {
    return this.minute;
  }

  /** Lo que pasó sin ti: el tendedero se llena, y el resto se lo lleva el ropavejero. */
  away(seconds: number): { hung: number; pay: number } {
    const { here, rng } = this;
    const time = Math.min(seconds, MAX_AWAY_H * 3600);
    const before = this.worlds.reduce((sum, w) => sum + w.total, 0);
    let hung = 0;
    // Lo que iba de camino llega; nadie lo para mientras no miras.
    for (const courier of [...here.couriers]) {
      if (courier.items.length) this.sell(courier);
    }
    here.couriers = [];
    this.fines.clear();
    const falls = Math.floor((time * here.portals.length) / here.def.every);
    for (let i = 0; i < falls; i++) {
      for (const event of here.hang(0, rng, false, this.fame)) if (event.type === "drop") hung++;
    }
    for (const it of here.items) it.hung += time;
    this.worlds.forEach((world, i) => {
      if (i !== this.current) world.earn(world.deputyRate(this.fame) * time);
    });
    for (let i = 0; i < Math.min(30, time / TICK_S); i++) here.prices.tick(rng);
    if (this.happening) this.happening.left -= time;
    this.refresh();
    return { hung, pay: this.worlds.reduce((sum, w) => sum + w.total, 0) - before };
  }

  // --- Mundos ---
  get nextWorld(): WorldDef | null {
    return WORLDS[this.worlds.length] ?? null;
  }
  /** Se paga con la moneda del último que abriste. */
  get worldPrice(): number {
    return WORLD_COST * this.worlds.at(-1)!.def.costs;
  }
  get canOpen(): boolean {
    return this.nextWorld !== null && this.worlds.at(-1)!.money >= this.worldPrice;
  }
  open(): boolean {
    if (!this.canOpen) return false;
    this.worlds.at(-1)!.money -= this.worldPrice;
    this.worlds.push(new Business(this.nextWorld!, this.rng));
    this.go(this.worlds.length - 1);
    return true;
  }
  go(index: number): void {
    if (!this.worlds[index]) return;
    const { here } = this;
    // Los envíos a medias vuelven al tendedero del mundo que dejas.
    here.items.push(...here.couriers.flatMap((c) => c.items));
    here.couriers = [];
    here.bag = [];
    this.fines.clear();
    this.current = index;
    this.happening = null;
    this.eventIn = Math.max(this.eventIn, 90);
    this.nextNews = this.drawNews();
    if (this.news) this.news = { ...this.news, market: Math.min(this.news.market, this.here.contacts - 1) };
    for (let i = 0; i < HISTORY; i++) {
      this.here.prices.tick(this.rng);
      this.refresh();
    }
  }
}

