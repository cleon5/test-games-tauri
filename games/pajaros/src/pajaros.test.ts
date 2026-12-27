import { describe, expect, it } from "vitest";
import { DECOR, DECOR_IDS, DROUGHT, FOOD_IDS, UPGRADES } from "./balance.ts";
import { envAt, Game, within, type Env } from "./sim.ts";
import { byId, PAGES, PER_PAGE, SPECIES } from "./species.ts";

/** Azar repetible. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NOON: Env = { hour: 12.5, weekend: false, day: "2026-12-23" };
const at = (over: Partial<Env>): Env => ({ ...NOON, ...over });
const bird = (id: string) => byId.get(id)!;
const know = (game: Game, ...ids: string[]) => {
  for (const id of ids) game.album.set(id, { seen: 1, photos: 1, stars: 1, since: "2026-12-23" });
};
/** Avanza hasta que llegue alguien. */
function waitGuest(game: Game, rng: () => number, env = NOON) {
  for (let i = 0; i < 3000; i++) {
    const event = game.step(0.1, env, rng, true).find((e) => e.type === "arrive");
    if (event?.type === "arrive") return event.visit;
  }
  throw new Error("No vino nadie");
}

describe("las especies", () => {
  it("son 60, doce por página y sin repetir", () => {
    expect(byId.size).toBe(60);
    PAGES.forEach((_, i) => expect(SPECIES.filter((s) => s.page === i + 1)).toHaveLength(PER_PAGE));
  });
  it("todas pueden venir alguna vez con lo que se compra o espera", () => {
    const game = new Game();
    game.season = PAGES.length;
    game.storm = 1;
    const hours = Array.from({ length: 24 }, (_, h) => at({ hour: h + 0.05, weekend: true }));
    for (const s of SPECIES) {
      expect(s.food.length, s.id).toBeGreaterThan(0);
      expect(s.food.every((f) => FOOD_IDS.includes(f))).toBe(true);
      expect(hours.some((env) => game.chance(s, env) > 0), s.id).toBe(true);
    }
  });
  it("con semillas, que son gratis, siempre viene alguien nuevo en cada temporada", () => {
    PAGES.forEach((_, i) => {
      const game = new Game();
      game.season = i + 1;
      expect(game.pageSpecies.some((s) => s.food.includes("semillas") && game.chance(s, NOON) > 0)).toBe(true);
    });
  });
});

describe("quién puede venir", () => {
  it("respeta la noche, también pasada la medianoche", () => {
    expect(within(23, [20, 6]) && within(3, [20, 6]) && !within(12, [20, 6])).toBe(true);
    const game = new Game();
    expect(game.canCome(bird("tecolote"), NOON)).toBe(false);
    expect(game.canCome(bird("tecolote"), at({ hour: 2 }))).toBe(true);
    expect(game.canCome(bird("tecolote"), at({ hour: 17 }))).toBe(false);
    game.decor.add("faroles");
    expect(game.canCome(bird("tecolote"), at({ hour: 17 }))).toBe(true);
  });
  it("respeta fin de semana, tormenta y hora en punto", () => {
    const game = new Game();
    game.season = 5;
    expect(game.canCome(bird("serrana"), NOON)).toBe(false);
    expect(game.canCome(bird("serrana"), at({ weekend: true }))).toBe(true);
    game.decor.add("papel");
    expect(game.canCome(bird("serrana"), NOON)).toBe(true);
    expect(game.canCome(bird("nube"), NOON)).toBe(false);
    game.storm = 10;
    expect(game.canCome(bird("nube"), NOON)).toBe(true);
    expect(game.canCome(bird("cucu"), NOON)).toBe(false);
    expect(game.canCome(bird("cucu"), at({ hour: 15.05 }))).toBe(true);
  });
  it("la comida decide: con néctar solo llegan las que lo beben", () => {
    const game = new Game();
    const rng = seeded(4);
    game.feeders = [{ food: "nectar", left: 999 }];
    know(game, "gorrion", "zanate");
    for (let i = 0; i < 200; i++) expect(game.pick(NOON, rng).species.food).toContain("nectar");
  });
  it("sin comida solo pasan comunes del barrio", () => {
    const game = new Game();
    game.season = 5;
    const rng = seeded(5);
    for (let i = 0; i < 200; i++) {
      const { species, feeder } = game.pick(NOON, rng);
      expect([species.page, species.rarity, feeder]).toEqual([1, "comun", -1]);
    }
  });
  it("con una comida recién estrenada no regala las raras", () => {
    const game = new Game();
    const rng = seeded(8);
    game.feeders = [{ food: "gusanos", left: 999 }];
    let owls = 0;
    for (let i = 0; i < 300; i++) if (game.pick(at({ hour: 22 }), rng).species.id === "tecolote") owls++;
    expect(owls).toBeLessThan(20);
  });
  it("cuanto más tarda en llegar alguien nuevo, más fácil es", () => {
    const game = new Game();
    const before = game.chance(bird("cardenal"), NOON);
    game.drought = 2 * DROUGHT;
    expect(game.chance(bird("cardenal"), NOON)).toBeCloseTo(before * 3);
    know(game, "cardenal");
    expect(game.chance(bird("cardenal"), NOON)).toBe(0);
  });
  it("nunca adelanta especies de otra temporada", () => {
    const game = new Game();
    const rng = seeded(6);
    game.feeders = FOOD_IDS.map((food) => ({ food, left: 999 }));
    for (let i = 0; i < 500; i++) expect(game.pick(at({ hour: 22, weekend: true }), rng).species.page).toBe(1);
  });
});

