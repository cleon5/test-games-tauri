import { threadAt, type Cloth } from "./cloth.ts";
import { GLEAM, rowColor, warpColor } from "./dyes.ts";
import { over } from "./weave.ts";

export interface Area {
  /** De qué fila a cuál, sin contar la última. */
  rows: [from: number, to: number];
  warps?: [from: number, to: number];
  x?: number;
  y?: number;
}

/** Pinta un trozo de tela a `size` píxeles por cruce. Cada hilo es un cilindro que se hunde donde lo cruzan. */
export function paintCloth(ctx: CanvasRenderingContext2D, cloth: Cloth, size: number, { rows: [from, to], warps: [top, bottom] = [0, cloth.warps], x = 0, y = 0 }: Area): void {
  const width = (to - from) * size;
  if (width <= 0) return;
  const image = ctx.createImageData(width, (bottom - top) * size);
  const { data } = image;
  const { warps } = cloth;
  const known = new Map<number, Uint8Array | null>();
  /** 1 donde la trama pasa por encima. */
  const column = (row: number): Uint8Array | null => {
    let cells = known.get(row);
    if (cells === undefined) {
      const { draft } = threadAt(cloth, row);
      cells = row < cloth.trim || row >= cloth.rows.length ? null : Uint8Array.from({ length: warps }, (_, warp) => (over(draft, warp, row, cloth.id, warps) ? 1 : 0));
      known.set(row, cells);
    }
    return cells;
  };
  const up = (row: number, warp: number): boolean => (column(row)?.[Math.min(warps - 1, Math.max(0, warp))] ?? 1) === 1;

  for (let row = from; row < to; row++) {
    if (!column(row)) continue;
    const { kind } = cloth.rows[row]!;
    const weft = rowColor(cloth, row);
    const warpRgb = warpColor(threadAt(cloth, row).dye);
    for (let warp = Math.max(0, top); warp < Math.min(warps, bottom); warp++) {
      const above = up(row, warp);
      const before = above ? up(row, warp - 1) : !up(row - 1, warp);
      const after = above ? up(row, warp + 1) : !up(row + 1, warp);
      const color = !above ? warpRgb : kind === "o" && (warp + row) % 3 === 0 ? GLEAM : weft;
      const slub = 0.965 + (((warp * 73 + row * 151) ^ (warp * row)) % 17) / 240;
      for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
        const across = (((above ? u : v) + 0.5) / size) * 2 - 1;
        const along = (((above ? v : u) + 0.5) / size) * 2 - 1;
        let light = (1 - 0.42 * across * across - (across > 0 ? 0.1 * across : 0)) * slub;
        if ((along < 0 && !before) || (along > 0 && !after)) light *= 1 - 0.34 * along * along;
        const at = (((warp - top) * size + v) * width + (row - from) * size + u) * 4;
        data[at] = color[0] * light;
        data[at + 1] = color[1] * light;
        data[at + 2] = color[2] * light;
        data[at + 3] = 255;
      }
    }
  }
  ctx.putImageData(image, x, y);

  // Una ausencia que no se tejió: un hilo claro entre los dos tramos.
  const thin = Math.max(1, Math.round(size / 3));
  for (const [row] of cloth.spans) {
    if (row <= Math.max(from, cloth.trim) - 1 || row >= to || row <= cloth.trim) continue;
    ctx.fillStyle = "#1b2130";
    ctx.fillRect(x + (row - from) * size, y, thin * 2, image.height);
    ctx.fillStyle = "#fffdf2";
    ctx.fillRect(x + (row - from) * size, y, thin, image.height);
  }
}
