import {
  ACT_IDS, ACTS, BLOW, COOKIE, CUP_IDS, CUPS, DROP, ERAS, GROWTH, LAST_ERA, NEWS_S, PARTY, PATH_INFO, PATHS, POSO, PULSE_S,
  RESOURCES, SIP, SPOON, SPOON_S, TECHS, upgradeCost, UPGRADE_IDS, UPGRADES, WAR, YIELDS, YOUNG,
  type ActId, type Boost, type CupId, type Path, type Resource, type Stat, type Tech, type UpgradeId,
} from "./balance.ts";
import { chronicle, eraStory, legendOf, newCast, tell, type Cast, type StoryId } from "./chronicles.ts";
import { Mold, N } from "./mold.ts";

export interface Story {
  year: number;
  text: string;
}
export interface Legend {
  name: string;
  fate: string;
  cup: CupId;
  paths: Path[];
  years: number;
  posos: number;
}
export type Stock = Record<Resource, number>;
export type Happening =
  | { type: "pulse"; grown: number }
  | { type: "news"; story: Story }
  | { type: "war" | "party" | "bloom"; x: number; y: number }
  | { type: "spoon"; phase: "comes" | "stirs" | "leaves" | "flees" }
  | { type: "sip" }
  | { type: "crumbled" };

const KEEP_NEWS = 60;
const FORGET_TEMPLATES = 24;
/** Las torpezas repetidas no llenan el periódico. */
const ACT_NEWS_S = 100;
const FIRST_NEWS_S = 50;

const nothing = (): Stock => ({ esporas: 0, cultura: 0, ciencia: 0 });
const between = ([from, to]: readonly [number, number], random: () => number) => from + (to - from) * random();

export class Game {
  readonly mold = new Mold();
  readonly random: () => number;
  cup: CupId = "cafe";
  era = 1;
  /** Un camino por era, desde la segunda. */
  paths: Path[] = [];
  stock: Stock = nothing();
  levels: Record<UpgradeId, number> = { azucar: 0, vela: 0 };
  techs = new Set<string>();
  charges: Record<ActId, number> = { gota: 2, soplo: 1, galleta: 0 };
  cookies = 0;
  legends: Legend[] = [];
  news: Story[] = [];
  cast: Cast;
  /** Segundos que lleva esta taza. */
  clock = 0;
  /** Lo que queda de fiesta: todo rinde el doble. */
  party = 0;
  spoon: { phase: "comes" | "stirs"; left: number } | null = null;
  savedAt: number | null = null;
  private toPulse = PULSE_S;
  private toNews = FIRST_NEWS_S;
  private toSpoon: number;
  private toSip = 0;
  private toActNews = 0;
  private recent: number[] = [];
  private happened: Happening[] = [];

  constructor(random: () => number, data?: unknown) {
    this.random = random;
    this.cast = newCast(random);
    this.toSpoon = between(SPOON_S, random);
    if (data === undefined) this.pour("cafe");
    else this.load(data);
  }

