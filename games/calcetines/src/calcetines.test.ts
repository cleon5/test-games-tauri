import { describe, expect, it } from "vitest";
import { BAG, DRYER_S, FIRST_EVENTS, KICKS, MARKETS, MAX_BOOST, SLOTS, STOP_S, UPGRADES, WORLD_COST } from "./balance.ts";
import { CELEBRITIES, HEADLINES, headlineText, originText } from "./news.ts";
import { seeded } from "./random.ts";
import { envAt, Game, type Event, type Item } from "./sim.ts";
import { FESTIVE, HUES, LEGEND, UPGRADE_IDS, WORLDS } from "./worlds.ts";
import { colorName } from "./yarns.ts";

const NOON = envAt(new Date(2026, 5, 10, 12));
/** Sin sucesos ni noticias que muevan los precios. */
function quiet(seed = 1): Game {
  const game = new Game(seeded(seed));
  game.eventIn = 1e9;
  game.step(0, NOON);
  Object.assign(game, { newsIn: 1e9 });
  return game;
}
const run = (game: Game, seconds: number, idle = false): Event[] => Array.from({ length: Math.round(seconds * 10) }, () => game.step(0.1, NOON, idle)).flat();
let nextId = 10_000;
const put = (game: Game, over: Partial<Item> = {}): Item => {
  const item: Item = { id: nextId++, kind: 0, seed: nextId, set: false, hung: 0, ...over };
  game.here.items.push(item);
  return item;
};
const sold = (events: Event[]) => events.find((e) => e.type === "sold");

describe("lo que cae", () => {
  it("los primeros llegan enseguida y el tercero hace pareja con el primero", () => {
    const game = quiet();
    run(game, 14);
    const [a, b, c] = game.here.items;
    expect(game.here.items).toHaveLength(3);
    // Se cuelga junto a su gemelo.
    expect([a!.kind, b!.kind, c!.kind]).toEqual([0, 0, 1]);
    expect(b!.seed).toBe(a!.seed);
  });
  it("después cae uno cada 30 segundos por lavadora", () => {
    const game = quiet();
    game.here.dropped = 50;
    game.here.portals[0]!.left = 30;
    run(game, 60.5);
    expect(game.here.dropped).toBe(52);
  });
  it("las patadas adelantan la vuelta, con tope", () => {
    const { here } = quiet();
    here.portals[0] = { left: 30, long: 30, kicks: 0 };
    for (let i = 0; i < KICKS; i++) expect(here.kick(0)).toBe(true);
    expect(here.kick(0)).toBe(false);
    expect(here.portals[0].left).toBe(18);
  });
  it("con el tendedero lleno se lo lleva el ropavejero, salvo si completa un par o es legendario", () => {
    const game = quiet();
    for (let i = 0; i < SLOTS; i++) put(game);
    const { here } = game;
    here.dropped = 50;
    const [event] = here.hang(0, seeded(3), false, 1);
    expect(event!.type).toBe("ragman");
    expect(here.money).toBeGreaterThan(0);
    expect(here.items).toHaveLength(SLOTS);
    // La secadora devuelve gemelos: se juntan y no ocupan más.
    expect(here.hang(-1, seeded(3), false, 1, true).map((e) => e.type)).toEqual(["drop", "joined"]);
    expect(here.items).toHaveLength(SLOTS);
  });
  it("los que circulan a la vez se distinguen, y dos que se ven iguales hacen juego", () => {
    for (let seed = 1; seed < 20; seed++) {
      const { pool, def } = quiet(seed).here as unknown as { pool: { seed: number }[][]; def: (typeof WORLDS)[number] };
      pool.forEach((prints, kind) => {
        expect(new Set(prints.map((p) => p.seed % HUES)).size).toBe(prints.length);
        expect(prints.every((p) => p.seed < def.looks[kind]!)).toBe(true);
      });
    }
    for (const def of WORLDS) for (let kind = 0; kind <= LEGEND; kind++) {
      const names = Array.from({ length: Math.min(12, def.looks[kind]!) }, (_, i) => colorName(def.id, kind, i));
      if (kind !== FESTIVE || def.id !== "calcetines") expect(new Set(names).size, `${def.id} ${kind}`).toBe(names.length);
    }
  });
  it("la secadora trae el gemelo de algo colgado", () => {
    const game = quiet();
    game.here.dropped = 50;
    game.here.levels.secadora = 1;
    game.here.portals[0]!.left = 1e9;
    const single = put(game, { kind: 2 });
    run(game, DRYER_S[1] + 0.2);
    expect(game.here.matesOf(single)).toHaveLength(2);
  });
  it("el suavizante hace que caigan más raros", () => {
    const { here } = quiet();
    const share = () => {
      const w = here.weights(false);
      return (w[4]! + w[5]!) / w.reduce((a, b) => a + b, 0);
    };
    const before = share();
    here.levels.suavizante = 5;
    expect(share()).toBeGreaterThan(before * 2);
  });
});

