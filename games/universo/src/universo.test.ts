import { describe, expect, it } from "vitest";
import { brightness, CELL, cloudFlow, cost, flow, HIGH, lifetime, MATCHES, NARROWEST, NEBULA_GRAINS, UPGRADES, WIDEST, widest } from "./balance.ts";
import { cloud, CURRENCIES, dying, empty, inside, matter, rich, run, star } from "./pruebas.ts";
import { seededRandom } from "./random.ts";
import { Game } from "./sim.ts";

describe("números", () => {
  it("el doble de masa brilla cuatro veces más y vive casi tres veces menos", () => {
    expect(brightness(60, 0)).toBe(1);
    expect(brightness(120, 0)).toBe(4);
    expect(lifetime(60, 0)).toBe(600);
    expect(lifetime(60, 0) / lifetime(120, 0)).toBeCloseTo(2.83, 2);
  });
  it("cada constante tiene efecto y precio", () => {
    expect(brightness(60, 1)).toBeCloseTo(1.12);
    expect(lifetime(60, 1)).toBeCloseTo(558);
    expect(flow(2, 0)).toBe(6);
    expect(flow(0, 1)).toBeCloseTo(4.2);
    expect(cloudFlow(20, 0)).toBe(10);
    expect([widest(0), widest(1), widest(20)]).toEqual([100, 102.1875, WIDEST]);
  });
  it("costos del diseño y tope", () => {
    expect([cost("polvo", 0), cost("polvo", 1), cost("gravedad", 1), cost("nuclear", 1)]).toEqual([15, 21, 840, 2520]);
    expect([cost("oscura", 1), cost("planeta", 1), cost("estable", 2), cost("denso", 1)]).toEqual([10_000, 155, 270_000, 375]);
    expect(cost("gravedad", UPGRADES.gravedad.max)).toBeNull();
  });
});

describe("gravedad", () => {
  const gap = (game: Game) => Math.abs(game.dust.x[0]! - game.dust.x[game.dust.count - 1]!);
  it("junta dos grumos cercanos y no toca a los lejanos", () => {
    const near = empty();
    cloud(near, 5, 45, 34, 0);
    cloud(near, 5, 54, 34, 0);
    run(near, 5);
    expect(gap(near)).toBeLessThan(9);
    const far = empty();
    cloud(far, 5, 20, 34, 0);
    cloud(far, 5, 20 + 6 * CELL, 34, 0);
    run(far, 5);
    expect(gap(far)).toBeCloseTo(6 * CELL);
  });
  it("tira igual hacia los dos lados", () => {
    const game = empty();
    cloud(game, 1, 8.5 * CELL, 8.5 * CELL, 0);
    cloud(game, 1, 11.5 * CELL, 8.5 * CELL, 0);
    run(game, 3);
    expect(game.dust.x[0]! + game.dust.x[1]!).toBeCloseTo(20 * CELL, 3);
  });
  it("nada se sale de la caja", () => {
    const game = new Game(seededRandom(2));
    game.levels.gravedad = 20;
    game.magnet = { x: 95, y: 60 };
    run(game, 100);
    inside(game);
  });
});

describe("nebulosas", () => {
  it("doce granos juntos valen diez veces más", () => {
    const game = empty();
    cloud(game, NEBULA_GRAINS - 1, 8.5 * CELL, 8.5 * CELL, 0);
    game.step();
    expect(game.massRate).toBeCloseTo(0.002 * 11);
    cloud(game, 1, 8.5 * CELL, 8.5 * CELL, 0);
    game.step();
    expect(game.massRate).toBeCloseTo(0.002 * 12 * 10);
  });
  it("quedan como nube: el polvo apretado no se aplasta en un punto", () => {
    const game = empty();
    cloud(game, 50, 50, 34, 2);
    run(game, 20);
    const xs = [...game.dust.x.slice(0, game.dust.count)].sort((a, b) => a - b);
    expect(xs.at(-5)! - xs[4]!).toBeGreaterThan(3);
  });
});

