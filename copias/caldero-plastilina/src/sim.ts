import {
  AMULET_IDS, AMULETS, AWAY_CAP_S, BOLT_REACH, BOSS, CAT, CHARMS, COVEN_PAYS, CREW, FIRE, FIRST_PAYS, IDLE_FIRST_S, IDLE_S, JAR, KIND_PAYS,
  MESS, MOON_PAYS, MOON_STARS, MOONS, PAY_MIN, PAY_S, REST, RETAMA_HASTE, SOLO, TIP, TOY_PACE, TOYS, UPGRADE_IDS, UPGRADES, upgradeCost, YIELD, type AmuletId, type ToyId, type UpgradeId,
} from "./balance.ts";
import { Brew, INKS, MEASURE, MIDDLE, RADIUS, SIZE, TICK_S, WATER, type Body, type Hue, type Ink } from "./brew.ts";
import { BROTHS, type BrothId } from "./broths.ts";
import { Cat } from "./cat.ts";
import { nextMove } from "./crew.ts";
import { DRINKER_IDS, REACTION_IDS, type DrinkerId, type ReactionId } from "./drinkers.ts";
import { ENOUGH, FULL_MOON, isStill, judge, RECIPES, recipeOf, totalOf, WITCH_IDS, type Batch, type Recipe, type Stars, type WitchId } from "./recipes.ts";

/** Una botella llena que aún no se ha bebido nadie. */
export interface Bottle {
  /** `null` es un mejunje. */
  recipe: Recipe | null;
  stars: Stars | 0;
  pays: number;
  /** Le tocó el trébol. */
  lucky: boolean;
  /** El gato metió la pata en esta. */
  whiskers: boolean;
}
export interface Bottled extends Bottle {
  /** La primera desde el último aquelarre. */
  first: boolean;
  /** Nueva en el pliego. */
  fresh: boolean;
  /** Era justo la que pedían. */
  tip: boolean;
  /** Nadie había visto a este beber esto. */
  novel: boolean;
}
export const reactionOf = ({ recipe }: Pick<Bottle, "recipe">): ReactionId => recipe?.effect ?? "plano";
/** Lo que pasa sin que tú lo hagas. */
export type Happening =
  | { type: "pour"; ink: Ink }
  | { type: "bottled"; bottled: Bottled }
  | { type: "cat"; does: "comes" | "stirs" }
  | { type: "bolt"; x: number; y: number };

interface Pour {
  ink: Ink;
  x: number;
  y: number;
  left: number;
}
interface Whirl {
  left: number;
  seconds: number;
  /** Giro por segundo; el signo es el sentido. */
  speed: number;
  angle: number;
  /** Se abre y se cierra entre estas distancias al centro, y ahora está a esta. */
  between: readonly [near: number, far: number];
  at: number;
  clock: number;
}

/** Una medida tarda en abrirse unas ocho décimas. */
const SPILL = Math.ceil(MEASURE / 8);
/** Por debajo de esto ya no cabe otra medida. */
const NO_ROOM = 0.03;
const REACH = 0.88 * RADIUS;
const EASE = 4;
/** Ellas y el gato van del centro al borde: en un solo anillo quedaría la mitad sin mezclar. */
const WIDE = [0.04 * RADIUS, 0.74 * RADIUS] as const;

const worth = (recipe: Recipe): number => MOON_PAYS[recipe.moon - 1]! * KIND_PAYS[recipe.kind];
/** Las medidas de una tanda, sueltas y sin orden. */
const loose = (batch: Batch): Ink[] => batch.flatMap((measures, i) => Array<Ink>(measures).fill((i + 1) as Ink));
/** Lo que paga de media el trébol. */
const LUCK = 1 + CHARMS.lucky;
/** Lo que recuerda el caldero de lo que rendía, para pagar el susto del gato aunque esté vacío. */
const MEMORY_S = 120;