describe("emparejar y precios", () => {
  it("un par vale cinco veces uno suelto y ocupa un sitio", () => {
    const game = quiet();
    const [a, b] = [put(game, { seed: 7 }), put(game, { seed: 7 })];
    const alone = game.worth(a, 0);
    game.here.pack(b.id);
    expect(game.here.join(a.id)).toMatchObject({ type: "joined", gone: [b.id] });
    expect(game.here.items).toEqual([expect.objectContaining({ set: true, seed: 7 })]);
    expect(game.here.bag).toEqual([]);
    expect(game.worth(a, 0)).toBeCloseTo(alone * 5);
  });
  it("no junta dibujos distintos, y las tapas piden tres", () => {
    const game = quiet();
    const a = put(game, { seed: 1 });
    put(game, { seed: 2 });
    expect(game.here.join(a.id)).toBeNull();
    game.here.money = WORLD_COST;
    game.open();
    const cap = put(game, { seed: 5 });
    put(game, { seed: 5 });
    expect(game.here.join(cap.id)).toBeNull();
    put(game, { seed: 5 });
    expect(game.here.join(cap.id)).toMatchObject({ gone: [expect.any(Number), expect.any(Number)] });
  });
  it("un raro suelto puede valer más que en par, pero solo el primero", () => {
    const game = quiet();
    const [a, b] = [put(game, { kind: 4, seed: 9 }), put(game, { kind: 4, seed: 9 })];
    expect(game.normal(a, 1) * 2).toBeGreaterThan(game.normal({ ...a, set: true }, 0));
    expect(game.offer([a, b], 1)).toBeLessThan(game.worth(a, 1) * 1.5);
    expect(game.normal({ ...a, kind: 0 }, 1)).toBeLessThan(game.normal({ ...a, kind: 0 }, 0));
  });
  it("cambian cada minuto y cada cinco hay un pico que sube y baja", () => {
    const game = quiet();
    const events = run(game, 5 * 60 + 1);
    expect(events.filter((e) => e.type === "tick")).toHaveLength(5);
    const peak = events.find((e) => e.type === "peak")!;
    if (peak.type !== "peak") throw new Error();
    const values = [0, 1, 2, 3, 4].map(() => {
      const { x, glut } = game.here.prices.lines[peak.market]![peak.kind]!;
      const clean = game.here.prices.quote(peak.market, peak.kind) / Math.exp(x) / (1 - glut);
      run(game, 60);
      return clean;
    });
    expect(Math.max(...values)).toBe(values[2]);
    expect(values[2]).toBeCloseTo(2.7);
    expect(game.here.prices.peak?.tick ?? 0).toBeLessThan(5);
  });
  it("lo que inflan los sucesos tiene tope", () => {
    const game = quiet();
    game.happening = { id: "navidad", left: 99, kind: FESTIVE, celeb: null };
    game.here.prices.peak = { market: 0, kind: FESTIVE, tick: 2 };
    game.here.prices.lines[0]![FESTIVE]!.x = 0.8;
    expect(game.boost(0, FESTIVE)).toBe(MAX_BOOST);
    expect(game.boost(0, FESTIVE - 1)).toBeLessThan(5);
  });
});

