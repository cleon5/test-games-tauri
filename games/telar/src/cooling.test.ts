import { expect, it } from "vitest";
import { createCooling } from "./cooling.ts";

it("tapa el sitio de lo pulsado un momento, y solo ese", () => {
  const spots = createCooling(600);
  spots.add([100, 50, 200, 40], 1000);
  expect(spots.covers(100, 50, 1000)).toBe(true);
  expect(spots.covers(299, 89, 1599)).toBe(true);
  expect(spots.covers(300, 60, 1100)).toBe(false);
  expect(spots.covers(150, 90, 1100)).toBe(false);
  expect(spots.covers(150, 60, 1600)).toBe(false);
});
it("da los sitios tapados para que el clic no llegue a la ventana de detrás", () => {
  const spots = createCooling(600);
  spots.add([0, 0, 10, 10], 1000);
  spots.add([50, 0, 10, 10], 1500);
  expect(spots.rects(1550)).toEqual([[0, 0, 10, 10], [50, 0, 10, 10]]);
  expect(spots.rects(1700)).toEqual([[50, 0, 10, 10]]);
  expect(spots.rects(2100)).toEqual([]);
});