describe("visitas y fotos", () => {
  it("cada visita come una ración y deja plumas", () => {
    const game = new Game();
    const rng = seeded();
    game.fill(0, "semillas");
    const visit = waitGuest(game, rng);
    expect(visit.unknown).toBe(true);
    expect(game.feeders[0]!.left).toBe(game.capacity - 1);
    expect(game.feathers).toBeGreaterThan(0);
  });
  it("la primera foto la mete al álbum; solo hay una por visita", () => {
    const game = new Game();
    const rng = seeded();
    game.fill(0, "semillas");
    const visit = waitGuest(game, rng);
    expect(game.photo(visit.id, 2, NOON, rng)).toMatchObject({ first: true, better: false });
    expect(game.album.get(visit.species.id)).toMatchObject({ stars: 2, photos: 1 });
    expect(game.photo(visit.id, 3, NOON, rng)).toBeNull();
  });
  it("la pose paga más, y la racha solo la rompen las que no son perfectas", () => {
    const pay = (stars: 1 | 2 | 3) => {
      const game = new Game();
      know(game, ...SPECIES.map((s) => s.id));
      const rng = seeded(2);
      const visit = waitGuest(game, rng);
      return game.photo(visit.id, stars, NOON, rng)!;
    };
    expect(pay(3).pay).toBeGreaterThan(pay(2).pay);
    expect(pay(2).pay).toBeGreaterThan(pay(1).pay);
    expect([pay(3).streak, pay(2).streak]).toEqual([1, 0]);
  });
  it("no caben más de las que aguanta el cable", () => {
    const game = new Game();
    const rng = seeded(3);
    for (let i = 0; i < 20_000; i++) {
      game.fill(0, "semillas");
      game.step(0.1, NOON, rng, true);
      expect(game.guests.length).toBeLessThanOrEqual(game.perches);
    }
  });
});

