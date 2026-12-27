import { describe, expect, it } from "vitest";
import { CHALK, FIRST_GRAINS, HIGH, MAX_GRAINS, PRIZE, STAR_MASS, UPGRADES, WIDEST } from "./balance.ts";
import { cloud, CURRENCIES, dying, empty, inside, matter, rich, run, star } from "./pruebas.ts";
import { seededRandom } from "./random.ts";
import { fromPanel, fromPrototype, type GameData } from "./save.ts";
import { Game } from "./sim.ts";

describe("la masa", () => {
  it("solo entra con el polvo: nada más la crea", () => {
    const game = new Game(seededRandom(4));
    expect(matter(game)).toBe(FIRST_GRAINS);
    const { died } = run(game, 100);
    expect(died).toEqual([]);
    expect(Math.abs(matter(game) - FIRST_GRAINS - 400)).toBeLessThanOrEqual(1);
  });
  it("ni apretar, ni agitar, ni mover el cajón la crean", () => {
    const game = new Game(seededRandom(5));
    game.levels.polvo = -4;
    let had = matter(game);
    let t = 0;
    run(game, 60, () => {
      t++;
      game.finger = t % 50 < 30 ? { x: 20 + (t % 60), y: 30, vx: 10, vy: 0 } : null;
      if (t % 40 === 0) game.shake(30, -20);
      if (t % 100 === 0) game.slideTo(t % 200 ? 35 : 100);
      const now = matter(game);
      expect(now).toBeLessThanOrEqual(had);
      had = now;
    });
    inside(game);
  });
  it("agitar no mueve las estrellas", () => {
    const game = empty();
    game.stars = [star(50, 34, 60)];
    cloud(game, 1, 20, 34, 0);
    game.shake(20, 0);
    run(game, 1);
    expect(game.stars[0]!.x).toBe(50);
    expect(game.dust.x[0]!).toBeLessThan(15);
  });
  it("nunca pasa de 3.000 granos", () => {
    const game = new Game(seededRandom(5));
    game.levels.polvo = 20_000;
    run(game, 1);
    expect(game.dust.count).toBeLessThanOrEqual(MAX_GRAINS);
    expect(() => run(game, 5)).not.toThrow();
  });
  it("la tiza suelta 40 granos en 0,8 s, y con la caja llena no falla", () => {
    const game = empty();
    game.mass = game.mass.add(1e6);
    game.levels.polvo = 0;
    game.buy("polvo");
    game.levels.polvo = -4;
    expect(game.chalk).not.toBeNull();
    run(game, CHALK.seconds / 2);
    expect(game.dust.count).toBe(CHALK.grains / 2);
    run(game, CHALK.seconds / 2);
    expect([game.dust.count, game.chalk]).toEqual([CHALK.grains, null]);
    game.levels.polvo = 0;
    cloud(game, MAX_GRAINS, 50, 34, 60, 9);
    for (let i = 0; i < 5; i++) game.buy("polvo");
    run(game, 5);
    expect(game.dust.count).toBeLessThanOrEqual(MAX_GRAINS);
  });
});

