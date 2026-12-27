import { CAT } from "./balance.ts";

/** El gato: avisa asomado al borde y, si nadie lo espanta, mete la pata en el caldero. */
export class Cat {
  /** Segundos hasta que salte. */
  private away: number;
  /** Segundos que lleva asomado; `null`, no está. */
  private here: number | null = null;
  private readonly random: () => number;

  constructor(random: () => number, away: number = CAT.first) {
    this.random = random;
    this.away = away;
  }

  get waiting(): number {
    return Math.max(0, this.away);
  }
  get peeking(): boolean {
    return this.here !== null;
  }
  /** `often` acorta las visitas. Devuelve lo que acaba de hacer. */
  step(dt: number, often: number): "comes" | "stirs" | null {
    if (this.here === null) {
      if ((this.away -= dt / often) > 0) return null;
      this.here = 0;
      return "comes";
    }
    if ((this.here += dt) < CAT.warns) return null;
    this.leave();
    return "stirs";
  }
  /** Se va, y vuelve al cabo de un buen rato. */
  leave(): void {
    this.here = null;
    this.away = CAT.every[0] + this.random() * (CAT.every[1] - CAT.every[0]);
  }
}
