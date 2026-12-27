import { describe, expect, it } from "vitest";
import { FLOOR, homeOf, TOP } from "./layout.ts";
import { World, type WorldEvent } from "./world.ts";

const view = { cam: 0, width: 960 };
const crew = (count: number) => new World(count, () => 0.5);
const run = (world: World, seconds: number, dt = 0.05): WorldEvent[] => {
  const events: WorldEvent[] = [];
  for (let t = 0; t < seconds; t += dt) events.push(...world.step(dt, view));
  return events;
};

describe("lanzar monos", () => {
  it("un mono lanzado con cualquier fuerza vuelve a su mesa sin salirse", () => {
    for (const [vx, vy] of [[520, -420], [-520, -420], [0, 300], [9000, 0], [0, 0]] as const) {
      const world = crew(9);
      world.grab(4);
      world.dragTo(700, 100);
      world.release(vx, vy);
      for (let t = 0; t < 20; t += 0.05) {
        world.step(0.05, view);
        expect(world.monkeys[4]!.x).toBeGreaterThanOrEqual(view.cam);
        expect(world.monkeys[4]!.x).toBeLessThanOrEqual(view.cam + view.width);
        expect(world.monkeys[4]!.y).toBeLessThanOrEqual(FLOOR);
      }
      expect(world.monkeys[4]).toMatchObject({ mode: "desk", x: homeOf(4) });
    }
  });
  it("cada palabra tocada en vuelo se caza una sola vez, y colgando de la mano ninguna", () => {
    const world = crew(9);
    world.spawnBubble("casa", false, view);
    const { x, y } = world.bubbles[0]!;
    world.grab(0);
    world.dragTo(x, y - 20);
    expect(world.step(0.01, view)).toEqual([]);
    world.release(0, 0);
    const hits = [...world.step(0.05, view), ...world.step(0.05, view)].filter((e) => e.type === "hit");
    expect(hits).toHaveLength(1);
    expect(world.bubbles).toHaveLength(0);
  });
  it("acierta al ladrón una vez, y solo si va lanzado", () => {
    const world = crew(9);
    world.spawnThief(view);
    world.thief!.x = 600;
    world.grab(2);
    world.dragTo(600, TOP - 34);
    world.release(0, 0);
    expect(run(world, 1).filter((e) => e.type === "hitThief")).toHaveLength(1);
  });
  it("si la vista se mueve con uno en el aire, no se queda fuera ni se pierde", () => {
    const world = crew(150);
    world.grab(0);
    world.dragTo(500, 50);
    world.release(300, -200);
    for (let t = 0; t < 40; t += 0.05) world.step(0.05, { cam: 6000, width: 960 });
    expect(world.monkeys[0]).toMatchObject({ mode: "desk", x: homeOf(0) });
  });
});

describe("plátanos y siestas", () => {
  it("un plátano lo come uno y los demás vuelven", () => {
    const world = crew(9);
    world.throwFruit(homeOf(4), 200, 0, -60);
    expect(run(world, 15).filter((e) => e.type === "ate")).toHaveLength(1);
    expect(world.monkeys.every((m) => m.mode === "desk")).toBe(true);
    expect(world.fruit).toHaveLength(0);
  });
  it("aunque caiga lejos de todos, va el más cercano; y si es el único y está dormido, se despierta", () => {
    const world = crew(1);
    world.monkeys[0]!.asleep = true;
    world.throwFruit(40, 200, 0, -60);
    expect(run(world, 20).filter((e) => e.type === "ate")).toHaveLength(1);
    expect(world.monkeys[0]!.asleep).toBe(false);
  });
  it("cae un plátano por cada mono del frenesí, no más de uno a la vez por mono", () => {
    const world = crew(1);
    world.throwFruit(homeOf(0), 200, 0, -60);
    world.throwFruit(homeOf(0) + 20, 200, 0, -60);
    // El segundo espera a que se le pase.
    expect(run(world, 8).filter((e) => e.type === "ate")).toHaveLength(1);
    expect(run(world, 12).filter((e) => e.type === "ate")).toHaveLength(1);
  });
  it("se duerme uno a la vista y nunca más de tres a la vez", () => {
    const world = crew(150);
    const far = { cam: 5000, width: 960 };
    for (let i = 0; i < 9; i++) world.nap(far);
    const asleep = world.monkeys.filter((m) => m.asleep);
    expect(asleep).toHaveLength(3);
    for (const m of asleep) expect(m.x).toBeGreaterThan(5000);
  });
});

describe("palabras que flotan", () => {
  it("salen de un mono a la vista, no se solapan y evitan lo que ya hay", () => {
    const world = crew(9);
    const blocked = [{ x: 440, y: 0, w: 300, h: 250 }];
    for (let i = 0; i < 40; i++) world.spawnBubble("biblioteca", false, view, blocked);
    expect(world.bubbles.length).toBeGreaterThan(2);
    const boxes = world.bubbles.map((b) => ({ l: b.to - b.width / 2, r: b.to + b.width / 2, lane: b.lane }));
    for (const [i, a] of boxes.entries()) {
      expect(a.r <= 440 || a.l >= 740).toBe(true);
      expect(a.l).toBeGreaterThanOrEqual(0);
      expect(a.r).toBeLessThanOrEqual(960);
      for (const b of boxes.slice(i + 1)) expect(a.lane !== b.lane || a.r < b.l || b.r < a.l).toBe(true);
    }
  });
  it("se van solas", () => {
    const world = crew(9);
    world.spawnBubble("casa", false, view);
    run(world, 6);
    expect(world.bubbles).toHaveLength(0);
  });
});

