import type { FocusMinute } from "@testgames/core";
import { APPS_KEPT, CLOSE, DAILY, FIELD, FULL, MONTHS_MAX, MOON, NAME_MAX, NEED, PANO, REACH, ROOF, SHOP, SHOT, SLOTS, WEAK, WISH_DUST, type Grade, type ItemId } from "./balance.ts";
import { apart, crosses, groups, monthOf, worth, type Figure, type Link, type Star } from "./figure.ts";
import { feed, gradeOf, lit, newStreak, type Streak } from "./focus.ts";
import { clamp } from "./random.ts";
import { check, flag, list, maybe, object, one, whole, words } from "./read.ts";

export interface Con extends Figure {
  id: number;
  name: string | null;
  /** La grande de su mes. */
  gold: boolean;
  minute: number;
}
/** Lo que has dicho de un programa. */
export interface App {
  /** No es trabajo. */
  no: boolean;
  /** También cuenta a pantalla completa. */
  full: boolean;
  /** Se ha usado a pantalla completa alguna vez. */
  sawFull: boolean;
  minute: number;
}
export type WishId = "dust" | "brighter" | "weak";
export type Refusal = "used" | "twice" | "far" | "cross";
export type GameEvent = { type: "born"; star: Star } | { type: "month" } | { type: "shot"; slot: number | null };
/** `asked`: hay un deseo por elegir. `placing`: has pedido una débil y falta ponerla. */
type Wish = "none" | "asked" | "placing";

const FIRST_SKY = [[640, 250], [760, 180], [880, 240], [850, 360], [700, 370], [1000, 170]] as const;
const GAP = { born: 48, weak: [78, 60, 48, 36] } as const;

export class Game {
  readonly stars: Star[] = [];
  /** Las líneas de lo que aún no has cerrado. */
  links: Link[] = [];
  readonly cons: Con[] = [];
  dust = 0;
  readonly have = new Set<ItemId>();
  streak: Streak = newStreak();
  /** Estrellas nacidas desde el principio. */
  total = 0;
  /** El mes del primer paño, y cuántos paños hay. */
  readonly start: { year: number; month: number };
  months = 1;
  /** La mira, dentro del paño de este mes. */
  aim = { x: 1110, y: 200 };
  /** Aún no la has movido. */
  aimed = false;
  /** Huecos del tejado con una estrella caída. */
  fallen: number[] = [];
  /** Hay una fugaz esperando a que levantes el cielo. */
  waiting = false;
  wish: Wish = "none";
  /** La próxima nace un grado más brillante. */
  brighter = false;
  readonly apps = new Map<string, App>();
  /** El programa que más usaste en el último minuto, si no cuenta como foco. */
  skipped: string | null = null;
  private sinceShot = 0;
  private ids = 0;
  private readonly now: () => Date;
  private readonly random: () => number;

