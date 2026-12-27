import { expect, test } from "vitest";
import { prefix, type Cloth } from "./cloth.ts";
import { best, settle } from "./cut.ts";
import { clothOf, mix } from "./fixtures.ts";
import { meets, ORDERS, orderOf, patchOf, type OrderId } from "./orders.ts";

test.each<[OrderId, string, number]>([
  ["bufanda", "90f", 450], ["bufanda", "45f45c", 270], ["bufanda", "44f46c", 135],
  ["gorro", "40c", 200], ["gorro", "32c8f", 120], ["gorro", "31c9f", 60],
  ["cojin", "57c3o", 435], ["cojin", "59c1o", 207], ["cojin", "60c", 90],
  ["bolsa", "25f25c", 250], ["bolsa", "20f30c", 150], ["bolsa", "30f20c", 150], ["bolsa", "19f31c", 75],
  ["corbata", "25a", 250], ["corbata", "23a2c", 163], ["corbata", "22a3c", 71],
  ["guantes", "30a", 300], ["guantes", "29a1f", 291], ["guantes", "30c", 90], ["guantes", "28c2f", 45],
  ["faja", "35f", 175], ["faja", "30f5c", 108], ["faja", "29f6c", 53],
  ["delantal", "15f30c", 225], ["delantal", "9f30c6f", 135], ["delantal", "8f31c6f", 68], ["delantal", "9f29c7f", 68],
  ["manta", "33f77c", 330], ["manta", "33f72c5a", 345], ["manta", "33f71c6a", 174], ["manta", "32f78c", 165], ["manta", "66f44c", 550],
  ["poncho", "40f40a40c", 800], ["poncho", "24f24a72c", 432], ["poncho", "23f25a72c", 218],
])("%s de %s paga %i", (order, rows, pay) => expect(settle(clothOf(mix(rows)), [{ order, at: 0 }]).total).toBe(pay));

const at = (cloth: Cloth, order: OrderId, row: number) => patchOf(cloth, prefix(cloth), row, orderOf(order).width);

test("el mantel lleva un motivo entero y paga más cuanto más centrado", () => {
  const cloth = clothOf(mix("480c"));
  const pay = (row: number) => settle(cloth, [{ order: "mantel", at: row }]).pieces[0]!.pay;
  // El segundo motivo va de la fila 60 a la 119: su sitio es la 55.
  expect([55, 54, 57, 58, 52, 59, 51].map(pay)).toEqual([350, 303, 257, 210, 210, 105, 105]);
  expect(orderOf("mantel").says(at(cloth, "mantel", 55))).toBe("Motivo centrado");
  expect(orderOf("mantel").says(at(cloth, "mantel", 57))).toBe("A 2 min del centro");
  // Antes del primero no hay tela, y tras el último tampoco.
  expect(meets(orderOf("mantel"), at(cloth, "mantel", 0))).toBe(false);
  expect(meets(orderOf("mantel"), at(cloth, "mantel", 410))).toBe(false);
});
test("cambiar de dibujo a media hora rompe el motivo del mantel; cambiar de hilos, no", () => {
  const cloth = clothOf(mix("480c"), { threads: [[0, "perdiz", "grana"], [90, "espiga", "grana"], [150, "espiga", "jade"]] });
  expect(meets(orderOf("mantel"), at(cloth, "mantel", 55))).toBe(false);
  expect(orderOf("mantel").says(at(cloth, "mantel", 55))).toBe("Motivo con dos dibujos");
  expect(meets(orderOf("mantel"), at(cloth, "mantel", 115))).toBe(true);
  expect(best(cloth, "mantel")!.at).toBe(112);
  // Cambiar justo donde empieza el motivo no lo rompe; una fila después, sí.
  const change = (row: number) => meets(orderOf("mantel"), at(clothOf(mix("480c"), { threads: [[0, "perdiz", "grana"], [row, "espiga", "grana"]] }), "mantel", 55));
  expect([change(60), change(61), change(119), change(120)]).toEqual([true, false, false, true]);
  // Y una prueba de dibujo antes de empezar tampoco.
  const tried = clothOf(mix("480c"), { threads: [[0, "perdiz", "grana"], [57, "espiga", "grana"], [60, "perdiz", "grana"]] });
  expect(meets(orderOf("mantel"), at(tried, "mantel", 55))).toBe(true);
});

test("un detalle paga la mitad más si lo lleva el 80 % y el pedido se cumple", () => {
  const worn = (rows: string, change: number, detail: "espiga" | "jade") =>
    settle(clothOf(mix(rows), { threads: [[0, "perdiz", "grana"], [change, "espiga", "jade"]], details: { gorro: detail } }), [{ order: "gorro", at: 0 }]).total;
  expect(worn("40c", 8, "espiga")).toBe(300);
  expect(worn("40c", 9, "espiga")).toBe(200);
  expect(worn("40c", 8, "jade")).toBe(300);
  // Sin cumplir el pedido va a la tienda, con detalle o sin él.
  expect(worn("20c20f", 0 + 1, "espiga")).toBe(60);
});

test("un telar más ancho sube prendas y retales", () => {
  const total = (warps: 48 | 56 | 64) => settle(clothOf(mix("40c40c"), { warps }), [{ order: "gorro", at: 0 }]);
  expect([total(48), total(56), total(64)].map((s) => [s.pieces[0]!.pay, s.scraps])).toEqual([[200, 40], [250, 50], [300, 60]]);
});

test("un tinte dobla lo que paga el pedido", () =>
  expect(settle(clothOf(mix("40c"), { dyed: { row: 0, rare: "verdete" } }), [{ order: "gorro", at: 0 }]).total).toBe(400));

test("cada pedido dice con números cómo va", () => {
  const says = (id: OrderId, rows: string) => {
    const cloth = clothOf(mix(rows));
    return orderOf(id).says(patchOf(cloth, prefix(cloth), 0, orderOf(id).width));
  };
  expect(says("bufanda", "44f46c")).toBe("Fría 49 % de 50 %");
  expect(says("cojin", "60c")).toBe("Sin hilo de oro");
  expect(says("poncho", "60f50c10a")).toBe("Ámbar 8 % de 20 %");
  expect(says("guantes", "28c2f")).toBe("Fríos 2 min, máx. 1");
  expect(says("delantal", "3f42c")).toBe("Inicio frío 20 de 60 %");
  expect(says("delantal", "15f24c6f")).toBe("Final en uso 60 de 60 %");
  expect(says("manta", "40f64c6a")).toBe("Ámbar 6 min, máx. 5");
  expect(says("manta", "20f90c")).toBe("Fría 18 % de 30 %");
});

test("lo que le falta a un pedido cabe siempre en su tarjeta", () => {
  // En la tarjeta caben unos 145 px: 23 letras de las suyas.
  const cloths = ["480c", "480f", "480a", "240f240c", "37f11c60a90f33c70a20f100c59f"].map((rows) => clothOf(mix(rows), { threads: [[0, "perdiz", "grana"], [90, "espiga", "jade"]] }));
  for (const { id, width, says } of ORDERS) for (const cloth of cloths) for (let row = 0; row + width <= 480; row++) {
    const text = says(at(cloth, id, row));
    expect(text.length, `${id}: ${text}`).toBeLessThanOrEqual(23);
  }
});
