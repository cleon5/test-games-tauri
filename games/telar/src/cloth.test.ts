import { expect, test } from "vitest";
import { LOOMS, ROWS } from "./balance.ts";
import { count, isDyed, minuteAt, packRows, prefix, threadAt, toneOf, toneScale, unpackRows, type Kind, type Row } from "./cloth.ts";
import { RARES, rowColor, threadColor, type RareId } from "./dyes.ts";
import { clothOf, clothWith, mix } from "./fixtures.ts";
import { goldAt } from "./random.ts";
import { DRAFTS, over, type DraftId } from "./weave.ts";

test("una tela guardada vuelve idéntica", () => {
  const rows: Row[] = [{ secs: 0, kind: "f", tone: 0 }, { secs: 60, kind: "a", tone: 15 }, { secs: 37, kind: "o", tone: 9 }];
  expect(packRows(rows)).toBe("AA8vl5");
  expect(unpackRows("AA8vl5")).toEqual(rows);
});

test.each(["A", "A!", "9A"])("rechaza «%s»", (text) => expect(() => unpackRows(text)).toThrow());

test("la hora salta donde hubo una ausencia", () => {
  const cloth = clothWith({ spans: [[0, 1000], [12, 1100]] });
  expect([minuteAt(cloth, 11), minuteAt(cloth, 12), minuteAt(cloth, 20)]).toEqual([1011, 1100, 1108]);
});

test("el dibujo y los hilos cambian en su fila", () => {
  const cloth = clothWith({ threads: [[0, "perdiz", "grana"], [30, "espiga", "jade"]] });
  expect(threadAt(cloth, 29)).toEqual({ draft: "perdiz", dye: "grana" });
  expect(threadAt(cloth, 30)).toEqual({ draft: "espiga", dye: "jade" });
});

test("cuenta lo que hay en un tramo y lo que vale", () => {
  const p = prefix(clothOf(mix("10f20c5a1o")));
  expect(count(p, 5, 30)).toEqual({ f: 5, c: 20, a: 5, o: 0, value: 35 });
  expect(count(p, 0, 36)).toEqual({ f: 10, c: 20, a: 5, o: 1, value: 50 });
});

test("el oro no depende del orden y sale unas tres veces por tela", () => {
  let gold = 0;
  for (let id = 1; id <= 400; id++) for (let row = 0; row < ROWS; row++) if (goldAt(id, row)) gold++;
  expect(gold / 400).toBeCloseTo(2.79, 1);
  expect(goldAt(1, 70)).toBe(true);
});

test("el tono se mide con tus propias telas", () => {
  expect(toneScale([])).toEqual({ low: 12, high: 60 });
  const steady = [1, 2].map((id) => clothWith({ id, rows: Array.from({ length: 100 }, () => ({ secs: 58, kind: "c" as const, tone: 0 })) }));
  expect(toneScale(steady.slice(1))).toEqual({ low: 12, high: 60 });
  expect(toneScale(steady)).toEqual({ low: 52, high: 60 });
});

test("más uso es más hondo, y una pausa se enfría con los minutos", () => {
  const scale = { low: 20, high: 50 };
  const warm = (secs: number) => toneOf({ kind: "c", secs }, 0, scale);
  expect([warm(12), warm(20), warm(35), warm(50), warm(60)]).toEqual([0, 0, 8, 15, 15]);
  const cold = (off: number) => toneOf({ kind: "f", secs: 0 }, off, scale);
  expect([cold(1), cold(16), cold(32), cold(89)]).toEqual([0, 8, 15, 15]);
});

test("cada motivo es casi simétrico y mezcla trama y urdimbre", () => {
  expect(DRAFTS).toHaveLength(8);
  for (const { id } of DRAFTS) for (const { warps } of LOOMS) for (let seed = 1; seed <= 6; seed++) {
    let same = 0, up = 0;
    for (let row = 0; row < 60; row++) for (let warp = 0; warp < warps; warp++) {
      if (over(id, warp, row, seed, warps) === over(id, warp, 59 - row, seed, warps)) same++;
      if (over(id, warp, row, seed, warps)) up++;
    }
    const cells = 60 * warps;
    expect(same / cells, `${id} ${warps}`).toBeGreaterThan(0.9);
    expect(up / cells, `${id} ${warps}`).toBeGreaterThan(0.5);
    expect(up / cells, `${id} ${warps}`).toBeLessThan(0.9);
  }
});

test("el color de una fila es siempre el mismo", () => {
  const color = threadColor("grana", "c", 7, 3, 120);
  expect(threadColor("grana", "c", 7, 3, 120)).toEqual(color);
  expect(threadColor("grana", "f", 7, 3, 120)).not.toEqual(color);
});

test("los dibujos de la entrega 1 siguen saliendo cruce a cruce", () => {
  const print = (id: DraftId) => {
    let h = 0;
    for (let seed = 1; seed <= 6; seed++) for (let row = 0; row < 120; row++) for (let warp = 0; warp < 48; warp++) h = (Math.imul(h, 31) + (over(id, warp, row, seed, 48) ? 1 : 2)) | 0;
    return h;
  };
  expect((["perdiz", "espiga", "estrella", "olas"] as const).map(print)).toEqual([731218264, 1209204072, 2065495440, -1428645312]);
});

test("el tinte dobla sesenta filas y ni una más", () => {
  const cloth = clothOf(mix("50c60f50c"), { dyed: { row: 50, rare: "plata" } });
  const p = prefix(cloth);
  expect([count(p, 0, 50).value, count(p, 50, 60).value, count(p, 110, 50).value]).toEqual([50, 120, 50]);
  // Los tonos no cambian: un pedido sigue viendo frío.
  expect(count(p, 50, 60).f).toBe(60);
  expect([isDyed(cloth, 49), isDyed(cloth, 50), isDyed(cloth, 109), isDyed(cloth, 110)]).toEqual([false, true, true, false]);
  expect(prefix(clothOf(mix("1o"), { dyed: { row: 0, rare: "hollin" } }))[1]!.value).toBe(20);
});

test("cada tinte raro da un color propio, y se distingue lo frío de lo cálido", () => {
  const color = (rare: RareId | null, kind: Kind) => rowColor(clothOf([{ secs: 40, kind, tone: 8 }], { dyed: rare && { row: 0, rare } }), 0);
  expect(RARES).toHaveLength(4);
  for (const { id } of RARES) {
    const [f, c, a] = (["f", "c", "a"] as const).map((kind) => color(id, kind).reduce((x, y) => x + y));
    expect(f).toBeGreaterThan(c! + 40);
    expect(c).toBeGreaterThan(a! + 20);
    // El oro sigue siendo oro.
    expect(color(id, "o")).toEqual(color(null, "o"));
  }
});