  /** Taza nueva. No toca las leyendas. */
  private pour(cup: CupId): void {
    const { random, mold } = this;
    const rule = CUPS[cup];
    this.cup = cup;
    this.era = 1;
    this.paths = [];
    this.stock = nothing();
    this.levels = { azucar: 0, vela: 0 };
    this.techs = new Set();
    this.charges = { gota: 2, soplo: 1, galleta: 0 };
    this.cookies = 0;
    this.cast = newCast(random);
    this.clock = 0;
    this.party = 0;
    this.spoon = null;
    this.toPulse = PULSE_S;
    this.toNews = FIRST_NEWS_S;
    this.toSpoon = between(SPOON_S, random);
    this.toSip = rule.sip ?? 0;
    this.news = [];
    mold.wash();
    mold.flood(Math.floor(random() * 1e9));
    for (let i = 0; i < (rule.leaves ?? 0); i++) {
      const angle = ((i + random() * 0.5) / rule.leaves!) * 2 * Math.PI;
      mold.cookie(N / 2 + 24 * Math.cos(angle), N / 2 + 24 * Math.sin(angle), 7);
    }
    // Nace en tierra: en un mar no saldría del sitio.
    let at = { x: N / 2, y: N / 2 };
    for (let i = 0; i < 40; i++) {
      at = { x: N * (0.36 + 0.28 * random()), y: N * (0.36 + 0.28 * random()) };
      if (![[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([dx, dy]) => mold.isSea(at.x + dx!, at.y + dy!))) break;
    }
    mold.seed(at.x, at.y, 2.8, 1);
    mold.count();
    this.tell("nace");
  }

  get year(): number {
    return Math.floor(this.clock / PULSE_S);
  }
  get posos(): number {
    return this.legends.reduce((sum, l) => sum + l.posos, 0);
  }
  get path(): Path | null {
    return this.paths.at(-1) ?? null;
  }

  // --- Lo que rinde ---
  private boosts(): Boost[] {
    return [
      CUPS[this.cup].boost,
      ...this.paths.map((p) => PATH_INFO[p].boost),
      ...TECHS.filter((t) => this.techs.has(t.id)).map((t) => t.boost),
    ];
  }
  stat(stat: Stat): number {
    let total = this.boosts().reduce((product, boost) => product * (boost[stat] ?? 1), 1);
    for (const id of UPGRADE_IDS) {
      total *= (UPGRADES[id].boost[stat] ?? 1) ** this.levels[id];
      if (stat === "crecer") total *= 1 + UPGRADES[id].grow * this.levels[id];
    }
    if (stat === "crecer") total *= 1 + POSO.grow * this.posos;
    else if ((RESOURCES as readonly string[]).includes(stat)) total *= 1 + POSO.produce * this.posos;
    return total;
  }
  /** Por segundo, sin contar la fiesta. */
  rates(): Stock {
    const rates = nothing();
    for (const resource of RESOURCES) {
      const cells = YIELDS[resource].reduce((sum, [level, each]) => sum + this.mold.worth[level]! * each, 0);
      if (cells) rates[resource] = cells * this.stat(resource);
    }
    return rates;
  }
  /** Los recursos que ya existen en esta era. */
  get known(): Resource[] {
    return RESOURCES.filter((r) => YIELDS[r][0]![0] <= this.era);
  }
  private earn(seconds: number, scale = 1): Stock {
    const rates = this.rates();
    for (const r of RESOURCES) {
      rates[r] *= seconds * scale;
      this.stock[r] += rates[r];
    }
    return rates;
  }

  // --- El tiempo ---
  step(dt: number): Happening[] {
    this.clock += dt;
    this.earn(dt, this.party > 0 ? PARTY.by : 1);
    this.party = Math.max(0, this.party - dt);
    this.toActNews = Math.max(0, this.toActNews - dt);
    for (const id of ACT_IDS) {
      this.charges[id] = Math.min(ACTS[id].max, this.charges[id] + dt / this.recharge(id));
    }
    if ((this.toPulse -= dt) <= 0) {
      this.toPulse += PULSE_S;
      this.pulse();
    }
    if ((this.toNews -= dt) <= 0) {
      this.toNews = between(NEWS_S, this.random);
      this.report();
    }
    if (CUPS[this.cup].sip && (this.toSip -= dt) <= 0) {
      this.toSip += CUPS[this.cup].sip!;
      this.sip();
    }
    this.stepSpoon(dt);
    const happened = this.happened;
    this.happened = [];
    return happened;
  }

  recharge(id: ActId): number {
    return ACTS[id].recharge * (CUPS[this.cup].recharge?.[id] ?? 1);
  }

  private pulse(): void {
    const { mold } = this;
    const hadLand = mold.landCells > 0;
    const young = 1 + YOUNG.by * Math.max(0, 1 - mold.cells[1]! / YOUNG.until);
    const grown = mold.pulse(GROWTH * young * this.stat("crecer"), this.era, this.random);
    this.happened.push({ type: "pulse", grown });
    if (hadLand && !mold.landCells && this.cookies) {
      this.happened.push({ type: "crumbled" });
      this.tell("miga");
    }
  }

  private report(): void {
    const { index, text, effect } = chronicle({ era: this.era, path: this.path, cup: this.cup }, this.cast, this.recent, this.random);
    this.recent = [...this.recent, index].slice(-FORGET_TEMPLATES);
    const at = this.mold.pick(this.era, this.random) ?? this.mold.pick(1, this.random);
    if (effect && at) {
      if (effect === "guerra") {
        this.earn(WAR.pays);
        this.happened.push({ type: "war", ...at });
      } else if (effect === "fiesta") {
        this.party = PARTY.seconds;
        this.happened.push({ type: "party", ...at });
      } else {
        this.mold.soak(at.x, at.y, DROP.radius, DROP.wet);
        this.happened.push({ type: "bloom", ...at });
      }
    }
    this.write(text);
  }

  private sip(): void {
    this.mold.clear(SIP.x, SIP.y, SIP.radius);
    this.mold.count();
    this.earn(SIP.pays);
    this.happened.push({ type: "sip" });
    this.tellSometimes("sorbo");
  }

  private stepSpoon(dt: number): void {
    if (!this.spoon) {
      if ((this.toSpoon -= dt) > 0) return;
      this.toSpoon = between(SPOON_S, this.random);
      this.spoon = { phase: "comes", left: SPOON.warns };
      this.happened.push({ type: "spoon", phase: "comes" });
      this.tell("cucharaViene");
    } else if ((this.spoon.left -= dt) <= 0) {
      if (this.spoon.phase === "comes") {
        this.spoon = { phase: "stirs", left: SPOON.stirs };
        this.mold.stir(1.5);
        this.happened.push({ type: "spoon", phase: "stirs" });
        this.tell("cucharaRemueve");
      } else {
        this.spoon = null;
        this.happened.push({ type: "spoon", phase: "leaves" });
      }
    }
  }

  /** Espanta la cuchara. Solo paga si aún no ha removido. */
  shoo(): Stock | null {
    if (this.spoon?.phase !== "comes") return null;
    this.spoon = null;
    this.happened.push({ type: "spoon", phase: "flees" });
    this.tell("cucharaHuye");
    return this.earn(SPOON.pays, this.stat("pago"));
  }

  /** Paga una ausencia: lo mismo que jugar sin tocar nada, segundo a segundo. */
  away(seconds: number): { gains: Stock; grown: number; stories: number } {
    const before = { ...this.stock };
    let [grown, stories] = [0, 0];
    for (let i = 0; i < Math.floor(seconds); i++) {
      for (const h of this.step(1)) {
        if (h.type === "pulse") grown += h.grown;
        else if (h.type === "news") stories++;
      }
    }
    this.spoon = null;
    const gains = nothing();
    for (const r of RESOURCES) gains[r] = this.stock[r] - before[r];
    return { gains, grown, stories };
  }

  // --- Torpezas ---
  private use(id: ActId): boolean {
    if (this.charges[id] < 1) return false;
    this.charges[id]--;
    return true;
  }
  private paid(id: ActId, scale = 1): Stock {
    return this.earn(ACTS[id].pays * scale, this.stat("pago"));
  }

  drop(x: number, y: number): Stock | null {
    if (!this.use("gota")) return null;
    this.mold.douse(x, y, DROP.hole);
    this.mold.soak(x, y, DROP.radius, DROP.wet);
    this.mold.count();
    this.tellSometimes("gota");
    return this.paid("gota");
  }

  /** Devuelve lo que paga y dónde caen los pueblos nuevos. */
  blow(x: number, y: number): { gains: Stock; towns: { x: number; y: number }[] } | null {
    const level = this.mold.best(x, y, BLOW.reach);
    if (!level || !this.use("soplo")) return null;
    const { skin } = CUPS[this.cup];
    const towns: { x: number; y: number }[] = [];
    const turn = this.random() * 2 * Math.PI;
    for (let i = 0; i < (skin ? 0 : BLOW.towns); i++) {
      const angle = turn + ((i + this.random() * 0.6) / BLOW.towns) * 2 * Math.PI;
      const far = between([BLOW.near, BLOW.far], this.random);
      const [tx, ty] = [x + far * Math.cos(angle), y + far * Math.sin(angle)];
      // Lo que se sale de la taza se pierde: soplar en la orilla es peor idea.
      if (Math.hypot(tx - N / 2, ty - N / 2) > N / 2 - 3) continue;
      this.mold.seed(tx, ty, BLOW.radius, level);
      towns.push({ x: tx, y: ty });
    }
    this.mold.count();
    this.tellSometimes(skin ? "nata" : "soplo");
    return { gains: this.paid("soplo", skin ?? 1), towns };
  }

  dunk(x: number, y: number): Stock | null {
    if (!this.use("galleta")) return null;
    this.mold.cookie(x, y, COOKIE.radius);
    this.mold.count();
    this.tell(this.cookies++ ? "galleta" : "galletaPrimera");
    return this.paid("galleta");
  }

  // --- Compras ---
  /** Lo que se paga por una mejora: siempre esporas. */
  price(id: UpgradeId): number {
    const sweet = id === "azucar" ? (CUPS[this.cup].sugar ?? 1) : 1;
    return upgradeCost(id, this.levels[id]) * sweet * this.stat("rebaja");
  }
  buy(id: UpgradeId): boolean {
    const price = this.price(id);
    if (this.stock.esporas < price) return false;
    this.stock.esporas -= price;
    this.levels[id]++;
    return true;
  }

  /** Las que se pueden ver ahora: las de la era y las de su camino. */
  get branch(): Tech[] {
    return TECHS.filter((t) => t.era === this.era && (!t.path || t.path === this.path));
  }
  techPrice(tech: Tech): number {
    return tech.cost * this.stat("rebaja");
  }
  /** La primera de la era abre las demás. */
  isOpen(tech: Tech): boolean {
    return tech.root || TECHS.some((t) => t.root && t.era === tech.era && this.techs.has(t.id));
  }
  learn(tech: Tech): boolean {
    const { resource } = ERAS[tech.era - 1]!;
    const price = this.techPrice(tech);
    if (this.techs.has(tech.id) || !this.branch.includes(tech) || !this.isOpen(tech) || this.stock[resource] < price) return false;
    this.stock[resource] -= price;
    this.techs.add(tech.id);
    return true;
  }

  // --- Eras y lavado ---
  get goal() {
    const { resource, goal } = ERAS[this.era - 1]!;
    const share = this.mold.share(this.era);
    const cost = goal.cost * this.stat("rebaja");
    const [grown, paid] = [Math.min(1, share / goal.share), Math.min(1, this.stock[resource] / cost)];
    return { resource, cost, share, need: goal.share, progress: Math.min(grown, paid), ready: grown >= 1 && paid >= 1, last: this.era === LAST_ERA };
  }

  advance(path: Path): boolean {
    const { ready, last, resource, cost } = this.goal;
    if (!ready || last) return false;
    this.stock[resource] -= cost;
    this.paths.push(path);
    this.era++;
    // Tres capitales, y desde ellas se extiende la era nueva.
    for (let i = 0; i < 3; i++) {
      const at = this.mold.pick(this.era - 1, this.random);
      if (at) this.mold.seed(at.x, at.y, 1.6, this.era);
    }
    this.mold.count();
    this.write(eraStory(this.era));
    this.tell(path);
    return true;
  }

  /** Los posos que dejaría esta taza. */
  get worthPosos(): number {
    return 2 + Math.floor(this.techs.size / 5) + (this.cookies ? 1 : 0);
  }
  wash(next: CupId): Legend | null {
    if (!this.goal.ready || !this.goal.last) return null;
    const legend: Legend = {
      ...legendOf(this.paths, this.cast, this.cup), cup: this.cup, paths: this.paths, years: this.year, posos: this.worthPosos,
    };
    this.legends.push(legend);
    this.pour(next);
    return legend;
  }

  // --- El periódico ---
  private write(text: string): void {
    const story = { year: this.year, text };
    this.news = [...this.news, story].slice(-KEEP_NEWS);
    this.happened.push({ type: "news", story });
  }
  private tell(id: StoryId): void {
    this.write(tell(id, this.cast, this.random));
  }
  private tellSometimes(id: StoryId): void {
    if (this.toActNews > 0) return;
    this.toActNews = ACT_NEWS_S;
    this.tell(id);
  }

  // --- Partida ---
  toSave(now: number) {
    const { cup, era, paths, stock, levels, techs, charges, cookies, legends, news, cast, clock, recent } = this;
    return {
      guardada: now, taza: cup, era, caminos: paths, reservas: stock, niveles: levels, tecnicas: [...techs], cargas: charges,
      galletas: cookies, leyendas: legends, cronicas: news, reparto: cast, reloj: clock, recientes: recent, mancha: this.mold.toSave(),
    };
  }

  private load(data: unknown): void {
    const d = data as ReturnType<Game["toSave"]>;
    const number = (value: unknown, max = Infinity): number => {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > max) throw new Error("La partida tiene un número imposible");
      return value;
    };
    const list = <T>(value: readonly T[], check: (item: T) => boolean): T[] => {
      if (!Array.isArray(value) || !value.every(check)) throw new Error("La partida tiene una lista imposible");
      return [...value];
    };
    const isText = (value: unknown) => typeof value === "string";
    const isPath = (value: Path) => PATHS.includes(value);
    if (!CUP_IDS.includes(d.taza)) throw new Error("No conozco esa taza");
    this.cup = d.taza;
    this.era = number(d.era, LAST_ERA);
    this.paths = list(d.caminos, isPath);
    if (!Number.isInteger(this.era) || this.era < 1 || this.paths.length !== this.era - 1) throw new Error("La era y sus caminos no casan");
    for (const r of RESOURCES) this.stock[r] = number(d.reservas[r]);
    for (const id of UPGRADE_IDS) this.levels[id] = Math.floor(number(d.niveles[id]));
    this.techs = new Set(list(d.tecnicas, (id) => TECHS.some((t) => t.id === id)));
    for (const id of ACT_IDS) this.charges[id] = number(d.cargas[id], ACTS[id].max);
    this.cookies = number(d.galletas);
    this.legends = list(d.leyendas, (l) => isText(l.name) && isText(l.fate) && CUP_IDS.includes(l.cup) && l.paths.every(isPath) && number(l.years) >= 0 && number(l.posos) >= 0);
    this.news = list(d.cronicas, (s) => isText(s.text) && number(s.year) >= 0);
    this.cast = { towns: list(d.reparto.towns, isText), leaders: list(d.reparto.leaders, isText) };
    if (this.cast.towns.length < 2 || !this.cast.leaders.length) throw new Error("En esa taza no vive nadie");
    this.clock = number(d.reloj);
    this.recent = list(d.recientes, (n) => Number.isInteger(n));
    this.toPulse = PULSE_S - (this.clock % PULSE_S);
    this.toSip = CUPS[this.cup].sip ?? 0;
    this.savedAt = number(d.guardada);
    this.mold.load(d.mancha.nivel, d.mancha.galleta, d.mancha.mar);
  }
}