export class Game {
  readonly brew: Brew;
  private readonly random: () => number;
  sparks = 0;
  moon = 1;
  bottles = 0;
  levels: Record<UpgradeId, number> = { lena: 0, despensa: 0 };
  jars: Record<Ink, number> = { 1: JAR.max, 2: JAR.max, 3: JAR.max };
  /** La mejor nota de cada poción, para siempre. */
  found = new Map<string, Stars>();
  /** Las hechas desde el último aquelarre: la luna y la primera vez miran estas. */
  made = new Map<string, Stars>();
  /** Quién manda esta luna. En la nueva, nadie. */
  boss: WitchId | null = null;
  amulets = new Set<AmuletId>();
  /** Aquelarres celebrados. */
  covens = 0;
  private stand: Recipe = RECIPES[0]!;
  private broth_: BrothId = "pozo";
  cat: Cat;
  /** De 0 a 1 y un poco más. Lo sube el fuelle. */
  heat = 0;
  /** Llenas y sin beber. */
  corked: Bottle[] = [];
  /** Quién ha probado qué: un bit por cada uno, en el orden de `DRINKER_IDS`. */
  reactions = new Map<ReactionId, number>();
  private body: Body = WATER;
  private whiskers = false;
  /** Segundos de descanso guardados para tu próxima botella. */
  private rested = 0;
  private toBolt = 0;
  /** Media reciente de lo que rinde. */
  private pace = 0;
  /** La eligió el jugador: no rota. */
  pinned = false;
  /** Dónde está la cuchara, en celdas. */
  spoon = { x: MIDDLE - 13, y: MIDDLE - 9 };
  savedAt: number | null = null;
  private pours: Pour[] = [];
  private spin: Whirl | null = null;
  private toTick = TICK_S;
  /** Segundos desde el último gesto. */
  private idle = 0;
  private crew: { todo: Ink[]; batches: Batch[]; wait: number; since: number; own: boolean; still: boolean } | null = null;
  private happened: Happening[] = [];

  constructor(random: () => number, data?: unknown) {
    this.random = random;
    this.brew = new Brew(random);
    this.cat = new Cat(random);
    if (data !== undefined) this.load(data);
  }

  /** La que está en el atril. Con una de luna llena, el caldero da luz. */
  get recipe(): Recipe {
    return this.stand;
  }
  set recipe(recipe: Recipe) {
    this.stand = recipe;
    this.brew.light = recipe.moon === FULL_MOON;
  }
  get broth(): BrothId {
    return this.broth_;
  }
  set broth(id: BrothId) {
    this.broth_ = id;
    this.toBolt = BROTHS[id].bolt;
    this.settleBody();
  }
  private settleBody(): void {
    const { body } = BROTHS[this.broth_];
    this.body = this.amulets.has("reloj") ? { ...body, calm: body.calm * CHARMS.calm } : body;
    this.warm();
  }
  private warm(): void {
    this.brew.body = this.heat ? { ...this.body, calm: this.body.calm * (1 + FIRE.calm * this.heat) } : this.body;
  }

  // --- Lo que rinde ---
  get boost(): number {
    return UPGRADES.lena.produce ** this.levels.lena * COVEN_PAYS ** this.covens * (this.amulets.has("fuelle") ? CHARMS.bellows : 1) * BROTHS[this.broth_].pays;
  }
  /** Destellos por segundo. */
  production(): number {
    const cells = this.brew.filled * SIZE;
    return this.brew.shares().reduce((sum, share, i) => sum + share * cells * YIELD[(i + 1) as Hue], 0) * this.boost;
  }
  /** Segundos que tarda en volver cada medida. */
  get recharge(): number {
    return JAR.recharge * UPGRADES.despensa.recharge ** this.levels.despensa * BROTHS[this.broth_].recharge * (this.boss === "centella" ? BOSS.centella.recharge : 1);
  }
  /** Medidas que caben en cada frasco. */
  get jarMax(): number {
    return this.amulets.has("embudo") ? CHARMS.jar : JAR.max;
  }
  /** Lo que cuenta una botella llena por ellas. */
  private get alone(): number {
    return CREW.pays * (this.boss === "retama" ? BOSS.retama.alone : 1);
  }
  /** Lo que cuesta algo con quien manda ahora. */
  discount(cost: number): number {
    return cost * (this.boss === "bruma" ? BOSS.bruma.price : 1);
  }

