import Decimal from "break_infinity.js";
import {
  BUG_PRIZE_SECONDS, BUG_SECONDS, chainBonus, channelGrab, channelsAllowed, cost, DROPS_PER_STONE, dropsPerSecond, dropWater, DRY,
  fanChance, GLASS, glassScale, GOLDEN_BONUS, HAIL_RAIN_SECONDS, HAIL_STONES, handBonus, HEAD_START_SECONDS, holdLimit, KNOCK_RAIN_SECONDS,
  KNOCK_SECONDS, KNOCK_SHARE, KNOCK_UNITS, MAX_DROPS, MIN_CHANNEL, PATH_TOP, radius, RAINBOW_BONUS, RAINBOW_SECONDS, SLIDE_SPEED,
  SLIDE_UNITS, START_DROPS, UPGRADE_IDS, UPGRADES,
} from "./balance.ts";
import type { Levels, UpgradeId } from "./balance.ts";
import { Channel, extend, isChannel, lengthOf, type Points } from "./channel.ts";
import { type EventId, newTimers, restoreTimers, tickTimers, type Timers } from "./events.ts";
import { MISS, nearestPot, newPot, PLANT_BONUS, type Pot, potAt, type PotKind, potPrizeSeconds, MOUTHS, readPots } from "./pots.ts";
import { seededRandom } from "./random.ts";

export const STEP_SECONDS = 0.1;
/** De una ausencia se juegan de verdad estos segundos; el resto se paga a ese ritmo. */
export const AWAY_SAMPLE_SECONDS = 600;
/** Se unen cuando se solapan un poco, no al rozarse. */
const TOUCH = 0.82;
/** Lado de las casillas donde se buscan vecinas. Ninguna pareja que se toque está más lejos. */
const CELL = 80;
/** Distancia al borde que respeta la gota que llevas en el dedo. */
const EDGE = 4;

/** Gotas que cayeron con el mismo golpe: cobran como una sola cadena. */
interface Knock {
  chain: number;
  water: number;
  paid: number;
}

export interface Drop {
  x: number;
  y: number;
  /** Gotas de lluvia que se han juntado en ella. Se cambia con `fill`, que ajusta el tamaño. */
  units: number;
  radius: number;
  falling: boolean;
  chain: number;
  golden: boolean;
  /** La soltó el jugador. */
  hand: boolean;
  knock: Knock | null;
  ride: { channel: Channel; at: number } | null;
  gone: boolean;
  /** Dónde estaba en el paso anterior, para dibujar el movimiento. */
  fromX: number;
  fromY: number;
  /** Pasos vividos, y pasos desde que se tragó otra. */
  age: number;
  sinceMeal: number;
}

export interface Fall {
  /** Sobre el cristal inicial. */
  x: number;
  radius: number;
  water: number;
  /** Lo que lleva pagado la cadena entera; con un golpe, la suma de todas sus gotas. */
  total: number;
  chain: number;
  golden: boolean;
  hand: boolean;
  /** Cacharro que la recibió, o -1. */
  pot: number;
  /** Lo que se llenó con ella. */
  filled: { kind: PotKind; prize: number } | null;
}

export interface Stone {
  x: number;
  y: number;
  /** Segundos que le quedan y los que dura. */
  left: number;
  life: number;
}

export interface Bug {
  age: number;
  /** 1 va hacia la derecha y -1 hacia la izquierda. */
  way: 1 | -1;
  height: number;
}

export interface GameData {
  water: string;
  total: string;
  levels: Levels;
  bestChain: number;
  /** x, y, gotas juntas, resbalando (0 o 1), cadena, dorada (0 o 1) */
  drops: number[][];
  channels: Points[];
  timers: Timers | null;
  knockLeft: number;
  /** cacharro, gotas que tiene, gotas que caben */
  pots: [PotKind, number, number][] | null;
  lesson: number;
  savedAt: number | null;
}

/** Dónde va la mariquita, en la escala del cristal inicial. */
export function bugAt(bug: Bug): { x: number; y: number } {
  const part = bug.age / BUG_SECONDS;
  const across = bug.way === 1 ? part : 1 - part;
  return { x: -30 + (GLASS.width + 60) * across, y: bug.height + 28 * Math.sin(part * Math.PI * 3) };
}

