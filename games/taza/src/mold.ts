import { seededRandom } from "./random.ts";

/** La mancha: un autómata celular sobre un disco. Cada celda sube de nivel si tiene vecinas más avanzadas. */

export const N = 96;
const RADIUS = 46.5;
const MIDDLE = (N - 1) / 2;
/** Cuánto vale de más una celda sobre galleta. */
const LAND_WORTH = 3;
const LAND_GROWTH = 2;
/** Cada nivel tarda más en extenderse que el anterior. */
const SLOWNESS = [1, 0.4, 0.24, 0.16, 0.1];
const WET_FADE = 0.5;
const AROUND = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1];
export const MAX_LEVEL = 5;

/** Las celdas que caen dentro de la taza. */
export const INSIDE: readonly number[] = Array.from({ length: N * N }, (_, i) => i).filter(
  (i) => Math.hypot((i % N) - MIDDLE, Math.floor(i / N) - MIDDLE) <= RADIUS,
);
const IS_INSIDE = new Uint8Array(N * N);
for (const i of INSIDE) IS_INSIDE[i] = 1;
export const SIZE = INSIDE.length;

/** De −1 a 1 en cada eje, como en la taza, a celdas. */
export const toCell = (u: number) => u * RADIUS + MIDDLE;
export const fromCell = (c: number) => (c - MIDDLE) / RADIUS;

/** Parte de la taza donde el moho no agarra, y tamaño de esos mares en celdas. */
const SEA_SHARE = 0.27;
const SEA_SIZE = 15;
/** Una gota fuerte deja cruzar un mar, despacio. */
const FORD = 0.08;

/** Mares de una taza: ruido suave, y más líquido hacia el borde. */
function seas(seed: number): Uint8Array<ArrayBuffer> {
  const random = seededRandom(seed);
  const wide = Math.ceil(N / SEA_SIZE) + 2;
  const knots = Array.from({ length: wide * wide }, random);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const depth = (i: number) => {
    const [x, y] = [(i % N) / SEA_SIZE, Math.floor(i / N) / SEA_SIZE];
    const [cx, cy, tx, ty] = [Math.floor(x), Math.floor(y), smooth(x % 1), smooth(y % 1)];
    const row = (r: number) => knots[r * wide + cx]! * (1 - tx) + knots[r * wide + cx + 1]! * tx;
    const r = Math.hypot((i % N) - MIDDLE, Math.floor(i / N) - MIDDLE) / RADIUS;
    return row(cy) * (1 - ty) + row(cy + 1) * ty + 0.6 * Math.max(0, r - 0.86) * 7;
  };
  const byDepth = INSIDE.map((i) => [depth(i), i] as const).sort((a, b) => b[0] - a[0]);
  const sea = new Uint8Array(N * N);
  for (const [, i] of byDepth.slice(0, Math.round(SIZE * SEA_SHARE))) sea[i] = 1;
  return sea;
}

const digits = (cells: Uint8Array) => INSIDE.map((i) => cells[i]).join("");

export class Mold {
  readonly level = new Uint8Array(N * N);
  readonly land = new Uint8Array(N * N);
  /** Humedad de las gotas: dura unos pocos latidos. */
  private readonly wet = new Float32Array(N * N);
  /** Se remueven con todo lo demás, así que se guardan celda a celda. */
  private sea = new Uint8Array(N * N);
  /** Cuántas celdas hay de cada nivel o más, y cuánto valen contando la galleta. */
  readonly cells = new Array<number>(MAX_LEVEL + 1).fill(0);
  readonly worth = new Array<number>(MAX_LEVEL + 1).fill(0);
  landCells = 0;

  /** Reparte los mares de una taza nueva. */
  flood(seed: number): void {
    this.sea = seas(seed);
  }
  isSea = (x: number, y: number): boolean => this.sea[Math.round(y) * N + Math.round(x)] === 1;

  /** Parte de la taza que ya alcanzó un nivel. */
  share(level: number): number {
    return (this.cells[level] ?? 0) / SIZE;
  }

  count(): void {
    this.cells.fill(0);
    this.worth.fill(0);
    this.landCells = 0;
    for (const i of INSIDE) {
      const level = this.level[i]!;
      this.cells[level]!++;
      this.worth[level]! += this.land[i] ? LAND_WORTH : 1;
      this.landCells += this.land[i]!;
    }
    for (let l = MAX_LEVEL - 1; l >= 0; l--) {
      this.cells[l]! += this.cells[l + 1]!;
      this.worth[l]! += this.worth[l + 1]!;
    }
  }

