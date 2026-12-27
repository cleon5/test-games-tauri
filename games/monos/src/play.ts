import type Decimal from "break_infinity.js";
import { BANANA, BUBBLE, LINE, NAP, ORDER, STREAK, THIEF, THROWN } from "./balance.ts";
import { withoutAccents } from "./dictionary.ts";
import { chooseFrame, isTheme, REST, THEMES, type Frame, type Gap, type Theme } from "./frames.ts";
import { Line } from "./line.ts";
import { chooseOrder, fits, SAMPLE, type Order } from "./orders.ts";
import { shapeOf, type Shape } from "./shapes.ts";
import type { Category, Game } from "./sim.ts";

/** Palabras que esperan turno para salir flotando. */
const WAITING = 24;
const RECENT_S = 60;
/** Una forma se puede pedir si han salido tantas palabras suyas hace poco. */
const ENOUGH = 3;
/** Palabras de cada forma que se guardan para las frases. */
const POOL = 40;
/** De las que flotan para la frase, cuántas van a un hueco vacío; las demás dan a elegir. */
const TO_EMPTY = 0.85;
/** Copiadas de una lista que no se repiten enseguida. */
const COPIED = 6;

export type PlayEvent =
  | { type: "bubble"; text: string; copied: boolean }
  | { type: "order"; order: Order }
  | { type: "gaveUp" }
  | { type: "thief" }
  | { type: "nap" }
  /** Un mono terminó de leer la frase; `letters`, las de sus palabras, de media. */
  | { type: "read"; ink: Decimal; letters: number };

export interface Catch {
  ink: Decimal;
  streak: number;
  /** Sirve para el encargo. */
  fits: boolean;
  /** Lo que pagó el encargo, si con esta se cumplió. */
  done: Decimal | null;
  /** En qué hueco de la frase se ha colgado, y si había otra. */
  hung: number | null;
  swapped: boolean;
}

/** Reglas de jugar: racha, la frase del cordel, encargos, plátanos, siestas y ladrón. Nada de esto se guarda. */
export class Play {
  streak = 0;
  bananas = BANANA.start;
  order: { order: Order; got: number; left: number } | null = null;

  readonly line: Line;

  private readonly game: Game;
  private readonly themes: Category[];
  private readonly random: () => number;
  private clock = 0;
  private streakLeft = 0;
  private bubbleIn = 0;
  private refill = 0;
  private orderIn = ORDER.every;
  private thiefIn: number;
  private napIn: number;
  private frenzies: number[] = [];
  /** Las más largas que aún no han salido, y las escritas desde la última que salió. */
  private waiting: string[] = [];
  private fresh: string[] = [];
  private recent: { word: string; at: number }[] = [];
  /** Las que servirían para una frase, por forma; delante, las que hace más que no salen. */
  private pool = new Map<Shape, { word: string; at: number }[]>();
  private copied: string[] = [];
  private readonly frames: Frame[];
  private seen: number[] = [];
  private readonly lists: Record<Theme, { words: string[]; plain: Set<string> }>;

  constructor(game: Game, themes: Category[], frames: Frame[], random: () => number) {
    this.game = game;
    this.themes = themes;
    this.random = random;
    this.thiefIn = this.between(THIEF.every);
    this.napIn = this.between(NAP.every);
    this.frames = frames;
    this.lists = Object.fromEntries(Object.entries(THEMES).map(([theme, name]) => {
      const words = themes.find((t) => t.name === name)?.words ?? [];
      return [theme, { words, plain: new Set(words.map(withoutAccents)) }];
    })) as Play["lists"];
    this.line = new Line(() => this.nextFrame(), (word, gap) => this.suits(word, gap));
  }

