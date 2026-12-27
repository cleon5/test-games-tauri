import { CELL, CELLS, centerOf, COLS, deltaX, distance, H, ROWS, W, wrap, type Point } from "./grid.ts";
import { islandNames, ruinTeller, seaName, type Ruin } from "./names.ts";
import { perlin } from "./noise.ts";
import { pick, seeded, shuffled, type Random } from "./random.ts";
import { CREATURES, WONDERS } from "./wonders.ts";

export type Good = "madera" | "piedra" | "especias";
export const GOODS: readonly Good[] = ["madera", "piedra", "especias"];

/** Cada era trae otra clase de mundo. */
export const KINDS = [
  { id: "archipielago", name: "Archipiélago", about: "un archipiélago", land: 0.25, wave: 116 },
  { id: "continentes", name: "Grandes tierras", about: "de grandes tierras", land: 0.33, wave: 165 },
  { id: "islotes", name: "Mil islotes", about: "de mil islotes", land: 0.2, wave: 92 },
  { id: "canales", name: "Tierra de canales", about: "lleno de canales", land: 0.37, wave: 98 },
] as const;
export type KindId = (typeof KINDS)[number]["id"];

/** Rejilla fina del relieve: de ella salen las costas que se dibujan. */
export const FINE = 3;
export const FINE_COLS = W / FINE;
export const FINE_ROWS = H / FINE + 1;

const ISLAND_CELLS = 10;
const WONDERS_PER_WORLD = 10;
const LAIRS_PER_WORLD = 7;
/** Franjas de mar arriba y abajo: así siempre se puede dar la vuelta al mundo. */
const EDGE = 44;

export interface Island {
  id: number;
  name: string;
  /** Centro. `x` puede pasarse del borde del mundo. */
  x: number;
  y: number;
  cells: number[];
  good: Good;
  port: Point;
  ruin: Ruin | null;
}

export interface Placed extends Point {
  id: string;
}

export class World {
  readonly name: string;
  readonly kind: (typeof KINDS)[number];
  /** Altura en cada nudo de la rejilla fina: mayor que 0 es tierra. */
  readonly heights = new Float32Array(FINE_COLS * FINE_ROWS);
  /** Isla de cada casilla, −1 si es mar y −2 si es un islote sin nombre. */
  readonly owner = new Int16Array(CELLS).fill(-1);
  /** Casillas de mar por las que se llega a todas partes. */
  readonly sea = new Uint8Array(CELLS);
  /** Distancia a la costa, en casillas, hasta 9. */
  readonly shore = new Uint8Array(CELLS);
  readonly islands: Island[] = [];
  readonly home: Island;
  readonly seed: number;

  constructor(seed: number, kind: KindId) {
    this.seed = seed;
    this.kind = KINDS.find((k) => k.id === kind) ?? KINDS[0];
    const random = seeded(seed);
    this.name = seaName(random);
    this.raise(random);
    this.flood();
    this.measureShore();
    this.settle(random);
    this.home = this.chooseHome();
    this.shareGoods();
  }

  isLand(cell: number): boolean {
    return this.owner[cell] !== -1;
  }

  heightAt(x: number, y: number): number {
    const row = Math.max(0, Math.min(FINE_ROWS - 1, Math.round(y / FINE)));
    return this.heights[row * FINE_COLS + (Math.round(wrap(x) / FINE) % FINE_COLS)]!;
  }

  private raise(random: Random): void {
    const noise = perlin(Math.floor(random() * 2 ** 31));
    const radius = W / (2 * Math.PI);
    const { wave, land } = this.kind;
    for (let row = 0; row < FINE_ROWS; row++) {
      const y = row * FINE;
      const edge = Math.min(1, Math.min(y, H - y) / EDGE);
      const sink = (1 - edge * edge * (3 - 2 * edge)) * 1.3;
      for (let column = 0; column < FINE_COLS; column++) {
        const angle = (column / FINE_COLS) * 2 * Math.PI;
        const [a, b] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
        // Torcer las coordenadas da cabos y bahías en vez de manchas redondas.
        const bend = noise(a / 90 + 40, y / 90, b / 90) * 26;
        let value = 0, size = 1, scale = 1 / wave;
        for (let octave = 0; octave < 5; octave++) {
          value += noise((a + bend) * scale, (y + bend) * scale + octave * 17, b * scale) * size;
          size *= 0.52;
          scale *= 2.05;
        }
        this.heights[row * FINE_COLS + column] = value - sink;
      }
    }
    const sorted = Float32Array.from(this.heights).sort();
    const level = sorted[Math.floor(sorted.length * (1 - land))]!;
    const top = sorted.at(-1)! - level;
    for (let i = 0; i < this.heights.length; i++) this.heights[i] = (this.heights[i]! - level) / top;
  }

  private near(cell: number): number[] {
    const [column, row] = [cell % COLS, Math.floor(cell / COLS)];
    const out = [row * COLS + ((column + 1) % COLS), row * COLS + ((column + COLS - 1) % COLS)];
    if (row > 0) out.push(cell - COLS);
    if (row < ROWS - 1) out.push(cell + COLS);
    return out;
  }

  /** Recorre lo que está unido a `start`. */
  private spread(start: number, accept: (cell: number) => boolean, take: (cell: number) => void): void {
    const queue = [start];
    take(start);
    while (queue.length) {
      for (const next of this.near(queue.pop()!)) {
        if (!accept(next)) continue;
        take(next);
        queue.push(next);
      }
    }
  }

