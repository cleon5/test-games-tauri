import { beforeAll, describe, expect, it } from "vitest";
import { DARE, LENS, MAX_RUMORS, ORDERS, QUICK_S, RUMOR_BONUS, TRIP_S, type TripKind, WONDER_TALE_S } from "./balance.ts";
import { CROSSINGS } from "./crossings.ts";
import { Fog } from "./fog.ts";
import { CELLS, cellAt, distance, H, type Point } from "./grid.ts";
import { lengthOf } from "./path.ts";
import { seeded } from "./random.ts";
import { Game, type Report } from "./sim.ts";
import { GOODS, type Good } from "./world.ts";

const create = (seed = 1) => new Game(undefined, seeded(seed));
const rich = (game: Game) => {
  game.s.gold = 1e7;
  game.s.goods = { madera: 1e6, piedra: 1e6, especias: 1e6 };
};
/** Un punto con niebla a esa distancia de casa. */
function mist(game: Game, far: number): Point {
  const { port } = game.world.home;
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const at = { x: port.x + Math.cos(angle) * far, y: port.y + Math.sin(angle) * far * 0.4 };
    if (at.y > 30 && at.y < 300 && !game.fog.seen[cellAt(at.x, at.y)]) return at;
  }
  throw new Error("No hay niebla ahí");
}
function voyage(game: Game, aim: Point, kind: TripKind = "cartografia"): Report {
  const index = game.launch(game.plan(aim), kind);
  expect(index).toBeGreaterThanOrEqual(0);
  game.away(3 * 3600);
  return game.open(index)!;
}