  /** Pasa el tiempo con la franja a la vista. `written`, las palabras recién escritas. */
  step(dt: number, written: string[], awake: boolean): PlayEvent[] {
    const events: PlayEvent[] = [];
    this.clock += dt;
    if ((this.streakLeft -= dt) <= 1e-9) this.streak = 0;
    this.frenzies = this.frenzies.map((left) => left - dt).filter((left) => left > 1e-9);
    this.game.boost = this.frenzies.length * BANANA.monkeys;
    if (this.bananas >= BANANA.max) this.refill = 0;
    else if ((this.refill += dt) >= BANANA.refill - 1e-9) {
      this.bananas++;
      this.refill = 0;
    }

    this.remember(written);
    // Dormida la franja, la frase espera; empezada la lectura, se termina.
    if ((awake || this.line.phase === "read") && this.line.step(dt)) {
      const { letters, hung } = this.line;
      const ink = this.game.reward((LINE.pays * hung.length * letters) / LINE.letters, LINE.least * hung.length);
      events.push({ type: "read", ink, letters });
    }
    if ((this.thiefIn -= dt) <= 1e-9) {
      this.thiefIn = this.between(THIEF.every);
      events.push({ type: "thief" });
    }
    if ((this.napIn -= dt) <= 1e-9) {
      this.napIn = this.between(NAP.every);
      events.push({ type: "nap" });
    }
    this.stepOrder(dt, awake, events);

    this.bubbleIn = Math.max(0, this.bubbleIn - dt);
    if (awake && this.bubbleIn <= 1e-9) {
      const bubble = this.nextBubble();
      if (bubble) {
        this.bubbleIn = BUBBLE.every;
        events.push({ type: "bubble", ...bubble });
      }
    }
    return events;
  }

  /** Caza una palabra que flota y, si sirve, la cuelga. `thrown`, si la tocó un mono lanzado; `from`, dónde estaba. */
  catchWord(text: string, thrown: boolean, from = { x: 0, y: 0 }): Catch {
    this.streak = Math.min(STREAK.max, this.streak + 1);
    this.streakLeft = STREAK.lasts;
    const times = this.streak * (thrown ? THROWN : 1);
    const ink = this.game.reward(BUBBLE.pays * times, times);
    const asked = this.order;
    const useful = asked !== null && fits(asked.order, text);
    let done: Decimal | null = null;
    if (asked && useful && ++asked.got >= ORDER.words) {
      this.order = null;
      this.bananas = Math.min(BANANA.max, this.bananas + ORDER.bananas);
      done = this.game.reward(ORDER.pays);
    }
    const before = this.line.hung.map((h) => h !== null);
    const hung = this.line.hang(text, from);
    return { ink, streak: this.streak, fits: useful, done, hung, swapped: hung !== null && before[hung]! };
  }

  catchThief(thrown: boolean): Decimal {
    return this.game.reward(THIEF.pays * (thrown ? THROWN : 1));
  }

  wake(): Decimal {
    return this.game.reward(NAP.pays);
  }

  throwBanana(): boolean {
    if (this.bananas === 0) return false;
    this.bananas--;
    return true;
  }

  /** Un mono se comió un plátano. */
  eat(): void {
    this.frenzies.push(BANANA.frenzy);
    this.game.boost = this.frenzies.length * BANANA.monkeys;
  }

  /** La franja se escondió: el frenesí no puede durar lo que dure escondida. */
  calm(): void {
    this.frenzies = [];
    this.game.boost = 0;
  }

  /** Al publicar: nada de la vuelta anterior sigue en marcha. */
  reset(): void {
    this.streak = this.streakLeft = 0;
    this.order = null;
    this.orderIn = ORDER.every;
    this.calm();
    this.waiting = [];
    this.fresh = [];
    this.recent = [];
    this.pool.clear();
    this.line.reset();
  }

  /** Las clases de palabra que los monos dan ahora mismo. Los temas, siempre: los copian. */
  private get able(): Set<Gap> {
    const since = this.clock - RECENT_S;
    const shapes = [...this.pool].filter(([, words]) => words.filter((w) => w.at > since).length >= ENOUGH);
    return new Set<Gap>([...(Object.keys(THEMES) as Theme[]), ...shapes.map(([shape]) => shape)]);
  }