describe("envíos y policía", () => {
  const load = (game: Game, over: Partial<Item> = {}) => {
    const item = put(game, over);
    game.here.pack(item.id);
    return item;
  };
  it("el bulto tiene tope, y se vacía al volver a tocar", () => {
    const game = quiet();
    for (let i = 0; i < BAG; i++) load(game);
    expect(game.here.pack(put(game).id)).toBeNull();
    expect(game.here.pack(game.here.bag[0]!)).toBe(false);
    expect(game.here.bag).toHaveLength(BAG - 1);
  });
  it("vende al llegar, y la pelusa vuelve", () => {
    const game = quiet();
    load(game, { kind: 1 });
    const courier = game.send(0)!;
    courier.trap = null;
    expect(game.send(0)).toBeNull();
    const events = run(game, MARKETS[0]!.long + 0.2);
    expect(sold(events)).toMatchObject({ market: 0 });
    expect(game.here.money).toBeGreaterThan(0);
    run(game, MARKETS[0]!.long);
    expect(game.here.idle).toBe(1);
  });
  const stopped = (seed: number, over: Partial<Item> = {}) => {
    const game = quiet(seed);
    game.here.portals[0]!.left = 1e9;
    load(game, { kind: 2, ...over });
    const courier = game.send(0)!;
    courier.trap = 0.5;
    expect(run(game, 4).some((e) => e.type === "stop")).toBe(true);
    return { game, courier };
  };
  it("un calcetín suelto la distrae y el envío llega entero", () => {
    const { game, courier } = stopped(1);
    expect(game.escape(courier.id, "senuelo")).toBeNull();
    const bait = put(game);
    expect(game.escape(courier.id, "senuelo")).toMatchObject({ ok: true, items: [bait] });
    expect(sold(run(game, 6))).toBeDefined();
  });
  it("correr puede salir bien, y paga más, o perderlo todo", () => {
    const results = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
      const { game, courier } = stopped(seed);
      const event = game.escape(courier.id, "corre")!;
      const ok = event.type === "free" && event.ok;
      expect(!!sold(run(game, 6))).toBe(ok);
      return ok;
    });
    expect(new Set(results).size).toBe(2);
  });
  it("si no contestas paga la mordida y sigue: nunca se pierde el envío", () => {
    const { game } = stopped(1);
    const sale = sold(run(game, STOP_S + 6));
    expect(sale?.type === "sold" && sale.pay).toBeGreaterThan(0);
  });
  it("los pares son legales, salvo en redada", () => {
    const { game } = stopped(1, { set: true });
    expect(run(game, 3.5).find((e) => e.type === "free")).toMatchObject({ how: "par", cost: 0 });
    const raid = quiet(1);
    raid.happening = { id: "redada", left: 999, kind: 0, celeb: null };
    load(raid, { set: true });
    raid.send(0)!.trap = 0.5;
    expect(run(raid, STOP_S + 6).find((e) => e.type === "free")).toMatchObject({ how: "mordida" });
  });
  it("el ducto es más lento y mucho más seguro", () => {
    const game = quiet();
    expect(game.risk(2, "ducto")).toBeLessThan(game.risk(2, "calle") / 5);
    expect(game.long(2, "ducto")).toBeGreaterThan(game.long(2, "calle") * 2);
  });
});

describe("lo que pasa alrededor", () => {
  it("el famoso paga ocho veces y se va contento", () => {
    const game = quiet();
    game.happening = { id: "famoso", left: 100, kind: 1, celeb: { who: 1, kind: 1, wants: 1 } };
    expect(game.gift()).toBeNull();
    put(game, { kind: 1 });
    expect(game.gift()).toMatchObject({ pay: 96, done: true });
    run(game, 3);
    expect(game.happening).toBeNull();
  });
  it("los primeros sucesos van en orden", () => {
    const game = new Game(seeded(2));
    const seen = run(game, 45 * 60).filter((e) => e.type === "happening" && e.on).map((e) => (e.type === "happening" ? e.id : ""));
    expect(seen.slice(0, 3)).toEqual(FIRST_EVENTS.map((e) => e.id));
  });
  it("hay una noticia al rato de empezar, y otra con cada hora", () => {
    const game = new Game(seeded(2));
    game.eventIn = 1e9;
    expect(run(game, 210).filter((e) => e.type === "news")).toHaveLength(1);
    expect(run(game, 60).filter((e) => e.type === "news")).toHaveLength(0);
    expect(game.step(0.1, envAt(new Date(2026, 5, 10, 13))).filter((e) => e.type === "news")).toHaveLength(1);
  });
  it("la moda del día no cambia hasta mañana", () => {
    const game = quiet();
    const days = Array.from({ length: 12 }, (_, d) => game.dayKind(envAt(new Date(2026, 5, d + 1, 9))));
    expect(game.dayKind(envAt(new Date(2026, 5, 1, 22)))).toBe(days[0]);
    expect(new Set(days).size).toBeGreaterThan(2);
    expect(days).not.toContain(LEGEND);
  });
  it("todos los textos se completan", () => {
    for (const def of WORLDS) {
      expect(def.kinds).toHaveLength(LEGEND + 1);
      HEADLINES.forEach((_, headline) => expect(headlineText(def, { headline, kind: 1, market: 0 })).not.toMatch(/[{}]/));
      for (let i = 0; i < 20; i++) expect(originText(def, i).length).toBeGreaterThan(5);
    }
    expect(CELEBRITIES.every((c) => c.says.includes("{n}"))).toBe(true);
  });
});

