import * as B from "./balance.ts";
import type { LegacyId, Price, TripKind, UpgradeId } from "./balance.ts";
import { CROSSINGS, type Crossing, type Effect, type Outcome } from "./crossings.ts";
import { Fog } from "./fog.ts";
import { CELL, CELLS, cellAt, centerOf, deltaX, distance, eachCell, H, wrap, type Point } from "./grid.ts";
import { SHIPS } from "./names.ts";
import { PLEAS } from "./orders.ts";
import { cutAt, findPath, lengthOf, nearestSea, pointAlong } from "./path.ts";
import { pick, shuffled, weighted, type Random } from "./random.ts";
import { rumorText, type RumorKind } from "./rumors.ts";
import { RELICS } from "./wonders.ts";
import { GOODS, KINDS, World, type Good, type Island, type KindId, type Placed } from "./world.ts";

export type Goods = Record<Good, number>;

export interface Rumor extends Point {
  id: number;
  kind: RumorKind;
  /** Maravilla, guarida o isla de la que habla. */
  ref: string;
  text: string;
}

export interface TripCrossing {
  id: string;
  /** Parte del viaje en la que aparece. */
  at: number;
  /** `null` mientras espera respuesta. */
  choice: 0 | 1 | null;
}

export interface Trip {
  kind: TripKind;
  port: number;
  aim: Point;
  rumor: number | null;
  /** Ida y vuelta. */
  path: Point[];
  length: number;
  /** Dónde del camino queda el destino. */
  goalAt: number;
  progress: number;
  /** Parte del viaje que avanza por segundo. */
  rate: number;
  crossings: TripCrossing[];
  /** Parte del viaje en la que llega la tormenta; `null` si no hay o ya pasó. */
  storm: number | null;
  prizes: number;
  goods: Goods;
  charts: (Point & { r: number })[];
  rumors: number;
  notes: string[];
  /** Se está tentando a la suerte: pasos que salieron bien y lo que hay en el bote, en premios. */
  dare?: { step: number; pot: number } | null;
}

/** Lo que una isla pide y con qué lo paga. */
export interface Order {
  id: number;
  island: number;
  text: string;
  wants: Partial<Goods>;
  pay: "oro" | "mapa" | "carta";
}

export interface Ship {
  name: string;
  trip: Trip | null;
}

export interface Route {
  a: number;
  b: number;
  path: Point[];
  length: number;
}

export interface TreasureMap extends Point {
  id: number;
  /** Centro del trozo dibujado: la X no queda en medio. */
  cx: number;
  cy: number;
}

export interface PastEra {
  era: number;
  seed: number;
  kind: KindId;
  name: string;
  fog: string;
  share: number;
  islands: number;
  wonders: string[];
  legends: number;
}

export interface Plan {
  port: number;
  aim: Point;
  /** Solo la ida. */
  path: Point[];
  seconds: number;
  /** Quedaba demasiado lejos y se ha acortado. */
  short: boolean;
  rumor: Rumor | null;
}

export interface Report {
  ship: string;
  kind: TripKind;
  notes: string[];
  /** Casillas nuevas, en el orden en que se vieron. */
  fresh: number[];
  gold: number;
  goods: Goods;
  islands: Island[];
  wonders: string[];
  creatures: string[];
  relics: string[];
  rumors: Rumor[];
}

export type GameEvent =
  | { type: "crossing" | "back" | "storm"; ship: number }
  | { type: "bottle" | "ghost" }
  | { type: "light"; cells: number[]; islands: Island[] };

/** Casillas de un hueco de niebla que ya no merece un viaje. */
const POCKET = 26;
const noGoods = (): Goods => ({ madera: 0, piedra: 0, especias: 0 });
const levels = <K extends string>(ids: readonly K[]): Record<K, number> => Object.fromEntries(ids.map((id) => [id, 0])) as Record<K, number>;
const crossingOf = (id: string): Crossing => CROSSINGS.find((c) => c.id === id) ?? CROSSINGS[0]!;

interface State {
  seed: number;
  kind: KindId;
  era: number;
  gold: number;
  goods: Goods;
  found: number[];
  ports: number[];
  lights: { island: number; age: number }[];
  routes: Route[];
  levels: Record<UpgradeId, number>;
  ships: Ship[];
  rumors: Rumor[];
  maps: TreasureMap[];
  orders: Order[];
  /** Miradas del catalejo; la parte decimal es la que se está ganando. */
  looks: number;
  placed: { wonders: Placed[]; lairs: Placed[] };
  /** Maravillas y guaridas ya encontradas en este mundo. */
  done: string[];
  /** Viajes de esta era. */
  trips: number;
  /** Colección, de todas las eras. */
  wonders: { id: string; era: number }[];
  creatures: Record<string, number>;
  relics: string[];
  atlas: PastEra[];
  legends: number;
  legendsEver: number;
  legacies: Record<LegacyId, number>;
  stats: { trips: number; islands: number; ghosts: number; storms: number; looks: number; dares: number; orders: number };
  /** `wonder`: lo que falta para que alguien hable de otra maravilla. */
  timers: { bottle: number; ghost: number; wonder: number; order: number };
  nextId: number;
}

/** ¿Se ve bastante de una isla para darle nombre? */
function recognized({ cells }: Island, seen: (cell: number) => boolean): boolean {
  const need = Math.min(40, cells.length * 0.4);
  let count = 0;
  return cells.some((cell) => seen(cell) && ++count >= need);
}

export class Game {
  s: State;
  world: World;
  fog: Fog;
  savedAt: number | null = null;
  private random: Random;