describe("estrellas", () => {
  it("nacen con 60 granos, no con 59, y los consumen", () => {
    const game = empty();
    cloud(game, 59, 50, 34);
    expect(game.step().born).toEqual([]);
    cloud(game, 1, 50, 34);
    const [born] = game.step().born;
    expect(born!.mass).toBe(60);
    expect(born!.x).toBeCloseTo(50, 0);
    expect(game.dust.count).toBe(0);
    expect(game.born).toBe(1);
  });
  it("no nace otra pegada; el polvo alimenta a la que hay", () => {
    const game = empty();
    game.stars = [star(50, 34, 60)];
    cloud(game, 70, 54, 34);
    const { born } = run(game, 10);
    expect(born).toEqual([]);
    expect(game.stars[0]!.mass).toBeGreaterThan(60);
    expect(matter(game)).toBe(130);
  });
  it("dan energía según su tamaño", () => {
    const game = empty();
    game.stars = [star(50, 34, 120)];
    run(game, 10);
    expect(game.energy.toNumber()).toBeCloseTo(40);
  });
  it("al morir devuelven la mitad, y ese polvo no se enciende en el acto", () => {
    const game = empty();
    game.stars = [star(50, 34, 200, { spent: 0.9999 })];
    const { born, died } = run(game, 3);
    expect(died.length).toBe(1);
    expect(born).toEqual([]);
    expect(matter(game)).toBe(100);
    const spread = Math.max(...game.dust.x.slice(0, 100)) - Math.min(...game.dust.x.slice(0, 100));
    expect(spread).toBeGreaterThan(20);
  });
  it("viven lo que dice su tamaño", () => {
    const game = empty();
    game.stars = [star(50, 34, 240)];
    let seconds = 0;
    while (!game.step().died.length) seconds += 0.1;
    expect(seconds).toBeCloseTo(75, 0);
  });
});

describe("el dedo", () => {
  const pressed = (from: number) => {
    const game = empty();
    cloud(game, 1, 50 + from, 34, 0);
    game.finger = { x: 50, y: 34, vx: 0, vy: 0 };
    run(game, 1);
    return game.dust.x[0]! - 50;
  };
  it("mientras aprietas, el polvo cercano va hacia él y el lejano ni se entera", () => {
    expect(pressed(15)).toBeLessThan(8);
    expect(pressed(25)).toBeCloseTo(25);
  });
  it("al moverlo, el polvo lo sigue", () => {
    const game = empty();
    cloud(game, 20, 30, 34, 3);
    let x = 30;
    run(game, 2, () => (game.finger = { x: (x += 1.5), y: 34, vx: 15, vy: 0 }));
    expect(x).toBeCloseTo(60);
    expect(Math.min(...game.dust.x.slice(0, 20))).toBeGreaterThan(45);
  });
  it("tres movimientos finos y un paso son una sola décima de economía", () => {
    const [fine, plain] = [empty(), empty()];
    for (const game of [fine, plain]) {
      game.levels.polvo = 6;
      game.stars = [star(20, 20, 120)];
    }
    for (let i = 0; i < 30; i++) {
      for (let j = 0; j < 3; j++) fine.stir(1 / 30);
      fine.step();
      plain.step();
    }
    expect(fine.energy.toNumber()).toBeCloseTo(plain.energy.toNumber(), 0);
    expect(matter(fine)).toBe(matter(plain));
    expect(fine.stars[0]!.spent).toBeCloseTo(plain.stars[0]!.spent, 3);
  });
  it("el polvo avanza lo mismo a 30 que a 10 veces por segundo", () => {
    const [fine, plain] = [empty(), empty()];
    for (const game of [fine, plain]) game.dust.add(20, 34, 10, 0);
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < 3; j++) fine.stir(1 / 30);
      fine.step();
      plain.step();
    }
    expect(fine.dust.x[0]!).toBeCloseTo(plain.dust.x[0]!, 0);
  });
  it("dice cuánto polvo llevas", () => {
    const game = empty();
    cloud(game, 43, 50, 34);
    cloud(game, 9, 80, 34);
    cloud(game, 5, 50, 34, 1, 4);
    expect(game.around(50, 34)).toBe(43);
  });
});