  // --- El tiempo ---
  step(dt: number): Happening[] {
    this.idle += dt;
    if (this.idle > IDLE_S) this.rest(dt);
    for (const ink of INKS) this.jars[ink] = Math.min(this.jarMax, this.jars[ink] + dt / this.recharge);
    const perSecond = this.production();
    this.sparks += perSecond * dt;
    this.pace += (perSecond - this.pace) * Math.min(1, dt / MEMORY_S);
    this.spill();
    this.stepWhirl(dt);
    if (this.heat) {
      if (this.stirring) this.brew.melt(FIRE.tries * this.heat ** 1.5 * dt);
      this.heat = Math.max(0, this.heat - FIRE.cools * dt);
      this.warm();
    }
    if ((this.toTick -= dt) <= 1e-9) {
      this.toTick += TICK_S;
      this.brew.tick();
    }
    this.visit(dt);
    this.storm(dt);
    this.work(dt);
    const happened = this.happened;
    this.happened = [];
    return happened;
  }
  private rest(seconds: number): void {
    if (this.bottles) this.rested = Math.min(REST.seconds, this.rested + seconds);
  }
  /** Lo que multiplica tu próxima botella: más cuanto más llevas sin tocar nada. */
  get treat(): number {
    return 1 + (REST.pays - 1) * (this.rested / REST.seconds);
  }
  private visit(dt: number): void {
    if (this.moon < 2 && !this.covens) return;
    const does = this.cat.step(dt, this.amulets.has("cascabel") ? CHARMS.bell : 1);
    if (!does) return;
    if (does === "stirs") {
      this.whirl(CAT.stirs, CAT.speed, WIDE);
      this.whiskers = true;
    }
    this.happened.push({ type: "cat", does });
  }
  /** Espantar al gato paga. Devuelve cuánto, o 0 si no estaba. */
  shoo(): number {
    if (!this.cat.peeking) return 0;
    this.cat.leave();
    const pays = Math.max(CAT.min, this.pace * CAT.pays);
    this.sparks += pays;
    return pays;
  }
  private storm(dt: number): void {
    const { bolt } = BROTHS[this.broth_];
    if (!bolt || (this.toBolt -= dt) > 0) return;
    this.toBolt = bolt;
    const [angle, far] = [this.random() * 2 * Math.PI, this.random() * 0.5 * RADIUS];
    const [x, y] = [MIDDLE + far * Math.cos(angle), MIDDLE + far * Math.sin(angle)];
    this.brew.strike(x, y, BOLT_REACH);
    this.happened.push({ type: "bolt", x, y });
  }
  private spill(): void {
    for (const pour of this.pours) {
      const now = Math.min(SPILL, pour.left);
      pour.left = this.brew.pour(pour.x, pour.y, pour.ink, now) < now ? 0 : pour.left - now;
    }
    this.pours = this.pours.filter((pour) => pour.left > 0);
  }
  private stepWhirl(dt: number): void {
    const { spin } = this;
    if (!spin) return;
    spin.left -= dt;
    spin.clock += dt;
    // Se va parando.
    spin.angle += spin.speed * dt * Math.min(1, spin.left / spin.seconds + 0.25);
    const [near, far] = spin.between;
    // Hasta donde le toca, sin saltos.
    spin.at += ((near + far + (far - near) * Math.sin(spin.clock * 1.3)) / 2 - spin.at) * Math.min(1, dt * EASE);
    this.moveSpoon(MIDDLE + spin.at * Math.cos(spin.angle), MIDDLE + spin.at * Math.sin(spin.angle));
    if (spin.left <= 0) this.spin = null;
  }
  get stirring(): boolean {
    return this.brew.stirred || this.spin !== null;
  }
  get pouring(): boolean {
    return this.pours.length > 0;
  }