  /** Lanza si los datos no se entienden. */
  constructor(data?: unknown, { now = () => new Date(), random = Math.random }: { now?: () => Date; random?: () => number } = {}) {
    this.now = now;
    this.random = random;
    if (data === undefined) {
      const today = now();
      this.start = { year: today.getFullYear(), month: today.getMonth() };
      for (const [x, y] of FIRST_SKY) this.add(x, y, 0);
      this.sprinkle(0, WEAK.plain - FIRST_SKY.length);
      return;
    }
    const save = object(data);
    const [year, month] = list(save.start);
    this.start = { year: whole(year, 9999), month: whole(month, 11) };
    this.months = whole(save.months, MONTHS_MAX);
    check(this.months > 0, "ningún mes");
    for (const item of list(save.stars)) {
      const [x, y, grade, minute, fresh] = list(item);
      this.stars.push({ id: ++this.ids, x: whole(x, this.months * PANO), y: whole(y, 620), grade: whole(grade, 3) as Grade, minute: maybe(minute, whole), fresh: whole(fresh, 1) === 1 });
    }
    const taken = new Set<Star>();
    const readLinks = (value: unknown): Link[] => {
      const links = list(value).map((pair): Link => {
        const [a, b] = list(pair).map((i) => this.stars[whole(i, this.stars.length - 1)]!);
        check(a !== undefined && b !== undefined && a !== b, "línea sin dos estrellas");
        return [a, b];
      });
      check(new Set(links.map(([a, b]) => `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`)).size === links.length, "línea repetida");
      for (const star of new Set(links.flat())) {
        check(!taken.has(star), "estrella en dos constelaciones");
        taken.add(star);
      }
      return links;
    };
    for (const item of list(save.cons)) {
      const con = object(item);
      const found = groups(readLinks(con.links));
      check(found.length === 1 && found[0]!.stars.length >= CLOSE, "constelación incompleta");
      this.cons.push({ ...found[0]!, id: ++this.ids, name: maybe(con.name, (v) => words(v, NAME_MAX)), gold: flag(con.gold), minute: whole(con.minute) });
    }
    this.links = readLinks(save.links);
    this.dust = whole(save.dust);
    for (const id of list(save.have)) this.have.add(one(SHOP.map((item) => item.id), id));
    const streak = object(save.streak);
    this.streak = { sum: whole(streak.sum), run: whole(streak.run), best: whole(streak.best), off: whole(streak.off), away: whole(streak.away), today: whole(streak.today), last: maybe(streak.last, whole) };
    this.total = whole(save.total);
    const [ax, ay] = list(save.aim);
    this.aimAt(whole(ax, PANO), whole(ay, 620));
    this.aimed = flag(save.aimed);
    this.fallen = [...new Set(list(save.fallen).map((slot) => whole(slot, SLOTS - 1)))];
    this.waiting = flag(save.waiting);
    this.wish = one(["none", "asked", "placing"] as const, save.wish);
    this.brighter = flag(save.brighter);
    this.sinceShot = whole(save.sinceShot);
    for (const item of list(save.apps)) {
      const [name, no, full, sawFull, minute] = list(item);
      this.apps.set(words(name, 80), { no: flag(no), full: flag(full), sawFull: flag(sawFull), minute: whole(minute) });
    }
  }

  toSave(): unknown {
    const at = new Map(this.stars.map((star, i) => [star, i]));
    const pairs = (links: readonly Link[]) => links.map(([a, b]) => [at.get(a), at.get(b)]);
    return {
      start: [this.start.year, this.start.month],
      months: this.months,
      stars: this.stars.map((s) => [s.x, s.y, s.grade, s.minute, s.fresh ? 1 : 0]),
      cons: this.cons.map((c) => ({ links: pairs(c.links), name: c.name, gold: c.gold, minute: c.minute })),
      links: pairs(this.links),
      dust: this.dust,
      have: [...this.have],
      streak: this.streak,
      total: this.total,
      aim: [this.aim.x, this.aim.y],
      aimed: this.aimed,
      fallen: this.fallen,
      waiting: this.waiting,
      wish: this.wish,
      brighter: this.brighter,
      sinceShot: this.sinceShot,
      apps: [...this.apps].map(([name, a]) => [name, a.no, a.full, a.sawFull, a.minute]),
    };
  }

