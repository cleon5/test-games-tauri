/** Medidas del mundo. 1 unidad = 1 px CSS. El mundo da la vuelta de lado a lado, como un cilindro. */
export const W = 5760;
export const H = 330;
export const CELL = 6;
export const COLS = W / CELL;
export const ROWS = H / CELL;
export const CELLS = COLS * ROWS;

export interface Point {
  x: number;
  y: number;
}

export const wrap = (x: number): number => ((x % W) + W) % W;
/** De `a` a `b` por el lado corto del cilindro. */
export const deltaX = (a: number, b: number): number => {
  const d = wrap(b - a);
  return d > W / 2 ? d - W : d;
};
export const distance = (a: Point, b: Point): number => Math.hypot(deltaX(a.x, b.x), b.y - a.y);

export const cellAt = (x: number, y: number): number => {
  const row = Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));
  return row * COLS + Math.floor(wrap(x) / CELL);
};
export const centerOf = (cell: number): Point => ({ x: ((cell % COLS) + 0.5) * CELL, y: (Math.floor(cell / COLS) + 0.5) * CELL });

/** Las casillas cuyo centro cae dentro del círculo. */
export function eachCell(x: number, y: number, radius: number, visit: (cell: number) => void): void {
  const top = Math.max(0, Math.floor((y - radius) / CELL)), bottom = Math.min(ROWS - 1, Math.floor((y + radius) / CELL));
  const left = Math.floor((x - radius) / CELL), right = Math.floor((x + radius) / CELL);
  for (let row = top; row <= bottom; row++) {
    for (let column = left; column <= right; column++) {
      const [dx, dy] = [(column + 0.5) * CELL - x, (row + 0.5) * CELL - y];
      if (dx * dx + dy * dy <= radius * radius) visit(row * COLS + ((column % COLS) + COLS) % COLS);
    }
  }
}