  /** Medidas de cada tinta que hay echadas, mezcladas o no. Una mezcla lleva mitad y mitad. */
  get inks(): Record<Ink, number> {
    const cells = this.brew.shares().map((share) => share * this.brew.filled * SIZE);
    const half = (a: number, b: number) => (cells[a]! + cells[b]!) / 2;
    const out = { 1: cells[0]! + half(3, 5), 2: cells[1]! + half(3, 4), 3: cells[2]! + half(4, 5) };
    for (const { ink, left } of this.pours) out[ink] += left;
    for (const ink of INKS) out[ink] /= MEASURE;
    return out;
  }
  /** ¿Están ellas a lo suyo? */
  get working(): boolean {
    return this.crew !== null;
  }

  // --- Lo que haces ---
  /** Cualquier gesto: las brujas te dejan sitio. */
  touch(): void {
    this.idle = 0;
    if (this.crew) this.spin = null;
    this.crew = null;
  }
  /** Coge una comida de su cuenco. */
  take(ink: Ink): boolean {
    this.touch();
    if (this.jars[ink] < 1) return false;
    this.jars[ink]--;
    return true;
  }
  /** Lo que tenías en la mano cae al caldero, si cabe. */
  drop(ink: Ink, x: number, y: number): boolean {
    this.touch();
    if (!this.hasRoom) return false;
    this.pours.push({ ink, x, y, left: MEASURE });
    return true;
  }
  /** Del cuenco al caldero. No la gasta si no cabe. */
  pour(ink: Ink, x: number, y: number): boolean {
    this.touch();
    return this.hasRoom && this.take(ink) && this.drop(ink, x, y);
  }
  /** Un golpe de fuelle. Devuelve si se ha salido. */
  blow(): boolean {
    this.touch();
    this.heat += FIRE.puff;
    const over = this.heat >= FIRE.over;
    if (over) this.heat = FIRE.after;
    this.warm();
    return over;
  }
  /** Lo que da un juguete. Devuelve cuánto. */
  toy(id: ToyId): number {
    const pays = Math.max(1, Math.max(this.pace, TOY_PACE * this.boost) * TOYS[id]);
    this.sparks += pays;
    return pays;
  }
  get hasRoom(): boolean {
    return this.brew.filled + this.pours.reduce((sum, p) => sum + p.left, 0) / SIZE < 1 - NO_ROOM;
  }
  /** Lleva la cuchara a un punto, removiendo por el camino. */
  stir(x: number, y: number): void {
    this.touch();
    this.spin = null;
    this.moveSpoon(x, y);
  }
  private moveSpoon(x: number, y: number): void {
    const [dx, dy] = [x - MIDDLE, y - MIDDLE];
    const out = Math.max(1, Math.hypot(dx, dy) / REACH);
    const to = { x: MIDDLE + dx / out, y: MIDDLE + dy / out };
    this.brew.stir(to.x, to.y, to.x - this.spoon.x, to.y - this.spoon.y);
    this.spoon = to;
  }
  /** Al soltarla, la cuchara sigue sola un rato. */
  coast(seconds: number, speed: number): void {
    this.whirl(seconds * (this.amulets.has("cuchara") ? CHARMS.coast : 1), speed);
  }
  /** La cuchara da vueltas, en círculos, desde donde está o por donde le digan. */
  whirl(seconds: number, speed: number, between?: readonly [near: number, far: number]): void {
    const [dx, dy] = [this.spoon.x - MIDDLE, this.spoon.y - MIDDLE];
    const at = Math.hypot(dx, dy);
    const own = Math.max(0.3 * RADIUS, Math.min(0.8 * RADIUS, at));
    this.spin = { left: seconds, seconds, speed, angle: Math.atan2(dy, dx), between: between ?? [0.4 * own, 1.1 * own], at, clock: 0 };
  }

