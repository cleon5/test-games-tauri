import {
  AFTER_PHOTO_S, AFTER_SHOT_S, CAMERA_PAY, DECOR, DECOR_IDS, DROUGHT, DROUGHT_MAX, EVENTS, FEEDER_PACE, FIRST_PHOTO, FLOCK_FEATHERS_PER_S,
  FOOD_IDS, FOODS, GAP_S, HUNGRY_GAP, INVITED, INVITED_MAILBOX, LETTER_FEATHERS, LUCK, MEET, NIGHT, OLD_PAGE, PAGE_BONUS, PAGE_PAY, PERCHES, PERCHES_PER_WIRE,
  RARITY, RUSH, SERVINGS, SERVINGS_GROWTH, SLEEPY, STAR_PAY, STREAK, STREAK_MAX, TODAY, UNKNOWN_STAY, UPGRADE_IDS, UPGRADES, WHISTLE_S,
  type DecorId, type UpgradeId,
} from "./balance.ts";
import { byId, MESSENGER, PAGES, SPECIES, type Food, type Species } from "./species.ts";

export type Random = () => number;
export type Stars = 1 | 2 | 3;

/** Lo que el reloj y el cielo dicen ahora. */
export interface Env {
  /** Hora con decimales. */
  hour: number;
  weekend: boolean;
  /** Día local, para el pájaro del día. */
  day: string;
}

export function envAt(date: Date): Env {
  const two = (n: number) => String(n).padStart(2, "0");
  const weekday = date.getDay();
  return {
    hour: date.getHours() + date.getMinutes() / 60,
    weekend: weekday === 0 || weekday === 6,
    day: `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`,
  };
}

export const within = (hour: number, [from, to]: readonly [number, number]): boolean =>
  from <= to ? hour >= from && hour < to : hour >= from || hour < to;
export const isNight = (env: Env): boolean => within(env.hour, NIGHT);
/** Las que solo salen con la luna. */
export const isNocturnal = (s: Species): boolean => s.hours !== undefined && s.hours[0] > s.hours[1];

export interface Feeder {
  food: Food;
  left: number;
}

export interface Visit {
  id: number;
  species: Species;
  /** No estaba en el álbum al llegar. */
  unknown: boolean;
  /** Comedero al que vino, o −1. */
  feeder: number;
  /** Segundos que le quedan en el cable. */
  left: number;
  shot: Stars | 0;
  /** Fotos que aún se le pueden tomar. */
  shots: number;
  letter: boolean;
}

export interface Entry {
  seen: number;
  photos: number;
  stars: Stars;
  /** Día en que se conocieron. */
  since: string;
}

export type GameEvent =
  | { type: "arrive"; visit: Visit }
  | { type: "leave"; visit: Visit }
  | { type: "feathers"; value: number; visit: Visit | null }
  | { type: "empty"; feeder: number }
  | { type: "storm"; on: boolean }
  | { type: "flock"; on: boolean };

export interface Photo {
  pay: number;
  first: boolean;
  /** Mejoró la que ya había en el álbum. */
  better: boolean;
  streak: number;
}

export type Gift = "invitacion" | "costal" | "plumas";

export interface Away {
  visits: number;
  feathers: number;
  /** Desconocidas que se fueron sin foto. */
  missed: string[];
}

interface Timers {
  letter: number;
  flock: number;
  storm: number;
}

interface SaveData {
  feathers: number;
  total: number;
  season: number;
  pages: number;
  levels: Record<UpgradeId, number>;
  decor: DecorId[];
  feeders: Feeder[];
  album: Record<string, Entry>;
  drought: number;
  visits: number;
  letters: number;
  timers: Timers;
  sound: boolean;
  savedAt: number;
}

const between = ([low, high]: readonly [number, number], rng: Random): number => low + (high - low) * rng();
const hashText = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

