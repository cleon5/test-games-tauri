import { DETAIL, LOOMS, TIMES } from "./balance.ts";
import { count, threadAt, type Cloth, type Counts, type Prefix } from "./cloth.ts";
import type { DyeId } from "./dyes.ts";
import { clamp } from "./random.ts";
import { MOTIF, type DraftId } from "./weave.ts";

export type OrderId = "bufanda" | "gorro" | "cojin" | "bolsa" | "corbata" | "poncho" | "guantes" | "faja" | "delantal" | "mantel" | "manta";
/** El trozo de tela que quedaría dentro de un molde. */
export interface Patch extends Counts {
  cloth: Cloth;
  at: number;
  width: number;
  /** Lo que hay en una parte, en filas desde el borde del molde. */
  part: (from: number, to: number) => Counts;
}
export const patchOf = (cloth: Cloth, sums: Prefix, at: number, width: number): Patch => ({ ...count(sums, at, width), cloth, at, width, part: (from, to) => count(sums, at + from, to - from) });
export interface Order {
  id: OrderId;
  name: string;
  /** Para quién es. */
  who: string;
  /** Ancho en minutos. */
  width: number;
  asks: string;
  /** Llega a 1 cuando cumple. */
  ratio: (c: Patch) => number;
  /** Una vez cumplido, de 0 a 1 según cuánto acierta. */
  extra: (c: Patch) => number;
  says: (c: Patch) => string;
}

const pct = (part: number): string => `${Math.round(part * 100)} %`;
const least = (c: Counts): [name: string, rows: number] => ([["Fría", c.f], ["Cálida", c.c], ["Ámbar", c.a]] as [string, number][]).sort((a, b) => a[1] - b[1])[0]!;

/** El motivo entero que pilla más centrado: a cuántos minutos del centro, o qué lo estropea. */
function motif({ cloth, at, width }: Patch): { off: number; whole: boolean } {
  const side = (width - MOTIF) / 2;
  const n = Math.round((at + side) / MOTIF);
  const start = n * MOTIF;
  const { draft } = threadAt(cloth, start);
  return { off: Math.abs(at + side - start), whole: !cloth.threads.some(([row, other]) => row > start && row < start + MOTIF && other !== draft) };
}
/** El delantal va por tercios: qué parte del primero es fría y qué parte del último es de uso. */
function thirds(c: Patch): [cold: number, used: number] {
  const last = c.part(30, 45);
  return [c.part(0, 15).f / 15, (last.c + last.a) / 15];
}
const CENTRED = 3;