describe("cerillas", () => {
  const lit = () => {
    const game = empty();
    game.strikeMatch();
    return game;
  };
  it("prenden 20 granos, no 19, y se gastan", () => {
    const game = lit();
    cloud(game, MATCHES.grains - 1, 50, 34, 4);
    expect(game.touchFlame(50, 34)).toBeNull();
    expect(game.burning).toBeGreaterThan(0);
    cloud(game, 1, 50, 34, 0);
    expect(game.touchFlame(50, 34)).toBe("nube");
    expect([game.stars.length, game.stars[0]!.mass, game.dust.count, game.burning, game.born]).toEqual([1, 20, 0, 0, 1]);
    expect(game.step().born).toEqual([game.stars[0]]);
  });
  it("no prenden nada junto a otra estrella, ni polvo caliente, ni apagadas", () => {
    const near = lit();
    near.stars = [star(55, 34, 60)];
    cloud(near, 40, 50, 34);
    expect(near.touchFlame(50, 34)).toBeNull();
    const hot = lit();
    cloud(hot, 40, 50, 34, 1, 4);
    expect(hot.touchFlame(50, 34)).toBeNull();
    const cold = empty();
    cloud(cold, 40, 50, 34);
    expect(cold.touchFlame(50, 34)).toBeNull();
  });
  it("estallan una de 300 sin dejar agujero, y a una de 299 no le hacen nada", () => {
    const small = lit();
    small.stars = [star(50, 34, 299)];
    expect(small.touchFlame(50, 34)).toBeNull();
    const big = lit();
    big.stars = [star(50, 34, 700)];
    expect(big.touchFlame(52, 34)).toBe("estrella");
    const { burst, elements } = big.step();
    expect([burst.length, big.hole, big.supernovas]).toEqual([1, null, 1]);
    expect(elements).toBeCloseTo(7);
  });
  it("una clavada no se prende", () => {
    const game = lit();
    game.stars = [star(50, 34, 400, { fixed: true })];
    expect(game.touchFlame(50, 34)).toBeNull();
  });
  it("hay cuatro, duran 9 segundos y vuelve una cada 2 minutos", () => {
    const game = empty();
    expect([game.matches, game.strikeMatch(), game.strikeMatch(), game.matches]).toEqual([4, true, false, 3]);
    run(game, 8.8);
    expect(game.burning).toBeGreaterThan(0);
    run(game, 0.4);
    expect(game.burning).toBe(0);
    run(game, 110);
    expect(game.matches).toBe(3);
    run(game, 2);
    expect(game.matches).toBe(4);
  });
  it("las nubes que se pueden prender se ofrecen de izquierda a derecha", () => {
    const game = empty();
    cloud(game, 40, 80, 34, 4);
    cloud(game, 25, 20, 20, 4);
    cloud(game, 15, 50, 34, 4);
    const spots = game.clouds();
    expect(spots.length).toBe(2);
    expect(Math.hypot(spots[0]!.x - 20, spots[0]!.y - 20)).toBeLessThan(4);
    expect(Math.hypot(spots[1]!.x - 80, spots[1]!.y - 34)).toBeLessThan(4);
  });
});