describe("partida", () => {
  it("da para la primera compra antes de 30 segundos", () => {
    const game = new Game(seededRandom(6));
    run(game, 30);
    expect(game.buy("polvo")).toBe(true);
    expect(game.levels.polvo).toBe(1);
  });
  it("cada mejora se paga con su recurso", () => {
    const game = empty();
    game.born = 1;
    game.mass = game.mass.add(1e9);
    expect(game.buy("gravedad")).toBe(false);
    game.energy = game.energy.add(400);
    expect(game.buy("gravedad")).toBe(true);
    expect([game.energy.toNumber(), game.mass.toNumber()]).toEqual([0, 1e9]);
  });
  it("los objetos llegan poco a poco", () => {
    const game = empty();
    const open = () => Object.keys(UPGRADES).filter((id) => game.isOpen(id as keyof typeof UPGRADES));
    expect(open()).toEqual(["polvo"]);
    game.born = 1;
    expect(open()).toEqual(["polvo", "denso", "gravedad", "nuclear"]);
    game.supernovas = 1;
    expect(open()).toContain("oscura");
    game.planetsOpen = true;
    expect(open().length).toBe(7);
  });
  it("conserva la partida al guardar y cargar", () => {
    const game = new Game(seededRandom(7));
    run(game, 100);
    for (const purse of CURRENCIES) game[purse] = game[purse].add(1e6);
    game.supernovas = 1;
    for (const id of ["gravedad", "nuclear", "oscura", "oscura"] as const) game.buy(id);
    game.place("gravedad", { x: 20.25, y: 30.5 });
    game.place("nuclear", null);
    game.slideTo(88);
    run(game, 2);
    const saved = JSON.parse(JSON.stringify(game.toSave(5))) as GameData;
    expect([saved.magnet, saved.lens, saved.width]).toEqual([[20.25, 30.5], null, 88]);
    const loaded = new Game(seededRandom(1), saved);
    expect(loaded.toSave(5)).toEqual(saved);
    expect([loaded.width, loaded.matches]).toEqual([88, 4]);
    run(loaded, 30);
  });
  it.each([
    null, {}, { mass: "NaN" }, { energy: 3 }, { levels: { polvo: -1 } }, { levels: { ...empty().levels, polvo: 0, gravedad: 21 } },
    { born: -1 }, { grains: [1, 2] }, { grains: [15000, 0, 0, 0, 0] }, { grains: [0, 7000, 0, 0, 0] }, { grains: [null, 0, 0, 0, 0] },
    { stars: [[1, 2]] }, { stars: [[50, 50, 0, 0, 0]] }, { stars: [[50, 500, 60, 0, 0]] },
    { elements: "x" }, { width: 20 }, { width: 103 }, { width: "100" }, { magnet: [50, 34] }, { lens: [1] }, { planets: [[0, 1, 1, 0]] },
    { hole: [1] }, { recent: [[1]] }, { calm: [[1]] }, { savedAt: "ayer" },
  ])("rechaza datos inválidos %#", (bad) => {
    const good = new Game(seededRandom(1)).toSave();
    expect(() => new Game(seededRandom(1), good)).not.toThrow();
    expect(() => new Game(seededRandom(1), bad && Object.keys(bad).length ? { ...good, ...bad } : bad)).toThrow();
  });
});

describe("premios", () => {
  /** Dos minutos con una estrella de 60: 1 de energía por segundo. */
  const steady = () => {
    const game = empty();
    game.stars = [star(10, 10, 60, { fixed: true })];
    run(game, 120);
    return game;
  };
  it("prender con el dedo paga 5 s de producción, una vez cada 6", () => {
    const game = steady();
    game.finger = { x: 50, y: 34, vx: 0, vy: 0 };
    cloud(game, STAR_MASS + 2, 50, 34);
    const { prizes } = run(game, 0.3);
    expect(prizes.map((p) => p.kind)).toEqual(["lit"]);
    expect(prizes[0]!.gained.energy.toNumber()).toBeCloseTo(PRIZE.lit, 1);
    game.stars.length = 1;
    cloud(game, STAR_MASS + 2, 52, 34);
    expect(run(game, 1).prizes).toEqual([]);
    run(game, PRIZE.gap);
    game.stars.length = 1;
    cloud(game, STAR_MASS + 2, 52, 34);
    expect(run(game, 0.3).prizes.length).toBe(1);
  });
  it("si nace lejos del dedo no paga", () => {
    const game = steady();
    game.finger = { x: 50, y: 34, vx: 0, vy: 0 };
    cloud(game, 65, 80, 34);
    const { born, prizes } = run(game, 0.3);
    expect([born.length, prizes.length]).toEqual([1, 0]);
  });
  it("estallar con una cerilla paga 60 s", () => {
    const game = steady();
    game.stars.push(star(50, 34, 300));
    game.strikeMatch();
    game.touchFlame(50, 34);
    const { prizes } = game.step();
    expect(prizes.map((p) => p.kind)).toEqual(["burst"]);
    expect(prizes[0]!.gained.energy.toNumber()).toBeCloseTo(PRIZE.burst, 0);
  });
  it("pagan la mejor de las dos medias: jugar no los abarata", () => {
    const game = steady();
    // Minutos tocados en los que la caja no da nada.
    game.stars = [];
    run(game, 300, () => (game.finger = { x: 90, y: 60, vx: 0, vy: 0 }));
    game.finger = null;
    expect(game.average.energy).toBeLessThan(0.4);
    cloud(game, 30, 50, 34);
    game.strikeMatch();
    game.touchFlame(50, 34);
    expect(game.step().prizes[0]!.gained.energy.toNumber()).toBeCloseTo(PRIZE.lit, 1);
  });
  it("prender con cerilla también paga, y los premios no entran en las medias", () => {
    const game = steady();
    const before = game.average.energy;
    cloud(game, 30, 50, 34);
    game.strikeMatch();
    game.touchFlame(50, 34);
    const { prizes } = run(game, 0.1);
    expect(prizes.length).toBe(1);
    expect(game.average.energy).toBeCloseTo(before, 1);
  });
});

