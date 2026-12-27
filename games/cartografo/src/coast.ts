import type { Point } from "./grid.ts";
import { FINE, FINE_COLS, FINE_ROWS, type World } from "./world.ts";

/** Columnas de más a cada lado: la costa que cruza el borde del mundo se dibuja entera. */
const PAD = 14;
/** Para cada mezcla de esquinas en tierra, de qué lado a qué lado va la costa: 0 arriba, 1 derecha, 2 abajo, 3 izquierda. */
const CASES: readonly (readonly [number, number][])[] = [
  [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[3, 2]],
  [[2, 3]], [[2, 0]], [[0, 1], [2, 3]], [[2, 1]], [[1, 3]], [[1, 0]], [[0, 3]], [],
];

/** Las costas del mundo como líneas cerradas, con la tierra siempre a la izquierda. */
export function coastlines(world: World): Point[][] {
  const columns = FINE_COLS + PAD * 2;
  const value = (column: number, row: number): number =>
    column <= 0 || column >= columns ? -1 : world.heights[row * FINE_COLS + ((column - PAD + FINE_COLS) % FINE_COLS)]!;
  const next = new Map<number, { to: number; at: Point }>();
  const cross = (a: number, b: number) => Math.max(0.05, Math.min(0.95, a / (a - b)));

  for (let row = 0; row < FINE_ROWS - 1; row++) {
    for (let column = 0; column < columns; column++) {
      const [tl, tr, br, bl] = [value(column, row), value(column + 1, row), value(column + 1, row + 1), value(column, row + 1)];
      const which = (tl > 0 ? 1 : 0) + (tr > 0 ? 2 : 0) + (br > 0 ? 4 : 0) + (bl > 0 ? 8 : 0);
      for (const [from, to] of CASES[which]!) {
        const key = (side: number) => {
          if (side === 0) return (row * (columns + 1) + column) * 2;
          if (side === 2) return ((row + 1) * (columns + 1) + column) * 2;
          return (row * (columns + 1) + column + (side === 1 ? 1 : 0)) * 2 + 1;
        };
        const [x, y] = from === 0 ? [column + cross(tl, tr), row]
          : from === 2 ? [column + cross(bl, br), row + 1]
          : from === 1 ? [column + 1, row + cross(tr, br)]
          : [column, row + cross(tl, bl)];
        next.set(key(from), { to: key(to), at: { x: (x - PAD) * FINE, y: y * FINE } });
      }
    }
  }
  const loops: Point[][] = [];
  while (next.size) {
    const loop: Point[] = [];
    let key = next.keys().next().value!;
    for (let step = next.get(key); step; step = next.get(key)) {
      loop.push(step.at);
      next.delete(key);
      key = step.to;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}

/** Une los puntos con curvas que pasan por la mitad de cada tramo. */
export function softPath(loops: Point[][]): Path2D {
  const path = new Path2D();
  for (const loop of loops) {
    const last = loop.at(-1)!, first = loop[0]!;
    path.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]!;
      path.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    });
    path.closePath();
  }
  return path;
}