export class Game {
  feathers = 0;
  /** Todas las que has juntado. */
  total = 0;
  season = 1;
  /** Páginas completas ya cobradas. */
  pages = 0;
  levels: Record<UpgradeId, number> = { cable: 0, comedero: 0, costal: 0, camara: 0, binoculares: 0 };
  decor = new Set<DecorId>();
  feeders: Feeder[] = [{ food: "semillas", left: 0 }];
  album = new Map<string, Entry>();
  /** Visitas desde la última especie nueva. */
  drought = 0;
  visits = 0;
  /** Cartas abiertas. */
  letters = 0;
  streak = 0;
  sound = true;
  savedAt: number | null = null;
  /** Quién está ahora en el cable. */
  guests: Visit[] = [];
  next: { species: Species; feeder: number } | null = null;
  nextIn = 3;
  whistle = 0;
  storm = 0;
  flock = 0;
  timers: Timers = { letter: EVENTS.letter.first * 60, flock: EVENTS.flock.first * 60, storm: EVENTS.storm.first * 60 };
  /** Con quién hay cita, sin mirar hora ni comida. */
  invited: string | null = null;
  private ids = 0;

  constructor(data?: unknown) {
    if (data !== undefined) this.load(data as SaveData);
  }

  // --- Lo que hay ---
  get perches(): number {
    return PERCHES + PERCHES_PER_WIRE * this.levels.cable;
  }
  get capacity(): number {
    return Math.round(SERVINGS * SERVINGS_GROWTH ** this.levels.costal);
  }
  get bonus(): number {
    return (1 + PAGE_BONUS * this.pages) * (this.decor.has("bebedero") ? 1.25 : 1);
  }
  get pageSpecies(): Species[] {
    return SPECIES.filter((s) => s.page === this.season);
  }
  get pageFound(): number {
    return this.pageSpecies.filter((s) => this.album.has(s.id)).length;
  }
  /** La página de esta temporada está completa y sin cobrar. */
  get canMigrate(): boolean {
    return this.pages < this.season && this.pageFound === this.pageSpecies.length;
  }
  worth(species: Species): number {
    return RARITY[species.rarity].pay * PAGE_PAY ** Math.max(0, species.page - 1) * this.bonus;
  }

  // --- Compras ---
  price(id: UpgradeId): number | null {
    const { base, growth, max } = UPGRADES[id];
    return this.levels[id] >= max ? null : Math.round(base * growth ** this.levels[id]);
  }
  buy(id: UpgradeId): boolean {
    const price = this.price(id);
    if (price === null || !this.pay(price)) return false;
    this.levels[id]++;
    if (id === "comedero") this.feeders.push({ food: "semillas", left: 0 });
    return true;
  }
  get nextDecor(): DecorId | null {
    return DECOR_IDS.find((id) => !this.decor.has(id) && this.sells(id)) ?? null;
  }
  /** Cada adorno llega con su temporada. */
  sells(id: DecorId): boolean {
    return DECOR[id].season <= this.season;
  }
  decorate(id: DecorId): boolean {
    if (this.decor.has(id) || !this.sells(id) || !this.pay(DECOR[id].price)) return false;
    this.decor.add(id);
    return true;
  }
  /** Rellenar con lo mismo cobra solo lo que falta; cambiar de comida tira la que había. */
  fillPrice(index: number, food: Food): number {
    const feeder = this.feeders[index]!;
    const missing = feeder.food === food ? this.capacity - feeder.left : this.capacity;
    return Math.ceil((FOODS[food].price * missing) / SERVINGS);
  }
  fill(index: number, food: Food): boolean {
    const feeder = this.feeders[index];
    if (!feeder || (feeder.food === food && feeder.left >= this.capacity)) return false;
    if (!this.pay(this.fillPrice(index, food))) return false;
    const wasEmpty = this.feeders.every((f) => f.left <= 0);
    feeder.food = food;
    feeder.left = this.capacity;
    // La que venía pudo cambiar de idea.
    this.next = null;
    if (wasEmpty) this.nextIn = Math.min(this.nextIn, 3);
    return true;
  }
  private pay(price: number): boolean {
    if (this.feathers < price) return false;
    this.feathers -= price;
    return true;
  }
  earn(value: number): void {
    this.feathers += value;
    this.total += value;
  }

  // --- Quién viene ---
  /** Una especie de la temporada que hoy anda cerca. Cambia cada día. */
  today(env: Env): Species {
    const pool = this.pageSpecies;
    return pool[hashText(env.day) % pool.length]!;
  }