  /** Lo que saldría si se embotella ahora. */
  get result(): ReturnType<typeof judge> {
    return this.canBottle ? judge(this.brew.shares(), this.moon) : null;
  }
  get canBottle(): boolean {
    return this.brew.filled >= ENOUGH;
  }
  /** Llena una botella con lo que hay. Se cobra cuando alguien se la bebe. */
  dip(): Bottle | null {
    this.touch();
    const bottle = this.cork(this.treat * (this.boss === "centella" ? BOSS.centella.yours : 1));
    if (bottle) this.rested = 0;
    return bottle;
  }
  /** Llenarla y beberla, todo seguido. */
  bottle(): Bottled | null {
    const bottle = this.dip();
    return bottle && this.drink(bottle);
  }
  /** Alguien se la bebe. `wish` es lo que había pedido, si había pedido algo. */
  drink(bottle: Bottle, who?: DrinkerId, wish: Recipe | null = null): Bottled {
    this.corked = this.corked.filter((b) => b !== bottle);
    const { recipe, stars } = bottle;
    const first = recipe !== null && !this.made.has(recipe.id);
    const fresh = recipe !== null && !this.found.has(recipe.id);
    const tip = wish !== null && recipe === wish;
    const novel = who !== undefined && this.react(reactionOf(bottle), who);
    const pays = bottle.pays * (first ? FIRST_PAYS : 1) * (tip ? TIP : 1);
    this.sparks += pays;
    this.bottles++;
    if (recipe) this.discover(recipe, stars as Stars);
    return { ...bottle, pays: pays + (novel ? this.toy("reaction") : 0), first, fresh, tip, novel };
  }
  private react(id: ReactionId, who: DrinkerId): boolean {
    const [seen, bit] = [this.reactions.get(id) ?? 0, 1 << DRINKER_IDS.indexOf(who)];
    this.reactions.set(id, seen | bit);
    return !(seen & bit);
  }
  /** Cuántas reacciones distintas has visto. */
  get witnessed(): number {
    return [...this.reactions.values()].reduce((sum, bits) => sum + DRINKER_IDS.filter((_, i) => bits & (1 << i)).length, 0);
  }
  private cork(by: number): Bottle | null {
    if (!this.canBottle) return null;
    const result = this.result;
    const perSecond = this.production();
    const lucky = result !== null && this.amulets.has("trebol") && this.random() < CHARMS.lucky;
    const pays = (result
      ? Math.max(PAY_MIN, perSecond * PAY_S[result.stars] * worth(result.recipe) * this.charm(result.recipe, result.stars)) * (lucky ? 2 : 1)
      : Math.max(MESS.min, perSecond * (this.amulets.has("colador") ? PAY_S[1] : MESS.seconds))) * by;
    const { whiskers } = this;
    this.whiskers = false;
    this.brew.empty();
    this.pours = [];
    this.spin = null;
    const bottle: Bottle = { recipe: result?.recipe ?? null, stars: result?.stars ?? 0, pays, lucky, whiskers };
    this.corked.push(bottle);
    return bottle;
  }
  /** Lo que añaden los amuletos a una poción. */
  private charm({ moon }: Recipe, stars: Stars): number {
    return (stars === 3 && this.amulets.has("lacre") ? CHARMS.seal : 1) * (moon === FULL_MOON && this.amulets.has("espejo") ? CHARMS.mirror : 1);
  }
  private discover(recipe: Recipe, stars: Stars): void {
    for (const notes of [this.found, this.made]) notes.set(recipe.id, Math.max(stars, notes.get(recipe.id) ?? 0) as Stars);
    if (!this.pinned && recipe === this.recipe) this.recipe = this.following;
  }
  /** Las que se pueden preparar con esta luna. */
  get open(): Recipe[] {
    return RECIPES.filter((r) => r.moon <= this.moon);
  }
  /** La siguiente sin hacer; luego la que pide la luna, hasta que salga bien; y después, la que toca por orden. */
  private get following(): Recipe {
    return this.after(this.recipe, this.made, this.goal.brewed);
  }
  private after(last: Recipe, made: { has(id: string): boolean }, brewed: boolean): Recipe {
    const now = RECIPES.filter((r) => r.moon === this.moon);
    return now.find((r) => !made.has(r.id)) ?? (brewed ? now[(now.indexOf(last) + 1) % now.length]! : this.goal.recipe);
  }
  /** Lo que piden los de la cola: la de ahora y las que vendrán, si salen bien. */
  queue(length: number): Recipe[] {
    const out = [this.recipe];
    const made = new Set(this.made.keys());
    while (out.length < length) {
      const last = out.at(-1)!;
      made.add(last.id);
      out.push(this.pinned ? last : this.after(last, made, this.goal.brewed || made.has(this.goal.recipe.id)));
    }
    return out;
  }
  /** Pone una receta en el atril. Elegir la que ya estaba la suelta. */
  choose(id: string): boolean {
    const recipe = this.open.find((r) => r.id === id);
    if (!recipe) return false;
    this.touch();
    this.pinned = !(this.pinned && recipe === this.recipe);
    this.recipe = recipe;
    return true;
  }