describe("el cajón", () => {
  it("se abre hasta su tope, y al comprar sigue abierto del todo si lo estaba", () => {
    const game = rich();
    game.slideTo(999);
    run(game, 1);
    expect(game.width).toBe(100);
    game.buy("oscura");
    run(game, 1);
    expect(game.width).toBeCloseTo(102.1875);
    game.slideTo(80);
    game.buy("oscura");
    run(game, 1);
    expect(game.width).toBe(80);
  });
  it("no se cierra por debajo de 30, y barre el polvo hacia dentro", () => {
    const game = new Game(seededRandom(3));
    game.slideTo(0);
    const had = matter(game);
    game.levels.polvo = -4;
    run(game, 3);
    expect(game.width).toBe(NARROWEST);
    expect(matter(game)).toBe(had);
    inside(game);
  });
  it("cerrarlo funde las que se tocan, con la vida media según su peso", () => {
    const game = empty();
    game.stars = [star(40, 34, 100, { spent: 0.2 }), star(70, 34, 200, { spent: 0.5 })];
    game.slideTo(34);
    const { merged } = run(game, 1.5);
    expect(merged.length).toBe(1);
    expect(game.stars.length).toBe(1);
    expect(game.stars[0]!.mass).toBe(300);
    expect(game.stars[0]!.spent).toBeCloseTo(0.4, 1);
  });
  it("dos que se tocan solas no se funden", () => {
    const game = empty();
    game.stars = [star(40, 34, 100), star(41, 34, 200)];
    expect(run(game, 1).merged).toEqual([]);
    expect(game.stars.length).toBe(2);
  });
  it("las clavadas se apartan y no se funden", () => {
    const game = empty();
    const pin = star(70, 34, 400, { fixed: true });
    game.stars = [pin, star(40, 34, 100)];
    game.slideTo(30);
    run(game, 2);
    expect(game.stars.length).toBe(2);
    expect(pin).toMatchObject({ mass: 400, spent: 0, fixed: true });
    inside(game);
  });
  it("con agujero negro y 24 planetas, todo queda dentro y no se pierde ninguno", () => {
    const game = rich();
    game.stars = Array.from({ length: 10 }, (_, i) => star(8 + i * 9, 10 + (i % 4) * 15, 120 + i * 20));
    game.hole = { x: 90, y: 40, left: 30 };
    game.levels.oscura = 20;
    for (let i = 0; i < 24; i++) game.buy("planeta");
    run(game, 1);
    expect(game.planets.filter((p) => p.star).length).toBe(24);
    game.slideTo(30);
    run(game, 3);
    inside(game);
    expect(game.planets.length).toBe(24);
    for (const planet of game.planets) if (planet.star) expect(game.stars).toContain(planet.star);
    expect(game.planets.filter((p) => p.star).length).toBe(Math.min(24, game.stars.length * 3));
  });
  it("empuja el imán y la lupa", () => {
    const game = rich();
    game.buy("gravedad");
    game.place("gravedad", { x: 90, y: 34 });
    game.slideTo(40);
    run(game, 2);
    expect(game.magnet).toEqual({ x: 40, y: 34 });
  });
  it("trae nubes según cuánto lo abras", () => {
    const born = (open: number) => {
      const game = rich();
      game.levels.oscura = 20;
      game.slideTo(open);
      return run(game, 60).born.length;
    };
    expect(born(WIDEST)).toBeGreaterThanOrEqual(6);
    expect(born(100)).toBe(0);
  });
});

describe("supernovas y agujeros negros", () => {
  it("con 300 de masa estalla y da 1 elemento por cada 100; con 299, no", () => {
    const small = empty();
    small.stars = [dying(299)];
    expect(run(small, 0.1).burst).toEqual([]);
    expect([small.elements.toNumber(), small.supernovas]).toEqual([0, 0]);
    const big = empty();
    big.stars = [dying(300)];
    expect(run(big, 1).elements).toBeCloseTo(3);
    expect(big.elements.toNumber()).toBeCloseTo(3);
    expect([big.supernovas, big.stage]).toEqual([1, 4]);
  });
  it("con 500 deja un agujero negro de 30 segundos, sin elementos y solo uno a la vez", () => {
    const game = empty();
    game.stars = [dying(500), dying(600, 20)];
    const { burst } = run(game, 1);
    expect(game.hole).toMatchObject({ x: 50, y: 34 });
    expect(burst.map((s) => s.mass)).toEqual([600]);
    run(game, 28);
    expect(game.hole).not.toBeNull();
    run(game, 2);
    expect(game.hole).toBeNull();
  });
  it("el agujero se traga el polvo que lo toca, y solo ese", () => {
    const game = empty();
    game.hole = { x: 50, y: 34, left: 30 };
    cloud(game, 4, 52, 34, 0);
    cloud(game, 3, 55, 34, 0);
    game.step();
    expect(game.dust.count).toBe(3);
  });
  it("Materia densa sube un 10 % masa, energía y elementos", () => {
    const [plain, dense] = [empty(), empty()];
    dense.levels.denso = 1;
    for (const game of [plain, dense]) {
      game.stars = [dying(300), star(10, 10, 120)];
      run(game, 1);
    }
    for (const purse of CURRENCIES) expect(dense[purse].div(plain[purse]).toNumber()).toBeCloseTo(1.1);
  });
});