/** El prototipo solo tenía tres mejoras, y Viento no tenía tope. Lo deja como el MVP. */
export function fromPrototype(data: unknown): unknown {
  const old = data as { water: string; levels: Record<string, number>; bestChain: number; drops: number[][] };
  const max = UPGRADES.viento.max!;
  let water = new Decimal(old.water);
  for (let level = max; level < old.levels.viento!; level++) water = water.add(Math.ceil(50 * 1.4 ** level - 1e-9));
  return {
    water: water.toString(),
    total: water.toString(),
    levels: { canal: 0, cristal: 0, estela: 0, gordas: 0, ...old.levels, viento: Math.min(max, old.levels.viento!) },
    bestChain: old.bestChain,
    drops: old.drops.map((drop) => [...drop, 0]),
    channels: [],
    timers: null,
    tapLeft: 0,
    savedAt: null,
  };
}

/** El MVP: cristal de 160 × 120, con «Estela larga» donde ahora está el guante. */
export function fromPanel(data: unknown): unknown {
  const { tapLeft, drops, channels, levels, ...rest } = data as Omit<GameData, "levels" | "knockLeft"> & {
    levels: Levels & { estela: number };
    tapLeft: number;
  };
  const { estela, ...kept } = levels;
  const wide = GLASS.width / 160;
  const tall = GLASS.height / 120;
  const each = dropWater(kept);
  return {
    ...rest,
    levels: { ...kept, guante: estela },
    // Antes se guardaba el agua de la gota; ahora, cuántas se juntaron.
    drops: drops.map(([x, y, water, falling, chain, golden]) => [
      x! * wide, y! * tall, Math.max(1, water! / each), falling!, Math.max(1, chain!), golden!,
    ]),
    channels: channels.map((old) => {
      const points: Points = [];
      for (let i = 0; i < old.length; i += 2) extend(points, old[i]! * wide, Math.max(PATH_TOP, old[i + 1]! * tall));
      return points;
    }).filter(isChannel),
    knockLeft: tapLeft,
    pots: null,
    lesson: 0,
  } satisfies GameData;
}

const fill = (drop: Drop, units: number) => {
  drop.units = units;
  drop.radius = radius(units);
};

const isDrop = (d: unknown): d is number[] =>
  Array.isArray(d) && d.length === 6 && d.every((n) => Number.isFinite(n)) && d[2] > 0 && d[4] >= 0;

function readWater(text: unknown): Decimal | null {
  const water = typeof text === "string" && /^\d/.test(text) ? new Decimal(text) : null;
  return water && Number.isFinite(water.mantissa) && Number.isFinite(water.exponent) ? water : null;
}

export class Game {
  water = new Decimal(0);
  /** Todo lo ganado, aunque se haya gastado. */
  total = new Decimal(0);
  levels: Levels = { condensacion: 0, viento: 0, aljibe: 0, canal: 0, cristal: 0, guante: 0, gordas: 0 };
  bestChain = 0;
  drops: Drop[] = [];
  /** La que llevas en el dedo. Sigue en `drops`. */
  held: Drop | null = null;
  /** Se le escapó en este paso, por la lluvia que le cayó encima. */
  slipped = false;
  channels: Channel[] = [];
  pots: Pot[] = [];
  stones: Stone[] = [];
  bug: Bug | null = null;
  rainbowLeft = 0;
  knockLeft = 0;
  /** Primera lección que aún no ha hecho. */
  lesson = 0;
  savedAt: number | null = null;
  timers: Timers;
  private steps = 0;
  private rain = 0;
  /** Agua de cada uno de los últimos minutos, sin contar premios. */
  private minutes = new Array<number>(BUG_PRIZE_SECONDS / 60).fill(0);
  private absent = false;
  private readonly random: () => number;

  constructor(random: () => number, data?: unknown) {
    this.random = random;
    this.timers = newTimers(random);
    if (data !== undefined) this.restore(data);
    while (this.pots.length < MOUTHS.length) this.pots.push(newPot(this.pots, this.levels.cristal, random));
  }

  /** Cristal cargado: repite la misma lluvia hasta poco antes de su primera caída. */
  static fresh(seed: number): Game {
    const start = () => {
      const game = new Game(seededRandom(seed));
      for (let i = 0; i < START_DROPS; i++) game.spawnAnywhere();
      return game;
    };
    const scout = start();
    let steps = 0;
    while (!scout.step(false).length) steps++;
    const game = start();
    for (let i = 0; i < steps - HEAD_START_SECONDS / STEP_SECONDS; i++) game.step(false);
    return game;
  }

