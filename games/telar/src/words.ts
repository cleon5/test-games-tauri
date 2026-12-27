import { BATH, DETAIL, ROWS } from "./balance.ts";
import { isDyed, rowValue, type Cloth } from "./cloth.ts";
import { DYES, rareFor, rareOf, type DyeId, type RareId } from "./dyes.ts";
import { worth } from "./orders.ts";
import type { Game } from "./sim.ts";
import { DRAFTS, type DraftId } from "./weave.ts";

export const number = (n: number): string => n.toLocaleString("es", { maximumFractionDigits: 2 });
export const reales = (n: number): string => `${number(n)} ${n === 1 ? "real" : "reales"}`;
export const lasting = (minutes: number): string => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`);

const NAMES = { f: "Hilo frío", c: "Hilo cálido", a: "Hilo ámbar", o: "Hilo de oro" } as const;
/** «Púrpura», de «Púrpura de caracol». */
export const rareName = (id: RareId): string => rareOf(id).name.split(" ")[0]!;

const valueText = (cloth: Cloth, row: number): string => number(rowValue(cloth, row) * worth(cloth));
export const goldText = (cloth: Cloth, row: number): string => `Hilo de oro. Ese minuto vale ${valueText(cloth, row)}.`;
/** Qué hilo lleva una fila y lo que vale en ese telar. */
export function threadText(cloth: Cloth, row: number): string {
  const { kind } = cloth.rows[row]!;
  const dyed = kind !== "o" && isDyed(cloth, row) ? ` teñido de ${rareName(cloth.dyed!.rare).toLowerCase()}` : "";
  return `${NAMES[kind]}${dyed}, vale ${valueText(cloth, row)}`;
}

/** El detalle que pide un pedido: un dibujo o unos hilos. */
export function detailText(id: DraftId | DyeId): string {
  const draft = DRAFTS.find((d) => d.id === id);
  return `${draft ? `Con ${draft.short}` : `En ${DYES.find((d) => d.id === id)!.short}`}: ×${number(DETAIL.times)}`;
}

export interface FlaskText {
  name: string;
  cost: string;
  note: string;
  /** Se puede echar ahora mismo. */
  ready: boolean;
}
const lack = (n: number): string => (n === 1 ? "Te falta" : "Te faltan");
export const lackText = (n: number): string => `${lack(n)} ${reales(n)}`;
export const missingText = (minutes: number): string => `${minutes === 1 ? "Falta" : "Faltan"} ${minutes} min de tela`;

/** Lo que se dice al echar el frasco. */
export function pouredText({ rows, dyed }: Cloth): string {
  const left = ROWS - rows.length;
  const what = left >= BATH.rows ? "la hora que viene: vale" : left === 1 ? "el minuto que queda de tela: vale" : `los ${left} min que quedan de tela: valen`;
  return `${rareName(dyed!.rare)} al telar. Tiñe ${what} el doble.`;
}
/** El frasco que cuelga del telar: lo que cuesta y qué hace, o por qué no se puede. Caben 19 letras. */
export function flaskText({ cash, day: { cloth, resting }, flaskPrice, waiting }: Pick<Game, "cash" | "day" | "flaskPrice" | "waiting">): FlaskText {
  const [today, tomorrow] = [rareName(rareFor(cloth.id)), rareName(rareFor(cloth.id + 1))];
  if (resting) return { name: tomorrow, cost: "Mañana", note: "El telar descansa", ready: false };
  const rows = cloth.rows.length;
  if (cloth.dyed) {
    const left = Math.min(ROWS, cloth.dyed.row + BATH.rows) - rows;
    if (left <= 0) return { name: today, cost: "Gastado", note: `Mañana, ${tomorrow.toLowerCase()}`, ready: false };
    return { name: today, cost: "Echado", note: `${left === 1 ? "Le queda" : "Le quedan"} ${left} min`, ready: false };
  }
  const cost = reales(flaskPrice);
  if (cash < flaskPrice) return { name: today, cost, note: `${lack(flaskPrice - cash)} ${number(flaskPrice - cash)}`, ready: false };
  if (waiting) return { name: today, cost, note: "Espera un minuto", ready: false };
  return { name: today, cost, note: ROWS - rows < BATH.rows ? `Tela para ${ROWS - rows} min` : "Una hora al doble", ready: true };
}
