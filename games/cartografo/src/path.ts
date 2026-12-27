import { CELL, cellAt, centerOf, COLS, deltaX, distance, H, ROWS, type Point } from "./grid.ts";
import type { World } from "./world.ts";

const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const;

/** Montículo mínimo de casillas por prioridad. */
class Heap {
  private items: number[] = [];
  private keys: number[] = [];
  get size(): number {
    return this.items.length;
  }
  push(item: number, key: number): void {
    const { items, keys } = this;
    let i = items.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (keys[up]! <= key) break;
      items[i] = items[up]!;
      keys[i] = keys[up]!;
      i = up;
    }
    items[i] = item;
    keys[i] = key;
  }
  pop(): number {
    const { items, keys } = this;
    const first = items[0]!, item = items.pop()!, key = keys.pop()!;
    const n = items.length;
    if (!n) return first;
    let i = 0;
    for (;;) {
      let down = 2 * i + 1;
      if (down >= n) break;
      if (down + 1 < n && keys[down + 1]! < keys[down]!) down++;
      if (keys[down]! >= key) break;
      items[i] = items[down]!;
      keys[i] = keys[down]!;
      i = down;
    }
    items[i] = item;
    keys[i] = key;
    return first;
  }
}

/** El agua navegable más cercana. */
export function nearestSea(world: World, at: Point): Point {
  const start = cellAt(at.x, at.y);
  if (world.sea[start]) return at;
  let best: Point | null = null, least = Infinity;
  const [column, row] = [start % COLS, Math.floor(start / COLS)];
  for (let ring = 1; ring < COLS / 2; ring++) {
    // Un anillo más lejano ya no puede ganar.
    if (best && (ring - 1) * CELL > least) break;
    for (let dy = -ring; dy <= ring; dy++) {
      if (row + dy < 0 || row + dy >= ROWS) continue;
      const side = Math.abs(dy) === ring;
      for (let dx = -ring; dx <= ring; dx += side ? 1 : 2 * ring) {
        const cell = (row + dy) * COLS + ((column + dx) % COLS + COLS) % COLS;
        if (!world.sea[cell]) continue;
        const center = centerOf(cell), far = distance(at, center);
        if (far < least) [best, least] = [center, far];
      }
    }
  }
  return best ?? at;
}

/** Camino por mar de `from` a `to`. La `x` sigue contando al pasar el borde del mundo. */
export function findPath(world: World, from: Point, to: Point): Point[] {
  const start = cellAt(from.x, from.y), goal = cellAt(to.x, to.y);
  const target = centerOf(goal);
  const cost = new Float32Array(COLS * ROWS).fill(Infinity);
  const previous = new Int32Array(COLS * ROWS).fill(-1);
  const closed = new Uint8Array(COLS * ROWS);
  const open = new Heap();
  cost[start] = 0;
  open.push(start, 0);
  while (open.size) {
    const cell = open.pop();
    if (cell === goal) break;
    if (closed[cell]) continue;
    closed[cell] = 1;
    const [column, row] = [cell % COLS, Math.floor(cell / COLS)];
    for (const [dx, dy, length] of STEPS) {
      const y = row + dy;
      if (y < 0 || y >= ROWS) continue;
      const next = y * COLS + (column + dx + COLS) % COLS;
      if (!world.sea[next] || closed[next]) continue;
      // Pegarse a la costa o al margen del mapa cuesta un poco más.
      const rough = (world.shore[next]! < 3 ? 1.5 : 1) + (y < 3 || y > ROWS - 4 ? 0.8 : 0);
      const total = cost[cell]! + length * rough;
      if (total >= cost[next]!) continue;
      cost[next] = total;
      previous[next] = cell;
      open.push(next, total + distance(centerOf(next), target) / CELL);
    }
  }
  if (goal !== start && previous[goal] === -1) return [from, from];
  const cells = [goal];
  while (cells[0] !== start) cells.unshift(previous[cells[0]!]!);
  return smooth(world, straighten(world, unroll(from, to, cells)));
}

/** Quita el salto al dar la vuelta al mundo: la `x` puede salirse de rango. */
function unroll(from: Point, to: Point, cells: number[]): Point[] {
  const points = [from, ...cells.slice(1, -1).map(centerOf), to];
  const out: Point[] = [{ ...from }];
  for (let i = 1; i < points.length; i++) {
    const last = out[i - 1]!;
    out.push({ x: last.x + deltaX(last.x, points[i]!.x), y: points[i]!.y });
  }
  return out;
}

function clear(world: World, a: Point, b: Point): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
  for (let i = 1; i < steps; i++) {
    const cell = cellAt(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
    if (!world.sea[cell] || world.shore[cell]! < 2) return false;
  }
  return true;
}

/** Une con rectas lo que se ve de punto a punto. */
function straighten(world: World, points: Point[]): Point[] {
  const out = [points[0]!];
  let at = 0;
  while (at < points.length - 1) {
    let far = at + 1;
    for (let next = Math.min(points.length - 1, at + 60); next > far; next--) {
      if (clear(world, points[at]!, points[next]!)) far = next;
    }
    out.push(points[far]!);
    at = far;
  }
  return out;
}

/** Redondea las esquinas: un barco no gira en seco. Si el atajo pisa tierra, la esquina se queda. */
function smooth(world: World, points: Point[]): Point[] {
  const wet = (a: Point, b: Point): boolean => {
    for (let i = 0; i <= 6; i++) if (!world.sea[cellAt(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6)]) return false;
    return true;
  };
  let out = points;
  for (let round = 0; round < 2; round++) {
    const next = [out[0]!];
    for (let i = 1; i < out.length - 1; i++) {
      const [a, b, c] = [out[i - 1]!, out[i]!, out[i + 1]!];
      const before = { x: b.x * 0.75 + a.x * 0.25, y: b.y * 0.75 + a.y * 0.25 };
      const after = { x: b.x * 0.75 + c.x * 0.25, y: b.y * 0.75 + c.y * 0.25 };
      if (wet(before, after)) next.push(before, after);
      else next.push(b);
    }
    next.push(out.at(-1)!);
    out = next;
  }
  return out.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.max(6, Math.min(H - 6, Math.round(p.y * 10) / 10)) }));
}

export function lengthOf(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
  return total;
}

/** El tramo del camino hasta `far` unidades. */
export function cutAt(path: readonly Point[], far: number): Point[] {
  const out = [path[0]!];
  let left = Math.max(0, far);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!;
    const step = Math.hypot(b.x - a.x, b.y - a.y);
    if (step >= left) {
      const t = step ? left / step : 0;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      return out;
    }
    left -= step;
    out.push(b);
  }
  return out;
}

/** Punto a `far` unidades del principio y hacia dónde mira. */
export function pointAlong(path: readonly Point[], far: number): Point & { heading: number } {
  const part = cutAt(path, far);
  const end = part.at(-1)!;
  let from = part.at(-2) ?? end;
  // En un tramo cortísimo el rumbo bailaría: se toma el anterior.
  if (part.length > 2 && Math.hypot(end.x - from.x, end.y - from.y) < 0.5) from = part.at(-3)!;
  const next = path[Math.min(path.length - 1, part.length - 1)]!;
  const [dx, dy] = Math.hypot(end.x - from.x, end.y - from.y) > 0.01 ? [end.x - from.x, end.y - from.y] : [next.x - end.x, next.y - end.y];
  return { ...end, heading: Math.atan2(dy, dx) };
}