describe("planetas", () => {
  it("se abren al reunir 100 elementos y siguen abiertos al gastarlos", () => {
    const game = empty();
    game.supernovas = 1;
    game.elements = game.elements.add(99);
    game.step();
    expect(game.buy("planeta")).toBe(false);
    game.elements = game.elements.add(1);
    game.step();
    expect(game.stage).toBe(5);
    expect(game.buy("planeta")).toBe(true);
    game.step();
    expect([game.stage, game.elements.toNumber()]).toEqual([5, 0]);
  });
  it("cada uno da 0,05 por segundo si tiene estrella, y hay 3 por estrella", () => {
    const game = rich();
    game.elements = game.elements.sub(game.elements).add(1e5);
    game.stars = [star(50, 34, 60)];
    for (let i = 0; i < 4; i++) game.buy("planeta");
    game.step();
    expect(game.planets.filter((p) => p.star).length).toBe(3);
    const had = game.elements;
    run(game, 10);
    expect(game.elements.sub(had).toNumber()).toBeCloseTo(3 * 0.05 * 10);
  });
  it("va a la estrella que elijas; si está llena, ni se cobra", () => {
    const game = rich();
    const [near, far] = [star(20, 34, 60), star(80, 34, 60)];
    game.stars = [near, far];
    for (let i = 0; i < 3; i++) expect(game.buy("planeta", far)).toBe(true);
    expect(game.planets.every((p) => p.star === far)).toBe(true);
    const had = game.elements;
    expect(game.buy("planeta", far)).toBe(false);
    expect([game.elements.eq(had), game.levels.planeta]).toEqual([true, 3]);
  });
  it("si su estrella muere pasan a la más cercana", () => {
    const game = rich();
    const [near, far] = [star(60, 34, 60), star(95, 34, 60)];
    const old = dying(100);
    game.stars = [old, near, far];
    game.buy("planeta", old);
    game.step();
    expect(game.planets[0]!.star).toBe(near);
  });
  it("el agujero negro los retiene y luego los devuelve", () => {
    const game = rich();
    const old = dying(500);
    game.stars = [old, star(90, 60, 60)];
    game.buy("planeta", old);
    run(game, 1);
    expect([game.planets[0]!.held, game.planetRate]).toEqual([true, 0]);
    run(game, 30);
    expect(game.planets[0]!.star).toBe(game.stars[0]);
    expect(game.planetRate).toBeCloseTo(0.05);
  });
});

