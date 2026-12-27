import { expect, test } from "vitest";
import type { Cloth } from "./cloth.ts";
import { best, fits, nearest, settle, type Mold } from "./cut.ts";
import { clothOf, mix } from "./fixtures.ts";

test("lo que sobra se vende por metros, sin la muestra", () => {
  const cloth = clothOf(mix("12c40c10f"), { trim: 12 });
  expect(settle(cloth, [{ order: "gorro", at: 12 }])).toEqual({ pieces: [{ order: "gorro", at: 12, pay: 200 }], scraps: 10, total: 210 });
  expect(settle(cloth, [])).toEqual({ pieces: [], scraps: 50, total: 50 });
});

test("un molde no pisa a otro, ni la muestra, ni se sale", () => {
  const cloth = clothOf(mix("200c"), { trim: 12 });
  const molds: Mold[] = [{ order: "gorro", at: 50 }];
  expect(nearest(cloth, molds, "corbata", 50)).toBe(25);
  expect(nearest(cloth, molds, "corbata", 80)).toBe(90);
  expect(nearest(cloth, molds, "corbata", 0)).toBe(12);
  expect(nearest(cloth, [], "corbata", 999)).toBe(175);
  expect(nearest(cloth, [], "corbata", -999)).toBe(12);
  expect(nearest(clothOf(mix("50c")), [], "bufanda", 0)).toBeNull();
  expect(fits(cloth, molds, { order: "corbata", at: 66 })).toBe(false);
  expect(fits(cloth, molds, { order: "corbata", at: 90 })).toBe(true);
  expect(fits(cloth, [], { order: "corbata", at: 20.5 })).toBe(false);
  expect(() => settle(cloth, [...molds, { order: "corbata", at: 60 }])).toThrow();
});

test("encuentra el primer tramo que cumple o, si no hay, el que más se acerca", () => {
  const cloth = clothOf(mix("30c60f60c"));
  expect(best(cloth, "gorro")!.at).toBe(82);
  expect(best(clothOf(mix("30f20c10f20c")), "gorro")!.at).toBe(30);
  expect(best(cloth, "cojin")!.o).toBe(0);
  expect(best(clothOf(mix("20c")), "gorro")).toBeNull();
});

test("si pide un detalle, el mejor tramo es el que además lo lleva", () => {
  const threads: Cloth["threads"] = [[0, "perdiz", "grana"], [200, "espiga", "grana"]];
  const cloth = clothOf(mix("480c"), { threads, details: { gorro: "espiga" } });
  expect(best(cloth, "gorro")!.at).toBe(192);
  // Sin detalle, o si no hay dónde llevarlo, el primero que cumple.
  expect(best({ ...cloth, details: {} }, "gorro")!.at).toBe(0);
  expect(best({ ...cloth, details: { gorro: "jade" } }, "gorro")!.at).toBe(0);
  // Llevarlo no salva a un tramo que no cumple.
  expect(best(clothOf(mix("100c380f"), { threads: [[0, "perdiz", "grana"], [100, "espiga", "grana"]], details: { gorro: "espiga" } }), "gorro")!.at).toBe(0);
});