  constructor(data?: unknown, random: Random = Math.random) {
    this.random = random;
    if (data === undefined) {
      this.s = this.freshState();
      this.world = new World(this.s.seed, this.s.kind);
      this.fog = new Fog();
      this.settleHome();
      return;
    }
    const saved = data as { state?: State; fog?: unknown; savedAt?: unknown };
    const s = saved.state;
    if (!s || typeof saved.fog !== "string" || !Number.isFinite(s.seed) || !Number.isFinite(s.gold) || !Array.isArray(s.ships) || !Array.isArray(s.ports)) {
      throw new Error("La partida no tiene los datos del mapa");
    }
    const blank = this.freshState();
    this.s = {
      ...blank, ...s,
      goods: { ...blank.goods, ...s.goods }, levels: { ...blank.levels, ...s.levels },
      legacies: { ...blank.legacies, ...s.legacies }, stats: { ...blank.stats, ...s.stats }, timers: { ...blank.timers, ...s.timers },
    };
    this.world = new World(this.s.seed, this.s.kind);
    this.fog = Fog.fromText(saved.fog);
    if (!this.s.ports.every((id) => this.world.islands[id])) throw new Error("La partida señala islas que no existen");
    this.savedAt = typeof saved.savedAt === "number" ? saved.savedAt : null;
  }

  toSave(now: number): unknown {
    return { state: this.s, fog: this.fog.toText(), savedAt: now };
  }

  private freshState(): State {
    return {
      seed: Math.floor(this.random() * 2 ** 31), kind: KINDS[0].id, era: 1,
      gold: 30, goods: noGoods(), found: [], ports: [], lights: [], routes: [], levels: levels(B.UPGRADE_IDS),
      ships: [], rumors: [], maps: [], orders: [], looks: B.LENS.max, placed: { wonders: [], lairs: [] }, done: [], trips: 0,
      wonders: [], creatures: {}, relics: [], atlas: [], legends: 0, legendsEver: 0, legacies: levels(B.LEGACY_IDS),
      stats: { trips: 0, islands: 0, ghosts: 0, storms: 0, looks: 0, dares: 0, orders: 0 },
      timers: { bottle: B.BOTTLE_S.first, ghost: B.GHOST_S.first, wonder: 0, order: B.ORDERS.first }, nextId: 1,
    };
  }

  /** Casa, primer círculo de mapa, barcos y lo que se hereda. */
  private settleHome(): void {
    const { s, world } = this;
    const { home } = world;
    s.placed = world.place(s.wonders.map((w) => w.id));
    s.ports = [home.id];
    this.fog.clear(home.port.x, home.port.y, 74);
    for (const cell of home.cells) this.fog.clear(centerOf(cell).x, centerOf(cell).y, 10);
    this.survey();
    const chest = s.legacies.herencia;
    s.gold = 30 + 120 * chest;
    for (const good of GOODS) s.goods[good] = 12 * chest;
    this.outfit();
  }

  /** Bota los barcos que falten. */
  private outfit(): void {
    const { ships, levels, legacies } = this.s;
    const want = 1 + levels.barco + legacies.astillero;
    while (ships.length < want) ships.push({ name: SHIPS[ships.length % SHIPS.length]!, trip: null });
  }

  // --- Cuentas ---
  get speed(): number {
    return B.SPEED * (1 + 0.07 * this.s.levels.velas) * (1 + 0.12 * this.s.legacies.vientos);
  }
  get sight(): number {
    return B.SIGHT.base + B.SIGHT.step * (this.s.levels.cartografos + this.s.legacies.ojo);
  }
  get hold(): number {
    return 1 + 0.2 * this.s.levels.bodega;
  }
  private get glory(): number {
    return 1 + B.GOLD_PER_LEGEND * this.s.legendsEver;
  }
  /** Lo más lejos que se llega y se vuelve en una hora. */
  get range(): number {
    return (this.speed * B.TRIP_S.max) / 2;
  }
  get routeSlots(): number {
    return 1 + this.s.levels.mercantes;
  }
  routeIncome({ a, b, length }: Pick<Route, "a" | "b" | "length">): number {
    const { islands } = this.world;
    const mixed = islands[a]!.good === islands[b]!.good ? 1 : B.ROUTE.mixed;
    return (B.ROUTE.base + length * B.ROUTE.perUnit) * mixed * (1 + 0.25 * this.s.legacies.fama) * this.glory;
  }
  /** Oro por minuto. */
  get income(): number {
    return this.s.routes.reduce((sum, route) => sum + this.routeIncome(route), 0);
  }
  /** Lo que vale un premio: crece con lo que ya ganas. */
  get prize(): number {
    return (16 + 3 * this.income) * this.glory;
  }

  can(price: Price): boolean {
    return Object.entries(price).every(([key, value]) => (key === "oro" ? this.s.gold : this.s.goods[key as Good]) + 1e-9 >= value);
  }
  private pay(price: Price): boolean {
    if (!this.can(price)) return false;
    for (const [key, value] of Object.entries(price)) {
      if (key === "oro") this.s.gold -= value;
      else this.s.goods[key as Good] -= value;
    }
    return true;
  }
  private earn(gold: number, goods: Goods = noGoods()): void {
    this.s.gold += gold;
    for (const good of GOODS) this.s.goods[good] += goods[good];
  }