  canCome(s: Species, env: Env): boolean {
    if (s.page > this.season) return false;
    if (s.storm && !this.storm) return false;
    if (s.weekend && !env.weekend && !this.decor.has("papel")) return false;
    if (s.onTheHour && env.hour % 1 > 0.15) return false;
    if (!s.hours || (isNocturnal(s) && this.decor.has("luna"))) return true;
    const early = isNocturnal(s) && this.decor.has("faroles") ? 3 : 0;
    return within(env.hour, [s.hours[0] - early, s.hours[1]]);
  }

  private luck(s: Species): number {
    const rare = s.rarity === "raro" || s.rarity === "legendario";
    return (rare ? 1 + LUCK * (this.pages + this.levels.binoculares) : 1) * (s.food.includes("nectar") && this.decor.has("maceta") ? 2 : 1);
  }

  /** Cuánto pesa una conocida entre las demás. */
  weight(s: Species, env: Env): number {
    if (!this.album.has(s.id) || !this.canCome(s, env)) return 0;
    let w = RARITY[s.rarity].weight * this.luck(s);
    if (isNocturnal(s)) w *= 5;
    else if (isNight(env)) w *= SLEEPY;
    if (s.storm) w *= 6;
    if (s.onTheHour) w *= 6;
    if (s.page < this.season) w *= OLD_PAGE;
    return w;
  }

  /** Probabilidad de que la próxima visita sea esta desconocida. */
  chance(s: Species, env: Env): number {
    if (this.album.has(s.id) || !this.canCome(s, env)) return 0;
    let p = this.luck(s) / MEET[s.rarity][s.page - 1]!;
    if (isNocturnal(s)) p *= RUSH.night;
    else if (s.hours) p *= RUSH.hours;
    if (s.weekend) p *= RUSH.weekend;
    if (s.storm) p *= RUSH.storm;
    if (s.onTheHour) p *= RUSH.onTheHour;
    if (s.id === this.today(env).id) p *= TODAY;
    return Math.min(1, p * Math.min(DROUGHT_MAX, 1 + this.drought / DROUGHT));
  }

  pick(env: Env, rng: Random): { species: Species; feeder: number } {
    const invited = this.invited && byId.get(this.invited);
    const full = this.feeders.flatMap((f, i) => (f.left > 0 ? [i] : []));
    if (invited) return { species: invited, feeder: full.find((i) => invited.food.includes(this.feeders[i]!.food)) ?? -1 };
    const feeder = full.length ? full[Math.floor(rng() * full.length)]! : -1;
    const food = feeder >= 0 ? this.feeders[feeder]!.food : null;
    const fits = (s: Species) => (food ? s.food.includes(food) : s.page === 1 && s.rarity === "comun");
    const draw = (pool: { species: Species; w: number }[], roll: number): Species | null => {
      for (const p of pool) if ((roll -= p.w) < 0) return p.species;
      return null;
    };

    // Desconocida que ya está en el cable no se repite: la segunda no diría nada nuevo.
    const here = new Set(this.guests.map((g) => g.species.id));
    const strangers = SPECIES.filter((s) => fits(s) && !here.has(s.id)).map((species) => ({ species, w: this.chance(species, env) })).filter((p) => p.w > 0);
    const odds = strangers.reduce((sum, p) => sum + p.w, 0);
    const stranger = draw(strangers, rng() * Math.max(1, odds));
    if (stranger) return { species: stranger, feeder };

    // Las que ya están pesan menos: dos seguidas iguales aburren.
    const friends = SPECIES.filter(fits).map((species) => ({ species, w: this.weight(species, env) * (here.has(species.id) ? 0.25 : 1) })).filter((p) => p.w > 0);
    const friend = draw(friends, rng() * friends.reduce((sum, p) => sum + p.w, 0));
    if (friend) return { species: friend, feeder };

    // Con esa comida aún no conoces a nadie: prueba suerte alguna fácil o, si no, una vecina que pasaba.
    const easy = strangers.filter((p) => p.species.rarity === "comun" || p.species.rarity === "poco");
    const near = SPECIES.filter((s) => s.page === 1 && s.rarity === "comun");
    const first = draw(easy, rng() * easy.reduce((sum, p) => sum + p.w, 0));
    return first ? { species: first, feeder } : { species: near[Math.floor(rng() * near.length)]!, feeder: -1 };
  }