export const ORDERS: readonly Order[] = [
  { id: "corbata", name: "Corbata", who: "el notario", width: 25, asks: "Toda de ámbar", ratio: (c) => c.a / 25 / 0.9, extra: (c) => (c.a / 25 - 0.9) / 0.1, says: (c) => `Ámbar ${pct(c.a / 25)} de 90 %` },
  { id: "guantes", name: "Guantes", who: "el pianista", width: 30, asks: "Sin apenas pausas", ratio: (c) => (c.f <= 1 ? 1 : 1 - (c.f - 1) / 29), extra: (c) => c.a / 30, says: (c) => (c.f > 1 ? `Fríos ${c.f} min, máx. 1` : `Ámbar ${pct(c.a / 30)}`) },
  { id: "faja", name: "Faja", who: "la bailaora", width: 35, asks: "Casi toda fría", ratio: (c) => c.f / 35 / 0.85, extra: (c) => (c.f / 35 - 0.85) / 0.15, says: (c) => `Fría ${pct(c.f / 35)} de 85 %` },
  { id: "gorro", name: "Gorro", who: "la cartera", width: 40, asks: "Casi todo cálido", ratio: (c) => c.c / 40 / 0.8, extra: (c) => (c.c / 40 - 0.8) / 0.2, says: (c) => `Cálido ${pct(c.c / 40)} de 80 %` },
  { id: "delantal", name: "Delantal", who: "el frutero", width: 45, asks: "De frío a cálido", ratio: (c) => Math.min(...thirds(c)) / 0.6, extra: (c) => (Math.min(...thirds(c)) - 0.6) / 0.4, says: (c) => { const [cold, used] = thirds(c); return cold <= used ? `Inicio frío ${Math.floor(cold * 100)} de 60 %` : `Final en uso ${Math.floor(used * 100)} de 60 %`; } },
  { id: "bolsa", name: "Bolsa", who: "la florista", width: 50, asks: "Fría a medias", ratio: (c) => (c.f < 20 ? c.f / 20 : c.f > 30 ? (50 - c.f) / 20 : 1), extra: (c) => 1 - Math.abs(c.f - 25) / 5, says: (c) => `Fría ${pct(c.f / 50)} de 40 a 60 %` },
  { id: "cojin", name: "Cojín", who: "tu vecina", width: 60, asks: "Con un hilo de oro", ratio: (c) => Math.min(1, c.o), extra: (c) => (c.o - 1) / 2, says: (c) => (c.o ? `${c.o} de oro` : "Sin hilo de oro") },
  { id: "mantel", name: "Mantel", who: "la fonda", width: 70, asks: "Un motivo entero", ratio: (c) => { const { off, whole } = motif(c); return whole ? (off <= CENTRED ? 1 : 1 - off / 60) : 0.4 - off / 100; }, extra: (c) => 1 - motif(c).off / CENTRED, says: (c) => { const { off, whole } = motif(c); return !whole ? "Motivo con dos dibujos" : off ? `A ${off} min del centro` : "Motivo centrado"; } },
  { id: "bufanda", name: "Bufanda", who: "el farero", width: 90, asks: "Mitad fría o más", ratio: (c) => c.f / 90 / 0.5, extra: (c) => (c.f / 90 - 0.5) / 0.5, says: (c) => `Fría ${pct(c.f / 90)} de 50 %` },
  { id: "manta", name: "Manta", who: "el gato", width: 110, asks: "Fría y sin ámbar", ratio: (c) => Math.min(c.f / 33, c.a <= 5 ? 1 : 1 - (c.a - 5) / 105), extra: (c) => (c.f / 110 - 0.3) / 0.3, says: (c) => (c.a > 5 ? `Ámbar ${c.a} min, máx. 5` : `Fría ${pct(c.f / 110)} de 30 %`) },
  { id: "poncho", name: "Poncho", who: "el circo", width: 120, asks: "Un 20 % de cada tono", ratio: (c) => Math.min(c.f, c.c, c.a) / 24, extra: (c) => (Math.min(c.f, c.c, c.a) / 120 - 0.2) / 0.12, says: (c) => { const [name, rows] = least(c); return `${name} ${pct(rows / 120)} de 20 %`; } },
];
export const orderOf = (id: OrderId): Order => ORDERS.find((o) => o.id === id)!;

/** Las cuentas llevan decimales: 0,8 / 0,8 podría quedarse en 0,9999. */
export const meets = (order: Order, c: Patch): boolean => order.ratio(c) >= 0.9999;

/** Qué parte del trozo lleva ese dibujo o esos hilos. */
export function share({ cloth: { threads }, at, width }: Patch, detail: DraftId | DyeId): number {
  let rows = 0;
  threads.forEach(([from, draft, dye], i) => {
    if (draft !== detail && dye !== detail) return;
    rows += Math.max(0, Math.min(at + width, threads[i + 1]?.[0] ?? Infinity) - Math.max(at, from));
  });
  return rows / width;
}
/** ¿Lleva el detalle que pedían? `null` si no pedían ninguno. */
export function carries(order: Order, c: Patch): boolean | null {
  const detail = c.cloth.details[order.id];
  return detail === undefined ? null : share(c, detail) >= DETAIL.share - 1e-9;
}

/** Lo que multiplica un telar de ese ancho. */
export const worth = ({ warps }: Cloth): number => LOOMS.find((l) => l.warps === warps)!.times;
export const times = (order: Order, c: Patch): number =>
  meets(order, c) ? (TIMES.order + (TIMES.perfect - TIMES.order) * clamp(order.extra(c), 0, 1)) * (carries(order, c) ? DETAIL.times : 1) : TIMES.shop;
export const pays = (order: Order, c: Patch): number => Math.round(c.value * times(order, c) * worth(c.cloth));