  // --- Comprar y construir ---
  priceOf(id: UpgradeId): Price | null {
    const level = this.s.levels[id];
    return level >= B.UPGRADES[id].max ? null : B.upgradePrice(id, level);
  }
  buy(id: UpgradeId): boolean {
    const price = this.priceOf(id);
    if (!price || !this.pay(price)) return false;
    this.s.levels[id]++;
    this.outfit();
    return true;
  }
  get portPrice(): Price {
    return B.priceAt(B.PORT.price, B.PORT.growth, this.s.ports.length - 1);
  }
  get lightPrice(): Price {
    return B.priceAt(B.LIGHT.price, B.LIGHT.growth, this.s.lights.length);
  }
  isFound(island: number): boolean {
    return this.s.found.includes(island);
  }
  foundPort(island: number): boolean {
    if (!this.isFound(island) || this.s.ports.includes(island) || !this.pay(this.portPrice)) return false;
    this.s.ports.push(island);
    return true;
  }
  raiseLight(island: number): boolean {
    if (!this.isFound(island) || this.s.lights.some((l) => l.island === island) || !this.pay(this.lightPrice)) return false;
    this.s.lights.push({ island, age: 0 });
    return true;
  }

  /** La ruta que saldría entre dos puertos, o por qué no puede ser. */
  routeBetween(a: number, b: number): Route | string {
    const { ports, routes } = this.s;
    if (a === b || !ports.includes(a) || !ports.includes(b)) return "Una ruta une dos puertos tuyos.";
    if (routes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))) return "Esos dos puertos ya comercian.";
    const path = findPath(this.world, this.world.islands[a]!.port, this.world.islands[b]!.port);
    return { a, b, path, length: lengthOf(path) };
  }
  connect(a: number, b: number): Route | string {
    if (this.s.routes.length >= this.routeSlots) return "No te quedan mercantes libres.";
    const route = this.routeBetween(a, b);
    if (typeof route !== "string") this.s.routes.push(route);
    return route;
  }
  cut(route: Route): void {
    this.s.routes = this.s.routes.filter((r) => r !== route);
  }

  // --- Expediciones ---
  get idleShip(): number {
    return this.s.ships.findIndex((ship) => !ship.trip);
  }

  /** Cuánto duran los viajes que enseñan el juego, o `null` si ya pasaron. */
  private get quick(): number | null {
    return B.QUICK_S[this.s.trips + (this.s.era > 1 ? 2 : 0)] ?? null;
  }

  /** Desde qué puerto, por dónde y cuánto tarda. */
  plan(aim: Point, rumor: Rumor | null = null): Plan {
    const { islands } = this.world;
    const goal = nearestSea(this.world, { x: wrap(aim.x), y: Math.max(8, Math.min(H - 8, aim.y)) });
    const near = [...this.s.ports].sort((a, b) => distance(islands[a]!.port, goal) - distance(islands[b]!.port, goal)).slice(0, 4);
    let best: { port: number; path: Point[]; length: number } | null = null;
    for (const port of near) {
      if (best && distance(islands[port]!.port, goal) > best.length) break;
      const path = findPath(this.world, islands[port]!.port, goal);
      const length = lengthOf(path);
      if (!best || length < best.length) best = { port, path, length };
    }
    const { port, length } = best!;
    let { path } = best!;
    const short = length > this.range + 1;
    if (short) path = cutAt(path, this.range);
    const seconds = this.quick ?? Math.max(B.TRIP_S.min, Math.min(B.TRIP_S.max, (2 * Math.min(length, this.range)) / this.speed));
    return { port, path, seconds, short, rumor: short ? null : rumor, aim: short ? { ...path.at(-1)! } : { x: aim.x, y: aim.y } };
  }

  /** Zarpa el primer barco libre. Devuelve cuál, o −1 si no hay. */
  launch(plan: Plan, kind: TripKind): number {
    const index = this.idleShip;
    if (index < 0) return -1;
    const { path, seconds } = plan;
    const oneWay = lengthOf(path);
    const minutes = seconds / 60;
    // El primer viaje siempre trae una decisión: así se ve pronto a qué se juega.
    const count = this.s.trips === 0 ? 1 : minutes < 5 ? 0 : minutes < 25 ? 1 : minutes < 45 ? 2 : 3;
    const crossings = shuffled(CROSSINGS, this.random).slice(0, count)
      .map(({ id }, i): TripCrossing => ({ id, at: 0.22 + ((i + this.random() * 0.6) * 0.6) / count, choice: null }));
    const calm = plan.rumor || this.s.trips < 4 || this.s.maps.some((m) => distance(m, plan.aim) < 60);
    this.s.ships[index]!.trip = {
      kind, port: plan.port, aim: plan.aim, rumor: plan.rumor?.id ?? null,
      path: [...path, ...path.slice(0, -1).reverse()], length: oneWay * 2, goalAt: 0.5, progress: 0, rate: 1 / seconds, crossings,
      storm: !calm && this.random() < B.STORM_CHANCE ? 0.2 + this.random() * 0.2 : null,
      prizes: 0, goods: noGoods(), charts: [], rumors: 0, notes: [],
    };
    this.s.trips++;
    this.s.stats.trips++;
    return index;
  }

  isBack(ship: Ship): boolean {
    return ship.trip !== null && ship.trip.progress >= 1;
  }
  secondsLeft({ trip }: Ship): number {
    return trip ? Math.max(0, (1 - trip.progress) / trip.rate) : 0;
  }
  positionOf(ship: Ship): Point & { heading: number } {
    const { trip } = ship;
    if (!trip || trip.progress >= 1) return { ...this.world.islands[trip?.port ?? this.s.ports[0]!]!.port, heading: 0 };
    return pointAlong(trip.path, trip.progress * trip.length);
  }
  /** La decisión que espera respuesta en ese barco. */
  asking({ trip }: Ship): (TripCrossing & { crossing: Crossing }) | null {
    if (!trip || trip.progress >= 1) return null;
    const open = trip.crossings.find((c) => c.choice === null && trip.progress >= c.at);
    return open ? { ...open, crossing: crossingOf(open.id) } : null;
  }

  /** Decide en un cruce. Devuelve lo que pasó. */
  decide(index: number, choice: 0 | 1): string | null {
    const ship = this.s.ships[index];
    const asked = ship && this.asking(ship);
    if (!asked) return null;
    this.stopDaring(index);
    const { say, time = 0 } = this.resolve(ship, asked.id, choice);
    // Si lo arriesgado salió bien, se puede seguir tentando a la suerte.
    if (choice === 0 && time <= 0) ship.trip!.dare = { step: 0, pot: 0 };
    return say;
  }

  /** Lo que se juega ahora mismo en ese barco: el oro del bote y el paso siguiente. */
  daring({ trip }: Ship): { gold: number; odds: number; next: number } | null {
    const next = trip?.dare && trip.progress < 1 ? B.DARE[trip.dare.step] : undefined;
    return next ? { gold: Math.round(trip!.dare!.pot * this.prize), odds: next.odds, next: Math.round(next.pot * this.prize) } : null;
  }
  /** Un paso más. Si sale mal se pierde el bote, nunca lo que ya se había ganado. */
  dare(index: number): "win" | "last" | "lose" | null {
    const ship = this.s.ships[index]!, trip = ship.trip;
    if (!this.daring(ship)) return null;
    const { odds, pot } = B.DARE[trip!.dare!.step]!;
    this.s.stats.dares++;
    if (this.random() >= odds) {
      trip!.dare = null;
      return "lose";
    }
    trip!.dare = { step: trip!.dare!.step + 1, pot };
    if (trip!.dare.step < B.DARE.length) return "win";
    this.stopDaring(index);
    return "last";
  }
  /** Se vuelve a bordo con lo que haya en el bote. */
  stopDaring(index: number): void {
    const trip = this.s.ships[index]?.trip;
    if (!trip?.dare) return;
    trip.prizes += trip.dare.pot;
    trip.dare = null;
  }

  private resolve(ship: Ship, id: string, choice: 0 | 1): Outcome {
    const trip = ship.trip!;
    trip.crossings.find((c) => c.id === id)!.choice = choice;
    const outcome = weighted(crossingOf(id).options[choice].outcomes, this.random);
    this.apply(ship, outcome);
    trip.notes.push(outcome.say);
    return outcome;
  }

  private apply(ship: Ship, { oro = 0, goods = {}, chart, rumor, time }: Effect): void {
    const trip = ship.trip!;
    trip.prizes += oro;
    for (const good of GOODS) trip.goods[good] += goods[good] ?? 0;
    if (rumor) trip.rumors++;
    if (time && trip.progress < 1) trip.rate /= 1 + time;
    if (chart) trip.charts.push({ ...this.mistyNear(this.positionOf(ship), chart), r: chart });
  }

  /** Cerca de `at`, el sitio con más niebla. */
  private mistyNear(at: Point, radius: number): Point {
    let best = at, most = -1;
    for (let i = 0; i < 14; i++) {
      const angle = this.random() * Math.PI * 2, far = radius * (0.5 + this.random());
      const spot = { x: at.x + Math.cos(angle) * far, y: Math.max(20, Math.min(H - 20, at.y + Math.sin(angle) * far)) };
      let fog = 0;
      eachCell(spot.x, spot.y, radius, (cell) => (fog += this.fog.seen[cell] ? 0 : 1));
      if (fog > most) [best, most] = [spot, fog];
    }
    return best;
  }

  /** La tormenta cambia el destino por un sitio que nadie ha visto. */
  private stormHits(ship: Ship): void {
    const trip = ship.trip!;
    const done = trip.progress * trip.length;
    trip.storm = null;
    const at = this.positionOf(ship);
    let target: Point | null = null;
    for (let i = 0; i < 80 && !target; i++) {
      const angle = this.random() * Math.PI * 2, far = 90 + this.random() * 150;
      const spot = { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far };
      if (spot.y < 24 || spot.y > H - 24) continue;
      const cell = cellAt(spot.x, spot.y);
      if (this.world.sea[cell] && !this.fog.seen[cell]) target = spot;
    }
    if (!target) return;
    // `findPath` cuenta desde el punto de partida: la `x` sigue sin saltos.
    const away = findPath(this.world, at, target);
    const home = findPath(this.world, away.at(-1)!, this.world.islands[trip.port]!.port);
    trip.path = [...cutAt(trip.path, done), ...away.slice(1), ...home.slice(1)];
    const length = lengthOf(trip.path);
    for (const c of trip.crossings) if (c.choice === null) c.at = Math.min(0.92, Math.max(c.at, (done / length) * 1.05));
    trip.goalAt = (done + lengthOf(away)) / length;
    trip.progress = done / length;
    trip.length = length;
    // Como mucho, un cuarto de hora de más.
    const left = Math.min((length - done) / this.speed, (1 - trip.progress) / trip.rate + 900);
    trip.rate = (1 - trip.progress) / Math.max(60, left);
    trip.aim = { ...target };
    trip.notes.push("Una tormenta os sacó de la ruta y os dejó en aguas que nadie había visto.");
    this.s.stats.storms++;
  }

  private sail(index: number, seconds: number, events: GameEvent[]): void {
    const ship = this.s.ships[index]!;
    const { trip } = ship;
    if (!trip || trip.progress >= 1) return;
    const asked = this.asking(ship)?.id;
    let left = seconds;
    while (left > 0 && trip.progress < 1) {
      const stop = trip.storm !== null ? Math.max(trip.storm, trip.progress) : 1;
      const need = (stop - trip.progress) / trip.rate;
      if (need > left) {
        trip.progress += left * trip.rate;
        break;
      }
      left -= need;
      trip.progress = stop;
      if (trip.storm !== null) {
        this.stormHits(ship);
        events.push({ type: "storm", ship: index });
      }
    }
    if (trip.progress > 1 - 1e-9) {
      trip.progress = 1;
      // Sin respuesta, el capitán elige lo prudente.
      for (const c of trip.crossings) if (c.choice === null) this.resolve(ship, c.id, 1);
      events.push({ type: "back", ship: index });
      return;
    }
    const now = this.asking(ship)?.id;
    if (now && now !== asked) events.push({ type: "crossing", ship: index });
  }

  /** Lo que se ve en un viaje, casilla a casilla y en orden. */
  private sweep(trip: Trip): number[] {
    const sight = this.sight * B.TRIPS[trip.kind].sight;
    const seen = new Uint8Array(CELLS), out: number[] = [];
    const look = (x: number, y: number, radius: number) => eachCell(x, y, radius, (cell) => {
      if (seen[cell]) return;
      seen[cell] = 1;
      out.push(cell);
    });
    const goal = trip.goalAt * trip.length;
    let shown = false;
    for (let far = 0; far <= trip.length; far += CELL) {
      const at = pointAlong(trip.path, far);
      look(at.x, at.y, sight);
      if (!shown && far >= goal - CELL) {
        shown = true;
        look(at.x, at.y, sight * B.GOAL_SIGHT);
      }
    }
    for (const chart of trip.charts) look(chart.x, chart.y, chart.r);
    return out;
  }

  /** Del primer viaje de todos se vuelve con una isla: si el rumbo no dio con ninguna, siguieron hasta la más cercana. */
  private landfall(trip: Trip, swath: number[]): void {
    const { world, fog } = this, seen = new Set(swath);
    const strange = world.islands.filter((island) => !this.isFound(island.id));
    if (!strange.length || strange.some((island) => recognized(island, (cell) => seen.has(cell) || fog.seen[cell] === 1))) return;
    const { port, cells } = strange.reduce((best, island) => (distance(island.port, trip.aim) < distance(best.port, trip.aim) ? island : best));
    const look = (x: number, y: number, radius: number) => eachCell(x, y, radius, (cell) => void swath.push(cell));
    const far = Math.max(1, distance(trip.aim, port)), east = deltaX(trip.aim.x, port.x);
    for (let at = 0; at <= far; at += CELL) look(wrap(trip.aim.x + (east * at) / far), trip.aim.y + ((port.y - trip.aim.y) * at) / far, this.sight);
    // Solo la costa más próxima: lo justo para darle nombre. El resto queda por descubrir.
    const shore = cells.map(centerOf).sort((a, b) => distance(a, port) - distance(b, port)).slice(0, 90);
    for (const { x, y } of shore) look(x, y, 10);
    trip.notes.push("Al fondo se veía tierra y nadie quiso volver sin verla de cerca.");
  }

  /** Abre el cuaderno de un barco que ha vuelto: aquí se cobra todo. */
  open(index: number): Report | null {
    const ship = this.s.ships[index];
    if (!ship?.trip || !this.isBack(ship)) return null;
    this.stopDaring(index);
    const { trip } = ship;
    ship.trip = null;
    const { s, world, fog } = this;
    const type = B.TRIPS[trip.kind];
    const rumor = s.rumors.find((r) => r.id === trip.rumor) ?? null;
    const before = new Set(s.rumors.map((r) => r.id));
    const swath = this.sweep(trip);
    if (s.stats.trips === 1) this.landfall(trip, swath);
    const inSwath = new Uint8Array(CELLS);
    const touched = new Set<number>();
    for (const cell of swath) {
      inSwath[cell] = 1;
      if (world.owner[cell]! >= 0) touched.add(world.owner[cell]!);
    }
    const fresh = fog.reveal(swath);
    const bonus = rumor ? B.RUMOR_BONUS : 1;

    // Un rumor de isla la descubre aunque solo se vea la costa.
    const told = rumor?.kind === "isla" ? Number(rumor.ref) : -1;
    if (told >= 0) for (const cell of fog.reveal(world.islands[told]!.cells)) fresh.push(cell);
    for (const cell of fog.clearPockets(POCKET)) fresh.push(cell);
    const islands = this.survey();

    const goods = noGoods();
    for (const id of touched) {
      const island = world.islands[id]!;
      goods[island.good] += (1.4 + Math.sqrt(island.cells.length) * 0.24) * type.loot * this.hold * bonus;
    }
    for (const good of GOODS) goods[good] = Math.round(goods[good] + trip.goods[good] * this.hold);

    const wonders: string[] = [], creatures: string[] = [], relics: string[] = [];
    for (const wonder of s.placed.wonders) {
      if (s.done.includes(wonder.id)) continue;
      // Solo se da con la que ya anda en boca de alguien: así sale una al día y no tres.
      const told = s.rumors.some((r) => r.ref === wonder.id);
      if (told && (rumor?.ref === wonder.id || distance(trip.aim, wonder) <= B.FOUND_WITHIN)) wonders.push(wonder.id);
    }
    for (const lair of s.placed.lairs) {
      if (!s.done.includes(lair.id) && (rumor?.ref === lair.id || inSwath[cellAt(lair.x, lair.y)])) creatures.push(lair.id);
    }
    s.done.push(...wonders, ...creatures);
    for (const id of wonders) if (!s.wonders.some((w) => w.id === id)) s.wonders.push({ id, era: s.era });
    for (const id of creatures) s.creatures[id] = (s.creatures[id] ?? 0) + 1;
    const solved = s.maps.filter((map) => distance(trip.aim, map) <= B.FOUND_WITHIN);
    s.maps = s.maps.filter((map) => !solved.includes(map));
    for (let i = 0; i < solved.length; i++) {
      const missing = RELICS.filter((r) => !s.relics.includes(r.id));
      const relic = pick(missing.length ? missing : RELICS, this.random).id;
      relics.push(relic);
      if (!s.relics.includes(relic)) s.relics.push(relic);
    }

    const ruins = islands.filter((i) => i.ruin);
    const gold = Math.round(
      fresh.length * B.GOLD_PER_CELL * type.map * this.hold * bonus * this.glory
      + islands.length * B.GOLD_PER_ISLAND * this.hold * this.glory
      + (trip.prizes + ruins.length * 1.5 + wonders.length * 8 + creatures.length * 3 + solved.length * 12) * this.prize,
    );
    this.earn(gold, goods);

    if (rumor) s.rumors = s.rumors.filter((r) => r !== rumor);
    this.tidyRumors();
    let clues = trip.rumors + type.clues + (s.trips <= 2 ? 1 : 0);
    if (this.random() < B.RUMOR_CHANCE + 0.25 * s.legacies.oido) clues++;
    if (s.timers.wonder <= 0) clues = Math.max(1, clues);
    for (let i = 0; i < clues; i++) this.hearRumor();
    return {
      ship: ship.name, kind: trip.kind, notes: trip.notes, fresh, gold, goods, islands, wonders, creatures, relics,
      rumors: s.rumors.filter((r) => !before.has(r.id)),
    };
  }

  // --- Descubrimientos ---
  /** Apunta las islas que ya se reconocen. */
  private survey(): Island[] {
    const fresh: Island[] = [];
    for (const island of this.world.islands) {
      if (this.isFound(island.id)) continue;
      if (!recognized(island, (cell) => this.fog.seen[cell] === 1)) continue;
      this.s.found.push(island.id);
      this.s.stats.islands++;
      fresh.push(island);
    }
    this.tidyRumors();
    return fresh;
  }

  /** Quita los rumores resueltos. Si toca maravilla y ya hay una a la vista, la señala. */
  private tidyRumors(): void {
    const { s } = this;
    s.rumors = s.rumors.filter((r) => (r.kind === "isla" ? !this.isFound(Number(r.ref)) : !s.done.includes(r.ref)));
    if (s.timers.wonder > 0) return;
    const wonder = s.placed.wonders.find((w) => !s.done.includes(w.id) && !s.rumors.some((r) => r.ref === w.id) && this.fog.seen[cellAt(w.x, w.y)]);
    if (!wonder) return;
    s.timers.wonder = B.WONDER_TALE_S;
    s.rumors.push({ id: s.nextId++, kind: "maravilla", ref: wonder.id, x: wonder.x, y: wonder.y, text: "Desde el barco se vio algo raro. Habría que ir a mirarlo de cerca." });
  }

  // --- El catalejo ---
  /** Gasta una mirada. */
  look(): boolean {
    if (this.s.looks < 1) return false;
    this.s.looks--;
    this.s.stats.looks++;
    return true;
  }
  /** Lo que flota escondido en la niebla de ese tramo de mundo. */
  flotsam(mid: number, width: number): Point[] {
    const out: Point[] = [];
    for (let i = 0; i < 300 && out.length < B.LENS.finds; i++) {
      const at = { x: wrap(mid + (this.random() - 0.5) * width), y: 36 + this.random() * (H - 80) };
      const cell = cellAt(at.x, at.y);
      if (this.world.sea[cell] && !this.fog.seen[cell] && out.every((o) => distance(o, at) > 130)) out.push(at);
    }
    return out;
  }
  /** Recoge algo que flotaba. */
  grab(): number {
    const gold = Math.max(1, Math.round(this.prize * B.FLOTSAM));
    this.earn(gold);
    return gold;
  }
  /** Lo que aún no conoce nadie y se ve en ese punto: una criatura o una isla. */
  hiddenAt(at: Point): { kind: RumorKind; ref: string; at: Point } | null {
    const { s, world } = this;
    const known = (ref: string) => s.done.includes(ref) || s.rumors.some((r) => r.ref === ref);
    const lair = s.placed.lairs.find((l) => distance(l, at) < 24 && !known(l.id));
    if (lair) return { kind: "criatura", ref: lair.id, at: lair };
    const island = world.islands[world.owner[cellAt(at.x, at.y)]!];
    if (!island || island.cells.length <= 30 || this.isFound(island.id) || known(String(island.id))) return null;
    return { kind: "isla", ref: String(island.id), at: island };
  }
  /** Apunta en el mapa lo que se ha visto con el catalejo: vale como rumor. */
  jot({ kind, ref, at }: { kind: RumorKind; ref: string; at: Point }): Rumor {
    const text = kind === "isla" ? "La viste tú con el catalejo. Falta acercarse y ponerle nombre." : "Lo viste tú con el catalejo. Desde aquí parecía grande.";
    const rumor: Rumor = { id: this.s.nextId++, kind, ref, x: wrap(at.x), y: at.y, text };
    this.s.rumors.push(rumor);
    return rumor;
  }

  // --- Encargos ---
  private hearOrders(seconds: number): void {
    const { s, world } = this;
    s.looks = Math.min(B.LENS.max, s.looks + seconds / B.LENS.every);
    // Con el tablón lleno, o sin nadie que pida, el siguiente espera.
    s.timers.order -= seconds;
    while (s.timers.order <= 0 && s.orders.length < B.ORDERS.max) {
      const islands = s.found.filter((id) => id !== world.home.id && !s.orders.some((o) => o.island === id));
      if (islands.length < 2) break;
      const fresh = PLEAS.filter((p) => !s.orders.some((o) => o.text === p.text));
      const { text, goods } = pick(fresh, this.random);
      const much = (B.ORDERS.base + B.ORDERS.perIsland * s.found.length) * (0.8 + this.random() * 0.4);
      const wants: Partial<Goods> = {};
      goods.forEach((good, i) => (wants[good] = Math.round(much * (goods.length === 1 ? 1.5 : i ? 0.6 : 1))));
      s.orders.push({ id: s.nextId++, island: pick(islands, this.random), text, wants, pay: pick(["oro", "oro", "mapa", "carta"] as const, this.random) });
      s.timers.order += B.ORDERS.every;
    }
    if (s.orders.length >= B.ORDERS.max) s.timers.order = B.ORDERS.every;
    else s.timers.order = Math.max(0, s.timers.order);
  }
  get orderGold(): number {
    return Math.round(this.prize * B.ORDERS.gold);
  }
  /** Entrega un encargo y cobra. `legend`: con este ya hay para una leyenda. */
  deliver(id: number): { gold?: number; map?: TreasureMap; cells?: number[]; islands?: Island[]; at?: Point; legend: boolean } | null {
    const { s } = this;
    const order = s.orders.find((o) => o.id === id);
    if (!order || !this.pay(order.wants)) return null;
    s.orders = s.orders.filter((o) => o !== order);
    const legend = ++s.stats.orders % B.ORDERS.perLegend === 0;
    if (legend) {
      s.legends++;
      s.legendsEver++;
    }
    if (order.pay === "mapa") {
      const got = this.catchBottle();
      return "gold" in got ? { ...got, legend } : { map: got, legend };
    }
    if (order.pay === "carta") {
      const at = this.mistyNear(this.world.islands[order.island]!, B.ORDERS.chart * 1.6);
      const cells = this.fog.clear(at.x, at.y, B.ORDERS.chart);
      if (cells.length) {
        cells.push(...this.fog.clearPockets(POCKET));
        return { cells, islands: this.survey(), at, legend };
      }
    }
    const gold = this.orderGold;
    this.earn(gold);
    return { gold, legend };
  }
  /** Que lo haga otro: deja sitio para el siguiente, sin castigo. */
  decline(id: number): void {
    this.s.orders = this.s.orders.filter((o) => o.id !== id);
  }

  /** Alguien cuenta algo de más allá de la niebla. */
  hearRumor(): Rumor | null {
    const { s, world } = this;
    const known = new Set([...s.done, ...s.rumors.map((r) => r.ref)]);
    const portBy = (at: Point) => s.ports.map((id) => world.islands[id]!).reduce((a, b) => (distance(b.port, at) < distance(a.port, at) ? b : a));
    const far = (at: Point) => distance(portBy(at).port, at);
    const tell = (kind: RumorKind, ref: string, at: Point): Rumor => {
      const port = portBy(at);
      const rumor: Rumor = { id: s.nextId++, kind, ref, x: wrap(at.x), y: at.y, text: rumorText(kind, port.name, port.port, at, this.random, s.rumors.map((r) => r.text)) };
      s.rumors.push(rumor);
      return rumor;
    };
    // La maravilla del día es la que quede más a mano, y tiene sitio aunque ya corran muchos rumores.
    if (s.timers.wonder <= 0) {
      const next = s.placed.wonders.filter((w) => !known.has(w.id)).sort((a, b) => far(a) - far(b))[0];
      if (next) {
        s.timers.wonder = B.WONDER_TALE_S;
        return tell("maravilla", next.id, next);
      }
    }
    if (s.rumors.length >= B.MAX_RUMORS) return null;
    const list = [
      ...s.placed.lairs.map((at) => ({ w: 1.6, kind: "criatura" as RumorKind, ref: at.id, at: at as Point })),
      ...world.islands.filter((i) => !this.isFound(i.id) && i.cells.length > 30).map((at) => ({ w: 1, kind: "isla" as RumorKind, ref: String(at.id), at: at as Point })),
    ].filter(({ ref }) => !known.has(ref));
    if (!list.length) return null;
    // Cuanto más cerca de un puerto, más se habla de ello.
    const { kind, ref, at } = weighted(list.map((x) => ({ ...x, w: x.w / (1 + (far(x.at) / 260) ** 2) })), this.random);
    return tell(kind, ref, at);
  }

  // --- Sucesos ---
  /** El mapa de la botella: un trozo de costa que ya has dibujado, con una X. */
  catchBottle(): TreasureMap | { gold: number } {
    const { s, world, fog } = this;
    const fits: number[] = [];
    if (s.maps.length < B.MAX_MAPS) {
      for (let cell = 0; cell < CELLS; cell++) {
        const { y } = centerOf(cell);
        if (world.owner[cell]! >= 0 && world.shore[cell] === 2 && fog.seen[cell] && y > 40 && y < H - 46) fits.push(cell);
      }
    }
    for (const cell of shuffled(fits, this.random).slice(0, 60)) {
      const at = centerOf(cell);
      const cx = at.x + (this.random() - 0.5) * 70, cy = Math.max(48, Math.min(H - 54, at.y + (this.random() - 0.5) * 44));
      let seen = 0, all = 0;
      for (let dx = -66; dx <= 66; dx += 12) for (let dy = -42; dy <= 42; dy += 12) {
        all++;
        seen += fog.seen[cellAt(cx + dx, cy + dy)]!;
      }
      if (seen / all < 0.75 || s.maps.some((m) => distance(m, at) < 80)) continue;
      const map: TreasureMap = { id: s.nextId++, ...at, cx: wrap(cx), cy };
      s.maps.push(map);
      return map;
    }
    const gold = Math.round(this.prize * 4);
    this.earn(gold);
    return { gold };
  }

  /** Seguir al barco fantasma: deja un rumor o una bolsa de oro. */
  followGhost(): Rumor | { gold: number } {
    this.s.stats.ghosts++;
    const rumor = this.random() < 0.6 ? this.hearRumor() : null;
    if (rumor) return rumor;
    const gold = Math.round(this.prize * 6);
    this.earn(gold);
    return { gold };
  }

  /** Avanza el juego. Con `watched`, además corren los sucesos que hay que ver. */
  step(dt: number, watched: boolean): GameEvent[] {
    const events: GameEvent[] = [];
    this.s.timers.wonder -= dt;
    this.hearOrders(dt);
    this.trade(dt);
    this.shine(dt, events);
    this.s.ships.forEach((_, index) => this.sail(index, dt, events));
    if (!watched || this.s.stats.trips === 0) return events;
    const { timers } = this.s;
    if ((timers.bottle -= dt) <= 0) {
      timers.bottle = B.BOTTLE_S.every * (0.6 + this.random() * 0.8);
      events.push({ type: "bottle" });
    }
    if ((timers.ghost -= dt) <= 0) {
      timers.ghost = B.GHOST_S.every * (0.6 + this.random() * 0.8);
      events.push({ type: "ghost" });
    }
    return events;
  }

  private trade(seconds: number): void {
    this.s.gold += (this.income * seconds) / 60;
    for (const port of this.s.ports) this.s.goods[this.world.islands[port]!.good] += (B.PORT_GOODS * seconds) / 60;
  }

  lightRadius(age: number): number {
    return B.LIGHT.radius * (0.3 + 0.7 * Math.sqrt(Math.min(1, age / B.LIGHT.growS)));
  }
  private shine(seconds: number, events: GameEvent[]): void {
    for (const light of this.s.lights) {
      if (light.age >= B.LIGHT.growS) continue;
      const before = light.age === 0 ? 0 : Math.floor(this.lightRadius(light.age) / 2);
      light.age += seconds;
      const radius = this.lightRadius(light.age);
      if (Math.floor(radius / 2) === before) continue;
      const { x, y } = this.world.islands[light.island]!;
      const cells = this.fog.clear(x, y, radius);
      if (cells.length) events.push({ type: "light", cells, islands: this.survey() });
    }
  }

  /** Lo que pasó mientras el juego estaba cerrado. Los barcos no tienen tope; el comercio, sí. */
  away(seconds: number): { gold: number; back: number; islands: number } {
    const [gold, islands] = [this.s.gold, this.s.found.length];
    const events: GameEvent[] = [];
    this.s.timers.wonder -= seconds;
    this.hearOrders(seconds);
    this.trade(Math.min(seconds, B.AWAY_CAP_H * 3600));
    this.shine(seconds, events);
    this.s.ships.forEach((_, index) => this.sail(index, seconds, events));
    return { gold: this.s.gold - gold, back: this.s.ships.filter((ship) => this.isBack(ship)).length, islands: this.s.found.length - islands };
  }

  // --- Eras ---
  get wondersHere(): string[] {
    return this.s.placed.wonders.map((w) => w.id).filter((id) => this.s.done.includes(id));
  }
  /** Leyendas que daría cerrar este mapa. */
  get legendsNow(): number {
    return Math.floor(this.fog.share * 10) + this.wondersHere.length * 2 + Math.floor(this.s.found.length / 8);
  }
  get canLeave(): boolean {
    return this.fog.share >= B.ERA_SHARE;
  }
  get nextKind(): (typeof KINDS)[number] {
    return KINDS[this.s.era % KINDS.length]!;
  }

  /** Guarda este mapa en el atlas y empieza otro mundo. */
  newEra(): boolean {
    if (!this.canLeave) return false;
    const old = this.s, legends = this.legendsNow;
    const past: PastEra = {
      era: old.era, seed: old.seed, kind: old.kind, name: this.world.name, fog: this.fog.toText(), share: this.fog.share,
      islands: old.found.length, wonders: this.wondersHere, legends,
    };
    this.s = {
      ...this.freshState(), kind: this.nextKind.id, era: old.era + 1,
      wonders: old.wonders, creatures: old.creatures, relics: old.relics, atlas: [...old.atlas, past],
      legends: old.legends + legends, legendsEver: old.legendsEver + legends, legacies: old.legacies, stats: old.stats,
      timers: { ...old.timers, wonder: 0, order: B.ORDERS.first }, nextId: old.nextId,
    };
    this.world = new World(this.s.seed, this.s.kind);
    this.fog = new Fog();
    this.settleHome();
    return true;
  }

  legacyPrice(id: LegacyId): number | null {
    const level = this.s.legacies[id], { max, cost } = B.LEGACIES[id];
    return level >= max ? null : cost * (level + 1);
  }
  learn(id: LegacyId): boolean {
    const price = this.legacyPrice(id);
    if (price === null || this.s.legends < price) return false;
    this.s.legends -= price;
    this.s.legacies[id]++;
    this.outfit();
    return true;
  }
}