  get scale(): number {
    return glassScale(this.levels.cristal);
  }

  /** Avanza una décima de segundo y devuelve las gotas que salieron del cristal. */
  step(withEvents = true): Fall[] {
    this.steps++;
    if (this.steps % (60 / STEP_SECONDS) === 0) this.minutes[this.minuteIndex] = 0;
    for (const drop of this.drops) {
      drop.fromX = drop.x;
      drop.fromY = drop.y;
      drop.age++;
      drop.sinceMeal++;
    }
    this.knockLeft = Math.max(0, this.knockLeft - STEP_SECONDS);
    this.rainbowLeft = Math.max(0, this.rainbowLeft - STEP_SECONDS);
    if (withEvents) for (const id of tickTimers(this.timers, STEP_SECONDS, this.random)) this.trigger(id);
    this.rain += dropsPerSecond(this.levels.cristal) * STEP_SECONDS;
    for (; this.rain >= 1 - 1e-9; this.rain--) this.spawnAnywhere();
    this.melt();
    if (this.bug && (this.bug.age += STEP_SECONDS) >= BUG_SECONDS) this.bug = null;
    for (const drop of this.drops) if (drop.falling) this.advance(drop);
    this.join();
    this.slipped = this.slip();
    return this.leave();
  }

  trigger(id: EventId): void {
    if (id === "dorada") this.spawnAnywhere(1, true);
    if (id === "arcoiris") this.rainbowLeft = RAINBOW_SECONDS;
    if (id === "mariquita") {
      this.bug = { age: 0, way: this.random() < 0.5 ? 1 : -1, height: GLASS.height * (0.4 + 0.35 * this.random()) };
    }
    if (id === "granizo") {
      const { width, height } = this.size;
      for (let i = 0; i < HAIL_STONES; i++) {
        const life = 2 + 6 * this.random();
        this.stones.push({ x: this.random() * width, y: height * (0.25 + 0.55 * this.random()), left: life, life });
      }
    }
  }

  /** Golpe al marco: un chaparrón, y cae a la vez todo lo que ya pesa. Devuelve cuántas caen. */
  knock(): number {
    if (this.knockLeft > 0) return 0;
    this.knockLeft = KNOCK_SECONDS;
    const burst = Math.round(dropsPerSecond(this.levels.cristal) * KNOCK_RAIN_SECONDS);
    for (let i = 0; i < burst; i++) this.spawnAnywhere();
    this.join();
    const knock: Knock = { chain: 0, water: 0, paid: 0 };
    const loose = this.drops.filter((drop) => !drop.falling && drop !== this.held && drop.units >= KNOCK_UNITS);
    for (const drop of loose) {
      drop.falling = true;
      drop.knock = knock;
    }
    return loose.length;
  }

  // ---------- El dedo ----------

  /** Agarra una gota, también si ya resbalaba. */
  grab(drop: Drop): void {
    this.held = drop;
    drop.falling = false;
    drop.ride = null;
  }

  /** Cuánto le queda al dedo: 1 es el límite. */
  get strain(): number {
    return this.held ? this.held.units / holdLimit(this.levels.guante) : 0;
  }

  /** Lleva la gota hasta ahí y se traga lo que encuentre por el camino. Devuelve `false` si se escapó. */
  drag(x: number, y: number): boolean {
    const drop = this.held;
    if (!drop) return false;
    const { width, height } = this.size;
    const goalX = Math.max(EDGE, Math.min(width - EDGE, x));
    const goalY = Math.max(EDGE, Math.min(height - EDGE, y));
    const [fromX, fromY] = [drop.x, drop.y];
    const pieces = Math.max(1, Math.ceil(Math.hypot(goalX - fromX, goalY - fromY) / radius(1)));
    for (let i = 1; i <= pieces; i++) {
      drop.x = fromX + ((goalX - fromX) * i) / pieces;
      drop.y = fromY + ((goalY - fromY) * i) / pieces;
      for (const other of this.drops) if (other !== drop && !other.gone && touching(other, drop)) this.swallow(drop, other);
      if (this.strain > 1) break;
    }
    this.sweep();
    return !this.slip();
  }

  private slip(): boolean {
    if (!this.held || this.strain <= 1) return false;
    this.held.falling = true;
    this.held = null;
    return true;
  }