  private gap(rng: Random): number {
    const full = this.feeders.filter((f) => f.left > 0).length;
    const pace = full ? 1 / (1 + FEEDER_PACE * (full - 1)) : HUNGRY_GAP;
    // Las primeras tres llegan seguidas: nadie quiere estrenar un juego esperando.
    const start = this.visits < 3 ? 0.3 : 1;
    return GAP_S * pace * start * (this.flock > 0 ? 0.35 : 1) * (0.6 + 0.8 * rng());
  }

  private get flockLasts(): number {
    return EVENTS.flock.lasts * (this.decor.has("faro") ? 2 : 1);
  }

  private stay(species: Species, unknown: boolean): number {
    return RARITY[species.rarity].stay * (unknown ? UNKNOWN_STAY : 1) * (this.decor.has("casita") ? 1.5 : 1);
  }

  /** Come, deja plumas y cuenta en el álbum si ya se conocían. */
  private receive(species: Species, feeder: number): number {
    this.visits++;
    this.drought++;
    if (this.invited === species.id) this.invited = null;
    const served = this.feeders[feeder];
    const free = this.decor.has("tronco") && this.visits % 2 === 0;
    if (served && !free) served.left = Math.max(0, served.left - 1);
    const entry = this.album.get(species.id);
    if (entry) entry.seen++;
    const value = Math.max(1, Math.round(this.worth(species)));
    this.earn(value);
    return value;
  }

  /** Avanza `dt` segundos. Con `quiet`, la franja no se ve: no empiezan sucesos ni cartas. */
  step(dt: number, env: Env, rng: Random, quiet = false): GameEvent[] {
    const events: GameEvent[] = [];
    this.whistle = Math.max(0, this.whistle - dt);

    for (const visit of this.guests) visit.left -= dt;
    for (const visit of this.guests.filter((v) => v.left <= 0)) {
      if (visit.letter) this.timers.letter = 8 * 60;
      events.push({ type: "leave", visit });
    }
    this.guests = this.guests.filter((v) => v.left > 0);

    if (this.next && !this.invited && !this.canCome(this.next.species, env)) this.next = null;
    this.next ??= this.pick(env, rng);
    this.nextIn -= dt;
    if (this.nextIn <= 0 && this.guests.length < this.perches) {
      const { species, feeder } = this.next;
      const unknown = !this.album.has(species.id);
      const value = this.receive(species, feeder);
      const visit: Visit = { id: ++this.ids, species, unknown, feeder, left: this.stay(species, unknown), shot: 0, shots: this.decor.has("hamaca") ? 2 : 1, letter: false };
      this.guests.push(visit);
      events.push({ type: "arrive", visit }, { type: "feathers", value, visit });
      if (this.feeders[feeder]?.left === 0) events.push({ type: "empty", feeder });
      this.next = null;
      this.nextIn = this.gap(rng);
    }
    if (!quiet) this.stepEvents(dt, rng, events);
    return events;
  }

  private stepEvents(dt: number, rng: Random, events: GameEvent[]): void {
    if (this.storm > 0) {
      this.storm = Math.max(0, this.storm - dt);
      if (!this.storm) {
        this.timers.storm = between(EVENTS.storm.every, rng) * 60 * (this.decor.has("veleta") ? 0.5 : 1);
        events.push({ type: "storm", on: false });
      }
    } else if ((this.timers.storm -= dt) <= 0 && !this.flock) {
      this.storm = EVENTS.storm.lasts;
      this.next = null;
      events.push({ type: "storm", on: true });
    }

    if (this.flock > 0) {
      this.flock = Math.max(0, this.flock - dt);
      if (rng() < FLOCK_FEATHERS_PER_S * dt) {
        const value = Math.max(1, Math.round(RARITY.comun.pay * PAGE_PAY ** (this.season - 1) * this.bonus * 0.5));
        this.earn(value);
        events.push({ type: "feathers", value, visit: null });
      }
      if (!this.flock) {
        this.timers.flock = between(EVENTS.flock.every, rng) * 60;
        events.push({ type: "flock", on: false });
      }
    } else if ((this.timers.flock -= dt) <= 0 && !this.storm) {
      this.flock = this.flockLasts;
      this.nextIn = Math.min(this.nextIn, 4);
      events.push({ type: "flock", on: true });
    }

    if ((this.timers.letter -= dt) <= 0 && !this.guests.some((g) => g.letter)) {
      this.timers.letter = Infinity;
      const visit: Visit = { id: ++this.ids, species: MESSENGER, unknown: false, feeder: -1, left: EVENTS.letter.stay, shot: 0, shots: 0, letter: true };
      this.guests.push(visit);
      events.push({ type: "arrive", visit });
    }
  }