  private flood(): void {
    for (let cell = 0; cell < CELLS; cell++) {
      const { x, y } = centerOf(cell);
      if (this.heightAt(x, y) > 0) this.owner[cell] = -2;
    }
    this.spread(0, (c) => this.owner[c] === -1 && !this.sea[c], (c) => (this.sea[c] = 1));
  }

  private measureShore(): void {
    this.shore.fill(9);
    let front: number[] = [];
    for (let cell = 0; cell < CELLS; cell++) {
      if (this.near(cell).some((n) => this.isLand(n) !== this.isLand(cell))) {
        this.shore[cell] = 1;
        front.push(cell);
      }
    }
    for (let far = 2; far < 9; far++) {
      const next: number[] = [];
      for (const cell of front) {
        for (const n of this.near(cell)) {
          if (this.shore[n]! <= far) continue;
          this.shore[n] = far;
          next.push(n);
        }
      }
      front = next;
    }
  }

  private settle(random: Random): void {
    const nameOne = islandNames(random), tell = ruinTeller(random);
    const visited = new Uint8Array(CELLS);
    for (let start = 0; start < CELLS; start++) {
      if (this.owner[start] !== -2 || visited[start]) continue;
      const cells: number[] = [];
      this.spread(start, (c) => this.owner[c] === -2 && !visited[c], (c) => {
        visited[c] = 1;
        cells.push(c);
      });
      if (cells.length < ISLAND_CELLS) continue;
      const origin = centerOf(start).x;
      let x = 0, y = 0;
      for (const cell of cells) {
        const at = centerOf(cell);
        x += deltaX(origin, at.x);
        y += at.y;
      }
      const center = { x: wrap(origin + x / cells.length), y: y / cells.length };
      const port = this.findPort(center, cells);
      if (!port) continue;
      const id = this.islands.length;
      for (const cell of cells) this.owner[cell] = id;
      const name = nameOne();
      this.islands.push({ id, name, ...center, cells, port, good: "madera", ruin: cells.length > 24 && random() < 0.42 ? tell(name) : null });
    }
  }

  /** Agua pegada a la isla, a ser posible al sur, donde se ve mejor la bandera. */
  private findPort(center: Point, cells: number[]): Point | null {
    const wanted = { x: center.x, y: center.y + Math.sqrt(cells.length) * CELL * 0.6 };
    let best: Point | null = null, least = Infinity;
    for (const cell of cells) {
      if (this.shore[cell] !== 1) continue;
      for (const next of this.near(cell)) {
        const at = centerOf(next);
        const far = distance(wanted, at);
        if (this.sea[next] && at.y > 24 && at.y < H - 24 && far < least) [best, least] = [at, far];
      }
    }
    return best;
  }

  /** Mediana, hacia el centro del mapa y a buena altura. */
  private chooseHome(): Island {
    const rank = (i: Island) =>
      Math.abs(deltaX(W / 2, i.x)) * 0.3 + Math.abs(i.y - 170) * 3 + Math.max(0, 40 - i.cells.length) * 20 + Math.max(0, i.cells.length - 260) * 2;
    return [...this.islands].sort((a, b) => rank(a) - rank(b))[0]!;
  }

  /** Las islas vecinas se reparten los tres bienes: cerca de casa hay de todo. */
  private shareGoods(): void {
    const byDistance = [...this.islands].sort((a, b) => distance(this.home, a) - distance(this.home, b));
    const random = seeded(this.seed + 99);
    let deck: Good[] = [];
    byDistance.forEach((island, index) => {
      if (!deck.length) deck = index === 0 ? ["madera", "piedra", "especias"] : shuffled(GOODS, random);
      island.good = deck.shift()!;
    });
  }

  /** Reparte maravillas, primero las que faltan en la colección, y guaridas de criaturas. */
  place(have: readonly string[]): { wonders: Placed[]; lairs: Placed[] } {
    const random = seeded(this.seed + 7);
    const order = shuffled(WONDERS, random).sort((a, b) => Number(have.includes(a.id)) - Number(have.includes(b.id)));
    const home = this.home.port;
    const taken: Point[] = [];
    const lands = this.islands.filter((i) => i !== this.home && i.cells.length > 20);
    const spot = (inland: boolean, min: number, max: number, apart: number): Point | null => {
      for (let attempt = 0; attempt < 400; attempt++) {
        let at: Point;
        if (inland) {
          const cells = pick(lands, random).cells.filter((c) => this.shore[c]! >= 2);
          if (!cells.length) continue;
          at = centerOf(pick(cells, random));
        } else {
          const cell = Math.floor(random() * CELLS);
          if (!this.sea[cell] || this.shore[cell]! < 5) continue;
          at = centerOf(cell);
        }
        const far = distance(home, at);
        if (at.y < 34 || at.y > H - 40 || far < min || far > max) continue;
        if (taken.some((t) => distance(t, at) < apart)) continue;
        taken.push(at);
        return at;
      }
      return null;
    };
    const wonders: Placed[] = [];
    for (const wonder of order) {
      if (wonders.length === WONDERS_PER_WORLD) break;
      // La primera queda a un viaje corto; las demás, repartidas por el mundo.
      const at = wonders.length ? spot(wonder.where === "tierra", 330, W, 280) : spot(wonder.where === "tierra", 150, 330, 60);
      if (at) wonders.push({ id: wonder.id, ...at });
    }
    const lairs: Placed[] = [];
    for (const creature of shuffled(CREATURES, random)) {
      if (lairs.length === LAIRS_PER_WORLD) break;
      const at = lairs.length ? spot(false, 260, W, 200) : spot(false, 110, 300, 50);
      if (at) lairs.push({ id: creature.id, ...at });
    }
    return { wonders, lairs };
  }
}
