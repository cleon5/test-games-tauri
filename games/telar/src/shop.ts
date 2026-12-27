import type { Warps } from "./balance.ts";
import type { DyeId } from "./dyes.ts";
import type { DraftId } from "./weave.ts";

export type UpgradeId = "ancho56" | "ancho64" | "tablon4" | "tablon5";
export type ItemId = DraftId | DyeId | UpgradeId;
export interface Upgrade {
  id: UpgradeId;
  name: string;
  price: number;
  gives: string;
  /** La que hay que tener antes. */
  after?: UpgradeId;
}
/** Entran con la tela siguiente. */
export const UPGRADES: readonly Upgrade[] = [
  { id: "ancho56", name: "Telar de 56 hilos", price: 3000, gives: "Tela más ancha: todo paga ×1,25" },
  { id: "ancho64", name: "Telar de 64 hilos", price: 6500, gives: "Tela más ancha: todo paga ×1,5", after: "ancho56" },
  { id: "tablon4", name: "Cuarto pedido", price: 1800, gives: "Cuatro pedidos por tela" },
  { id: "tablon5", name: "Quinto pedido", price: 4800, gives: "Cinco pedidos por tela", after: "tablon4" },
];
export const warpsWith = (own: ReadonlySet<ItemId>): Warps => (own.has("ancho64") ? 64 : own.has("ancho56") ? 56 : 48);
export const placesWith = (own: ReadonlySet<ItemId>): number => (own.has("tablon5") ? 5 : own.has("tablon4") ? 4 : 3);