  // --- Lo que haces ---
  /** Cada visita da para una sola foto, o dos con la hamaca: esperar a la pose es la gracia. */
  photo(id: number, stars: Stars, env: Env, rng: Random): Photo | null {
    const visit = this.guests.find((g) => g.id === id);
    if (!visit || !visit.shots || visit.letter) return null;
    // Solo la primera corre la voz: si no, con la hamaca no pararían de llegar.
    if (!visit.shot) this.nextIn = Math.min(this.nextIn, between(AFTER_PHOTO_S, rng));
    visit.shot = stars;
    visit.shots--;
    // Si queda otra foto, no tiene prisa: le da tiempo a posar de nuevo.
    visit.left = visit.shots ? Math.max(visit.left, AFTER_SHOT_S[1]) : Math.min(visit.left, between(AFTER_SHOT_S, rng));
    this.streak = stars === 3 ? Math.min(STREAK_MAX, this.streak + 1) : 0;

    const { species } = visit;
    const entry = this.album.get(species.id);
    const first = !entry;
    const better = !!entry && stars > entry.stars;
    if (entry) {
      entry.photos++;
      if (better) entry.stars = stars;
    } else {
      this.album.set(species.id, { seen: 1, photos: 1, stars, since: env.day });
      this.drought = 0;
      this.next = null;
    }
    const camera = 1 + CAMERA_PAY * this.levels.camara;
    const streak = 1 + STREAK * this.streak;
    const pay = Math.max(1, Math.round(this.worth(species) * (STAR_PAY[stars] + (first ? FIRST_PHOTO : 0)) * camera * streak));
    this.earn(pay);
    return { pay, first, better, streak: this.streak };
  }

  /** La que venía llega ya. */
  call(): boolean {
    if (this.whistle > 0 || this.guests.length >= this.perches) return false;
    this.whistle = WHISTLE_S;
    this.nextIn = Math.min(this.nextIn, 1.2);
    return true;
  }

  /** A quién le falta foto en esta página. */
  get missing(): Species[] {
    return this.pageSpecies.filter((s) => !this.album.has(s.id));
  }

  /** Abre la carta de la mensajera: la carta se va con quien la trajo. */
  openLetter(id: number, rng: Random): { gifts: Gift[]; guest: Species | null } | null {
    const visit = this.guests.find((g) => g.id === id && g.letter);
    if (!visit) return null;
    visit.letter = false;
    visit.shot = 1;
    visit.left = 2;
    this.timers.letter = between(EVENTS.letter.every, rng) * 60;
    // Primero, las que piden una hora, un día o un cielo concretos: son las que atoran una página.
    const missing = this.missing;
    const hard = missing.filter((s) => s.hours || s.weekend || s.storm || s.onTheHour);
    const pool = hard.length ? hard : missing;
    const invites = this.letters++ === 0 || rng() < (this.decor.has("buzon") ? INVITED_MAILBOX : INVITED);
    const guest = invites ? (pool[Math.floor(rng() * pool.length)] ?? null) : null;
    return { gifts: guest ? ["invitacion", "costal", "plumas"] : ["costal", "plumas"], guest };
  }
  get letterFeathers(): number {
    return Math.round(RARITY.comun.pay * PAGE_PAY ** (this.season - 1) * this.bonus * LETTER_FEATHERS);
  }
  accept(gift: Gift, guest: Species | null): void {
    if (gift === "plumas") this.earn(this.letterFeathers);
    else if (gift === "costal") for (const feeder of this.feeders) feeder.left = this.capacity;
    else if (guest) {
      this.invited = guest.id;
      this.next = null;
      this.nextIn = Math.min(this.nextIn, 5);
    }
  }

