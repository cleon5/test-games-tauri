import Decimal from "break_infinity.js";
import {
  BASE_WIDTH, brightness, CELL, CHALK, CLOUD, cloudFlow, COLS, cost, DEATH_RETURN, density, ELEMENTS_PER_MASS, FINGER, FIRST_GRAINS, flow,
  HIGH, HOLE_MASS, HOLE_REACH, HOLE_SECONDS, LENS, lifetime, MASS_PER_GRAIN, MATCHES, NARROWEST, NEBULA_BONUS, NEBULA_GRAINS, PIN_BELOW,
  PLANET_ELEMENTS, PLANETS_AT, PLANETS_PER_STAR, PRIZE, ROWS, SLIDE_SPEED, STAR_MASS, starRadius, SUPERNOVA_MASS, TOUCH, UPGRADE_IDS, UPGRADES,
  WIDEST, widest,
} from "./balance.ts";
import type { Currency, UpgradeId } from "./balance.ts";
import { cellOf, colOf, Dust, Field, type Finger, rowOf, type Spot } from "./dust.ts";
import { FIELDS, type GameData, readSave, RECENT_MINUTES } from "./save.ts";

export const STEP_SECONDS = 0.1;
/** Un movimiento más corto que esto no merece la pena: se suma al siguiente. */
const SHORTEST_MOVE = 0.02;
/** Ninguna estrella nace a menos de estas unidades de otra. */
const STAR_GAP = 2.5 * CELL;
/** Con menos historia que esta, una ausencia se paga según lo que produce la caja ahora. */
const MINUTE = 60 - 1e-6;
const CURRENCIES: Currency[] = ["mass", "energy", "elements"];

export interface Star extends Spot {
  mass: number;
  /** Parte de su vida ya gastada, de 0 a 1. */
  spent: number;
  /** Clavada con una chincheta: ni envejece, ni crece, ni atrae polvo. */
  fixed?: boolean;
  /** La estalla el jugador: no deja agujero negro. */
  released?: boolean;
}

export interface Planet {
  star: Star | null;
  /** Último sitio de su estrella: desde ahí busca otra. */
  x: number;
  y: number;
  /** Preso del agujero negro hasta que se evapore. */
  held: boolean;
}

export interface Hole extends Spot {
  left: number;
}

export interface Prize extends Spot {
  kind: "lit" | "burst";
  gained: Record<Currency, Decimal>;
}

export interface Events {
  born: Star[];
  died: Star[];
  /** De las muertas, las que estallaron, y los elementos que dieron. */
  burst: Star[];
  elements: number;
  /** Las que quedan tras fundirse dos al cerrar el cajón. */
  merged: Star[];
  prizes: Prize[];
  /** Segundos que avanzó el polvo en este paso: menos si `stir` se adelantó. */
  moved: number;
}