  private nextFrame(): Frame {
    const next = chooseFrame(this.frames, this.able, this.seen, this.random);
    this.seen = [...this.seen, next].slice(-REST);
    return this.frames[next]!;
  }

  private suits(word: string, gap: Gap): boolean {
    return isTheme(gap) ? this.lists[gap].plain.has(withoutAccents(word)) : shapeOf(word)?.shape === gap;
  }

  private between([min, max]: readonly [number, number]): number {
    return min + (max - min) * this.random();
  }

  private stepOrder(dt: number, awake: boolean, events: PlayEvent[]): void {
    if (this.order) {
      if (!awake || (this.order.left -= dt) > 1e-9) return;
      this.order = null;
      events.push({ type: "gaveUp" });
    } else if (this.game.monkeys >= ORDER.monkeys && (this.orderIn -= dt) <= 1e-9) {
      this.orderIn = ORDER.every;
      const order = chooseOrder(this.recent.map((r) => r.word), this.themes, this.random);
      this.order = { order, got: 0, left: ORDER.lasts };
      events.push({ type: "order", order });
    }
  }

  private remember(written: string[]): void {
    if (written.length) {
      for (const word of written.slice(-SAMPLE)) {
        const known = shapeOf(word);
        if (!known) continue;
        const { shape, display } = known;
        const others = (this.pool.get(shape) ?? []).filter((w) => w.word !== display);
        this.pool.set(shape, [...others, { word: display, at: this.clock }].slice(-POOL));
      }
      // Con miles de letras por segundo, las últimas bastan para elegir encargo.
      this.recent = [...this.recent, ...written.slice(-SAMPLE).map((word) => ({ word, at: this.clock }))].slice(-SAMPLE);
      this.fresh = [...this.fresh, ...written].slice(-WAITING);
      this.waiting = [...new Set([...this.waiting, ...written])].sort((a, b) => b.length - a.length).slice(0, WAITING);
    }
    if (this.recent.length && this.recent[0]!.at <= this.clock - RECENT_S) this.recent = this.recent.filter((r) => r.at > this.clock - RECENT_S);
  }

  private nextBubble(): { text: string; copied: boolean } | null {
    const asked = this.order?.order;
    const roll = this.random();
    if (asked && roll < ORDER.share) {
      if (asked.kind === "theme") return { text: asked.words[Math.floor(this.random() * asked.words.length)]!, copied: true };
      const useful = [...this.waiting, ...this.fresh].find((word) => fits(asked, word));
      if (useful) return this.take(useful);
    } else if (!this.waiting.length || roll < (asked ? ORDER.share + LINE.sharedWithOrder : LINE.share)) {
      const useful = this.forLine();
      if (useful) return useful;
    }
    return this.waiting.length ? this.take(this.waiting[0]!) : null;
  }

  /** Una palabra que sirva para la frase que cuelga. */
  private forLine(): { text: string; copied: boolean } | null {
    const { line } = this;
    if (!line.open) return null;
    const pick = <T,>(items: T[]): T | undefined => items[Math.floor(this.random() * items.length)];
    const empty = line.frame.gaps.filter((_, i) => !line.hung[i]);
    const gap = pick(empty.length && this.random() < TO_EMPTY ? empty : line.frame.gaps)!;
    if (isTheme(gap)) {
      const text = pick(this.lists[gap].words.filter((word) => !this.copied.includes(word) && line.fits(word) !== null));
      if (text === undefined) return null;
      this.copied = [...this.copied, text].slice(-COPIED);
      return { text, copied: true };
    }
    const pool = this.pool.get(gap) ?? [];
    const next = pool.find(({ word }) => line.fits(word) !== null);
    if (!next) return null;
    // Al final de la cola: si se escapa, ya volverá.
    this.pool.set(gap, [...pool.filter((w) => w !== next), next]);
    return { text: next.word, copied: false };
  }

  private take(text: string): { text: string; copied: boolean } {
    this.waiting = this.waiting.filter((word) => word !== text);
    this.fresh = [];
    return { text, copied: false };
  }
}
