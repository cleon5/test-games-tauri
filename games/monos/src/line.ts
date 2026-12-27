import type { Frame, Gap } from "./frames.ts";
import type { BoardPhrase } from "./sim.ts";

/** Una palabra colgada en su hueco. */
export interface Hung {
  word: string;
  /** Desde dónde llega volando, en unidades de la ventana, y cuánto hace. */
  from: { x: number; y: number };
  age: number;
}

/** Llega, se rellena, un mono la lee, se queda un rato y se va. */
export type Phase = "in" | "open" | "read" | "done" | "out";

const IN_S = 0.5;
/** Se aclara la voz antes de empezar. */
const COUGH_S = 0.7;
/** Lo que está ya leída esperando a que la guarden, y lo que tarda en llegar al libro. */
const DONE_S = 7;
const KEPT_S = 0.7;
const OUT_S = 0.45;

/** La frase que cuelga del cordel. No sabe de tinta: avisa cuando se ha leído. */
export class Line {
  frame: Frame;
  hung: (Hung | null)[] = [];
  phase: Phase = "in";
  /** Segundos en la fase actual. */
  t = 0;
  kept = false;
  private readonly next: () => Frame;
  private readonly suits: (word: string, gap: Gap) => boolean;

  /** `next` trae otra frase; `suits` dice si una palabra es de la clase que pide un hueco. */
  constructor(next: () => Frame, suits: (word: string, gap: Gap) => boolean) {
    this.next = next;
    this.suits = suits;
    this.frame = next();
    this.reset(this.frame);
  }

  /** Se tira lo que hubiera y se cuelga otra frase. */
  reset(frame = this.next()): void {
    this.frame = frame;
    this.hung = frame.gaps.map(() => null);
    this.kept = false;
    this.go("in");
  }

  /** Se pueden colgar palabras. */
  get open(): boolean {
    return this.phase === "in" || this.phase === "open";
  }

  /** Está completa y falta leerla. */
  get ready(): boolean {
    return this.phase === "open" && this.hung.every(Boolean);
  }

  get text(): string {
    const { parts, gaps } = this.frame;
    const text = parts.map((part, i) => part + (i < gaps.length ? (this.hung[i]?.word ?? "…") : "")).join("");
    return text.replace(/^([¡¿]?)(\p{L})/u, (_, sign: string, letter: string) => sign + letter.toUpperCase());
  }

  /** Letras por palabra colgada, de media. */
  get letters(): number {
    return this.hung.reduce((sum, h) => sum + (h?.word.length ?? 0), 0) / this.hung.length;
  }

  /** El trozo que se está leyendo: los pares son carteles y los impares, huecos. −1 si ninguno. */
  get lit(): number {
    if (this.phase !== "read") return -1;
    let left = this.t - COUGH_S;
    let lit = -1;
    for (let i = 0; i <= this.frame.gaps.length * 2 && left > 0; i++) {
      if (this.spoken(i)) lit = i;
      left -= this.spoken(i);
    }
    return lit;
  }

  /** En qué hueco iría una palabra: el primero vacío donde encaje o, si no, el que lleva más tiempo ocupado. */
  fits(word: string): number | null {
    if (!this.open || this.hung.some((h) => h?.word === word)) return null;
    const good = this.frame.gaps.flatMap((gap, i) => (this.suits(word, gap) ? [i] : []));
    const empty = good.find((i) => !this.hung[i]);
    if (empty !== undefined) return empty;
    return good.sort((a, b) => this.hung[b]!.age - this.hung[a]!.age)[0] ?? null;
  }

  hang(word: string, from = { x: 0, y: 0 }): number | null {
    const gap = this.fits(word);
    if (gap !== null) this.hung[gap] = { word, from, age: 0 };
    return gap;
  }

  /** Descuelga una palabra. */
  drop(gap: number): boolean {
    if (this.phase !== "open" || !this.hung[gap]) return false;
    this.hung[gap] = null;
    return true;
  }

  /** Empieza la lectura; `false` si aún no toca. */
  read(): boolean {
    if (!this.ready) return false;
    this.go("read");
    return true;
  }

  /** La frase ya leída, para el tablón. Una sola vez. */
  keep(): BoardPhrase | null {
    if (this.phase !== "done" || this.kept) return null;
    this.kept = true;
    this.t = 0;
    return { text: this.text, words: this.text.split(/\s+/).filter((w) => w.replace(/[^\p{L}]/gu, "").length >= 3).length };
  }

  /** `true` cuando se acaba de leer: es el momento de cobrar. */
  step(dt: number): boolean {
    this.t += dt;
    for (const h of this.hung) if (h) h.age += dt;
    if (this.phase === "in" && this.t >= IN_S) this.go("open");
    else if (this.phase === "read" && this.t >= this.spokenAll) {
      this.go("done");
      return true;
    } else if (this.phase === "done" && this.t >= (this.kept ? KEPT_S : DONE_S)) this.go("out");
    else if (this.phase === "out" && this.t >= OUT_S) this.reset();
    return false;
  }

  /** Cuánto se ha ido ya: 0 colgada, 1 fuera. */
  get gone(): number {
    if (this.phase === "in") return 1 - Math.min(1, this.t / IN_S);
    return this.phase === "out" ? Math.min(1, this.t / OUT_S) : 0;
  }

  private get spokenAll(): number {
    let all = COUGH_S + 0.15;
    for (let i = 0; i <= this.frame.gaps.length * 2; i++) all += this.spoken(i);
    return all;
  }

  private spoken(i: number): number {
    const say = i % 2 ? (this.hung[(i - 1) / 2]?.word ?? "") : this.frame.cards[i / 2]!;
    return say ? 0.22 + say.length * 0.05 : 0;
  }

  private go(phase: Phase): void {
    this.phase = phase;
    this.t = 0;
  }
}