  price(id: UpgradeId): number {
    return this.discount(upgradeCost(id, this.levels[id]));
  }
  buy(id: UpgradeId): boolean {
    const price = this.price(id);
    if (this.sparks < price) return false;
    this.sparks -= price;
    this.levels[id]++;
    return true;
  }

  /** El amuleto que se ofrece ahora: de uno en uno y por orden. */
  get offer(): { id: AmuletId; price: number } | null {
    const id = AMULET_IDS.find((a) => AMULETS[a].moon <= this.moon && !this.amulets.has(a));
    return id ? { id, price: this.discount(AMULETS[id].cost) } : null;
  }
  hang(): AmuletId | null {
    const { offer } = this;
    if (!offer || this.sparks < offer.price) return null;
    this.sparks -= offer.price;
    this.amulets.add(offer.id);
    this.settleBody();
    return offer.id;
  }

  // --- La luna ---
  get goal() {
    const { cost, potion } = MOONS[this.moon - 1]!.goal;
    const [recipe, price] = [recipeOf(potion)!, this.discount(cost)];
    const brewed = (this.made.get(recipe.id) ?? 0) >= MOON_STARS;
    return { cost: price, recipe, brewed, ready: brewed && this.sparks >= price };
  }
  get isFull(): boolean {
    return this.moon === FULL_MOON;
  }
  /** Las partidas de la primera entrega llegaron a la segunda luna sin elegir quién manda. */
  get leaderless(): boolean {
    return this.moon > 1 && this.boss === null;
  }
  /** Crece la luna, y eliges quién manda. */
  advance(boss: WitchId): boolean {
    if (this.leaderless) {
      this.boss = boss;
      return true;
    }
    const { goal } = this;
    if (this.isFull || !goal.ready) return false;
    this.sparks -= goal.cost;
    this.moon++;
    this.boss = boss;
    this.pinned = false;
    this.recipe = this.following;
    return true;
  }
  /** El aquelarre: queda una estrella y lo descubierto; lo demás empieza otra vez, en otro caldo. */
  coven(broth: BrothId): boolean {
    if (!this.isFull || !this.goal.ready) return false;
    this.covens++;
    [this.sparks, this.moon, this.boss, this.pinned, this.pace] = [0, 1, null, false, 0];
    this.levels = { lena: 0, despensa: 0 };
    this.jars = { 1: JAR.max, 2: JAR.max, 3: JAR.max };
    this.made.clear();
    this.amulets.clear();
    this.brew.empty();
    this.pours = [];
    this.spin = null;
    this.crew = null;
    this.corked = [];
    this.heat = 0;
    this.recipe = RECIPES[0]!;
    this.broth = broth;
    return true;
  }

