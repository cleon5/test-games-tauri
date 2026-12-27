// Simula partidas y mide en qué tela cae cada compra. Opciones:
//   --jugador=cuidadoso|casual   cómo coloca los moldes
//   --telas=60                   cuántas telas dura cada partida
//   --frasco=si|no               si echa el tinte cada día
//   --partida=<partida.json>     usa los minutos de tus telas en vez de días inventados
import { readFileSync } from "node:fs";
import { BATH, ROWS } from "../src/balance.ts";
import { prefix, type Cloth } from "../src/cloth.ts";
import { fits, settle, type Mold } from "../src/cut.ts";
import { DYES, type DyeId } from "../src/dyes.ts";
import { inventDay } from "../src/invent.ts";
import { carries, meets, orderOf, patchOf, pays, worth, type OrderId } from "../src/orders.ts";
import { UPGRADES, type UpgradeId } from "../src/shop.ts";
import { Game } from "../src/sim.ts";
import { DRAFTS, type DraftId } from "../src/weave.ts";

const option = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=") ?? fallback;
const careful = option("jugador", "cuidadoso") !== "casual";
const cloths = Number(option("telas", "60"));
const file = option("partida", "");
const dyes = option("frasco", "si") !== "no";
const GAMES = 5;

/** El reparto que más paga, mirando todos los huecos. */
function perfect(cloth: Cloth): Mold[] {
  const orders = cloth.orders.map(orderOf);
  const sums = prefix(cloth);
  const sets = 1 << orders.length;
  const gain = orders.map((o) => Array.from({ length: Math.max(0, cloth.rows.length - o.width + 1) }, (_, at) => {
    const patch = patchOf(cloth, sums, at, o.width);
    return pays(o, patch) - patch.value * worth(cloth);
  }));
  // value[fila][pedidos ya puestos]: lo más que se gana hasta esa fila.
  const value = Array.from({ length: cloth.rows.length + 1 }, () => Array<number>(sets).fill(-Infinity));
  const from = Array.from({ length: cloth.rows.length + 1 }, () => Array<{ row: number; set: number; mold?: Mold } | undefined>(sets));
  value[cloth.trim]![0] = 0;
  const reach = (row: number, set: number, v: number, back: { row: number; set: number; mold?: Mold }) => {
    if (v <= value[row]![set]!) return;
    value[row]![set] = v;
    from[row]![set] = back;
  };
  for (let row = cloth.trim; row < cloth.rows.length; row++) for (let set = 0; set < sets; set++) {
    const v = value[row]![set]!;
    if (v === -Infinity) continue;
    reach(row + 1, set, v, { row, set });
    orders.forEach((o, k) => {
      if (set & (1 << k) || row + o.width > cloth.rows.length) return;
      reach(row + o.width, set | (1 << k), v + gain[k]![row]!, { row, set, mold: { order: o.id, at: row } });
    });
  }
  let row = cloth.rows.length;
  let set = value[row]!.reduce((best, v, k, all) => (v > all[best]! ? k : best), 0);
  const molds: Mold[] = [];
  for (let back = from[row]![set]; back; back = from[row]![set]) {
    if (back.mold) molds.push(back.mold);
    ({ row, set } = back);
  }
  return molds;
}
/** Suelta cada pedido en el primer hueco que cumple. */
function quick(cloth: Cloth): Mold[] {
  const sums = prefix(cloth);
  const molds: Mold[] = [];
  for (const id of cloth.orders) {
    const order = orderOf(id);
    for (let at = cloth.trim; at + order.width <= cloth.rows.length; at++) {
      if (!meets(order, patchOf(cloth, sums, at, order.width)) || !fits(cloth, molds, { order: id, at })) continue;
      molds.push({ order: id, at });
      break;
    }
  }
  return molds;
}

