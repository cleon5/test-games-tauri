import { expect, test } from "vitest";
import { boardFor } from "./board.ts";
import { clothOf, mix } from "./fixtures.ts";
import { ORDERS, orderOf, type OrderId } from "./orders.ts";

const START = new Set(["perdiz", "espiga", "grana", "jade"]);
const allCold = clothOf(mix("480f"));

test("la primera tela pide siempre lo mismo, sin detalles: enseña", () => {
  expect(boardFor(1, 3, START, [])).toEqual({ orders: ["gorro", "cojin", "bufanda"], details: {} });
  expect(boardFor(1, 5, START, [allCold]).orders).toHaveLength(3);
});

test.each([3, 4, 5])("cuelga %i pedidos distintos, de más corto a más largo, y siempre los mismos", (places) => {
  const seen = new Set<OrderId>();
  for (let id = 2; id < 80; id++) {
    const { orders } = boardFor(id, places, START, []);
    expect(new Set(orders).size).toBe(places);
    const widths = orders.map((o) => orderOf(o).width);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(boardFor(id, places, START, [])).toEqual(boardFor(id, places, START, []));
    orders.forEach((o) => seen.add(o));
  }
  expect(seen.size).toBe(ORDERS.length);
});

test("no pide lo que no habría salido en ninguna de tus telas recientes", () => {
  // De una tela toda fría, con un motivo entero cada hora, solo salen estas cuatro.
  const possible = ["faja", "mantel", "bufanda", "manta"];
  for (let id = 2; id < 60; id++) expect(possible).toEqual(expect.arrayContaining(boardFor(id, 4, START, [allCold]).orders));
  // Con una sola tela en que salga basta.
  const orders = Array.from({ length: 60 }, (_, i) => boardFor(i + 2, 3, START, [allCold, clothOf(mix("480c"))]).orders).flat();
  expect(orders).toContain("gorro");
  expect(orders).not.toContain("corbata");
});

test("si no salen bastantes, completa con los demás", () => {
  const { orders } = boardFor(9, 5, START, [allCold]);
  expect(orders).toHaveLength(5);
  expect(orders).toEqual(expect.arrayContaining(["faja", "mantel", "bufanda", "manta"]));
});

test("la mitad pide además un dibujo o unos hilos que ya tienes", () => {
  const own = new Set([...START, "fuego", "ancho56"]);
  const asked: string[] = [];
  let all = 0;
  for (let id = 2; id < 400; id++) {
    const { orders, details } = boardFor(id, 4, own, []);
    all += orders.length;
    for (const [order, detail] of Object.entries(details)) {
      expect(orders).toContain(order);
      asked.push(detail);
    }
  }
  expect(asked.length / all).toBeGreaterThan(0.45);
  expect(asked.length / all).toBeLessThan(0.55);
  expect([...new Set(asked)].sort()).toEqual(["espiga", "fuego", "grana", "jade", "perdiz"]);
});
