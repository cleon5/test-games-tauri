import { expect, it } from "vitest";
import type { Match } from "./detector.ts";
import { codeOf } from "./letters.ts";
import { Sheet } from "./sheet.ts";

const codes = (text: string) => [...text].map(codeOf);
const match = (start: number, display: string): Match => ({ start, length: display.length, word: display, display, pay: 1, first: false });
/** Las letras y, debajo, su estado: «.» ruido, «l» recién escrita, «g» dorada, «w» palabra de hace rato. */
const show = (sheet: Sheet, count: number, now = 0) => {
  const letters = sheet.letters(count, now);
  return [letters.map((l) => l.ch).join(""), letters.map((l) => l.state[0] ?? ".").join("")];
};

it("enseña las últimas letras y corta las palabras del borde", () => {
  const sheet = new Sheet();
  expect(show(sheet, 5)).toEqual(["", ""]);
  sheet.write(codes("xxsolyy"), [match(2, "sol")], 0);
  expect(show(sheet, 20)).toEqual(["xxsolyy", "..lll.."]);
  expect(show(sheet, 4)).toEqual(["olyy", "ll.."]);
  expect(sheet.total).toBe(7);
});

it("muestra las tildes y apaga las palabras con el tiempo", () => {
  const sheet = new Sheet();
  sheet.write(codes("xcancionx"), [match(1, "canción")], 0);
  expect(show(sheet, 9)).toEqual(["xcanciónx", ".ggggggg."]);
  expect(show(sheet, 9, 60_000)[1]).toBe(".wwwwwww.");
});

it("la palabra larga reemplaza a la corta", () => {
  const sheet = new Sheet();
  sheet.write(codes("mar"), [match(0, "mar")], 0);
  sheet.write(codes("iposa"), [match(0, "mariposa")], 0);
  expect(show(sheet, 10)).toEqual(["mariposa", "gggggggg"]);
});

it("guarda lo que cabe en una pantalla muy ancha y nada más", () => {
  const sheet = new Sheet();
  sheet.write(codes("a".repeat(1450)), [match(10, "aaa")], 0);
  expect(show(sheet, 5000)[0]!.length).toBe(600);
});
