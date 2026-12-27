import { IDLE } from "./balance.ts";
import { minuteAt, type Cloth } from "./cloth.ts";
import { orderOf } from "./orders.ts";

/** El lunes a las cero horas de la semana de esa tela, en hora local. */
function mondayOf(cloth: Cloth): Date {
  const start = new Date(minuteAt(cloth, 0) * 60_000);
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() - ((start.getDay() + 6) % 7));
}

/** Las telas por semanas: la más reciente primero, y dentro de cada una por días. */
export function weeks(cloths: Cloth[]): { monday: Date; cloths: Cloth[] }[] {
  const found = new Map<number, Cloth[]>();
  for (const cloth of cloths) {
    if (!cloth.rows.length) continue;
    const key = mondayOf(cloth).getTime();
    found.set(key, [...(found.get(key) ?? []), cloth]);
  }
  return [...found].sort(([a], [b]) => b - a).map(([key, list]) => ({ monday: new Date(key), cloths: list }));
}

export interface Summary {
  /** Minutos de uso y de pausa. Las ausencias no están en ninguno de los dos. */
  used: number;
  paused: number;
  /** Minutos desde 1970: el primero, y el que sigue al último. */
  from: number;
  to: number;
  /** Qué salió de ella. */
  out: string;
}
export function summary(cloth: Cloth): Summary {
  const used = cloth.rows.filter((r) => r.secs >= IDLE).length;
  return { used, paused: cloth.rows.length - used, from: minuteAt(cloth, 0), to: minuteAt(cloth, cloth.rows.length - 1) + 1, out: outcome(cloth) };
}
function outcome({ sold }: Cloth): string {
  if (!sold) return "Sin cortar";
  if (!sold.pieces.length) return `Vendida entera por ${sold.scraps}`;
  const parts = sold.pieces.map((p, i) => `${i ? orderOf(p.order).name.toLowerCase() : orderOf(p.order).name} ${p.pay}`);
  if (sold.scraps) parts.push(`${sold.scraps} en retales`);
  return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}`;
}
