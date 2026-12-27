import { BREAK, CLOCK, HOLD, IDLE, NIGHT, ROWS, SHORT, STREAK } from "./balance.ts";
import { toneOf, type Cloth, type Kind, type Scale } from "./cloth.ts";
import { goldAt } from "./random.ts";

/** El telar de hoy: convierte minutos de uso en filas. */
export interface Day {
  cloth: Cloth;
  scale: Scale;
  /** Minutos de racha y, seguidos, los de pausa ya tejidos. */
  run: number;
  off: number;
  /** Minutos seguidos de pausa, y los que esperan a que vuelvas para tejerse. */
  away: number;
  held: [minute: number, secs: number][];
  last: number | null;
  /** La urdimbre se acabó: nada más hasta mañana. */
  resting: boolean;
  /** Da la tela siguiente, con su número, sus pedidos y el dibujo e hilos elegidos. */
  next: () => Cloth;
}

export type DayEvent =
  | { type: "woven"; from: number; to: number }
  | { type: "full"; closed: Cloth }
  /** `closed` es `null` si la tela sigue por ser corta, o si ya se entregó al llenarse. */
  | { type: "night"; closed: Cloth | null };

export const startDay = (cloth: Cloth, scale: Scale, next: () => Cloth): Day => ({ cloth, scale, run: 0, off: 0, away: 0, held: [], last: null, resting: false, next });

/**
 * Un minuto más. `opened` en el primero tras abrir el juego: los que falten hasta él son tiempo
 * cerrado, del que no se sabe nada, y no una pausa.
 */
export function feed(day: Day, minute: number, secs: number, opened = false): DayEvent[] {
  // Un reloj mal puesto y corregido: se sigue desde la hora nueva. El medidor da cada minuto una vez.
  if (day.last !== null && minute < day.last - CLOCK) {
    rest(day);
    day.last = minute - 1;
  }
  if (day.last !== null && minute <= day.last) return [];
  const events: DayEvent[] = [];
  const from = day.last === null ? minute : day.last + 1;
  const missing = minute - from;
  day.last = minute;
  const woven = { cloth: day.cloth, at: day.cloth.rows.length };

  if (opened && missing > 0) {
    if (missing + day.away >= NIGHT) events.push(night(day));
    else rest(day);
  } else if (missing + day.away >= NIGHT) {
    // Una noche entera de golpe: solo importa cuánto duró, y los dos primeros minutos.
    for (let m = from; m < minute && day.away < BREAK - 1; m++) idle(day, m, 0);
    day.held = [];
    day.away += missing;
  } else for (let m = from; m < minute; m++) idle(day, m, 0);

  if (secs < IDLE) idle(day, minute, secs);
  else {
    if (day.away >= NIGHT) events.push(night(day));
    else if (day.away >= HOLD) rest(day);
    for (const [m, s] of day.held) put(day, m, s);
    day.held = [];
    day.away = 0;
    put(day, minute, secs);
  }

  const start = woven.cloth === day.cloth ? woven.at : 0;
  if (day.cloth.rows.length > start) events.push({ type: "woven", from: start, to: day.cloth.rows.length });
  if (day.cloth.rows.length >= ROWS && !day.resting) {
    day.resting = true;
    events.push({ type: "full", closed: day.cloth });
  }
  return events;
}

/** Olvida la pausa y la racha: lo que venga empieza de cero. */
function rest(day: Day): void {
  day.run = day.off = day.away = 0;
  day.held = [];
}

function idle(day: Day, minute: number, secs: number): void {
  day.away++;
  if (day.away < BREAK) put(day, minute, secs);
  else if (day.away < HOLD) day.held.push([minute, secs]);
  else day.held = [];
}

function night(day: Day): DayEvent {
  rest(day);
  const { cloth, resting } = day;
  if (!resting && cloth.rows.length < SHORT) return { type: "night", closed: null };
  day.cloth = day.next();
  day.resting = false;
  return { type: "night", closed: resting ? null : cloth };
}

function put(day: Day, minute: number, secs: number): void {
  const { cloth } = day;
  const row = cloth.rows.length;
  if (row >= ROWS) return;
  const span = cloth.spans.at(-1);
  if (!span || span[1] + row - span[0] !== minute) cloth.spans.push([row, minute]);
  if (secs < IDLE) {
    day.off++;
    if (day.off >= BREAK) day.run = 0;
  } else {
    day.off = 0;
    day.run++;
  }
  const spun: Kind = secs < IDLE ? "f" : day.run >= STREAK ? "a" : "c";
  const tone = toneOf({ kind: spun, secs }, day.off, day.scale);
  cloth.rows.push({ secs, kind: goldAt(cloth.id, row) ? "o" : spun, tone });
}