describe("expediciones", () => {
  let game: Game;
  beforeAll(() => void (game = create()));

  it("empieza con casa descubierta, un barco y el resto a ciegas", () => {
    expect(game.s.found).toContain(game.world.home.id);
    expect(game.s.ships).toHaveLength(1);
    expect(game.fog.share).toBeLessThan(0.05);
  });

  it("el primer viaje es corto, pregunta algo y vuelve con mapa, oro y un rumor", () => {
    const plan = game.plan(mist(game, 200));
    expect(plan.seconds).toBe(QUICK_S[0]);
    const index = game.launch(plan, "cartografia");
    expect(game.launch(plan, "cartografia")).toBe(-1);
    const events = Array.from({ length: 400 }, () => game.step(0.1, true)).flat();
    expect(events.map((e) => e.type)).toEqual(["crossing", "back"]);
    expect(game.decide(index, 0)).toBeNull();
    const seen = game.fog.count;
    const report = game.open(index)!;
    expect(report.fresh.length).toBe(game.fog.count - seen);
    expect(report.fresh.length).toBeGreaterThan(200);
    expect(report.gold).toBeGreaterThan(0);
    expect(report.notes.length).toBeGreaterThan(0);
    expect(game.s.rumors.length).toBeGreaterThan(0);
    expect(game.open(index)).toBeNull();
  });

  it("del primer viaje se vuelve siempre con una isla, vaya donde vaya", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = create(seed);
      const report = voyage(g, mist(g, 130 + seed * 20), seed % 2 ? "carga" : "cartografia");
      expect(report.islands.length).toBeGreaterThan(0);
      expect(g.fog.share).toBeLessThan(0.06);
      // Lo que se cuenta es lo que hay: al guardar y abrir, el mapa mide lo mismo.
      expect(new Set(report.fresh).size).toBe(report.fresh.length);
      expect(Fog.fromText(g.fog.toText()).count).toBe(g.fog.count);
    }
  });

  it("los rumores que corren a la vez no repiten lo que cuentan", () => {
    const g = create(4);
    while (g.hearRumor());
    const said = g.s.rumors.map((r) => r.text.replace(/ al? (nor|sur|sud|este|oeste).*/, "").split(" ").slice(-3).join(" "));
    expect(said.length).toBeGreaterThan(3);
    expect(new Set(said).size).toBe(said.length);
  });

  it("los demás duran entre 15 y 60 minutos y se acortan si el rumbo queda lejos", () => {
    const g = create(2);
    g.s.trips = 10;
    expect(g.plan(mist(g, 100)).seconds).toBe(TRIP_S.min);
    const far = g.plan({ x: g.world.home.port.x + 1700, y: 160 });
    expect(far.short).toBe(true);
    expect(far.seconds).toBeCloseTo(TRIP_S.max);
    expect(lengthOf(far.path)).toBeCloseTo(g.range, 0);
  });

  it("decidir en un cruce cambia el viaje y no contestar elige lo prudente", () => {
    const g = create(3);
    const index = g.launch(g.plan(mist(g, 200)), "carga");
    while (!g.asking(g.s.ships[index]!)) g.step(1, false);
    const { crossing } = g.asking(g.s.ships[index]!)!;
    const said = g.decide(index, 0)!;
    expect(crossing.options[0].outcomes.map((o) => o.say)).toContain(said);
    expect(g.asking(g.s.ships[index]!)).toBeNull();

    const h = create(3);
    const other = h.launch(h.plan(mist(h, 200)), "carga");
    const id = h.s.ships[other]!.trip!.crossings[0]!.id;
    h.away(1e4);
    const prudent = CROSSINGS.find((c) => c.id === id)!.options[1].outcomes.map((o) => o.say);
    expect(prudent).toContain(h.open(other)!.notes[0]);
  });

  it("ir a un rumor da con lo que contaba y paga más", () => {
    const g = create(4);
    g.s.trips = 10;
    while (!g.s.rumors.some((r) => r.kind === "maravilla")) if (!g.hearRumor()) g.s.rumors = [];
    const rumor = g.s.rumors.find((r) => r.kind === "maravilla")!;
    const twin = new Game(JSON.parse(JSON.stringify(g.toSave(0))), seeded(9));
    g.s.levels.velas = twin.s.levels.velas = 40;
    const index = g.launch(g.plan(rumor, rumor), "carga");
    g.away(1e4);
    const report = g.open(index)!;
    expect(report.wonders).toEqual([rumor.ref]);
    expect(g.s.wonders).toEqual([{ id: rumor.ref, era: 1 }]);
    expect(g.s.rumors.some((r) => r.ref === rumor.ref)).toBe(false);
    expect(RUMOR_BONUS).toBeGreaterThan(1);
  });

  it("se habla de una maravilla al día, aunque ya corran muchos rumores", () => {
    const g = create(4);
    const told = () => g.s.rumors.filter((r) => r.kind === "maravilla").length;
    while (g.hearRumor());
    expect(told()).toBe(1);
    g.away(WONDER_TALE_S - 60);
    expect(g.hearRumor()).toBeNull();
    g.away(60);
    expect(g.s.rumors.length).toBe(MAX_RUMORS);
    expect(g.hearRumor()?.kind).toBe("maravilla");
    // Una semana sin mirar no junta siete.
    g.away(7 * 86400);
    while (g.hearRumor());
    expect(told()).toBe(3);
  });

  it("no se da con una maravilla de la que nadie ha hablado, aunque ya se vea su sitio", () => {
    const g = create(4);
    g.s.trips = g.s.stats.trips = 10;
    g.s.timers.wonder = 5 * 3600;
    const wonder = g.s.placed.wonders[0]!;
    const visit = (aim: Point) => {
      g.launch(g.plan(aim), "cartografia");
      g.away(3600);
      return g.open(0)!;
    };
    expect(visit(wonder).wonders).toEqual([]);
    expect(g.s.rumors.some((r) => r.ref === wonder.id)).toBe(false);
    g.s.timers.wonder = 0;
    // Cuando toca, se señala la que ya está a la vista, y el cuaderno lo cuenta.
    expect(visit({ x: wonder.x, y: wonder.y < H / 2 ? H - 30 : 30 }).rumors.map((r) => r.ref)).toContain(wonder.id);
    expect(visit(wonder).wonders).toEqual([wonder.id]);
  });

  it("tentar a la suerte sube el bote, y al fallar solo se pierde el bote", () => {
    const g = create(4);
    // Con este azar siempre sale lo primero y siempre sale bien.
    const luck = (value: number) => Object.assign(g, { random: () => value });
    const cross = () => {
      g.launch(g.plan(mist(g, 200)), "cartografia");
      const ship = g.s.ships[0]!, trip = ship.trip!;
      trip.crossings = [{ id: CROSSINGS.find((c) => (c.options[0].outcomes[0]!.time ?? 0) <= 0)!.id, at: 0.2, choice: null }];
      trip.storm = null;
      g.away(0.3 / trip.rate);
      luck(0);
      g.decide(0, 0);
      return { ship, trip };
    };
    const { ship, trip } = cross();
    const won = trip.prizes;
    expect(g.daring(ship)).toMatchObject({ gold: 0, odds: DARE[0].odds });
    expect(g.dare(0)).toBe("win");
    expect(g.daring(ship)!.gold).toBe(Math.round(DARE[0].pot * g.prize));
    luck(0.999);
    expect(g.dare(0)).toBe("lose");
    expect(g.daring(ship)).toBeNull();
    expect(trip.prizes).toBe(won);
    // Plantarse cobra, y dejarlo a medias también: el barco vuelve con el bote.
    g.away(1e4);
    g.open(0);
    const again = cross();
    const base = again.trip.prizes;
    g.dare(0);
    g.away(1e4);
    expect(g.daring(again.ship)).toBeNull();
    g.open(0);
    expect(again.trip.prizes).toBe(base + DARE[0].pot);
  });

  it("no contestar o elegir lo prudente no abre ninguna apuesta", () => {
    const g = create(4);
    g.launch(g.plan(mist(g, 200)), "cartografia");
    g.away(QUICK_S[0] * 0.7);
    g.decide(0, 1);
    expect(g.daring(g.s.ships[0]!)).toBeNull();
    expect(g.dare(0)).toBeNull();
  });

  it("el catalejo se gasta, se recarga con el tiempo y lo que se apunta vale como rumor", () => {
    const g = create(4);
    for (let i = 0; i < LENS.max; i++) expect(g.look()).toBe(true);
    expect(g.look()).toBe(false);
    g.away(LENS.every);
    expect(g.look()).toBe(true);
    g.away(LENS.every * 50);
    expect(g.s.looks).toBe(LENS.max);

    const lair = g.s.placed.lairs[0]!;
    const seen = g.hiddenAt({ x: lair.x + 6, y: lair.y })!;
    expect(seen).toMatchObject({ kind: "criatura", ref: lair.id });
    g.jot(seen);
    expect(g.hiddenAt(lair)?.ref).not.toBe(lair.id);
    const rumor = g.s.rumors.at(-1)!;
    g.s.trips = g.s.stats.trips = 10;
    g.s.levels.velas = 40;
    g.launch(g.plan(rumor, rumor), "carga");
    g.away(1e4);
    expect(g.open(0)!.creatures).toContain(lair.id);
    for (const at of g.flotsam(g.world.home.port.x, 1500)) expect(g.fog.seen[cellAt(at.x, at.y)]).toBe(0);
  });

  it("las islas piden bienes, pagan al entregar y no se acumulan más de tres encargos", () => {
    const g = create(4);
    g.away(ORDERS.every * 5);
    // Sin islas conocidas no pide nadie.
    expect(g.s.orders).toEqual([]);
    while (g.s.found.length < 6) g.s.found.push(g.world.islands.find((i) => !g.isFound(i.id))!.id);
    g.away(ORDERS.every * 10);
    expect(g.s.orders.length).toBe(ORDERS.max);
    expect(new Set(g.s.orders.map((o) => o.island)).size).toBe(ORDERS.max);

    const order = g.s.orders[0]!;
    order.pay = "oro";
    for (const good of GOODS) g.s.goods[good] = 0;
    expect(g.deliver(order.id)).toBeNull();
    expect(g.s.orders.length).toBe(ORDERS.max);
    for (const good of GOODS) g.s.goods[good] = 1000;
    const before = g.s.gold, [good, much] = Object.entries(order.wants)[0]! as [Good, number];
    g.s.stats.orders = ORDERS.perLegend - 1;
    expect(g.deliver(order.id)).toEqual({ gold: g.orderGold, legend: true });
    expect(g.s.gold).toBe(before + g.orderGold);
    expect(g.s.goods[good]).toBe(1000 - much);
    expect(g.s.legends).toBe(1);

    const chart = g.s.orders[0]!, seen = g.fog.count;
    chart.pay = "carta";
    const got = g.deliver(chart.id)!;
    expect(g.fog.count).toBe(seen + got.cells!.length);
    g.decline(g.s.orders[0]!.id);
    expect(g.s.orders).toEqual([]);
  });

  it("la tormenta desvía a aguas sin ver y el barco vuelve igual", () => {
    const g = create(5);
    g.s.trips = 10;
    const index = g.launch(g.plan(mist(g, 260)), "cartografia");
    const trip = g.s.ships[index]!.trip!;
    trip.storm = 0.25;
    const aim = trip.aim;
    const events = Array.from({ length: 4 }, () => g.step(600, false)).flat();
    expect(events.some((e) => e.type === "storm")).toBe(true);
    expect(distance(aim, trip.aim)).toBeGreaterThan(5);
    const end = trip.path.at(-1)!;
    expect(distance(end, g.world.home.port)).toBeLessThan(1);
    g.away(2 * 3600);
    expect(g.open(index)!.notes.some((n) => n.includes("tormenta"))).toBe(true);
  });

  it("avanzar de golpe o a pasitos deja el barco en el mismo sitio", () => {
    const [a, b] = [create(6), create(6)];
    for (const g of [a, b]) {
      g.s.trips = 10;
      g.launch(g.plan(mist(g, 220)), "leyenda");
      g.s.ships[0]!.trip!.storm = null;
    }
    a.away(600);
    for (let i = 0; i < 6000; i++) b.step(0.1, false);
    expect(a.s.ships[0]!.trip!.progress).toBeCloseTo(b.s.ships[0]!.trip!.progress, 6);
  });
});