describe("mundos, ausencias y guardado", () => {
  it("abrir un mundo no reinicia el anterior, y sube los precios", () => {
    const game = quiet();
    game.here.levels.portal = 2;
    game.here.money = WORLD_COST + 5;
    expect(game.open()).toBe(true);
    expect([game.current, game.fame, game.worlds[0]!.money, game.worlds[0]!.levels.portal]).toEqual([1, 1.3, 5, 2]);
    run(game, 60);
    expect(game.worlds[0]!.money).toBeGreaterThan(5);
    game.go(0);
    expect(game.here.def.id).toBe("calcetines");
  });
  it("al cambiar de mundo, lo que iba de camino vuelve", () => {
    const game = quiet();
    game.here.money = WORLD_COST;
    game.open();
    game.go(0);
    const item = put(game);
    game.here.pack(item.id);
    game.send(0);
    game.go(1);
    expect(game.worlds[0]!.items).toContainEqual(expect.objectContaining({ seed: item.seed }));
    expect(game.worlds[0]!.couriers).toHaveLength(0);
  });
  it("sin ti se llena el tendedero y el resto se vende", () => {
    const game = quiet();
    const { hung, pay } = game.away(3600);
    // Uno de más, si acaso, por un legendario.
    expect(game.here.items.length).toBeGreaterThanOrEqual(SLOTS);
    expect(game.here.items.length).toBeLessThanOrEqual(SLOTS + 1);
    expect(hung).toBeGreaterThan(0);
    expect(pay).toBeGreaterThan(100);
  });
  it("guarda y carga lo mismo, con los envíos de vuelta en el tendedero", () => {
    const game = quiet();
    game.here.money = 900;
    game.here.buy("portal", seeded(1));
    const item = put(game, { kind: 3, seed: 42, set: true });
    game.here.pack(item.id);
    game.send(0);
    const again = new Game(seeded(9), JSON.parse(JSON.stringify(game.toSave(5))));
    expect(again.here.money).toBe(840);
    expect(again.here.portals).toHaveLength(2);
    expect(again.here.items).toContainEqual(expect.objectContaining({ kind: 3, seed: 42, set: true }));
    expect(again.savedAt).toBe(5);
  });
  it("rechaza lo que no se entiende y limpia valores imposibles", () => {
    expect(() => new Game(seeded(1), {})).toThrow();
    const odd = new Game(seeded(1), { worlds: [{ money: -5, levels: { portal: 99 }, items: [{ kind: 77, seed: 1 }, null] }], current: 8 });
    expect([odd.here.money, odd.here.levels.portal, odd.here.items.length, odd.current]).toEqual([0, UPGRADES.portal.max, 0, 0]);
  });
  it("las mejoras tienen tope", () => {
    const { here } = quiet();
    here.money = 1e15;
    for (const id of UPGRADE_IDS) {
      while (here.buy(id, seeded(1))) continue;
      expect([here.levels[id], here.price(id)]).toEqual([UPGRADES[id].max, null]);
    }
    expect(here.portals).toHaveLength(UPGRADES.portal.max + 1);
  });
});