describe("la plantilla", () => {
  it("uno nuevo cae del cielo en su mesa si se ve, y si no, aparece sentado", () => {
    const world = crew(1);
    world.setCrew(2, view);
    expect(world.monkeys[1]).toMatchObject({ mode: "fly", x: homeOf(1) });
    expect(world.monkeys[1]!.y).toBeLessThan(TOP - 60);
    run(world, 6);
    expect(world.monkeys[1]!.mode).toBe("desk");
    world.setCrew(60, view);
    expect(world.monkeys[59]!.mode).toBe("desk");
  });
  it("reiniciar con un mono en la mano y otro en el aire deja uno, en su mesa", () => {
    const world = crew(9);
    world.grab(3);
    world.monkeys[5]!.mode = "fly";
    world.spawnThief(view);
    world.throwFruit(500, 200, 0, -60);
    world.reset();
    world.setCrew(1, view);
    expect(world.monkeys).toHaveLength(1);
    expect(world.monkeys[0]).toMatchObject({ mode: "desk", x: homeOf(0) });
    expect([world.thief, world.parrot, world.fruit.length, world.held]).toEqual([null, null, 0, null]);
    expect(() => {
      world.dragTo(1, 1);
      world.release(0, 0);
    }).not.toThrow();
  });
  it("al publicar salen todos por la derecha menos el primero, y al acabar queda uno", () => {
    const world = crew(9);
    world.grab(3);
    world.farewell();
    expect(world.closing).toBeGreaterThan(3);
    // Aunque la partida ya diga que hay uno, los demás salen andando.
    world.setCrew(1, view);
    run(world, 2);
    expect(world.monkeys.length).toBe(9);
    expect(world.monkeys[0]!.mode).toBe("desk");
    expect(world.monkeys[8]!.x).toBeGreaterThan(960);
    run(world, 4);
    expect(world.closing).toBe(0);
    world.setCrew(1, view);
    expect(world.monkeys).toHaveLength(1);
  });
});

it("la lora llega, se posa, y al despedirse se va", () => {
  const world = crew(5);
  world.callParrot(view);
  run(world, 6);
  expect(world.parrot).toMatchObject({ state: "sits", y: 0 });
  world.dismissParrot("Otra vez será.");
  run(world, 10);
  expect(world.parrot).toBeNull();
});

it("un aviso repetido en el mismo sitio no se amontona", () => {
  const world = crew(1);
  for (let i = 0; i < 3; i++) {
    world.note("Falta tinta", 40, 200);
    world.step(0.2, view);
  }
  world.note("Falta tinta", 90, 200);
  expect(world.notes.map((n) => n.x)).toEqual([40, 90]);
});

describe("lanzar plátanos y leer", () => {
  const view = { cam: 0, width: 960 };
  const run = (world: World, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.02) world.step(0.02, view);
  };
  it("un plátano lanzado sigue el impulso de la mano y no se sale", () => {
    const world = new World(1, () => 0.5);
    world.throwFruit(200, 120, 300, -100);
    run(world, 0.2);
    expect(world.fruit[0]!.x).toBeGreaterThan(240);
    world.throwFruit(900, 120, 700, 0);
    for (let i = 0; i < 100; i++) {
      run(world, 0.02);
      for (const f of world.fruit) expect(f.x).toBeLessThanOrEqual(954);
    }
  });
  it("mandado con un clic, cae junto al mono más cercano", () => {
    const world = new World(6, () => 0.5);
    world.monkeys[0]!.frenzy = 5;
    world.tossFruit(33, 145, view);
    run(world, 0.24);
    const [fruit] = world.fruit;
    // Se sigue solo, sin nadie que se lo coma por el camino.
    for (const m of world.monkeys) m.mode = "leave";
    run(world, 2);
    expect(Math.abs(fruit!.x - homeOf(1))).toBeLessThan(12);
  });
  it("lee el más cercano al centro, aunque durmiera, y los demás responden según la frase", () => {
    const world = new World(8, () => 0.5);
    world.monkeys[0]!.asleep = true;
    world.startReading(400, view);
    expect([world.reader, world.monkeys[0]!.asleep]).toEqual([0, false]);
    world.react("laugh", view);
    expect([world.reader, world.balls.length]).toEqual([null, 0]);
    expect(world.monkeys.filter((m) => m.hop > 0)).toHaveLength(7);
    world.startReading(400, view);
    world.react("boo", view);
    expect(world.balls.length).toBeGreaterThan(0);
    run(world, 4);
    expect(world.balls).toEqual([]);
  });
  it("con un solo mono, o ninguno a la vista, la lectura no rompe nada", () => {
    const world = new World(1, () => 0.5);
    world.startReading(400, view);
    world.react("boo", view);
    world.startReading(400, { cam: 5000, width: 960 });
    expect(world.reader).toBeNull();
    world.react("cheer", view);
    expect(world.balls).toEqual([]);
  });
  it("al publicar no queda nadie leyendo ni papeles en el aire", () => {
    const world = new World(8, () => 0.5);
    world.startReading(400, view);
    world.react("boo", view);
    world.startReading(400, view);
    world.farewell();
    expect([world.reader, world.balls]).toEqual([null, []]);
  });
});