describe("compras", () => {
  it("no deja gastar lo que no hay y respeta el tope", () => {
    const game = new Game();
    expect(game.buy("cable")).toBe(false);
    game.feathers = 1e9;
    for (let i = 0; i < 20; i++) game.buy("comedero");
    expect(game.levels.comedero).toBe(UPGRADES.comedero.max);
    expect(game.feeders).toHaveLength(1 + UPGRADES.comedero.max);
    expect(game.price("comedero")).toBeNull();
  });
  it("rellenar cobra solo lo que falta", () => {
    const game = new Game();
    game.feathers = 100;
    game.fill(0, "fruta");
    expect(game.feathers).toBe(90);
    game.feeders[0]!.left = 5;
    expect(game.fillPrice(0, "fruta")).toBe(5);
    expect(game.fillPrice(0, "gusanos")).toBe(22);
    expect(game.fill(0, "fruta")).toBe(true);
    expect(game.fill(0, "fruta")).toBe(false);
  });
  it("un adorno se compra una vez", () => {
    const game = new Game();
    game.feathers = DECOR.maceta.price * 2;
    expect([game.decorate("maceta"), game.decorate("maceta")]).toEqual([true, false]);
    expect(game.nextDecor).not.toBe("maceta");
  });
  it("cada temporada trae adornos propios, y no se venden antes", () => {
    PAGES.forEach((_, i) => expect(DECOR_IDS.filter((id) => DECOR[id].season === i + 1).length, `temporada ${i + 1}`).toBeGreaterThanOrEqual(2));
    // Se ofrecen en orden: ni el precio ni la temporada bajan.
    const order = DECOR_IDS.map((id) => DECOR[id]);
    order.slice(1).forEach((d, i) => expect(d.price > order[i]!.price && d.season >= order[i]!.season, d.name).toBe(true));
    const game = new Game();
    game.feathers = 1e12;
    expect(game.decorate("tronco")).toBe(false);
    expect(game.feathers).toBe(1e12);
    while (game.nextDecor) game.decorate(game.nextDecor);
    expect([...game.decor].every((id) => DECOR[id].season === 1)).toBe(true);
    game.season = 2;
    expect(game.nextDecor).toBe("faroles");
    expect(game.decorate("tronco")).toBe(true);
  });
  it("tronco: la mitad de las visitas no gasta comida", () => {
    const eaten = (trunk: boolean) => {
      const game = new Game();
      if (trunk) game.decor.add("tronco");
      const rng = seeded(4);
      game.feeders[0] = { food: "semillas", left: 1000 };
      while (game.visits < 100) { game.guests = []; game.step(1, NOON, rng, true); }
      return 1000 - game.feeders[0]!.left;
    };
    expect([eaten(false), eaten(true)]).toEqual([100, 50]);
  });
  it("hamaca: dos fotos por visita, y no se va antes de la segunda", () => {
    const game = new Game();
    game.decor.add("hamaca");
    const rng = seeded(5);
    game.fill(0, "semillas");
    const visit = waitGuest(game, rng);
    expect(game.photo(visit.id, 1, NOON, rng)).toMatchObject({ first: true });
    expect(visit.left).toBeGreaterThanOrEqual(16);
    expect(game.photo(visit.id, 3, NOON, rng)).toMatchObject({ first: false, better: true });
    expect(game.photo(visit.id, 3, NOON, rng)).toBeNull();
  });
  it("faro y luna: bandadas dobles, y las de noche a mediodía", () => {
    const game = new Game();
    game.season = 5;
    expect(game.canCome(bird("fantasma"), NOON)).toBe(false);
    game.decor.add("luna").add("faro");
    expect(game.canCome(bird("fantasma"), NOON) && game.canCome(bird("tecolote"), NOON)).toBe(true);
    // La luna no toca a las de día.
    expect(game.canCome(bird("fenix"), NOON)).toBe(false);
    game.timers.flock = 0;
    game.step(0.1, NOON, seeded(), false);
    expect(game.flock).toBe(120);
  });
  it("buzón: más cartas con invitación", () => {
    const invites = (box: boolean) => {
      const game = new Game();
      game.letters = 1;
      if (box) game.decor.add("buzon");
      const rng = seeded(8);
      let count = 0;
      for (let i = 0; i < 400; i++) {
        game.guests = [];
        game.timers.letter = 0;
        game.step(0.1, NOON, rng);
        if (game.openLetter(game.guests.find((g) => g.letter)!.id, rng)!.guest) count++;
      }
      return count / 400;
    };
    expect(invites(false)).toBeCloseTo(0.2, 1);
    expect(invites(true)).toBeCloseTo(0.5, 1);
  });
});