const clamp = (n: number, least: number, most: number) => Math.min(most, Math.max(least, n));
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export class Game {
  mass = new Decimal(0);
  energy = new Decimal(0);
  elements = new Decimal(0);
  levels: Record<UpgradeId, number> = { polvo: 0, denso: 0, gravedad: 0, nuclear: 0, oscura: 0, planeta: 0, estable: 0 };
  born = 0;
  supernovas = 0;
  planetsOpen = false;
  planets: Planet[] = [];
  hole: Hole | null = null;
  savedAt: number | null = null;
  readonly dust = new Dust();
  stars: Star[] = [];
  /** Masa por segundo. */
  massRate = 0;

  /** Ancho del cajón, el que tenía en el movimiento anterior y al que va. */
  width = BASE_WIDTH;
  fromWidth = BASE_WIDTH;
  target = BASE_WIDTH;
  /** Sobre la caja, o `null` si descansan en la mesa. */
  magnet: Spot | null = null;
  lens: Spot | null = null;
  finger: Finger | null = null;
  matches = MATCHES.count;
  /** Segundos que le quedan a la cerilla encendida. */
  burning = 0;

  private readonly field = new Field();
  private readonly random: () => number;
  private owed = 0;
  private cloud = 0;
  /** Lo que el polvo ya avanzó con `stir` y `step` aún no contó. */
  private ahead = 0;
  private regrown = 0;
  /** Granos que le quedan por soltar a la tiza, y segundos que lleva raspando. */
  private crumbs = 0;
  private scraping = 0;
  private sinceLit = Infinity;
  /** En este minuto metiste la mano. */
  private touched = false;
  private recent: number[][] = [];
  private calm: number[][] = [];
  /** Lo que pasó desde el último `step`. */
  private news: Omit<Events, "elements" | "moved"> = { born: [], died: [], burst: [], merged: [], prizes: [] };

  constructor(random: () => number, data?: unknown) {
    this.random = random;
    if (data !== undefined) this.restore(readSave(data));
    else for (let i = 0; i < FIRST_GRAINS; i++) this.drift();
    this.measure();
  }

  /** Avanza una décima de segundo. */
  step(): Events {
    this.owed += flow(this.levels.polvo, this.pulling) * STEP_SECONDS;
    for (; this.owed >= 1; this.owed--) this.drift();
    this.cloud += cloudFlow(this.opening, this.pulling) * STEP_SECONDS;
    for (; this.cloud >= CLOUD.grains; this.cloud -= CLOUD.grains) this.arrive();
    this.scrape();
    this.tendMatches();
    this.measure();
    const left = STEP_SECONDS - this.ahead;
    const moved = left > SHORTEST_MOVE ? left : 0;
    if (moved) this.sweep(moved);
    this.ahead = moved - left;
    this.ignite();
    const energy = this.energyRate * STEP_SECONDS;
    const mass = this.massRate * STEP_SECONDS;
    if (this.hole && (this.hole.left -= STEP_SECONDS) <= 0) this.evaporate();
    this.age();
    this.settle();
    const { news } = this;
    this.news = { born: [], died: [], burst: [], merged: [], prizes: [] };
    const thrown = news.burst.reduce((sum, s) => sum + s.mass * ELEMENTS_PER_MASS, 0) * this.richness;
    this.energy = this.energy.add(energy);
    this.mass = this.mass.add(mass);
    this.elements = this.elements.add(thrown + this.planetRate * STEP_SECONDS);
    this.supernovas += news.burst.length;
    if (this.elements.gte(PLANETS_AT)) this.planetsOpen = true;
    this.remember(mass, energy, thrown);
    return { ...news, elements: thrown, moved };
  }

  /** Mueve solo el polvo y el cajón, para que sigan al dedo. El `step` siguiente descuenta lo avanzado; si va muy tarde, espera. */
  stir(seconds: number): boolean {
    if (this.ahead >= STEP_SECONDS) return false;
    this.measure();
    this.sweep(seconds);
    this.ahead += seconds;
    return true;
  }

  /** Con el dedo o el cajón en marcha conviene llamar a `stir` entre pasos. */
  get lively(): boolean {
    return this.finger !== null || this.width !== this.target;
  }

  /** Granos en cada celda la última vez que se contó. */
  get density(): Uint16Array {
    return this.field.density;
  }

  /** Lo que multiplica Materia densa. */
  get richness(): number {
    return density(this.levels.denso);
  }

  /** Etapa a la que ha llegado la partida. */
  get stage(): number {
    return this.planetsOpen ? 5 : this.supernovas ? 4 : this.born ? 3 : 1;
  }

  /** Energía por segundo. */
  get energyRate(): number {
    return this.stars.reduce((sum, s) => sum + brightness(s.mass, this.heat) * (this.under(s) ? LENS.energy : 1), 0) * this.richness;
  }

  /** Elementos por segundo de los planetas con estrella. */
  get planetRate(): number {
    return this.planets.filter((p) => p.star).length * PLANET_ELEMENTS * this.richness;
  }

  /** Producción media por segundo de los últimos minutos. */
  get average(): Record<Currency, number> {
    return this.mean(this.recent);
  }

  /** Paga una ausencia según los minutos en los que no metiste la mano. La caja queda como estaba. */
  away(seconds: number): Record<Currency, Decimal> {
    this.finger = null;
    return this.earn(this.mean(this.calm), seconds);
  }

  // ---------- El cajón ----------

  get widest(): number {
    return widest(this.levels.oscura);
  }

  /** Niveles de Energía oscura que se notan: los del trozo de cajón que tienes fuera. */
  get opening(): number {
    return clamp(((this.width - BASE_WIDTH) / (WIDEST - BASE_WIDTH)) * UPGRADES.oscura.max, 0, this.levels.oscura);
  }

  slideTo(width: number): void {
    this.target = clamp(width, NARROWEST, this.widest);
  }

  /** Mover la caja sacude el polvo, en unidades por segundo. Las estrellas pesan demasiado. */
  shake(vx: number, vy: number): void {
    const { dust, random } = this;
    this.touched = true;
    for (let i = 0; i < dust.count; i++) {
      const loose = 0.6 + 0.8 * random();
      dust.vx[i]! -= vx * loose;
      dust.vy[i]! -= vy * loose;
    }
  }

  // ---------- Imán y lupa ----------

  /** Nivel del imán, si está sobre la caja. */
  private get pulling(): number {
    return this.magnet ? this.levels.gravedad : 0;
  }

  /** Nivel de la lupa, si está sobre la caja. */
  private get heat(): number {
    return this.lens ? this.levels.nuclear : 0;
  }

  /** Si tiene la lupa justo encima. */
  under(star: Spot): boolean {
    return this.lens !== null && this.levels.nuclear > 0 && gap(star, this.lens) < LENS.reach;
  }

  /** Pone el imán (gravedad) o la lupa (nuclear) sobre la caja, o con `null` los deja en la mesa. */
  place(id: "gravedad" | "nuclear", spot: Spot | null): boolean {
    if (!this.levels[id]) return false;
    this[id === "gravedad" ? "magnet" : "lens"] = spot && { x: clamp(spot.x, 0, this.width), y: clamp(spot.y, 0, HIGH) };
    return true;
  }

  // ---------- Cerillas ----------

  strikeMatch(): boolean {
    if (!this.matches || this.burning) return false;
    this.matches--;
    this.burning = MATCHES.burns;
    return true;
  }

  /** Acerca la cerilla encendida. Si prende algo, se gasta. */
  touchFlame(x: number, y: number): "nube" | "estrella" | null {
    if (!this.burning) return null;
    const at = { x, y };
    const big = this.stars.find((s) => !s.fixed && s.mass >= SUPERNOVA_MASS && gap(s, at) < MATCHES.star);
    if (big) {
      Object.assign(big, { released: true, spent: 1 });
      this.reward("burst", big);
    } else {
      if (this.stars.some((s) => gap(s, at) < MATCHES.reach)) return null;
      const fuel = this.dust.coldNear(at, MATCHES.reach);
      if (fuel.length < MATCHES.grains) return null;
      this.reward("lit", this.kindle(fuel));
    }
    this.burning = 0;
    this.touched = true;
    return big ? "estrella" : "nube";
  }

  /** Nubes que una cerilla puede prender, de izquierda a derecha. */
  clouds(): Spot[] {
    const cells = this.countCold();
    const spots: Spot[] = [];
    const order = [...cells.keys()].filter((k) => cells[k]).sort((a, b) => this.nearby(cells, b) - this.nearby(cells, a));
    for (const k of order.slice(0, 120)) {
      const at = { x: ((k % COLS) + 0.5) * CELL, y: (Math.floor(k / COLS) + 0.5) * CELL };
      if (spots.some((s) => gap(s, at) < 2 * MATCHES.reach) || this.stars.some((s) => gap(s, at) < MATCHES.reach)) continue;
      if (this.dust.coldNear(at, MATCHES.reach).length >= MATCHES.grains) spots.push(at);
    }
    return spots.slice(0, 6).sort((a, b) => a.x - b.x);
  }

  /** Polvo frío junto a un punto: con `STAR_MASS` nace una estrella. */
  around(x: number, y: number): number {
    return this.nearby(this.countCold(), cellOf(x, y));
  }

  /** Si hay una estrella tan cerca que ahí no puede nacer otra. Las clavadas no estorban. */
  crowded(at: Spot): boolean {
    return this.stars.some((s) => !s.fixed && gap(s, at) < STAR_GAP);
  }

  /** Dónde raspa la tiza en este momento, o `null`. */
  get chalk(): Spot | null {
    if (!this.crumbs) return null;
    // Tres pasadas en zigzag por el centro de la caja.
    const t = (this.scraping % CHALK.seconds) / CHALK.seconds;
    const swing = Math.abs(((t * 3) % 2) - 1);
    return { x: this.width * (0.32 + 0.36 * swing), y: HIGH * (0.25 + 0.5 * t) };
  }

  // ---------- Chinchetas ----------

  get freeStabilizers(): number {
    return this.levels.estable - this.stars.filter((s) => s.fixed).length;
  }

  /** Si una chincheta puede sujetarla, tengas o no alguna. */
  canHold(star: Star): boolean {
    return this.stars.includes(star) && !star.fixed && star.mass >= SUPERNOVA_MASS && star.mass < PIN_BELOW;
  }

  canToggle(star: Star): boolean {
    return star.fixed ? this.stars.includes(star) : this.freeStabilizers > 0 && this.canHold(star);
  }

  /** Clava una estrella grande; si ya lo estaba, la suelta y estalla en el paso siguiente. */
  toggle(star: Star): boolean {
    if (!this.canToggle(star)) return false;
    if (star.fixed) {
      Object.assign(star, { fixed: false, released: true, spent: 1 });
      this.touched = true;
    } else star.fixed = true;
    return true;
  }

  // ---------- Compras ----------

  isOpen(id: UpgradeId): boolean {
    return this.stage >= UPGRADES[id].stage;
  }

  nextCost(id: UpgradeId): number | null {
    return cost(id, this.levels[id]);
  }

  canBuy(id: UpgradeId): boolean {
    const price = this.nextCost(id);
    return price !== null && this.isOpen(id) && this[UPGRADES[id].currency].gte(price);
  }

  hasRoom(star: Star): boolean {
    return this.planets.filter((p) => p.star === star).length < PLANETS_PER_STAR;
  }

  /** `star` elige dónde va un planeta; sin ella, busca sitio solo. */
  buy(id: UpgradeId, star?: Star): boolean {
    if (!this.canBuy(id) || (star && !this.hasRoom(star))) return false;
    const { currency } = UPGRADES[id];
    this[currency] = this[currency].sub(this.nextCost(id)!);
    const open = this.target >= this.widest;
    this.levels[id]++;
    if (id === "polvo") this.crumbs += CHALK.grains;
    // El cajón sigue a la compra, salvo que lo hayas cerrado un poco.
    else if (id === "oscura" && open) this.slideTo(this.widest);
    else if (id === "planeta") {
      const { random } = this;
      this.planets.push({ star: star ?? null, x: star?.x ?? random() * this.width, y: star?.y ?? random() * HIGH, held: false });
    } else if ((id === "gravedad" || id === "nuclear") && this.levels[id] === 1) this.place(id, { x: this.width / 2, y: HIGH / 2 });
    return true;
  }

  toSave(now = Date.now()): GameData {
    const { dust, magnet, lens, hole } = this;
    const tenths = (n: number) => Math.round(n * 10);
    const round = (n: number) => Math.round(n * 1000) / 1000;
    const history = (rows: number[][]) => rows.map((row) => row.map((n) => Number(n.toPrecision(6))));
    const grains: number[] = [];
    for (let i = 0; i < dust.count; i++) {
      grains.push(...[dust.x[i]!, dust.y[i]!, dust.vx[i]!, dust.vy[i]!, dust.hot[i]!].map(tenths));
    }
    return {
      mass: this.mass.toString(),
      energy: this.energy.toString(),
      elements: this.elements.toString(),
      levels: { ...this.levels },
      born: this.born,
      supernovas: this.supernovas,
      planetsOpen: this.planetsOpen,
      grains,
      stars: this.stars.map((s) => [round(s.x), round(s.y), s.mass, Math.min(1, round(s.spent)), Number(!!s.fixed)]),
      planets: this.planets.map((p) => [p.star ? this.stars.indexOf(p.star) : -1, round(p.x), round(p.y), Number(p.held)]),
      hole: hole && [hole.x, hole.y, hole.left].map(round),
      magnet: magnet && [magnet.x, magnet.y].map(round),
      lens: lens && [lens.x, lens.y].map(round),
      width: round(this.target),
      recent: history(this.recent),
      calm: history(this.calm),
      savedAt: now,
    };
  }

  // ---------- Por dentro ----------

  private drift(): void {
    const { random } = this;
    this.dust.add(random() * this.width, random() * HIGH, (random() - 0.5) * 2, (random() - 0.5) * 2);
  }

  /** Con el cajón más abierto llegan nubes apretadas de fuera. */
  private arrive(): void {
    const { random } = this;
    const middle = (top: number) => CLOUD.margin + (top - 2 * CLOUD.margin) * random();
    const [x, y] = [middle(this.width), middle(HIGH)];
    for (let i = 0; i < CLOUD.grains; i++) {
      const angle = random() * 2 * Math.PI;
      const away = CLOUD.radius * Math.sqrt(random());
      this.dust.add(x + away * Math.cos(angle), y + away * Math.sin(angle), (random() - 0.5) * 2, (random() - 0.5) * 2);
    }
  }

  private scrape(): void {
    const { chalk, random } = this;
    if (!chalk) return;
    for (let i = 0; i < (CHALK.grains * STEP_SECONDS) / CHALK.seconds && this.crumbs; i++, this.crumbs--) {
      const near = (n: number, top: number) => clamp(n + (random() - 0.5) * 6, 0, top);
      this.dust.add(near(chalk.x, this.width), near(chalk.y, HIGH), (random() - 0.5) * 6, (random() - 0.5) * 6);
    }
    this.scraping = this.crumbs ? this.scraping + STEP_SECONDS : 0;
  }

  private tendMatches(): void {
    this.sinceLit += STEP_SECONDS;
    // Los restos de sumar décimas no cuentan como un paso más.
    this.burning = this.burning > STEP_SECONDS * 1.5 ? this.burning - STEP_SECONDS : 0;
    if (this.matches >= MATCHES.count) return;
    this.regrown += STEP_SECONDS;
    if (this.regrown < MATCHES.every) return;
    this.regrown = 0;
    this.matches++;
  }

  /** Cuenta el polvo de cada celda y lo que produce. */
  private measure(): void {
    this.field.measure(this.dust);
    let worth = 0;
    for (const grains of this.field.density) worth += grains >= NEBULA_GRAINS ? grains * NEBULA_BONUS : grains;
    this.massRate = worth * MASS_PER_GRAIN * this.richness;
  }

  /** Mueve el cajón y el polvo, y deja que las estrellas y el agujero se traguen lo que tocan. */
  private sweep(dt: number): void {
    const { dust, finger, magnet, random } = this;
    this.fromWidth = this.width;
    this.width += clamp(this.target - this.width, -SLIDE_SPEED * dt, SLIDE_SPEED * dt);
    if (finger || this.width < this.fromWidth) this.touched = true;
    this.field.attract(this.stars.filter((s) => !s.fixed));
    this.field.move(dust, dt, { width: this.width, finger, magnet, random });
    this.squeeze();
    if (this.hole) {
      const { x, y } = this.hole;
      for (let i = dust.count - 1; i >= 0; i--) if ((dust.x[i]! - x) ** 2 + (dust.y[i]! - y) ** 2 < HOLE_REACH ** 2) dust.remove(i);
    }
    this.feed();
  }

  /** La funda empuja lo que alcanza. Al cerrar el cajón, las estrellas que empuja y se tocan se hacen una. */
  private squeeze(): void {
    const { width } = this;
    for (const thing of [this.hole, this.magnet, this.lens]) if (thing) thing.x = Math.min(thing.x, width);
    const pushed: Star[] = [];
    for (const star of this.stars) {
      const edge = Math.max(0, width - starRadius(star.mass) - 1);
      if (star.x <= edge) continue;
      star.x = edge;
      if (width < this.fromWidth) pushed.push(star);
    }
    for (const first of pushed) {
      let star = first;
      while (!star.fixed && !star.released && this.stars.includes(star)) {
        const other = this.stars.find((s) =>
          s !== star && !s.fixed && !s.released && gap(s, star) < TOUCH * (starRadius(s.mass) + starRadius(star.mass)));
        if (!other) break;
        star = this.merge(star, other);
      }
    }
  }

  /** Queda la más pesada, en su sitio. */
  private merge(a: Star, b: Star): Star {
    const [kept, lost] = a.mass >= b.mass ? [a, b] : [b, a];
    kept.spent = (kept.spent * kept.mass + lost.spent * lost.mass) / (kept.mass + lost.mass);
    kept.mass += lost.mass;
    this.stars = this.stars.filter((s) => s !== lost);
    for (const planet of this.planets) if (planet.star === lost) Object.assign(planet, { star: null, x: lost.x, y: lost.y });
    if (!this.news.merged.includes(kept)) this.news.merged.push(kept);
    return kept;
  }

  /** Las estrellas tragan el polvo que las toca. */
  private feed(): void {
    const { dust } = this;
    for (const star of this.stars) {
      if (star.fixed) continue;
      // Distancias al cuadrado: con miles de granos por estrella, la raíz se llevaba casi todo el tiempo del paso.
      let reach = starRadius(star.mass) ** 2;
      for (let i = dust.count - 1; i >= 0; i--) {
        const dx = dust.x[i]! - star.x;
        const dy = dust.y[i]! - star.y;
        if (dx * dx + dy * dy >= reach) continue;
        dust.remove(i);
        star.mass++;
        reach = starRadius(star.mass) ** 2;
      }
    }
  }

  /** Granos fríos de cada celda. */
  private countCold(): Uint16Array {
    const { dust } = this;
    const cold = new Uint16Array(ROWS * COLS);
    for (let i = 0; i < dust.count; i++) if (!dust.hot[i]) cold[cellOf(dust.x[i]!, dust.y[i]!)]!++;
    return cold;
  }

  /** Los de una celda y las ocho que la rodean. */
  private nearby(cells: Uint16Array, k: number): number {
    const [row, col] = [Math.floor(k / COLS), k % COLS];
    let sum = 0;
    for (let r = Math.max(0, row - 1); r <= Math.min(ROWS - 1, row + 1); r++) {
      for (let c = Math.max(0, col - 1); c <= Math.min(COLS - 1, col + 1); c++) sum += cells[r * COLS + c]!;
    }
    return sum;
  }

  /** Donde 3 × 3 celdas reúnen polvo frío suficiente, nace una estrella que lo consume. */
  private ignite(): void {
    const { dust, finger } = this;
    const cold = this.countCold();
    for (let row = 1; row < ROWS - 1; row++) {
      for (let col = 1; col < COLS - 1; col++) {
        if (this.nearby(cold, row * COLS + col) < STAR_MASS) continue;
        const fuel: number[] = [];
        const at = { x: 0, y: 0 };
        for (let i = dust.count - 1; i >= 0; i--) {
          if (dust.hot[i] || Math.abs(colOf(dust.x[i]!) - col) > 1 || Math.abs(rowOf(dust.y[i]!) - row) > 1) continue;
          at.x += dust.x[i]!;
          at.y += dust.y[i]!;
          fuel.push(i);
        }
        at.x /= fuel.length;
        at.y /= fuel.length;
        if (this.crowded(at)) continue;
        for (const i of fuel) cold[cellOf(dust.x[i]!, dust.y[i]!)]!--;
        const star = this.kindle(fuel);
        if (finger && gap(star, finger) < FINGER.lights) this.reward("lit", star);
      }
    }
  }

  /** Hace una estrella con esos granos. */
  private kindle(fuel: number[]): Star {
    const mass = fuel.length;
    const star: Star = { ...this.dust.gather(fuel), mass, spent: 0 };
    this.stars.push(star);
    this.born++;
    this.news.born.push(star);
    return star;
  }

  /** Al agotarse, una estrella devuelve parte de su masa como polvo caliente. */
  private age(): void {
    for (const star of this.stars) {
      if (!star.fixed) star.spent += STEP_SECONDS / (lifetime(star.mass, this.heat) * (this.under(star) ? LENS.life : 1));
    }
    const died = this.stars.filter((s) => s.spent >= 1);
    if (!died.length) return;
    this.stars = this.stars.filter((s) => s.spent < 1);
    for (const star of died) {
      const collapses = star.mass >= HOLE_MASS && !star.released && !this.hole;
      if (collapses) this.hole = { x: star.x, y: star.y, left: HOLE_SECONDS };
      else if (star.mass >= SUPERNOVA_MASS) this.news.burst.push(star);
      for (const planet of this.planets) {
        if (planet.star === star) Object.assign(planet, { star: null, x: star.x, y: star.y, held: collapses });
      }
      this.dust.throwFrom(star, Math.round(star.mass * DEATH_RETURN), this.random);
    }
    this.news.died.push(...died);
  }

  private evaporate(): void {
    this.hole = null;
    for (const planet of this.planets) planet.held = false;
  }

  /** Cada planeta suelto pasa a la estrella más cercana con sitio. */
  private settle(): void {
    for (const planet of this.planets) {
      if (planet.star || planet.held) continue;
      const room = this.stars.filter((s) => this.hasRoom(s));
      if (!room.length) return;
      planet.star = room.reduce((a, b) => (gap(b, planet) < gap(a, planet) ? b : a));
    }
  }

  private mean(rows: number[][]): Record<Currency, number> {
    const [seconds, mass, energy, thrown] = rows.reduce((sum, row) => sum.map((n, i) => n + row[i]!), [0, 0, 0, 0]) as [number, number, number, number];
    if (seconds < MINUTE) return { mass: this.massRate, energy: this.energyRate, elements: this.planetRate };
    const each = this.richness / seconds;
    return { mass: mass * each, energy: energy * each, elements: thrown * each + this.planetRate };
  }

  private earn(rates: Record<Currency, number>, seconds: number): Record<Currency, Decimal> {
    const gained = Object.fromEntries(CURRENCIES.map((c) => [c, new Decimal(rates[c] * seconds)])) as Record<Currency, Decimal>;
    for (const c of CURRENCIES) this[c] = this[c].add(gained[c]);
    return gained;
  }

  private reward(kind: Prize["kind"], { x, y }: Spot): void {
    if (kind === "lit") {
      if (this.sinceLit < PRIZE.gap) return;
      this.sinceLit = 0;
    }
    // La mejor de las dos: barrer baja los elementos un rato, y no debe abaratar el premio por hacerlo.
    const [now, calm] = [this.average, this.mean(this.calm)];
    const rates = Object.fromEntries(CURRENCIES.map((c) => [c, Math.max(now[c], calm[c])])) as Record<Currency, number>;
    this.news.prizes.push({ kind, x, y, gained: this.earn(rates, PRIZE[kind]) });
  }

  private remember(mass: number, energy: number, thrown: number): void {
    let row = this.recent.at(-1);
    if (!row || row[0]! >= MINUTE) {
      row = [0, 0, 0, 0];
      this.recent.push(row);
      if (this.recent.length > RECENT_MINUTES) this.recent.shift();
    }
    [STEP_SECONDS, mass / this.richness, energy / this.richness, thrown / this.richness].forEach((n, i) => (row[i]! += n));
    if (row[0]! < MINUTE) return;
    if (!this.touched) this.calm.push([...row]);
    if (this.calm.length > RECENT_MINUTES) this.calm.shift();
    this.touched = false;
  }

  private restore(d: GameData): void {
    for (const c of CURRENCIES) this[c] = new Decimal(d[c]);
    for (const id of UPGRADE_IDS) this.levels[id] = d.levels[id];
    this.born = d.born;
    this.supernovas = d.supernovas;
    this.planetsOpen = d.planetsOpen;
    this.savedAt = d.savedAt;
    this.width = this.fromWidth = this.target = d.width;
    this.recent = d.recent.map((row) => [...row]);
    this.calm = d.calm.map((row) => [...row]);
    // De un minuto a medias no se sabe si metiste la mano.
    this.touched = d.recent.length > 0 && d.recent.at(-1)![0]! < MINUTE;
    for (let i = 0; i < d.grains.length; i += FIELDS) {
      const [x, y, vx, vy, hot] = d.grains.slice(i, i + FIELDS).map((n) => n / 10) as [number, number, number, number, number];
      this.dust.add(Math.min(x, d.width), Math.min(y, HIGH), vx, vy, Math.max(0, hot));
    }
    this.stars = (d.stars as [number, number, number, number, number][])
      .map(([x, y, mass, spent, fixed]) => ({ x, y, mass, spent, fixed: fixed === 1 }));
    this.planets = (d.planets as [number, number, number, number][])
      .map(([star, x, y, held]) => ({ star: this.stars[star] ?? null, x, y, held: held === 1 && d.hole !== null }));
    if (d.hole) this.hole = { x: d.hole[0]!, y: d.hole[1]!, left: d.hole[2]! };
    if (d.magnet) this.magnet = { x: d.magnet[0]!, y: d.magnet[1]! };
    if (d.lens) this.lens = { x: d.lens[0]!, y: d.lens[1]! };
  }
}