  /** Un latido. Devuelve cuántas celdas subieron. */
  pulse(rate: number, cap: number, random: () => number): number {
    const grown: number[] = [];
    for (const i of INSIDE) {
      const own = this.level[i]!;
      if (own >= cap) continue;
      const afloat = !own && this.sea[i] && !this.land[i];
      if (afloat && this.wet[i]! < 1) continue;
      let ahead = 0;
      for (const step of AROUND) if (this.level[i + step]! > own) ahead++;
      if (!ahead) continue;
      const each = Math.min(0.9, rate * SLOWNESS[own]! * (1 + this.wet[i]!) * (this.land[i] ? LAND_GROWTH : 1) * (afloat ? FORD : 1));
      if (random() < 1 - (1 - each) ** ahead) grown.push(i);
    }
    for (const i of grown) this.level[i]!++;
    for (const i of INSIDE) this.wet[i]! *= WET_FADE;
    this.erode(random);
    this.count();
    return grown.length;
  }

  /** La galleta se deshace por la orilla. */
  private erode(random: () => number): void {
    if (!this.landCells) return;
    const lost = INSIDE.filter((i) => this.land[i] && AROUND.some((step) => !this.land[i + step]) && random() < 0.11);
    for (const i of lost) this.land[i] = 0;
  }

  private *disc(x: number, y: number, radius: number): Generator<[cell: number, distance: number]> {
    for (let cy = Math.max(0, Math.floor(y - radius)); cy <= Math.min(N - 1, Math.ceil(y + radius)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - radius)); cx <= Math.min(N - 1, Math.ceil(x + radius)); cx++) {
        const distance = Math.hypot(cx - x, cy - y);
        if (distance <= radius && IS_INSIDE[cy * N + cx]) yield [cy * N + cx, distance];
      }
    }
  }

  /** Sube un corro de celdas hasta un nivel. Nunca baja ninguna. */
  seed(x: number, y: number, radius: number, level: number): void {
    for (const [i] of this.disc(x, y, radius)) this.level[i] = Math.max(this.level[i]!, level);
  }

  /** Empapa un corro. */
  soak(x: number, y: number, radius: number, amount: number): void {
    for (const [i, d] of this.disc(x, y, radius)) this.wet[i] = Math.max(this.wet[i]!, amount * (1 - (0.6 * d) / radius));
  }

  /** Lo del centro de la gota pierde un nivel, pero no muere. */
  douse(x: number, y: number, radius: number): void {
    for (const [i] of this.disc(x, y, radius)) this.level[i] = Math.max(Math.min(1, this.level[i]!), this.level[i]! - 1);
  }

  /** Deja un corro limpio. */
  clear(x: number, y: number, radius: number): void {
    for (const [i] of this.disc(x, y, radius)) this.level[i] = 0;
  }

  /** Pone galleta, con el borde ondulado. */
  cookie(x: number, y: number, radius: number): void {
    for (const [i, d] of this.disc(x, y, radius)) {
      const angle = Math.atan2(Math.floor(i / N) - y, (i % N) - x);
      if (d <= radius - 0.9 + 0.9 * Math.cos(angle * 11)) this.land[i] = 1;
    }
  }

  /** El nivel más alto cerca de un punto. */
  best(x: number, y: number, radius: number): number {
    let best = 0;
    for (const [i] of this.disc(x, y, radius)) best = Math.max(best, this.level[i]!);
    return best;
  }

  /** Una celda al azar de ese nivel o más; `null` si no hay. */
  pick(level: number, random: () => number): { x: number; y: number } | null {
    const some = INSIDE.filter((i) => this.level[i]! >= level);
    const i = some[Math.floor(random() * some.length)];
    return i === undefined ? null : { x: i % N, y: Math.floor(i / N) };
  }

  /** La cuchara: cada anillo gira un poco distinto. Mezcla, pero no borra. */
  stir(turn: number): void {
    const [level, land, sea] = [this.level.slice(), this.land.slice(), this.sea.slice()];
    for (const i of INSIDE) {
      const [dx, dy] = [(i % N) - MIDDLE, Math.floor(i / N) - MIDDLE];
      const r = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx) - turn * Math.sin((Math.PI * r) / RADIUS);
      const from = Math.round(MIDDLE + r * Math.sin(angle)) * N + Math.round(MIDDLE + r * Math.cos(angle));
      if (!IS_INSIDE[from]) continue;
      this.level[i] = level[from]!;
      this.land[i] = land[from]!;
      this.sea[i] = sea[from]!;
    }
    this.count();
  }

  wash(): void {
    for (const cells of [this.level, this.land, this.wet]) cells.fill(0);
    this.count();
  }

  toSave() {
    return { nivel: digits(this.level), galleta: this.landCells ? digits(this.land) : "", mar: digits(this.sea) };
  }

  load(level: string, land: string, sea: string): void {
    if (!/^[0-5]+$/.test(level) || level.length !== SIZE) throw new Error("La mancha guardada no encaja en la taza");
    if (land && (!/^[01]+$/.test(land) || land.length !== SIZE)) throw new Error("La galleta guardada no encaja en la taza");
    if (!/^[01]+$/.test(sea) || sea.length !== SIZE) throw new Error("Los mares guardados no encajan en la taza");
    INSIDE.forEach((i, at) => {
      this.sea[i] = Number(sea[at]);
      this.level[i] = Number(level[at]);
      this.land[i] = land ? Number(land[at]) : 0;
    });
    this.count();
  }
}