  // --- El cielo ---
  private add(x: number, y: number, grade: Grade, minute: number | null = null, fresh = false): Star {
    const star: Star = { id: ++this.ids, x: Math.round(x), y: Math.round(y), grade, minute, fresh };
    this.stars.push(star);
    return star;
  }
  /** ¿Cabe aquí una estrella, a `gap` de las demás y sin tapar la luna? */
  free(x: number, y: number, gap: number): boolean {
    const inside = ((x % PANO) + PANO) % PANO;
    if (inside < FIELD.left || inside > FIELD.right || y < FIELD.top || y > FIELD.bottom || x < 0 || x > this.months * PANO) return false;
    return !(inside > MOON.left && y < MOON.bottom) && this.stars.every((s) => (s.x - x) ** 2 + (s.y - y) ** 2 >= gap * gap);
  }
  /** Reparte débiles por el paño de un mes; si va muy lleno, más juntas. */
  private sprinkle(month: number, count: number): void {
    let left = count;
    for (const gap of GAP.weak) for (let tries = 0; left > 0 && tries < 400; tries++) {
      const x = Math.round(month * PANO + FIELD.left + this.random() * (FIELD.right - FIELD.left));
      const y = Math.round(FIELD.top + this.random() * (FIELD.bottom - FIELD.top));
      if (!this.free(x, y, gap)) continue;
      this.add(x, y, 0);
      left--;
    }
  }
  /** Un hueco cerca de la mira. Si no queda, cada vez más lejos, y al final más juntas. */
  private spot(): { x: number; y: number } {
    const cx = (this.months - 1) * PANO + this.aim.x;
    const { y: cy } = this.aim;
    for (const gap of [GAP.born, 34, 22, 0]) for (let reach = 60; reach < PANO; reach *= 1.25) for (let tries = 0; tries < 30; tries++) {
      const angle = this.random() * Math.PI * 2;
      const far = 26 + this.random() * (reach - 26);
      const [x, y] = [Math.round(cx + Math.cos(angle) * far), Math.round(cy + Math.sin(angle) * far)];
      if (x >= (this.months - 1) * PANO && this.free(x, y, gap)) return { x, y };
    }
    return { x: cx, y: cy };
  }
  /** Añade los paños de los meses que hayan empezado. */
  syncMonth(): boolean {
    const today = this.now();
    const wanted = clamp((today.getFullYear() - this.start.year) * 12 + today.getMonth() - this.start.month + 1, this.months, MONTHS_MAX);
    if (wanted === this.months) return false;
    while (this.months < wanted) this.sprinkle(this.months++, this.have.has("brass") ? WEAK.brass : WEAK.plain);
    return true;
  }

  aimAt(x: number, y: number): void {
    this.aim = { x: Math.round(clamp(x, 60, PANO - 60)), y: Math.round(clamp(y, 96, 400)) };
  }

  // --- El foco ---
  /** Los minutos que pide la estrella que se está haciendo. */
  get need(): number {
    return NEED.first[this.total] ?? NEED.rest;
  }
  get resting(): boolean {
    return this.streak.today >= DAILY;
  }
  /** Lo que saldría si naciera ahora. */
  get coming(): Grade {
    return Math.min(3, gradeOf(this.streak.best) + (this.brighter ? 1 : 0)) as Grade;
  }

  minutes(measured: readonly FocusMinute[]): GameEvent[] {
    const events: GameEvent[] = this.syncMonth() ? [{ type: "month" }] : [];
    for (const [minute, used, apps] of measured) {
      if (!feed(this.streak, minute, used, this.counted(minute, apps))) continue;
      if (this.streak.sum >= this.need) events.push({ type: "born", star: this.birth(minute) });
      if (this.streak.off === 0 && ++this.sinceShot >= SHOT.every) {
        this.sinceShot = 0;
        if (this.random() < SHOT.odds) {
          // Una espera a que levantes el cielo; las demás caen al tejado.
          events.push({ type: "shot", slot: this.waiting ? this.fall() : null });
          this.waiting = true;
        }
      }
    }
    return events;
  }
  private counted(minute: number, apps: FocusMinute[2]): number {
    let sum = 0;
    let most = 0;
    this.skipped = null;
    for (const [name, windowed, full] of apps) {
      const app = this.apps.get(name) ?? { no: false, full: false, sawFull: false, minute };
      app.minute = minute;
      app.sawFull ||= full > 0;
      this.apps.set(name, app);
      const counts = app.no ? 0 : windowed + (app.full ? full : 0);
      sum += counts;
      if (windowed + full > most) {
        most = windowed + full;
        this.skipped = counts ? null : name;
      }
    }
    if (this.apps.size > APPS_KEPT) {
      const plain = [...this.apps].filter(([, a]) => !a.no && !a.full).sort(([, a], [, b]) => a.minute - b.minute);
      for (const [name] of plain.slice(0, this.apps.size - APPS_KEPT)) this.apps.delete(name);
    }
    return sum;
  }
  setApp(name: string, key: "no" | "full", on: boolean): void {
    const app = this.apps.get(name);
    if (app) app[key] = on;
  }
  private birth(minute: number): Star {
    const grade = this.coming;
    this.brighter = false;
    lit(this.streak);
    this.total++;
    const { x, y } = this.spot();
    return this.add(x, y, grade, minute, true);
  }