describe("chinchetas", () => {
  it("solo sujetan estrellas de 300 a 499, una por chincheta", () => {
    const game = rich();
    game.buy("estable");
    const [small, least, most, giant] = [star(10, 10, 299), star(30, 10, 300), star(50, 10, 499), star(70, 10, 500)];
    game.stars = [small, least, most, giant];
    expect([small, least, most, giant].map((s) => game.canToggle(s))).toEqual([false, true, true, false]);
    expect(game.toggle(least)).toBe(true);
    expect(game.toggle(most)).toBe(false);
  });
  it("congelan: ni envejece, ni crece, ni tira del polvo", () => {
    const game = rich();
    game.buy("estable");
    const big = star(50, 34, 420, { spent: 0.5 });
    game.stars = [big];
    game.toggle(big);
    cloud(game, 5, 50, 34, 0);
    cloud(game, 1, 58, 34, 0);
    run(game, 100);
    expect([big.mass, big.spent, game.dust.count]).toEqual([420, 0.5, 6]);
    expect(game.energyRate).toBeCloseTo(brightness(420, 0));
  });
  it("al quitarla estalla siempre y la chincheta vuelve", () => {
    const game = rich();
    game.buy("estable");
    const big = star(50, 34, 420);
    game.stars = [big];
    game.toggle(big);
    game.toggle(big);
    const { burst, elements } = game.step();
    expect(burst).toEqual([big]);
    expect(elements).toBeCloseTo(4.2);
    expect([game.hole, game.freeStabilizers]).toEqual([null, 1]);
  });
  it("una de 800 que ya estaba clavada sigue clavada y se puede soltar", () => {
    const game = rich();
    game.levels.estable = 1;
    game.stars = [star(50, 34, 800, { fixed: true })];
    game.levels.polvo = 0;
    const loaded = new Game(seededRandom(1), JSON.parse(JSON.stringify(game.toSave(1))));
    const [big] = loaded.stars;
    expect([big!.fixed, loaded.canToggle(big!)]).toEqual([true, true]);
    loaded.toggle(big!);
    expect([loaded.step().burst.length, loaded.hole]).toEqual([1, null]);
  });
});

describe("imán y lupa", () => {
  it("al comprarlos se ponen solos en la caja, y sin comprar no hay nada que poner", () => {
    const game = rich();
    expect(game.place("gravedad", { x: 1, y: 1 })).toBe(false);
    game.buy("gravedad");
    expect(game.magnet).toEqual({ x: 50, y: HIGH / 2 });
    game.place("gravedad", null);
    game.buy("gravedad");
    expect(game.magnet).toBeNull();
    game.place("gravedad", { x: 500, y: -3 });
    expect(game.magnet).toEqual({ x: 100, y: 0 });
  });
  it("el imán trae un 5 % más de polvo por nivel, solo sobre la caja", () => {
    const grains = (on: boolean) => {
      const game = empty();
      game.levels.polvo = 16;
      game.levels.gravedad = 10;
      if (on) game.magnet = { x: 50, y: 34 };
      run(game, 50);
      return matter(game);
    };
    expect(grains(false)).toBeCloseTo(1000, -1);
    expect(grains(true) / grains(false)).toBeCloseTo(1.05 ** 10, 1);
  });
  it("el imán atrae lo que tiene a menos de 26 unidades", () => {
    const game = empty();
    game.levels.gravedad = 1;
    game.magnet = { x: 50, y: 34 };
    cloud(game, 1, 65, 34, 0);
    cloud(game, 1, 80, 34, 0);
    run(game, 5);
    expect(game.dust.x[0]!).toBeLessThan(64);
    expect(game.dust.x[1]!).toBeCloseTo(80, 1);
  });
  it("la lupa calienta toda la caja, y el doble lo que tiene debajo", () => {
    const game = empty();
    game.levels.nuclear = 1;
    game.stars = [star(20, 34, 60)];
    expect(game.energyRate).toBe(1);
    game.lens = { x: 80, y: 34 };
    expect(game.energyRate).toBeCloseTo(1.12);
    game.lens = { x: 25, y: 34 };
    expect([game.under(game.stars[0]!), game.energyRate]).toEqual([true, 2.24]);
  });
  it("y acorta la vida un 7 % por nivel, y otro 40 % debajo", () => {
    const life = (lens: { x: number; y: number } | null) => {
      const game = empty();
      game.levels.nuclear = 1;
      game.lens = lens;
      game.stars = [star(20, 34, 60)];
      run(game, 10);
      return 10 / game.stars[0]!.spent;
    };
    expect(life(null)).toBeCloseTo(600, 0);
    expect(life({ x: 80, y: 34 })).toBeCloseTo(558, 0);
    expect(life({ x: 20, y: 34 })).toBeCloseTo(558 * 0.6, 0);
  });
});