describe("restos de niebla", () => {
  it("un hueco pequeño se da por visto; la niebla de verdad se queda", () => {
    const g = create(20);
    const all = Array.from({ length: CELLS }, (_, i) => i);
    const hole = new Set([5000, 5001, 5002]);
    g.fog.reveal(all.filter((i) => !hole.has(i) && i > CELLS * 0.05));
    expect(g.fog.clearPockets(26).sort()).toEqual([5000, 5001, 5002]);
    expect(g.fog.share).toBeLessThan(0.97);
    expect(g.fog.clearPockets(26)).toEqual([]);
  });
});

describe("puertos, rutas y mejoras", () => {
  it("una ruta entre dos puertos da oro, más si cambian bienes distintos", () => {
    const g = create(7);
    rich(g);
    g.fog.reveal(Array.from({ length: CELLS }, (_, i) => i));
    voyage(g, { x: g.world.home.port.x + 60, y: 160 });
    const [a, b] = g.world.islands.filter((i) => i !== g.world.home);
    expect(g.foundPort(a!.id) && g.foundPort(b!.id)).toBe(true);
    expect(g.foundPort(a!.id)).toBe(false);
    const route = g.connect(a!.id, b!.id);
    if (typeof route === "string") throw new Error(route);
    expect(typeof g.connect(a!.id, g.world.home.id)).toBe("string");
    const same = { ...route, b: g.world.islands.find((i) => i.id !== a!.id && i.good === a!.good)!.id };
    const mixed = { ...route, b: g.world.islands.find((i) => i.good !== a!.good)!.id };
    expect(g.routeIncome(mixed)).toBeGreaterThan(g.routeIncome(same));
    const gold = g.s.gold;
    g.step(60, false);
    expect(g.s.gold - gold).toBeCloseTo(g.income);
    g.cut(route);
    expect(g.income).toBe(0);
  });

  it("comprar cobra, sube de nivel y no fía", () => {
    const g = create(8);
    expect(g.buy("barco")).toBe(false);
    rich(g);
    expect(g.buy("barco")).toBe(true);
    expect(g.s.ships).toHaveLength(2);
    const { range, sight } = g;
    g.buy("velas");
    g.buy("cartografos");
    expect(g.range).toBeGreaterThan(range);
    expect(g.sight).toBeGreaterThan(sight);
    while (g.buy("barco"));
    expect(g.priceOf("barco")).toBeNull();
  });

  it("un faro aclara la niebla poco a poco", () => {
    const g = create(9);
    rich(g);
    const before = g.fog.count;
    expect(g.raiseLight(g.world.home.id)).toBe(true);
    g.away(60);
    const soon = g.fog.count;
    g.away(4 * 3600);
    expect(soon).toBeGreaterThanOrEqual(before);
    expect(g.fog.count).toBeGreaterThan(soon);
  });
});