  // --- Unir ---
  get reach(): number {
    return this.have.has("thread") ? REACH.thread : REACH.plain;
  }
  closed(star: Star): boolean {
    return this.cons.some((c) => c.stars.includes(star));
  }
  /** Por qué no se pueden unir, o null si se puede. */
  refusal(a: Star, b: Star): Refusal | null {
    if (a === b || this.closed(a) || this.closed(b)) return "used";
    if (this.links.some((l) => l.includes(a) && l.includes(b))) return "twice";
    if (apart(a, b) > this.reach) return "far";
    const line: Link = [a, b];
    return [this.links, ...this.cons.map((c) => c.links)].some((links) => links.some((l) => crosses(line, l))) ? "cross" : null;
  }
  join(a: Star, b: Star): boolean {
    if (this.refusal(a, b)) return false;
    this.links = [...this.links, [a, b]];
    a.fresh = b.fresh = false;
    return true;
  }
  cut(link: Link): void {
    this.links = this.links.filter((l) => l !== link);
  }
  /** Las que ya se pueden cerrar, con lo que pagan. */
  ready(): (Figure & { pay: number })[] {
    return groups(this.links).filter((g) => g.stars.length >= CLOSE).map((g) => ({ ...g, pay: worth(g, this.isBig(g)) }));
  }
  private isBig(figure: Figure): boolean {
    const month = monthOf(figure.stars);
    return figure.stars.length >= FULL && !this.cons.some((c) => c.gold && monthOf(c.stars) === month);
  }
  close(star: Star): { con: Con; pay: number } | null {
    const figure = this.ready().find((g) => g.stars.includes(star));
    if (!figure) return null;
    const { stars, links, pay } = figure;
    const con: Con = { id: ++this.ids, stars, links, name: null, gold: this.isBig(figure), minute: Math.floor(this.now().getTime() / 60_000) };
    this.cons.push(con);
    this.links = this.links.filter((l) => !links.includes(l));
    this.dust += pay;
    // La primera trae una fugaz asegurada.
    if (this.cons.length === 1) this.waiting = true;
    return { con, pay };
  }
  rename(con: Con, name: string): void {
    con.name = name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim() || con.name;
  }

  // --- El tejado ---
  buy(id: ItemId): boolean {
    const { price } = SHOP.find((item) => item.id === id)!;
    if (this.have.has(id) || this.dust < price) return false;
    this.dust -= price;
    this.have.add(id);
    if (id === "brass") this.sprinkle(this.months - 1, WEAK.brass - WEAK.plain);
    return true;
  }
  /** Cae en un hueco libre del tejado. Lleno, se pierde. */
  fall(slot = this.landing()): number | null {
    if (slot !== null && !this.fallen.includes(slot)) this.fallen.push(slot);
    return slot;
  }
  /** Dónde caería una fugaz, o null si no cabe. */
  landing(): number | null {
    if (this.fallen.length >= (this.have.has("cat") ? ROOF.cat : ROOF.plain)) return null;
    const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !this.fallen.includes(i));
    return free[Math.floor(this.random() * free.length)] ?? null;
  }
  pick(slot: number): boolean {
    if (!this.fallen.includes(slot)) return false;
    this.fallen = this.fallen.filter((s) => s !== slot);
    this.dust++;
    return true;
  }
  /** Has alcanzado la fugaz: puedes pedir un deseo. */
  caught(): void {
    this.wish = "asked";
  }
  grant(id: WishId): void {
    if (this.wish !== "asked") return;
    this.wish = id === "weak" ? "placing" : "none";
    if (id === "dust") this.dust += WISH_DUST;
    if (id === "brighter") this.brighter = true;
  }
  /** Pone la débil que pediste. Falso si ahí no cabe. */
  place(x: number, y: number): boolean {
    if (this.wish !== "placing" || !this.free(Math.round(x), Math.round(y), 40)) return false;
    this.add(x, y, 0, null, true);
    this.wish = "none";
    return true;
  }
}