  /** La suelta: resbala desde donde está. */
  release(): void {
    if (!this.held) return;
    this.held.falling = true;
    this.held.hand = true;
    this.held = null;
  }

  // ---------- Premios y compras ----------

  /** Lo que daría la mariquita ahora: el agua de los últimos 5 minutos. */
  get bugPrize(): number {
    const seconds = Math.min(this.steps * STEP_SECONDS, BUG_PRIZE_SECONDS);
    const recent = this.minutes.reduce((sum, water) => sum + water, 0);
    return (recent * BUG_PRIZE_SECONDS) / Math.max(60, seconds);
  }

  catchBug(): number {
    if (!this.bug) return 0;
    this.bug = null;
    const prize = this.bugPrize;
    this.earn(prize);
    return prize;
  }

  /** Un trazo muy corto no cuenta. Sin canales libres, sustituye al más antiguo. */
  addChannel(points: Points): boolean {
    if (points.length < 4 || lengthOf(points) < MIN_CHANNEL) return false;
    this.channels.push(new Channel(points.map((n) => Math.round(n * 10) / 10)));
    while (this.channels.length > channelsAllowed(this.levels.canal)) this.channels.shift();
    for (const drop of this.drops) drop.ride = null;
    return true;
  }

  /** Produce lo de una ausencia: sin eventos, golpes ni premios de los cacharros. */
  away(seconds: number): Decimal {
    const before = this.total;
    const sample = Math.min(seconds, AWAY_SAMPLE_SECONDS);
    const steps = Math.floor(sample / STEP_SECONDS + 1e-9);
    this.rainbowLeft = 0;
    this.held = null;
    this.absent = true;
    for (let i = 0; i < steps; i++) this.step(false);
    this.absent = false;
    if (seconds > sample) {
      this.earn(this.total.sub(before).mul((seconds - sample) / sample));
      this.knockLeft = 0;
    }
    return this.total.sub(before);
  }

  nextCost(id: UpgradeId): number | null {
    return cost(id, this.levels[id]);
  }

  buy(id: UpgradeId): boolean {
    const price = this.nextCost(id);
    if (price === null || this.water.lt(price)) return false;
    this.water = this.water.sub(price);
    const before = this.scale;
    this.levels[id]++;
    const grown = this.scale / before;
    if (grown !== 1) {
      // Todo sigue en su sitio, visto desde más lejos.
      for (const drop of this.drops) for (const key of ["x", "y", "fromX", "fromY"] as const) drop[key] *= grown;
      for (const stone of this.stones) {
        stone.x *= grown;
        stone.y *= grown;
      }
    }
    return true;
  }

  spawn(x: number, y: number, units = 1, golden = false): void {
    if (this.drops.length >= MAX_DROPS) {
      // No cabe otra: su agua va a la quieta más cercana.
      let closest: Drop | null = null;
      let distance = Infinity;
      for (const drop of this.drops) {
        const far = Math.hypot(drop.x - x, drop.y - y);
        if (!drop.falling && drop !== this.held && far < distance) [closest, distance] = [drop, far];
      }
      if (!closest) return;
      fill(closest, closest.units + units);
      closest.golden ||= golden;
      return;
    }
    this.drops.push({
      x, y, units, radius: radius(units), golden, falling: false, chain: 1, hand: false, knock: null, ride: null, gone: false, fromX: x, fromY: y, age: 0,
      sinceMeal: 99,
    });
  }

  toSave(now = Date.now()): GameData {
    const round = (n: number) => Math.round(n * 100) / 100;
    return {
      water: this.water.toString(),
      total: this.total.toString(),
      levels: { ...this.levels },
      bestChain: this.bestChain,
      drops: this.drops.map((d) => [round(d.x), round(d.y), round(d.units), d.falling ? 1 : 0, round(d.chain), d.golden ? 1 : 0]),
      channels: this.channels.map((channel) => channel.points),
      timers: { ...this.timers },
      knockLeft: round(this.knockLeft),
      pots: this.pots.map(({ kind, has, cap }) => [kind, round(has), round(cap)]),
      lesson: this.lesson,
      savedAt: now,
    };
  }

  private get size() {
    return { width: GLASS.width * this.scale, height: GLASS.height * this.scale };
  }

  private get minuteIndex(): number {
    return Math.floor((this.steps * STEP_SECONDS) / 60 + 1e-9) % this.minutes.length;
  }

  private earn(water: Decimal | number): void {
    this.water = this.water.add(water);
    this.total = this.total.add(water);
  }