  // --- Las brujas solas ---
  private work(dt: number): void {
    if (this.idle < (this.bottles ? IDLE_S : IDLE_FIRST_S)) return;
    this.crew ??= { todo: [], batches: [], wait: 0, since: 0, own: false, still: false };
    const { crew } = this;
    crew.since += dt;
    if ((crew.wait -= dt) > 0) return;
    const shares = this.brew.shares();
    const { result } = this;
    const move = nextMove({
      todo: crew.todo, more: crew.batches.length > 0, since: crew.since, stars: result?.stars ?? 0, own: crew.own, right: result?.recipe === this.recipe, enough: this.canBottle,
      unmixed: shares[0]! + shares[1]! + shares[2]!, still: crew.still,
    });
    if (move.type === "refill" || move.type === "add") {
      // Lo que haya dentro cuenta como caldo: echan la receta entera.
      if (move.type === "refill") [crew.batches, crew.own, crew.still] = [[...this.recipe.steps], true, isStill(this.recipe)];
      crew.todo = loose(crew.batches.shift()!);
      for (let i = crew.todo.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [crew.todo[i], crew.todo[j]] = [crew.todo[j]!, crew.todo[i]!];
      }
      crew.since = 0;
    } else if (move.type === "pour") {
      crew.todo.shift();
      crew.wait = CREW.pour * (this.amulets.has("vela") ? CHARMS.candle : 1);
      // Las vetas, cada tinta por su lado.
      const [angle, far] = crew.still ? [((move.ink + this.random()) / 3) * 2 * Math.PI, 17] : [this.random() * 2 * Math.PI, 11];
      this.pours.push({ ink: move.ink, x: MIDDLE + far * Math.cos(angle), y: MIDDLE + far * Math.sin(angle), left: MEASURE });
      this.happened.push({ type: "pour", ink: move.ink });
    } else if (move.type === "stir") {
      this.whirl(CREW.stir, CREW.speed, WIDE);
      crew.wait = CREW.stir + (this.boss === "retama" ? BOSS.retama.rest : CREW.rest);
    } else if (move.type === "wait") {
      crew.wait = 1;
    } else {
      const bottle = this.cork(this.alone);
      if (bottle) this.happened.push({ type: "bottled", bottled: this.drink(bottle) });
      this.crew = { todo: [], batches: [], wait: CREW.gape, since: 0, own: false, still: false };
    }
  }
  /** Lo que tardan y ganan con la receta del atril, tal como está ahora la mesa. */
  private get solo() {
    const { recipe, boss, amulets } = this;
    const { seconds, earned, pays, three } = SOLO[this.broth_][recipe.kind];
    const stirred = recipe.kind !== "pura" && !isStill(recipe);
    const candle = amulets.has("vela") ? totalOf(recipe).reduce((a, b) => a + b) * CREW.pour * (1 - CHARMS.candle) : 0;
    const seal = amulets.has("lacre") ? 1 + three * (CHARMS.seal - 1) : 1;
    return {
      seconds: seconds * (boss === "retama" && stirred ? RETAMA_HASTE : 1) - candle,
      earned,
      pays: pays * worth(recipe) * seal * this.charm(recipe, 2) * this.alone * (amulets.has("trebol") ? LUCK : 1),
    };
  }

  /** Lo que habrían hecho solas, por la cuenta de cada poción: paso a paso serían minutos de cálculo. */
  away(seconds: number): { sparks: number; bottles: number; fresh: number; rest: number } {
    const [before, known] = [this.sparks, this.found.size];
    let [left, bottles] = [Math.min(seconds, AWAY_CAP_S), 0];
    this.sparks += this.production() * Math.min(left, 60);
    this.rest(seconds);
    for (;;) {
      const { recipe, solo } = this;
      if (left < solo.seconds) break;
      left -= solo.seconds;
      const first = !this.made.has(recipe.id);
      this.sparks += (solo.earned + solo.pays * (first ? FIRST_PAYS : 1)) * this.boost;
      this.discover(recipe, this.random() < SOLO[this.broth_][recipe.kind].two ? MOON_STARS : 1);
      bottles++;
    }
    this.bottles += bottles;
    for (const ink of INKS) this.jars[ink] = Math.min(this.jarMax, this.jars[ink] + seconds / this.recharge);
    return { sparks: this.sparks - before, bottles, fresh: this.found.size - known, rest: left };
  }