const saved = file ? new Game(JSON.parse(readFileSync(file, "utf8")).data).finished().map((c) => c.rows.map((r) => r.secs)) : null;
if (saved && !saved.length) throw new Error("Esa partida aún no tiene telas terminadas");
const items = [...DRAFTS, ...DYES, ...UPGRADES].filter((i) => i.price).sort((a, b) => a.price - b.price);
const isUpgrade = (id: string): id is UpgradeId => UPGRADES.some((u) => u.id === id);
const bought = items.map((): number[] => []);
const income: number[][] = [];
const lifts: number[] = [];
let [wanted, worn, met, hung] = [0, 0, 0, 0];
const sales = new Map<OrderId, number>();

/** Por la mañana elige el dibujo y los hilos que más minutos de prenda tienen con detalle; si no, los que lleva. */
function dress(game: Game): void {
  const { orders, details } = game.day.cloth;
  const weight = new Map<string, number>();
  for (const id of orders) if (details[id]) weight.set(details[id], (weight.get(details[id]) ?? 0) + orderOf(id).width);
  for (const list of [DRAFTS, DYES]) {
    const pick = [...list].filter((i) => weight.has(i.id)).sort((a, b) => weight.get(b.id)! - weight.get(a.id)!)[0];
    if (pick) game.choose(pick.id as DraftId | DyeId);
  }
}
for (let g = 0; g < GAMES; g++) {
  const game = new Game();
  let minute = 1000;
  const earned: number[] = [];
  for (let n = 1; earned.length < cloths; n++) {
    const day = saved ? saved[(n + g) % saved.length]! : inventDay(g * 1000 + n);
    const feed = (list: number[]) => game.minutes(list.map((secs) => [minute++, secs]));
    if (careful) dress(game);
    // El tinte, hacia media mañana: el casual no mira dónde cae.
    const when = careful ? 90 : (n * 137) % (ROWS - BATH.rows);
    feed(day.slice(0, when));
    if (dyes) game.pour();
    feed([...day.slice(when), ...Array<number>(600).fill(0), 40]);
    for (const cloth of [...game.pile]) {
      const best = perfect(cloth);
      lifts.push(settle(cloth, best).total / settle(cloth, quick(cloth)).total);
      const molds = careful ? best : quick(cloth);
      const sums = prefix(cloth);
      hung += cloth.orders.length;
      for (const { order, at } of molds) {
        const patch = patchOf(cloth, sums, at, orderOf(order).width);
        if (!meets(orderOf(order), patch)) continue;
        met++;
        sales.set(order, (sales.get(order) ?? 0) + 1);
        const has = carries(orderOf(order), patch);
        if (has !== null) wanted++;
        if (has) worn++;
      }
      earned.push(game.sell(cloth, molds, minute)!);
      items.forEach((item, i) => {
        const { id } = item;
        if (!game.own.has(id) && (isUpgrade(id) ? game.improve(id) : game.choose(id)) === "bought") bought[i]!.push(earned.length);
      });
    }
  }
  income.push(earned);
}
const middle = (list: number[]): number => [...list].sort((a, b) => a - b)[list.length >> 1] ?? NaN;
console.log(`${careful ? "Cuidadoso" : "Casual"}, ${GAMES} partidas de ${cloths} telas${saved ? ` con ${saved.length} telas tuyas` : ", con días inventados"}`);
items.forEach((item, i) => console.log(`  ${item.name.padEnd(18)} ${String(item.price).padStart(5)} reales   tela ${middle(bought[i]!)}`));
const stretch = (from: number, to: number) => middle(income.flatMap((one) => one.slice(from, to)));
console.log(`  Cobro por tela      telas 1-5: ${stretch(0, 5)}; 6-15: ${stretch(5, 15)}; 16-30: ${stretch(15, 30)}; 31 en adelante: ${stretch(30, cloths)}`);
console.log(`  Pedidos cumplidos   ${Math.round((met / hung) * 100)} %; de los que pedían detalle, lo llevan ${Math.round((worn / Math.max(1, wanted)) * 100)} %`);
console.log(`  Prendas             ${[...sales].sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${n}`).join(", ")}`);
console.log(`  Cobro, todas             mediana ${middle(income.flat())}, de ${Math.min(...income.flat())} a ${Math.max(...income.flat())}`);
console.log(`  Colocar bien rinde  ×${middle(lifts).toFixed(2)} sobre el primer hueco que cumple`);
