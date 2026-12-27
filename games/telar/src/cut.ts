import { count, prefix, type Cloth, type Piece } from "./cloth.ts";
import { carries, meets, orderOf, patchOf, pays, worth, type OrderId, type Patch } from "./orders.ts";
import { clamp } from "./random.ts";

export interface Mold {
  order: OrderId;
  /** Fila donde empieza. */
  at: number;
}

const end = ({ order, at }: Mold): number => at + orderOf(order).width;

export const fits = (cloth: Cloth, molds: Mold[], mold: Mold): boolean =>
  Number.isInteger(mold.at) && mold.at >= cloth.trim && end(mold) <= cloth.rows.length && !molds.some((m) => mold.at < end(m) && m.at < end(mold));

/** El hueco libre más cercano a `want`, o `null` si no cabe en ninguno. */
export function nearest(cloth: Cloth, molds: Mold[], order: OrderId, want: number): number | null {
  const start = clamp(Math.round(want), 0, cloth.rows.length);
  for (let far = 0; far <= cloth.rows.length; far++) {
    for (const at of [start - far, start + far]) if (fits(cloth, molds, { order, at })) return at;
  }
  return null;
}

/** El primer tramo que cumple el pedido o, si no hay, el que más se acerca. */
export function best(cloth: Cloth, order: OrderId): Patch | null {
  const wanted = orderOf(order);
  const { width } = wanted;
  const sums = prefix(cloth);
  // Cumplir y llevar el detalle vale más que cumplir a secas; donde ya no hay nada mejor, se para.
  const most = cloth.details[order] ? 2 : 1;
  let found: Patch | null = null;
  let top = -Infinity;
  for (let at = cloth.trim; at + width <= cloth.rows.length && top < most; at++) {
    const patch = patchOf(cloth, sums, at, width);
    const score = !meets(wanted, patch) ? Math.min(0.9999, wanted.ratio(patch)) : carries(wanted, patch) ? 2 : 1;
    if (score > top) [found, top] = [patch, score];
  }
  return found;
}

/** Lo que se cobra al cortar así. Lanza si un molde pisa a otro o se sale. */
export function settle(cloth: Cloth, molds: Mold[]): { pieces: Piece[]; scraps: number; total: number } {
  const sums = prefix(cloth);
  let left = count(sums, cloth.trim, cloth.rows.length - cloth.trim).value;
  const pieces = molds.map((mold, i) => {
    if (!fits(cloth, molds.filter((_, k) => k !== i), mold)) throw new Error(`No cabe: ${mold.order} en la fila ${mold.at}`);
    const order = orderOf(mold.order);
    const patch = patchOf(cloth, sums, mold.at, order.width);
    left -= patch.value;
    return { ...mold, pay: pays(order, patch) };
  });
  const scraps = Math.round(left * worth(cloth));
  return { pieces: pieces.sort((a, b) => a.at - b.at), scraps, total: scraps + pieces.reduce((sum, p) => sum + p.pay, 0) };
}