  private spawnAnywhere(units = 1, golden = false): void {
    const { width, height } = this.size;
    const top = DRY * this.scale;
    this.spawn(8 + this.random() * (width - 16), top + this.random() * (height - 14 - top), units, golden);
  }

  private melt(): void {
    if (!this.stones.length) return;
    const units = (HAIL_RAIN_SECONDS * dropsPerSecond(this.levels.cristal)) / (HAIL_STONES * DROPS_PER_STONE);
    const { width, height } = this.size;
    for (const stone of this.stones) {
      stone.left -= STEP_SECONDS;
      if (stone.left > 0) continue;
      for (let i = 0; i < DROPS_PER_STONE; i++) {
        const x = stone.x + (this.random() - 0.5) * 78;
        const y = stone.y + (this.random() - 0.5) * 78;
        this.spawn(Math.max(0, Math.min(width, x)), Math.max(0, Math.min(height * 0.95, y)), units);
      }
    }
    this.stones = this.stones.filter((stone) => stone.left > 0);
  }

  /** Mueve una gota que resbala: por su canal o recta, con un leve vaivén. */
  private advance(drop: Drop): void {
    const scale = this.scale;
    const reach = SLIDE_SPEED * STEP_SECONDS;
    if (!drop.ride) {
      let grab = channelGrab(drop.radius) / scale;
      for (const channel of this.channels) {
        const entry = channel.nearest(drop.x / scale, drop.y / scale);
        if (!entry || entry.distance >= grab) continue;
        grab = entry.distance;
        drop.ride = { channel, at: entry.at };
      }
    }
    if (!drop.ride) {
      drop.y += reach;
      drop.x = Math.max(6, Math.min(this.size.width - 6, drop.x + (this.random() - 0.5) * 3));
      return;
    }
    const { ride } = drop;
    ride.at += reach / scale;
    const goal = ride.channel.pointAt(ride.at);
    // Entra en el canal sin dar un salto: como mucho, al doble de su velocidad.
    const dx = goal.x * scale - drop.x;
    const dy = goal.y * scale - drop.y;
    const part = Math.min(1, (2 * reach) / (Math.hypot(dx, dy) || 1));
    drop.x += dx * part;
    drop.y += dy * part;
    if (ride.at >= ride.channel.length) drop.ride = null;
  }

  private swallow(drop: Drop, other: Drop): void {
    fill(drop, drop.units + other.units);
    drop.chain += other.chain;
    drop.golden ||= other.golden;
    drop.hand ||= other.hand;
    drop.knock ??= other.knock;
    drop.sinceMeal = 0;
    other.gone = true;
  }

  private sweep(): void {
    if (this.drops.some((drop) => drop.gone)) this.drops = this.drops.filter((drop) => !drop.gone);
  }

  /** Une las que se tocan. Se queda la que llevas, la que baja o la mayor, en ese orden. */
  private join(): void {
    const { width, height } = this.size;
    // Un margen de una casilla: las vecinas de una del borde siempre existen.
    const columns = Math.ceil(width / CELL) + 3;
    const cells: Drop[][] = Array.from({ length: columns * (Math.ceil(height / CELL) + 3) }, () => []);
    const place = (drop: Drop) =>
      1 + Math.floor(Math.max(0, Math.min(width, drop.x)) / CELL) + columns * (1 + Math.floor(Math.max(0, Math.min(height, drop.y)) / CELL));
    for (const drop of this.drops) cells[place(drop)]!.push(drop);
    const weight = (drop: Drop) => (drop === this.held ? 1e18 : drop.falling ? 1e12 : 0) + drop.units;
    for (const drop of this.drops) {
      if (drop.gone) continue;
      const home = place(drop);
      for (let i = 0; i < 9; i++) {
        for (const other of cells[home + (i % 3) - 1 + columns * (Math.floor(i / 3) - 1)]!) {
          if (other === drop || other.gone || !touching(other, drop) || weight(other) > weight(drop)) continue;
          if (drop !== this.held && !drop.falling) {
            const part = other.units / (drop.units + other.units);
            drop.x += (other.x - drop.x) * part;
            drop.y += (other.y - drop.y) * part;
          }
          this.swallow(drop, other);
        }
      }
    }
    this.sweep();
    for (const drop of this.drops) if (drop !== this.held && drop.units >= SLIDE_UNITS) drop.falling = true;
  }