describe("sucesos", () => {
  it("tormenta, bandada y carta llegan solas y terminan", () => {
    const game = new Game();
    const rng = seeded(9);
    const seen = new Set<string>();
    for (let i = 0; i < 10 * 60 * 40; i++) {
      for (const e of game.step(0.1, NOON, rng)) {
        if (e.type === "storm" || e.type === "flock") seen.add(`${e.type}-${e.on}`);
        if (e.type === "arrive" && e.visit.letter) seen.add("carta");
      }
    }
    expect([...seen].sort()).toEqual(["carta", "flock-false", "flock-true", "storm-false", "storm-true"]);
  });
  it("escondida no empieza ninguno", () => {
    const game = new Game();
    const rng = seeded(9);
    for (let i = 0; i < 10 * 60 * 40; i++) game.step(0.1, NOON, rng, true);
    expect([game.storm, game.flock, game.guests.some((g) => g.letter)]).toEqual([0, 0, false]);
  });
  it("la invitación trae a quien falta aunque no sea su hora", () => {
    const game = new Game();
    const rng = seeded(11);
    know(game, ...game.pageSpecies.map((s) => s.id).filter((id) => id !== "tecolote"));
    game.timers.letter = 0;
    game.step(0.1, NOON, rng);
    const pigeon = game.guests.find((g) => g.letter)!;
    const letter = game.openLetter(pigeon.id, rng)!;
    expect(letter.guest?.id).toBe("tecolote");
    game.accept("invitacion", letter.guest);
    expect(waitGuest(game, rng).species.id).toBe("tecolote");
    expect(game.invited).toBeNull();
  });
});

describe("temporadas", () => {
  it("la página completa abre la siguiente, con bonus y sin perder nada", () => {
    const game = new Game();
    game.feathers = 500;
    know(game, ...game.pageSpecies.map((s) => s.id).slice(1));
    expect(game.migrate()).toBe(false);
    know(game, game.pageSpecies[0]!.id);
    const before = game.bonus;
    expect(game.migrate()).toBe(true);
    expect([game.season, game.pages, game.feathers]).toEqual([2, 1, 500]);
    expect(game.bonus).toBeGreaterThan(before);
    expect(game.migrate()).toBe(false);
  });
  it("la última página también se cobra, una sola vez", () => {
    const game = new Game();
    game.season = 5;
    game.pages = 4;
    know(game, ...SPECIES.map((s) => s.id));
    expect([game.migrate(), game.migrate(), game.season, game.pages]).toEqual([true, false, 5, 5]);
  });
});

describe("ausencias y partida", () => {
  it("fuera comen lo que había y no se llevan fotos", () => {
    const game = new Game();
    game.fill(0, "semillas");
    const { visits, feathers, missed } = game.away(8 * 3600, new Date(2026, 11, 23, 16), seeded(7));
    expect(game.feeders[0]!.left).toBe(0);
    expect(visits).toBeGreaterThan(game.capacity);
    expect(feathers).toBe(game.feathers);
    expect(missed.length).toBeGreaterThan(0);
    expect(game.album.size).toBe(0);
  });
  it("la mensajera vuelve aunque la ausencia la pille en el cable", () => {
    const game = new Game();
    const rng = seeded(12);
    game.timers.letter = 0;
    game.step(0.1, NOON, rng);
    game.away(3600, new Date(2026, 11, 23, 16), rng);
    expect(game.timers.letter).toBeLessThanOrEqual(60);
  });
  it("ida y vuelta", () => {
    const game = new Game();
    game.feathers = 1e6;
    game.buy("comedero");
    game.buy("costal");
    game.fill(1, "nectar");
    game.decorate("maceta");
    know(game, "gorrion", "zanate");
    game.sound = false;
    const saved = JSON.parse(JSON.stringify(game.toSave(123)));
    expect(new Game(saved).toSave(123)).toEqual(saved);
  });
  it("rechaza lo que no se entiende", () => {
    const good = new Game().toSave(1);
    expect(() => new Game(null)).toThrow();
    expect(() => new Game({ ...good, feathers: "muchas" })).toThrow();
    expect(() => new Game({ ...good, season: null })).toThrow();
  });
  it("lee el reloj local", () => {
    expect(envAt(new Date(2026, 11, 26, 21, 30))).toEqual({ hour: 21.5, weekend: true, day: "2026-12-26" });
  });
});
