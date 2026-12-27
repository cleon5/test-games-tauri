import { describe, expect, it } from "vitest";
import { clothOf, mix } from "./fixtures.ts";
import { summary, weeks } from "./diary.ts";
import type { Piece } from "./cloth.ts";

const minute = (text: string): number => new Date(text).getTime() / 60_000;
const day = (id: number, text: string) => clothOf(mix("60c"), { id, spans: [[0, minute(text)]] });

describe("weeks", () => {
  it("separa la noche del domingo de la mañana del lunes", () => {
    const [sunday, monday] = [day(1, "2026-12-20T23:00"), day(2, "2026-12-21T08:00")];
    const found = weeks([sunday, monday]);
    expect(found.map((w) => w.cloths.map((c) => c.id))).toEqual([[2], [1]]);
    expect(found.map((w) => [w.monday.getDate(), w.monday.getHours()])).toEqual([[21, 0], [14, 0]]);
  });
  it("junta los días de una misma semana, en orden, y se salta las que no tienen telas", () => {
    const found = weeks([day(1, "2026-11-30T09:00"), day(2, "2026-12-21T09:00"), day(3, "2026-12-27T22:00")]);
    expect(found.map((w) => w.cloths.map((c) => c.id))).toEqual([[2, 3], [1]]);
  });
  it("no se descuadra con el cambio de hora", () => {
    const found = weeks([day(1, "2026-03-29T12:00"), day(2, "2026-03-30T00:30"), day(3, "2026-10-25T12:00"), day(4, "2026-10-26T00:30")]);
    expect(found.map((w) => [w.monday.getDate(), w.monday.getHours()])).toEqual([[26, 0], [19, 0], [30, 0], [23, 0]]);
  });
  it("sin telas no hay semanas", () => expect(weeks([])).toEqual([]));
  it("deja fuera una tela sin tejer", () => expect(weeks([clothOf([], { spans: [] })])).toEqual([]));
});

describe("summary", () => {
  const sold = (pieces: Piece[], scraps: number) => clothOf(mix("300c"), { sold: { minute: 2000, pieces, scraps } });
  it("cuenta uso y pausas", () => expect(summary(clothOf(mix("70c30f")))).toMatchObject({ used: 70, paused: 30 }));
  it("un hilo de oro cuenta según lo que hacías", () => {
    const rows = mix("10c10f");
    rows[3]!.kind = rows[15]!.kind = "o";
    expect(summary(clothOf(rows))).toMatchObject({ used: 10, paused: 10 });
  });
  it("va de la primera fila al final de la última, con ausencias en medio", () =>
    expect(summary(clothOf(mix("100c"), { spans: [[0, 1000], [60, 1200]] }))).toMatchObject({ from: 1000, to: 1240 }));
  it("dice qué salió", () => {
    expect(summary(clothOf(mix("9c"))).out).toBe("Sin cortar");
    expect(summary(sold([], 601)).out).toBe("Vendida entera por 601");
    expect(summary(sold([{ order: "gorro", at: 0, pay: 225 }], 377)).out).toBe("Gorro 225 y 377 en retales");
    expect(summary(sold([{ order: "bufanda", at: 0, pay: 467 }, { order: "gorro", at: 90, pay: 225 }, { order: "cojin", at: 150, pay: 291 }], 12)).out).toBe("Bufanda 467, gorro 225, cojín 291 y 12 en retales");
  });
  it("si no sobró nada, no habla de retales", () => {
    expect(summary(sold([{ order: "gorro", at: 0, pay: 225 }], 0)).out).toBe("Gorro 225");
    expect(summary(sold([{ order: "gorro", at: 0, pay: 225 }, { order: "bufanda", at: 90, pay: 467 }], 0)).out).toBe("Gorro 225 y bufanda 467");
  });
});