  // --- Partida ---
  toSave(now: number) {
    const { sparks, moon, bottles, levels, jars, found, made, recipe, pinned, brew, boss, amulets, covens, broth, cat } = this;
    return {
      guardada: now, destellos: sparks, luna: moon, botellas: bottles, niveles: { ...levels }, frascos: INKS.map((ink) => jars[ink]),
      pociones: Object.fromEntries(found), hechas: Object.fromEntries(made), descanso: this.rested, receta: recipe.id, fijada: pinned, caldero: brew.toSave(),
      manda: boss, amuletos: [...amulets], aquelarres: covens, caldo: broth, gato: cat.waiting,
      corchadas: this.corked.map(({ recipe: r, stars, pays }) => [r?.id ?? null, stars, pays] as [string | null, number, number]), reacciones: Object.fromEntries(this.reactions),
    };
  }
  private load(data: unknown): void {
    const d = data as ReturnType<Game["toSave"]>;
    const number = (value: unknown, max = Infinity): number => {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > max) throw new Error("La partida tiene un número imposible");
      return value;
    };
    const whole = (value: unknown, max?: number): number => {
      if (!Number.isInteger(value)) throw new Error("La partida tiene un número a medias");
      return number(value, max);
    };
    this.sparks = number(d.destellos);
    this.moon = whole(d.luna, MOONS.length);
    this.bottles = whole(d.botellas);
    for (const id of UPGRADE_IDS) this.levels[id] = whole(d.niveles[id]);
    if (d.manda !== null && !WITCH_IDS.includes(d.manda)) throw new Error("Manda una bruja que no existe");
    this.boss = d.manda;
    if (!Array.isArray(d.amuletos) || d.amuletos.some((id) => !AMULET_IDS.includes(id))) throw new Error("La partida tiene un amuleto que no existe");
    this.amulets = new Set(d.amuletos);
    this.covens = whole(d.aquelarres);
    if (!Object.hasOwn(BROTHS, d.caldo)) throw new Error("La partida tiene un caldo que no existe");
    this.broth = d.caldo;
    this.cat = new Cat(this.random, number(d.gato, CAT.every[1]));
    INKS.forEach((ink, i) => (this.jars[ink] = number(d.frascos[i], this.jarMax)));
    for (const [notes, saved] of [[this.found, d.pociones], [this.made, d.hechas]] as const) {
      for (const [id, stars] of Object.entries(saved)) {
        if (!recipeOf(id) || whole(stars, 3) < 1) throw new Error("La partida tiene una poción que no existe");
        notes.set(id, stars as Stars);
      }
    }
    const recipe = this.open.find((r) => r.id === d.receta);
    if (!this.moon || !recipe) throw new Error("La receta no es de esta luna");
    this.recipe = recipe;
    this.pinned = d.fijada === true;
    this.brew.load(d.caldero);
    this.rested = number(d.descanso, REST.seconds);
    this.savedAt = number(d.guardada);
    this.pace = this.production();
    for (const [id, bits] of Object.entries(d.reacciones)) {
      if (!REACTION_IDS.includes(id as ReactionId)) throw new Error("La partida tiene una reacción que no existe");
      this.reactions.set(id as ReactionId, whole(bits, 2 ** DRINKER_IDS.length - 1));
    }
    if (!Array.isArray(d.corchadas)) throw new Error("La partida no tiene bien las botellas");
    // Lo que quedó sin beber se lo han bebido entre tanto.
    for (const [id, stars, pays] of d.corchadas) {
      const made = id === null ? null : recipeOf(id);
      if (made === undefined || (made && whole(stars, 3) < 1)) throw new Error("La partida tiene una botella que no existe");
      this.drink({ recipe: made, stars: stars as Stars, pays: number(pays), lucky: false, whiskers: false });
    }
  }
}