describe("ausencia", () => {
  it("paga la media reciente y no toca la caja", () => {
    const game = new Game(seededRandom(9));
    game.levels.polvo = 12;
    run(game, 300);
    const { mass: _, energy: __, elements: ___, ...before } = game.toSave(1);
    const had = game.energy;
    const gained = game.away(3600);
    const { mass: _a, energy: _b, elements: _c, ...after } = game.toSave(1);
    expect(after).toEqual(before);
    expect(game.energy.sub(had).toNumber()).toBeCloseTo(gained.energy.toNumber());
    // La caja aún crece: la media se queda corta, pero en el mismo orden.
    const start = game.energy;
    run(game, 100);
    const ratio = (gained.energy.toNumber() / 36) / game.energy.sub(start).toNumber();
    expect(ratio).toBeGreaterThan(0.3);
    expect(ratio).toBeLessThan(1.2);
  }, 20_000);
  it("solo cuentan los minutos en los que no metiste la mano", () => {
    const game = empty();
    game.stars = [star(10, 10, 60, { fixed: true })];
    run(game, 60);
    game.stars.push(star(90, 60, 600, { fixed: true }));
    game.finger = { x: 50, y: 34, vx: 0, vy: 0 };
    run(game, 1);
    game.finger = null;
    run(game, 119);
    // El minuto tocado no cuenta; el primero y el tercero, sí.
    expect(game.away(1).energy.toNumber()).toBeCloseTo((1 + 101) / 2, 0);
    expect(game.average.energy).toBeCloseTo((1 + 101 + 101) / 3, 0);
  });
  it("sin ningún minuto así, usa lo que produce ahora", () => {
    const game = empty();
    game.stars = [star(50, 34, 60)];
    expect(game.away(100).energy.toNumber()).toBeCloseTo(100);
  });
  it("comprar Materia densa justo antes de salir también cuenta", () => {
    const game = new Game(seededRandom(9));
    run(game, 200);
    const plain = game.average.energy;
    game.levels.denso = 1;
    expect(game.average.energy).toBeCloseTo(plain * 1.1);
  });
});