  private leave(): Fall[] {
    const bottom = this.size.height + 4;
    const falls: Fall[] = [];
    for (const drop of this.drops) {
      if (drop === this.held || drop.y <= bottom) continue;
      drop.gone = true;
      falls.push(this.collect(drop));
    }
    this.sweep();
    return falls;
  }

  private collect(drop: Drop): Fall {
    let x = drop.x / this.scale;
    let at = potAt(x);
    if (at < 0 && this.random() < fanChance(this.levels.viento)) {
      at = nearestPot(x);
      x = MOUTHS[at]!.middle;
    }
    const pot = this.pots[at];
    // Mientras no estás, la planta no se beneficia de que nadie la cambie.
    const place = !pot ? MISS : pot.kind === "maceta" && !this.absent ? PLANT_BONUS : 1;
    const water =
      drop.units * dropWater(this.levels) * (1 + 0.1 * this.levels.aljibe) * place * (pot && drop.hand ? handBonus(this.levels.guante) : 1) *
      (drop.golden ? GOLDEN_BONUS : 1) * (this.rainbowLeft > 0 ? RAINBOW_BONUS : 1);
    let { chain } = drop;
    let earned = water * chainBonus(chain);
    let total = earned;
    if (drop.knock) {
      // La cadena crece con cada gota que llega; las anteriores cobran la diferencia.
      const { knock } = drop;
      knock.chain = Math.max(chain, knock.chain + chain * KNOCK_SHARE);
      knock.water += water;
      chain = knock.chain;
      total = knock.water * chainBonus(chain);
      earned = total - knock.paid;
      knock.paid = total;
    }
    this.earn(earned);
    this.minutes[this.minuteIndex]! += earned;
    chain = Math.round(chain);
    this.bestChain = Math.max(this.bestChain, chain);
    return { x, radius: drop.radius, water: earned, total, chain, golden: drop.golden, hand: drop.hand, pot: at, filled: this.fill(at, drop.units) };
  }

  private fill(at: number, units: number): Fall["filled"] {
    const pot = this.pots[at];
    if (!pot) return null;
    pot.has = Math.min(pot.cap, pot.has + units);
    if (pot.has < pot.cap || this.absent) return null;
    const prize = (this.bugPrize / BUG_PRIZE_SECONDS) * potPrizeSeconds(pot.kind);
    this.earn(prize);
    this.pots[at] = newPot(this.pots, this.levels.cristal, this.random);
    return { kind: pot.kind, prize };
  }

  private restore(data: unknown): void {
    const d = data as Partial<GameData> | null;
    const water = readWater(d?.water);
    const total = readWater(d?.total);
    const levels = d?.levels;
    const validLevel = (id: UpgradeId) =>
      Number.isInteger(levels![id]) && levels![id] >= 0 && levels![id] <= (UPGRADES[id].max ?? Infinity);
    if (
      !water || !total || !levels || !UPGRADE_IDS.every(validLevel) || !Number.isInteger(d.bestChain) ||
      !Array.isArray(d.drops) || d.drops.length > MAX_DROPS || !d.drops.every(isDrop) ||
      !Array.isArray(d.channels) || d.channels.length > channelsAllowed(levels.canal) || !d.channels.every(isChannel) ||
      !Number.isFinite(d.knockLeft) || !Number.isInteger(d.lesson)
    ) {
      throw new Error("La partida tiene datos que no se entienden");
    }
    this.water = water;
    this.total = total;
    for (const id of UPGRADE_IDS) this.levels[id] = levels[id];
    this.bestChain = d.bestChain!;
    this.channels = d.channels.map((points) => new Channel(points));
    this.timers = restoreTimers(d.timers) ?? this.timers;
    this.knockLeft = Math.max(0, Math.min(KNOCK_SECONDS, d.knockLeft!));
    this.pots = readPots(d.pots) ?? [];
    this.lesson = Math.max(0, d.lesson!);
    this.savedAt = Number.isFinite(d.savedAt) ? d.savedAt! : null;
    for (const [x, y, units, falling, chain, golden] of d.drops) {
      this.spawn(x!, y!, units, golden === 1);
      Object.assign(this.drops.at(-1)!, { falling: falling === 1, chain, age: 99 });
    }
  }
}

function touching(a: Drop, b: Drop): boolean {
  const reach = (a.radius + b.radius) * TOUCH;
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < reach * reach;
}
