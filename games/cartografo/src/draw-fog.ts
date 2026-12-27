import type { Fog } from "./fog.ts";
import { cellAt, deltaX, H, W, type Point } from "./grid.ts";
import { hash } from "./random.ts";

/** Nubes de manuscrito: festones que se hunden del blanco al lapislázuli, y detrás, el cielo con estrellas. */
const STEP = 13;
const COLUMNS = Math.floor(W / STEP);
const SPAN = W / COLUMNS;
const RISE = SPAN * 0.86;
const ROWS = Math.ceil(H / RISE) + 2;
const COUNT = COLUMNS * ROWS;
const RADIUS = 11.4;
const LAYERS = [
  { fill: "#f1f3ea", edge: "#20304f" },
  { fill: "#c6d6da", edge: "#6f8aa0" },
  { fill: "#92adc2", edge: "#54749a" },
  { fill: "#5b7ba6", edge: "#38557f" },
  { fill: "#34507f", edge: "#253c66" },
  { fill: "#243a66", edge: "#1c2e55" },
] as const;
const DEPTH = LAYERS.length;
/** Capas que se abren o cierran por segundo. */
const PACE = 5;
/** Hueco que abre un barco a su alrededor. */
const HOLE = 19;

/** Constelaciones de la noche sin dibujar: estrellas y las líneas que las unen. */
const FIGURES: readonly { stars: readonly (readonly [number, number])[]; lines: readonly (readonly [number, number])[] }[] = [
  // Barco
  { stars: [[-30, 8], [-20, 20], [18, 20], [30, 6], [0, 8], [0, -26], [20, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 4]] },
  // Osa
  { stars: [[-40, -14], [-24, -18], [-10, -8], [4, -2], [8, 16], [32, 16], [34, -4]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  // Pez
  { stars: [[-34, 0], [-14, -14], [12, -10], [22, 0], [12, 11], [-14, 14], [38, -13], [38, 13]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [3, 6], [6, 7], [7, 3]] },
  // Corona
  { stars: [[-28, 16], [-30, -12], [-14, 2], [0, -22], [14, 2], [30, -12], [28, 16]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
  // Serpiente
  { stars: [[-44, 10], [-28, -8], [-10, 8], [8, -10], [26, 6], [40, -12], [50, -8]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  // Ancla
  { stars: [[0, -28], [0, 24], [-12, -16], [12, -16], [-24, 8], [24, 8]], lines: [[0, 1], [2, 3], [4, 1], [1, 5]] },
];
const HEAVENS = Array.from({ length: 34 }, (_, i) => ({
  x: ((i + 0.2 + hash(i + 70) * 0.6) / 34) * W, y: 62 + hash(i + 31) * (H - 124), turn: (hash(i + 5) - 0.5) * 0.9, figure: FIGURES[Math.floor(hash(i * 1.7 + 2) * FIGURES.length)]!,
}));
const STAR = "#e9bd55";

export class FogArt {
  readonly canvas: OffscreenCanvas;
  private c: OffscreenCanvasRenderingContext2D;
  private x = new Float32Array(COUNT);
  private y = new Float32Array(COUNT);
  private size = new Float32Array(COUNT);
  /** Profundidad de cada nube: 0 es mapa a la vista; a más, más adentro. */
  private depth = new Float32Array(COUNT);
  private goal = new Float32Array(COUNT);
  private wait = new Float32Array(COUNT);
  private moving = new Set<number>();
  private stamps: { edge: OffscreenCanvas; fill: OffscreenCanvas }[] = [];
  private ships: Point[] = [];
  private scale: number;
  private fog: Fog;

  constructor(fog: Fog, scale: number) {
    this.fog = fog;
    this.scale = scale;
    this.canvas = new OffscreenCanvas(W * scale, H * scale);
    this.c = this.canvas.getContext("2d")!;
    this.c.scale(scale, scale);
    for (let i = 0; i < COUNT; i++) {
      const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)];
      this.x[i] = (column + (row % 2 ? 0.75 : 0.25)) * SPAN + (hash(i) - 0.5) * 3.4;
      this.y[i] = (row - 0.4) * RISE + (hash(i + 0.5) - 0.5) * 3;
      this.size[i] = 0.92 + hash(i + 0.25) * 0.24;
    }
    for (const { fill, edge } of LAYERS) this.stamps.push({ fill: this.stamp(fill, 0), edge: this.stamp(edge, 1.15) });
    this.reset(fog);
  }

  /** Un disco ya pintado: copiarlo es mucho más barato que trazarlo. */
  private stamp(color: string, more: number): OffscreenCanvas {
    const side = (RADIUS + 3) * 2, size = Math.ceil(side * this.scale), canvas = new OffscreenCanvas(size, size);
    const c = canvas.getContext("2d")!;
    c.scale(canvas.width / side, canvas.width / side);
    c.fillStyle = color;
    c.beginPath();
    c.arc(side / 2, side / 2, RADIUS + more, 0, 7);
    c.fill();
    return canvas;
  }

  reset(fog: Fog): void {
    this.fog = fog;
    this.ships = [];
    this.aim();
    this.depth.set(this.goal);
    this.moving.clear();
    this.paint(0, W);
  }

  /** Vecinas en la rejilla de nubes. */
  private near(i: number, visit: (n: number) => void): void {
    const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)], side = row % 2 ? 1 : 0;
    const go = (dx: number, dy: number) => {
      const y = row + dy;
      if (y >= 0 && y < ROWS) visit(y * COLUMNS + (column + dx + COLUMNS) % COLUMNS);
    };
    go(1, 0);
    go(-1, 0);
    for (const dy of [-1, 1]) {
      go(side, dy);
      go(side - 1, dy);
    }
  }

  /** Hasta dónde debe hundirse cada nube. */
  private aim(): void {
    // Cada nube recuerda el claro del que viene: así la orilla sale redonda y no con la forma de la rejilla.
    const from = new Int32Array(COUNT).fill(-1);
    let front: number[] = [];
    this.goal.fill(DEPTH);
    for (let i = 0; i < COUNT; i++) {
      const y = Math.max(1, Math.min(H - 1, this.y[i]!));
      const open = this.fog.seen[cellAt(this.x[i]!, y)] || this.ships.some((s) => Math.hypot(deltaX(s.x, this.x[i]!), s.y - y) < HOLE);
      if (!open) continue;
      this.goal[i] = 0;
      from[i] = i;
      front.push(i);
    }
    while (front.length) {
      const next: number[] = [];
      for (const i of front) this.near(i, (n) => {
        const source = from[i]!;
        const deep = Math.max(1, Math.hypot(deltaX(this.x[source]!, this.x[n]!), this.y[source]! - this.y[n]!) / SPAN);
        if (deep >= this.goal[n]! - 0.01) return;
        this.goal[n] = deep;
        from[n] = source;
        next.push(n);
      });
      front = next;
    }
  }

  /** Nuevo mapa a la vista. `order` son las casillas en el orden en que se vieron: por ahí se va abriendo. */
  open(order: readonly number[] = [], seconds = 0): void {
    this.aim();
    const when = new Map<number, number>();
    order.forEach((cell, i) => when.set(cell, (i / order.length) * seconds));
    for (let i = 0; i < COUNT; i++) {
      if (this.goal[i] === this.depth[i]) continue;
      this.wait[i] = when.get(cellAt(this.x[i]!, Math.max(1, Math.min(H - 1, this.y[i]!)))) ?? (order.length ? seconds * 0.6 : 0);
      this.moving.add(i);
    }
  }

  /** Los barcos llevan su propio claro. */
  follow(ships: Point[]): void {
    const same = ships.length === this.ships.length && ships.every((s, i) => Math.hypot(deltaX(s.x, this.ships[i]!.x), s.y - this.ships[i]!.y) < 3);
    if (same) return;
    this.ships = ships.map(({ x, y }) => ({ x, y }));
    this.open();
  }

  get busy(): boolean {
    return this.moving.size > 0;
  }

  /** Avanza la niebla. Solo repinta lo que cambia. */
  step(dt: number, still: boolean): void {
    if (!this.moving.size) return;
    const strips = new Set<number>();
    for (const i of this.moving) {
      if (!still && (this.wait[i]! -= dt) > 0) continue;
      const [now, goal] = [this.depth[i]!, this.goal[i]!];
      const next = still || Math.abs(goal - now) < PACE * dt ? goal : now + Math.sign(goal - now) * PACE * dt;
      this.depth[i] = next;
      if (next === goal) this.moving.delete(i);
      strips.add(Math.floor(this.x[i]! / 120));
    }
    // Tramos seguidos se pintan de una vez.
    const list = [...strips].sort((a, b) => a - b);
    for (let i = 0; i < list.length;) {
      let j = i;
      while (list[j + 1] === list[j]! + 1) j++;
      this.paint(list[i]! * 120 - 70, (list[j]! + 1) * 120 + 70);
      i = j + 1;
    }
  }

  private paint(from: number, to: number): void {
    if (from < 0) this.region(from + W, W);
    if (to > W) this.region(0, to - W);
    this.region(Math.max(0, from), Math.min(W, to));
  }

  private region(from: number, to: number): void {
    const { c, x, y, size, depth } = this;
    c.save();
    c.beginPath();
    c.rect(from, 0, to - from, H);
    c.clip();
    c.clearRect(from, 0, to - from, H);
    const list: number[] = [], all: number[] = [];
    const edge = RADIUS * 2;
    for (let row = 0; row < ROWS; row++) {
      for (let column = Math.floor((from - edge) / SPAN); column <= Math.ceil((to + edge) / SPAN); column++) {
        const i = row * COLUMNS + ((column % COLUMNS) + COLUMNS) % COLUMNS;
        if (depth[i]! > 0) (depth[i]! >= DEPTH ? all : list).push(i);
      }
    }
    const place = (i: number) => {
      const at = x[i]!;
      return at < from - edge * 2 ? at + W : at > to + edge * 2 ? at - W : at;
    };
    LAYERS.forEach((_, level) => {
      const last = level === DEPTH - 1;
      const here = last ? [...all, ...list.filter((i) => depth[i]! > level)] : list.filter((i) => depth[i]! > level && depth[i]! <= level + 2.2);
      const { edge: rim, fill } = this.stamps[level]!;
      for (const stamp of [rim, fill]) {
        for (const i of here) {
          // Nace ya tocando a sus vecinas: más pequeña se verían lunares.
          const grown = (0.58 + 0.42 * Math.min(1, depth[i]! - level)) * size[i]!;
          const side = (RADIUS + 3) * 2 * grown;
          c.drawImage(stamp, place(i) - side / 2, y[i]! - side / 2, side, side);
        }
      }
    });
    // Estrellas de oro, muy de vez en cuando
    c.fillStyle = STAR;
    this.heavens(from, to);
    for (const i of all) {
      const luck = hash(i * 3.7 + 11);
      if (luck > 0.07) continue;
      const r = 1.3 + luck * 26, [sx, sy] = [place(i), y[i]!];
      c.globalAlpha = 0.5 + luck * 6;
      this.star(sx, sy, r);
    }
    c.globalAlpha = 1;
    c.restore();
  }

  private star(x: number, y: number, r: number): void {
    const { c } = this;
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const far = k % 2 ? r * 0.32 : r, turn = (k / 8) * Math.PI * 2;
      c.lineTo(x + Math.sin(turn) * far, y - Math.cos(turn) * far);
    }
    c.fill();
  }

  /** Noche cerrada en ese punto. */
  private dark(x: number, y: number): boolean {
    const row = Math.max(0, Math.min(ROWS - 1, Math.round(y / RISE + 0.4)));
    return this.depth[row * COLUMNS + ((Math.floor(x / SPAN) % COLUMNS) + COLUMNS) % COLUMNS]! >= DEPTH;
  }

  private heavens(from: number, to: number): void {
    const { c } = this;
    c.strokeStyle = STAR;
    c.lineWidth = 0.9;
    for (const { x, y, turn, figure } of HEAVENS) {
      if (x < from - 60 || x > to + 60) continue;
      const [cos, sin] = [Math.cos(turn) * 1.15, Math.sin(turn) * 1.15];
      const stars = figure.stars.map(([a, b]) => ({ x: x + a * cos - b * sin, y: y + a * sin + b * cos }));
      // En cuanto la niebla se acerca a una de sus estrellas, la figura entera se apaga.
      if (!stars.every((s) => this.dark(s.x, s.y))) continue;
      c.globalAlpha = 0.34;
      c.setLineDash([2, 3.5]);
      for (const [a, b] of figure.lines) {
        c.beginPath();
        c.moveTo(stars[a]!.x, stars[a]!.y);
        c.lineTo(stars[b]!.x, stars[b]!.y);
        c.stroke();
      }
      c.setLineDash([]);
      c.globalAlpha = 0.95;
      stars.forEach((s, i) => this.star(s.x, s.y, 3 + hash(i + x) * 1.8));
    }
  }
}
