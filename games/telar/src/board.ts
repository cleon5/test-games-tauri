import type { Cloth } from "./cloth.ts";
import { best } from "./cut.ts";
import { DYES } from "./dyes.ts";
import { meets, ORDERS, type Order } from "./orders.ts";
import { rng } from "./random.ts";
import { DRAFTS } from "./weave.ts";

const could = (order: Order, cloth: Cloth): boolean => {
  const patch = best(cloth, order.id);
  return patch !== null && meets(order, patch);
};

/**
 * Los pedidos de una tela, y el detalle de la mitad. `recent` son tus últimas telas: lo que no habría
 * salido en ninguna solo se pide si falta algo que pedir. Los de la primera son fijos, porque enseñan.
 */
export function boardFor(id: number, places: number, own: ReadonlySet<string>, recent: Cloth[]): Pick<Cloth, "orders" | "details"> {
  if (id === 1) return { orders: ["gorro", "cojin", "bufanda"], details: {} };
  const random = rng(id * 31 + 7);
  const drawn = ORDERS.map((order) => ({ order, luck: random(), known: !recent.length || recent.some((cloth) => could(order, cloth)) }))
    .sort((a, b) => Number(b.known) - Number(a.known) || a.luck - b.luck)
    .slice(0, places)
    .map(({ order }) => order)
    .sort((a, b) => a.width - b.width);
  const details: Cloth["details"] = {};
  for (const { id: order } of drawn) {
    const [asks, kind, which] = [random(), random(), random()];
    if (asks >= 0.5) continue;
    const have = (kind < 0.5 ? DRAFTS : DYES).filter((item) => own.has(item.id));
    details[order] = have[Math.floor(which * have.length)]!.id;
  }
  return { orders: drawn.map((order) => order.id), details };
}