  /** Cambia la temporada: nada se pierde, llegan especies nuevas y el bonus es para siempre. */
  migrate(): boolean {
    if (!this.canMigrate) return false;
    this.pages++;
    if (this.season < PAGES.length) this.season++;
    this.drought = 0;
    this.next = null;
    this.flock = this.flockLasts;
    this.nextIn = 3;
    return true;
  }

  /** Paga las visitas de una ausencia: comen lo que había, y no hay fotos. */
  away(seconds: number, now: Date, rng: Random): Away {
    const result: Away = { visits: 0, feathers: 0, missed: [] };
    const missed = new Set<string>();
    // Si la mensajera estaba en el cable, volverá pronto.
    if (!Number.isFinite(this.timers.letter)) this.timers.letter = 60;
    this.guests = [];
    let t = 0;
    for (;;) {
      t += this.gap(rng);
      if (t > seconds) break;
      const env = envAt(new Date(now.getTime() - (seconds - t) * 1000));
      const { species, feeder } = this.pick(env, rng);
      if (!this.album.has(species.id)) missed.add(species.id);
      // La cita se guarda: sin ti no hay foto.
      const invited = this.invited;
      result.feathers += this.receive(species, feeder);
      this.invited = invited;
      result.visits++;
    }
    result.missed = [...missed];
    return result;
  }

  // --- Partida ---
  toSave(now: number): SaveData {
    const timers = { ...this.timers };
    // JSON no sabe de infinitos.
    if (!Number.isFinite(timers.letter)) timers.letter = 60;
    return {
      feathers: this.feathers, total: this.total, season: this.season, pages: this.pages, levels: { ...this.levels },
      decor: [...this.decor], feeders: this.feeders.map((f) => ({ ...f })), album: Object.fromEntries(this.album),
      drought: this.drought, visits: this.visits, letters: this.letters, timers, sound: this.sound, savedAt: now,
    };
  }

  private load(data: SaveData): void {
    const number = (value: unknown, min = 0, max = Infinity): number => {
      if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("La partida tiene un número que no se entiende");
      return Math.max(min, Math.min(max, value));
    };
    if (typeof data !== "object" || data === null) throw new Error("La partida no se entiende");
    this.feathers = number(data.feathers);
    this.total = number(data.total);
    this.season = Math.floor(number(data.season, 1, PAGES.length));
    this.pages = Math.floor(number(data.pages, 0, PAGES.length));
    for (const id of UPGRADE_IDS) this.levels[id] = Math.floor(number(data.levels?.[id] ?? 0, 0, UPGRADES[id].max));
    this.decor = new Set(DECOR_IDS.filter((id) => data.decor?.includes(id)));
    this.feeders = Array.from({ length: 1 + this.levels.comedero }, (_, i) => {
      const saved = data.feeders?.[i];
      if (!saved || !FOOD_IDS.includes(saved.food)) return { food: "semillas", left: 0 };
      return { food: saved.food, left: Math.floor(number(saved.left, 0, this.capacity)) };
    });
    for (const [id, entry] of Object.entries(data.album ?? {})) {
      if (!byId.has(id)) continue;
      this.album.set(id, {
        seen: Math.floor(number(entry.seen, 1)), photos: Math.floor(number(entry.photos, 1)),
        stars: Math.floor(number(entry.stars, 1, 3)) as Stars, since: String(entry.since),
      });
    }
    this.drought = number(data.drought ?? 0);
    this.visits = number(data.visits ?? 0);
    this.letters = number(data.letters ?? 0);
    for (const id of ["letter", "flock", "storm"] as const) this.timers[id] = number(data.timers?.[id] ?? this.timers[id]);
    this.sound = data.sound !== false;
    this.savedAt = number(data.savedAt);
  }
}
