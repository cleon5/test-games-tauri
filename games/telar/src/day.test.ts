import { expect, test } from "vitest";
import type { Cloth } from "./cloth.ts";
import { startDay, feed, type Day, type DayEvent } from "./day.ts";
import { clothWith } from "./fixtures.ts";

let id = 2;
const fresh = (): Cloth => clothWith({ id: id++, rows: [], spans: [] });
const newDay = (): Day => startDay(fresh(), { low: 12, high: 60 }, fresh);
const f = (n: number, secs: number): number[] => Array<number>(n).fill(secs);
const play = (day: Day, from: number, list: number[]): DayEvent[] => list.flatMap((secs, i) => feed(day, from + i, secs));
const nights = (events: DayEvent[]) => events.flatMap((e) => (e.type === "night" ? [e.closed] : []));
const fulls = (events: DayEvent[]) => events.filter((e) => e.type === "full").length;

test("una pausa de 89 minutos se teje al volver y una de 90 no", () => {
  const short = newDay();
  play(short, 1000, [...f(10, 40), ...f(89, 0), 40]);
  expect([short.cloth.rows.length, short.cloth.spans]).toEqual([100, [[0, 1000]]]);
  const long = newDay();
  play(long, 1000, [...f(10, 40), ...f(90, 0), 40]);
  expect([long.cloth.rows.length, long.cloth.spans]).toEqual([13, [[0, 1000], [12, 1100]]]);
});

test("al tercer minuto quieto el telar espera", () => {
  const day = newDay();
  play(day, 1000, [...f(10, 40), ...f(5, 0)]);
  expect(day.cloth.rows).toHaveLength(12);
});

test("una pausa se enfría según pasan los minutos", () => {
  const day = newDay();
  play(day, 1000, [40, ...f(40, 0), 40]);
  const tones = day.cloth.rows.slice(1, 41).map((r) => r.tone);
  expect([tones[0], tones[15], tones[39]]).toEqual([0, 8, 15]);
});

test("dos minutos sueltos no cortan la racha y tres sí", () => {
  const kept = newDay();
  play(kept, 1000, [...f(39, 40), 0, 0, 40]);
  expect(kept.cloth.rows.at(-1)!.kind).toBe("a");
  const cut = newDay();
  play(cut, 1000, [...f(39, 40), 0, 0, 0, 40]);
  expect(cut.cloth.rows.at(-1)!.kind).toBe("c");
});

test("una ausencia larga también corta la racha", () => {
  const day = newDay();
  play(day, 1000, [...f(60, 40), ...f(100, 0), 40]);
  expect(day.cloth.rows.at(-1)!.kind).toBe("c");
});

test("cuatro horas quieto cierran la tela, salvo que sea corta", () => {
  const day = newDay();
  const first = day.cloth;
  play(day, 1000, f(70, 40));
  expect(nights(play(day, 1070, [...f(240, 0), 40]))).toEqual([first]);
  expect([first.rows.length, day.cloth.rows.length, day.cloth.spans]).toEqual([72, 1, [[0, 1310]]]);
  const short = newDay();
  play(short, 1000, f(30, 40));
  expect(nights(play(short, 1030, [...f(240, 0), 40]))).toEqual([null]);
  expect(short.cloth.rows).toHaveLength(33);
});

test("el equipo suspendido cuenta como pausa y el juego cerrado no se teje", () => {
  const slept = newDay();
  play(slept, 1000, f(70, 40));
  feed(slept, 1100, 40);
  expect(slept.cloth.rows).toHaveLength(101);
  const shut = newDay();
  play(shut, 1000, f(70, 40));
  feed(shut, 1100, 40, true);
  expect([shut.cloth.rows.length, shut.cloth.spans]).toEqual([71, [[0, 1000], [70, 1100]]]);
});

test("abrirlo por la mañana cierra la tela de ayer aunque aún no toques nada", () => {
  const day = newDay();
  play(day, 1000, f(70, 40));
  expect(nights(feed(day, 1670, 0, true))).toHaveLength(1);
});

test("la pausa de antes de cerrar el juego suma para la noche", () => {
  const day = newDay();
  play(day, 1000, [...f(70, 40), ...f(100, 0)]);
  expect(nights(feed(day, 1170 + 150, 40, true))).toHaveLength(1);
});

test("la urdimbre se acaba una vez, también a mitad de una pausa guardada", () => {
  const day = newDay();
  const first = day.cloth;
  const events = play(day, 1000, f(500, 40));
  expect(events.filter((e) => e.type === "full")).toEqual([{ type: "full", closed: first }]);
  expect([day.cloth.rows.length, day.resting]).toEqual([480, true]);
  const paused = newDay();
  play(paused, 1000, f(470, 40));
  expect(fulls(play(paused, 1470, [...f(30, 0), 40]))).toBe(1);
  expect(paused.cloth.rows).toHaveLength(480);
});

test("tras una tela llena, la noche pone otra sin entregar dos veces la misma", () => {
  const day = newDay();
  play(day, 1000, f(500, 40));
  expect(nights(play(day, 1500, [...f(240, 0), 40]))).toEqual([null]);
  expect([day.cloth.rows.length, day.resting]).toEqual([1, false]);
});

test("cambiar la hora del equipo no pierde minutos ni la tela", () => {
  const day = newDay();
  play(day, 1000, f(70, 40));
  // Una hora atrás: son otros sesenta minutos de verdad, con la hora nueva.
  play(day, 1010, f(60, 40));
  expect(day.cloth.rows).toHaveLength(130);
  expect(day.cloth.spans).toEqual([[0, 1000], [70, 1010]]);
  // Y otra vez adelante: lo que falta en medio es ausencia, con sus dos minutos de respiro.
  feed(day, 1190, 40);
  expect(day.cloth.rows).toHaveLength(133);
});

test("dice qué filas acaba de tejer", () => {
  const day = newDay();
  expect(feed(day, 1000, 40)).toEqual([{ type: "woven", from: 0, to: 1 }]);
  play(day, 1001, f(5, 0));
  expect(feed(day, 1006, 40)).toEqual([{ type: "woven", from: 3, to: 7 }]);
});

test("un reloj mal puesto y corregido no para el telar", () => {
  const day = newDay();
  play(day, 9_000_000, f(70, 40));
  play(day, 1000, f(10, 40));
  expect(day.cloth.rows).toHaveLength(80);
  expect(day.cloth.spans).toEqual([[0, 9_000_000], [70, 1000]]);
});

test("un reloj adelantado unas horas y corregido tampoco lo para", () => {
  const day = newDay();
  play(day, 9360, f(5, 40));
  play(day, 9005, f(300, 40));
  expect(day.cloth.rows).toHaveLength(305);
});
test("un ajuste de un par de minutos no repite filas", () => {
  const day = newDay();
  play(day, 9000, f(10, 40));
  play(day, 9008, f(5, 40));
  expect(day.cloth.rows).toHaveLength(13);
});