describe("sucesos, eras y partida", () => {
  it("la botella trae un mapa que se resuelve yendo a la X", () => {
    const g = create(10);
    g.fog.reveal(Array.from({ length: CELLS }, (_, i) => i));
    const map = g.catchBottle();
    if (!("id" in map)) throw new Error("Vino sin mapa");
    g.s.levels.velas = 60;
    const report = voyage(g, { x: map.x + 8, y: map.y - 6 });
    expect(report.relics).toHaveLength(1);
    expect(g.s.maps).toHaveLength(0);
  });

  it("los sucesos solo pasan con la franja a la vista", () => {
    const g = create(11);
    g.s.stats.trips = 1;
    const count = (watched: boolean) => Array.from({ length: 7200 }, () => g.step(1, watched)).flat().filter((e) => e.type === "bottle" || e.type === "ghost").length;
    expect(count(false)).toBe(0);
    expect(count(true)).toBeGreaterThan(2);
  });

  it("la era nueva guarda el mapa, da leyendas y conserva la colección", () => {
    const g = create(12);
    expect(g.newEra()).toBe(false);
    g.fog.reveal(Array.from({ length: CELLS * 0.6 }, (_, i) => i));
    g.s.wonders = [{ id: "faro", era: 1 }];
    const [{ seed }, legends] = [g.s, g.legendsNow];
    expect(g.newEra()).toBe(true);
    expect(g.s).toMatchObject({ era: 2, legends, wonders: [{ id: "faro", era: 1 }], ports: [g.world.home.id] });
    expect(g.s.atlas[0]).toMatchObject({ seed, era: 1, legends });
    expect(g.s.kind).not.toBe("archipielago");
    expect(g.fog.share).toBeLessThan(0.05);
    g.s.legends = 50;
    expect(g.learn("astillero")).toBe(true);
    expect(g.s.ships).toHaveLength(2);
  });

  it("se guarda y se abre igual, y rechaza lo que no entiende", () => {
    const g = create(13);
    voyage(g, mist(g, 200));
    g.launch(g.plan(mist(g, 200)), "carga");
    const text = JSON.stringify(g.toSave(1234));
    const copy = new Game(JSON.parse(text));
    expect(copy.savedAt).toBe(1234);
    expect(JSON.stringify(copy.toSave(1234))).toBe(text);
    expect(() => new Game({ state: {}, fog: "" })).toThrow();
    expect(() => new Game(null)).toThrow();
  });
});