describe("partidas anteriores", () => {
  const old = {
    mass: "1000", energy: "77", levels: { polvo: 32, gravedad: 4, nuclear: 3 }, born: 9,
    grains: [500, 500, 0, 0, 0], stars: [[10, 20, 80, 0.5]],
  };
  const panel = {
    mass: "10", energy: "20", elements: "30",
    levels: { polvo: 30, denso: 5, gravedad: 6, nuclear: 7, oscura: 20, planeta: 2, estable: 1 },
    dials: { gravedad: 0, nuclear: 3, oscura: 20 }, born: 40, supernovas: 8, planetsOpen: true,
    grains: [500, 500, 10, -10, 0, 1000, 1000, 0, 0, 20],
    stars: [[50, 50, 800, 0.2, 1], [100, 0, 90, 0.1, 0]],
    planets: [[0, 50, 50, 0], [-1, 40, 60, 1]], hole: [100, 100, 12],
    recent: [[60, 1, 2, 3], [30, 1, 1, 1]], savedAt: 5,
  };
  it("la del prototipo se convierte sin perder nada y devuelve el polvo por encima del tope", () => {
    const game = new Game(seededRandom(1), fromPanel(fromPrototype(old)));
    const refund = Math.ceil(15 * 1.3 ** 30) + Math.ceil(15 * 1.3 ** 31);
    expect(game.mass.toNumber()).toBe(1000 + refund);
    expect(game.levels).toMatchObject({ polvo: 30, gravedad: 4, nuclear: 3, oscura: 0 });
    expect([game.stars.length, game.stars[0]!.mass, game.stars[0]!.spent]).toEqual([1, 80, 0.5]);
    expect([game.energy.toNumber(), game.born, game.dust.count, game.stage, game.width]).toEqual([77, 9, 1, 3, 100]);
    expect([game.magnet, game.lens]).toEqual([{ x: 50, y: HIGH / 2 }, { x: 50, y: HIGH / 2 }]);
  });
  it("la del panel se recoloca en el cajón y conserva todo lo demás", () => {
    const game = new Game(seededRandom(1), fromPanel(panel));
    expect(CURRENCIES.map((c) => game[c].toNumber())).toEqual([10, 20, 30]);
    expect(game.levels).toEqual(panel.levels);
    expect([game.born, game.supernovas, game.stage, game.savedAt]).toEqual([40, 8, 5, 5]);
    expect(game.width).toBe(WIDEST);
    expect(game.dust.x[0]!).toBeCloseTo(71.9, 1);
    expect(game.dust.y[0]!).toBeCloseTo(34.4, 1);
    expect([game.dust.count, game.dust.vx[0], game.dust.hot[1]]).toEqual([2, 1, 2]);
    expect(game.stars.map((s) => [s.mass, s.fixed])).toEqual([[800, true], [90, false]]);
    expect(game.stars[0]!.x).toBeCloseTo(71.875);
    expect(game.planets.map((p) => [p.star, p.held])).toEqual([[game.stars[0], false], [null, true]]);
    expect(game.hole).toEqual({ x: WIDEST, y: HIGH, left: 12 });
    // El dial a 0 deja el imán en la mesa; la lupa, en el centro.
    expect([game.magnet, game.lens]).toEqual([null, { x: WIDEST / 2, y: HIGH / 2 }]);
    // Solo el minuto entero cuenta para la ausencia.
    expect(game.away(60).energy.toNumber()).toBeCloseTo(2 * 1.1 ** 5);
    expect(() => run(game, 5)).not.toThrow();
    inside(game);
  });
  it("con la energía oscura a medias, el cajón queda a medias", () => {
    const game = new Game(seededRandom(1), fromPanel({ ...panel, dials: { ...panel.dials, oscura: 10 } }));
    expect(game.width).toBeCloseTo(121.875);
  });
  it("una dañada se rechaza", () => {
    expect(() => new Game(seededRandom(1), fromPanel(fromPrototype({ mass: "NaN" })))).toThrow();
    expect(() => new Game(seededRandom(1), fromPanel({ ...panel, dials: { oscura: "x" } }))).toThrow();
    expect(() => new Game(seededRandom(1), fromPanel({ ...panel, stars: [[50, 500, 60, 0, 0]] }))).toThrow();
  });
  it("guarda y recupera planetas, clavadas y agujero negro", () => {
    const game = rich();
    game.stars = [dying(500), star(90, 60, 400)];
    game.buy("planeta", game.stars[0]);
    game.buy("estable");
    game.toggle(game.stars[1]!);
    run(game, 1);
    game.levels.polvo = 0;
    const saved = JSON.parse(JSON.stringify(game.toSave(5)));
    const loaded = new Game(seededRandom(2), saved);
    expect(loaded.toSave(5)).toEqual(saved);
    expect([loaded.planets[0]!.held, loaded.stars[0]!.fixed, loaded.hole !== null]).toEqual([true, true, true]);
  });
});
