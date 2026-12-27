import { BIG, BREAK, BRIGHT, CLOCK, DAILY, IDLE, NIGHT, type Grade } from "./balance.ts";

/** El foco de la estrella que se está haciendo, en minutos. */
export interface Streak {
  /** Los reunidos, los del tramo seguido de ahora y los del más largo. */
  sum: number;
  run: number;
  best: number;
  /** Seguidos sin foco, y seguidos sin usar el equipo. */
  off: number;
  away: number;
  /** Estrellas de hoy. */
  today: number;
  /** El último minuto medido, desde 1970. */
  last: number | null;
}
export const newStreak = (): Streak => ({ sum: 0, run: 0, best: 0, off: 0, away: 0, today: 0, last: null });

export const gradeOf = (best: number): Grade => (best >= BIG ? 3 : best >= BRIGHT ? 2 : 1);

function pause(s: Streak, minutes: number): void {
  s.off += minutes;
  if (s.off >= BREAK) s.run = 0;
}

/**
 * Un minuto más: sus segundos de uso y los que cuentan como foco. Los que falten desde el anterior son
 * equipo dormido o app cerrada: pausa. Devuelve si ese minuto era nuevo.
 */
export function feed(s: Streak, minute: number, used: number, counted: number): boolean {
  // Un reloj mal puesto y corregido: se sigue desde la hora nueva.
  if (s.last !== null && minute < s.last - CLOCK) s.last = minute - 1;
  if (s.last !== null && minute <= s.last) return false;
  const missing = s.last === null ? 0 : minute - s.last - 1;
  s.last = minute;
  pause(s, missing);
  s.away += missing;
  if (used < IDLE) s.away++;
  else {
    if (s.away >= NIGHT) s.today = 0;
    s.away = 0;
  }
  if (counted < IDLE) {
    pause(s, 1);
    return true;
  }
  s.off = 0;
  if (s.today >= DAILY) return true;
  s.sum++;
  s.run++;
  s.best = Math.max(s.best, s.run);
  return true;
}

/** Ha nacido: la siguiente empieza de cero. */
export function lit(s: Streak): void {
  s.sum = s.run = s.best = 0;
  s.today++;
}
