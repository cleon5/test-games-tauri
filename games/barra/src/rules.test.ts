import { describe, expect, it, test } from "vitest";
import { ORDERS, POTION_IDS, POTIONS, WHO_IDS, isArticle, type Item, type WhoId } from "./data.ts";
import { ALL_STORIES, bandOf, foamAfter, Haggle, newsOf, POT_MAX, potionFrom, potRefuses, Shop, type SaveData } from "./rules.ts";

function seeded(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
/** Cierra el día sirviendo a todos bien. */
function playDay(shop: Shop, how: "good" | "over" | "none" = "good"): void {
  for (let v = shop.next([]); v; v = shop.next([])) {
    const { want } = ORDERS[v.id][v.order];
    if (how === "none") shop.finish(v, null);
    else {
      shop.earn(shop.owes(v, want, 1));
      shop.finish(v, want, how);
    }
  }
  shop.close();
}

describe("el caldero", () => {
  it("cada poción sale de sus ingredientes en cualquier orden, y de ninguna otra mezcla", () => {
    for (const id of POTION_IDS) {
      expect(potionFrom([...POTIONS[id].need].reverse())).toBe(id);
      expect(POTIONS[id].need.length).toBeLessThanOrEqual(POT_MAX);
    }
    const sets = POTION_IDS.map((id) => POTIONS[id].need.map((n) => n.id + n.form).sort().join());
    expect(new Set(sets).size).toBe(sets.length);
  });
  it("lo que no es receta no es ninguna poción", () => {
    expect(potionFrom([])).toBeNull();
    expect(potionFrom([{ id: "seta", form: "entero" }])).toBeNull();
    expect(potionFrom([{ id: "pluma", form: "entero" }, { id: "polilla", form: "entero" }])).toBeNull();
  });
  it("lo duro entra molido, no se repite y caben tres", () => {
    const seta: Item = { id: "seta", form: "entero" };
    expect(potRefuses([], { id: "cuerno", form: "entero" })).toBe("whole");
    expect(potRefuses([], { id: "cuerno", form: "polvo" })).toBeNull();
    expect(potRefuses([seta], seta)).toBe("twice");
    expect(potRefuses([seta, { id: "pluma", form: "entero" }, { id: "polilla", form: "entero" }], { id: "escarcha", form: "entero" })).toBe("full");
  });
  it("la guindilla entera y su esencia son cosas distintas", () => {
    expect(potionFrom([{ id: "guindilla", form: "esencia" }, { id: "pluma", form: "entero" }])).toBe("voz");
    expect(potionFrom([{ id: "guindilla", form: "entero" }, { id: "pluma", form: "entero" }])).toBeNull();
  });
  it("da tiempo a soltar el fuelle en su punto y la vara ancha da más", () => {
    for (const id of ["descroa", "fuego"] as const) {
      const time = (wide: boolean) => {
        const [a, b] = bandOf(id, wide);
        let [foam, held, inside] = [0, 0, 0];
        while (foam < 1) {
          held += 0.01;
          foam = foamAfter(foam, held, 0.01, true);
          if (foam >= a && foam <= b) inside += 0.01;
        }
        return inside;
      };
      expect(time(false)).toBeGreaterThan(0.25);
      expect(time(true)).toBeGreaterThan(time(false) * 1.3);
    }
    expect(foamAfter(0.5, 0, 1, false)).toBeCloseTo(0.3);
    expect(foamAfter(0.1, 0, 1, false)).toBe(0);
  });
});

describe("el día", () => {
  test("el primero presenta los gestos en orden y nadie se cruza consigo mismo", () => {
    const shop = new Shop(seeded(1));
    expect(shop.queue.map((v) => v.id + v.order)).toEqual(["rem0", "fal0", "con0", "bru0", "cic0", "eva0", "rem1", "fal1"]);
    shop.queue = [{ id: "rem", order: 0 }, { id: "fal", order: 0 }];
    expect(shop.next(["rem"])?.id).toBe("fal");
    expect(shop.next(["rem"])).toBeNull();
  });
  test("las clientas del alambique solo vienen si lo tienes", () => {
    for (let seed = 1; seed < 40; seed++) {
      const shop = new Shop(seeded(seed));
      for (let d = 0; d < 5; d++) {
        playDay(shop);
        shop.travel("feria");
        const wants = shop.queue.map((v) => ORDERS[v.id][v.order].want);
        for (const want of wants) if (!isArticle(want)) expect(POTIONS[want].need.some((n) => n.form === "esencia")).toBe(false);
      }
    }
    const shop = new Shop(seeded(3));
    shop.coins = 999;
    playDay(shop);
    shop.buy("alambique");
    shop.travel("feria");
    expect(shop.queue.some((v) => v.id === "sir")).toBe(true);
  });
  test("nadie va dos veces seguidas y el cartel trae a dos más", () => {
    for (let seed = 1; seed < 60; seed++) {
      const shop = new Shop(seeded(seed));
      shop.coins = 999;
      playDay(shop);
      shop.buy("cartel");
      shop.travel("feria");
      expect(shop.queue).toHaveLength(13);
      shop.queue.forEach((v, i) => expect(v.id).not.toBe(shop.queue[i + 1]?.id));
    }
  });
  test("las dos historias de cada cliente se alternan", () => {
    const shop = new Shop(seeded(9));
    const seen: Partial<Record<WhoId, number[]>> = {};
    for (let d = 0; d < 6; d++) {
      for (const v of shop.queue) (seen[v.id] ??= []).push(v.order);
      playDay(shop);
      shop.travel("pantano");
    }
    for (const orders of Object.values(seen)) orders.forEach((o, i) => expect(o).toBe(i % 2));
  });
  test("los días raros empiezan el tercero", () => {
    for (let seed = 1; seed < 40; seed++) {
      const shop = new Shop(seeded(seed));
      playDay(shop);
      shop.travel("feria");
      expect(shop.odd).toBeNull();
    }
  });
});

describe("el dinero y la fama", () => {
  it("equivocarse paga poco, pero paga", () => {
    const shop = new Shop(seeded(1));
    expect(shop.owes({ id: "rem", order: 0 }, "mejunje", 1)).toBe(2);
    expect(shop.owes({ id: "rem", order: 0 }, "descroa", 1)).toBe(6);
    expect(shop.owes({ id: "rem", order: 0 }, "descroa", 0.1)).toBe(4);
    expect(shop.owes({ id: "rem", order: 0 }, "mejunje", 1, true)).toBeGreaterThan(2);
  });
  it("la fama no baja nunca y abre lugares", () => {
    const shop = new Shop(seeded(1));
    playDay(shop, "none");
    expect(shop.fame).toBe(0);
    expect(shop.isOpen("puerto")).toBe(false);
    expect(shop.travel("puerto")).toBe(false);
    expect(shop.travel("feria")).toBe(true);
    shop.fame = 20;
    shop.close();
    expect(shop.isOpen("puerto")).toBe(true);
    expect(shop.isOpen("castillo")).toBe(false);
  });
  it("no se compra sin dinero ni dos veces", () => {
    const shop = new Shop(seeded(1));
    expect(shop.buy("vara")).toBe(false);
    shop.coins = 30;
    expect(shop.buy("vara")).toBe(true);
    expect(shop.coins).toBe(16);
    expect(shop.buy("vara")).toBe(false);
    expect(shop.offers).toEqual(["mano", "tetera", "velas"]);
  });
  it("un ratón no deja el tarro en negativo", () => {
    const shop = new Shop(seeded(1));
    shop.coins = 2;
    expect(shop.steal()).toBe(2);
    expect(shop.coins).toBe(0);
  });
  it("regatear sube la oferta o la hunde, y siempre acaba", () => {
    const kind = new Haggle(8, () => 0.99);
    expect(kind.offer).toBe(4);
    kind.more();
    kind.more();
    expect(kind.offer).toBe(8);
    const angry = new Haggle(8, () => 0);
    expect(angry.more()).toBe(false);
    expect(angry.offer).toBe(3);
  });
});

describe("las historias", () => {
  it("son 50 y equivocarse también colecciona", () => {
    expect(ALL_STORIES).toHaveLength(50);
    const shop = new Shop(seeded(1));
    expect(shop.finish({ id: "rem", order: 0 }, "mejunje")).toEqual({ how: "other", fresh: true });
    expect(shop.finish({ id: "rem", order: 0 }, "fuego").fresh).toBe(false);
    expect(shop.finish({ id: "rem", order: 0 }, "descroa", "over")).toEqual({ how: "over", fresh: true });
    expect(shop.finish({ id: "rem", order: 0 }, null)).toEqual({ how: "none", fresh: false });
    expect(shop.stories.size).toBe(2);
  });
  it("un objeto encantado no sale fuerte", () => expect(new Shop(seeded(1)).finish({ id: "con", order: 0 }, "vela", "over").how).toBe("news"));
  it("todas se saben contar", () => {
    for (const id of WHO_IDS) for (const order of [0, 1] as const) for (const how of ["news", "over", "other", "none"] as const) expect(newsOf({ id, order, how, got: "mejunje" }).length).toBeGreaterThan(15);
  });
});

describe("la partida", () => {
  it("guardada a mitad de día, vuelven los que estaban en la barra", () => {
    const shop = new Shop(seeded(4));
    const first = shop.next([])!;
    const second = shop.next([first.id])!;
    shop.finish(first, "descroa");
    shop.coins = 12;
    shop.buy("vara");
    shop.pet = "egg";
    shop.known.add("pot");
    const back = new Shop(seeded(4), JSON.parse(JSON.stringify(shop.toSave([second]))));
    expect(back.queue[0]).toEqual(second);
    expect(back.queue).toHaveLength(7);
    expect(back.toSave()).toEqual(shop.toSave([second]));
  });
  it("una partida rota no se abre a medias", () => {
    const good = new Shop(seeded(1)).toSave();
    const broken: unknown[] = [null, {}, { ...good, coins: -1 }, { ...good, coins: "7" }, { ...good, place: "luna" }, { ...good, up: ["cohete"] }, { ...good, queue: [{ id: "nadie", order: 0 }] }];
    for (const data of broken) expect(() => new Shop(seeded(1), data)).toThrow();
  });
  it("cada cliente que se va deja sitio y el día se cierra", () => {
    const shop = new Shop(seeded(2));
    playDay(shop);
    expect(shop.log).toHaveLength(8);
    const save: SaveData = shop.toSave();
    expect(new Shop(seeded(2), save).closed).toBe(true);
  });
});
