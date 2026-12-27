import { describe, expect, it } from "vitest";
import { BOOK, cost, dripSeconds, GLASS, halfWidth, MATCH, NEXT_ORDER_SECONDS, PIGMENT_COLORS, PURE, radius, rarity, UPGRADE_IDS, UPGRADES } from "./balance.ts";
import { amount, compass, likeness, mix, vividness, type Paint } from "./color.ts";
import { ORDERS } from "./orders.ts";
import { seededRandom } from "./random.ts";
import { fromPanel, fromPrototype, Game, wax } from "./sim.ts";

const empty = (random = () => 0.5) => {
  const game = new Game(random);
  game.bubbles = [];
  game.order = "Hoja";
  return game;
};
const total = (game: Game) => game.bubbles.reduce((sum, b) => sum + wax(b), 0);
/** Dos burbujas que chocan de frente a la velocidad indicada. */
const crash = (a: Paint, b: Paint, speed: number) => {
  const game = empty();
  Object.assign(game.add(a, 36, 50, 0.5), { vy: speed / 2 });
  Object.assign(game.add(b, 36, 60, 0.5), { vy: -speed / 2 });
  return game;
};

describe("color", () => {
  it("amarillo y azul dan verde; rojo y amarillo, naranja", () => {
    const [green, orange] = [mix([0, 1, 1, 0, 0]), mix([1, 1, 0, 0, 0])];
    expect(green.css).toBe("rgb(82 173 85)");
    expect(green.lab[1]).toBeLessThan(-0.1);
    expect(orange.lab[1]).toBeGreaterThan(0.1);
    expect(orange.lab[2]).toBeGreaterThan(0.1);
  });
  it("importa la proporción, no la cantidad", () => {
    expect(mix([2, 4, 2, 0, 0]).css).toBe(mix([1, 2, 1, 0, 0]).css);
    expect(likeness(mix([1, 0, 0, 0, 0]).lab, mix([3, 0, 0, 0, 0]).lab)).toBeCloseTo(1);
  });
  it("las mezclas vivas valen más que los pigmentos puros, hasta ×3", () => {
    for (const p of PIGMENT_COLORS) expect(rarity(p.lab)).toBe(1);
    expect(rarity(mix([0, 1, 1, 0, 0]).lab)).toBeCloseTo(3, 1);
    expect(rarity(mix([1, 1, 1, 0, 0]).lab)).toBeLessThan(2);
  });
});

describe("recetario", () => {
  it("son 40, en familias de 10, y cada uno sale de una receta", () => {
    expect(BOOK.length).toBe(40);
    expect(new Set(BOOK.map((r) => r.name)).size).toBe(40);
    for (const family of ["Atardeceres", "Océanos", "Bosques", "Minerales"]) {
      expect(BOOK.filter((r) => r.family === family).length).toBe(10);
    }
    // Se repite dosis a dosis: ninguna receta depende de una cifra que el gotero no pueda echar.
    for (const { paint } of BOOK) expect(paint.every((part) => Number.isInteger(part))).toBe(true);
  });
  it("ninguno se confunde con otro ni con un pigmento puro", () => {
    const all = [...BOOK.map((r) => r.color), ...PIGMENT_COLORS];
    all.forEach((a, i) => all.forEach((b, j) => {
      if (i < j) expect(likeness(a.lab, b.lab)).toBeLessThan(MATCH);
    }));
  });
});

describe("burbujas", () => {
  it("la calentada sube, la fría baja y el ciclo se repite", () => {
    const game = empty(seededRandom(1));
    game.levels.goteo = -9.99; // sin gotas nuevas
    const bubble = game.add([1, 0, 0, 0, 0], 36, 110, 1);
    let tops = 0, bottoms = 0, last = "";
    for (let i = 0; i < 1800; i++) {
      game.step();
      const at = bubble.y < 20 ? "arriba" : bubble.y > 110 ? "abajo" : last;
      if (at !== last) at === "arriba" ? tops++ : bottoms++;
      last = at;
    }
    expect(tops).toBeGreaterThan(3);
    expect(bottoms).toBeGreaterThan(3);
  });
  it("un choque rápido las funde y mezcla según su tamaño", () => {
    const game = crash([0, 2, 0, 0, 0], [0, 0, 1, 0, 0], 60);
    game.step();
    expect(game.bubbles.length).toBe(1);
    expect(game.bubbles[0]!.paint).toEqual([0, 2, 1, 0, 0]);
  });
  it("un roce lento las aparta", () => {
    const game = crash([0, 1, 0, 0, 0], [0, 0, 1, 0, 0], 4);
    game.step();
    expect(game.bubbles.length).toBe(2);
    expect(game.bubbles[1]!.vy).toBeGreaterThan(game.bubbles[0]!.vy);
  });
  it("la fusión paga 5 segundos de la burbuja nueva", () => {
    const game = crash([1, 0, 0, 0, 0], [1, 0, 0, 0, 0], 60);
    game.step();
    expect(game.heat.toNumber()).toBeCloseTo(0.15 * 2 * 5 + 0.15 * 2 * 0.1);
  });
  it("las de 3 de cera o más se parten en dos iguales al llegar abajo", () => {
    const game = empty();
    game.add([2, 1, 1, 0, 0], 45, 100, 0.5);
    game.step();
    expect(game.bubbles.map((b) => b.paint)).toEqual([[1, 0.5, 0.5, 0, 0], [1, 0.5, 0.5, 0, 0]]);
    for (let i = 0; i < 20; i++) game.step();
    expect(game.bubbles.length).toBe(2);
  });
  it("nunca salen del vidrio ni pasan del límite de cera", () => {
    const game = new Game(seededRandom(7));
    Object.assign(game.levels, { cera: 24, aislante: 40, goteo: 40 });
    for (let i = 0; i < 20_000; i++) {
      game.step();
      expect(total(game)).toBeLessThanOrEqual(30 + 1e-6);
      for (const b of game.bubbles) {
        const size = radius(wax(b));
        if (b.y < size - 1e-6 || b.y > GLASS.height - size + 1e-6 || Math.abs(b.x - GLASS.width / 2) > halfWidth(b.y) - size + 1e-6) {
          throw new Error(`fuera: ${JSON.stringify(b)}`);
        }
      }
    }
  });
  it("una bola más ancha que el cuello se queda debajo, se enfría y vuelve a bajar", () => {
    const game = empty();
    game.levels.goteo = -9.99;
    game.levels.cera = 24;
    game.temperature = 0;
    const big = game.add([4, 0, 0, 0, 0], 36, 60, 1);
    big.rest = 1e9; // sin partirse
    let top = GLASS.height;
    let sank = false;
    for (let i = 0; i < 3000; i++) {
      game.step();
      top = Math.min(top, big.y);
      sank ||= top < 40 && big.y > 90;
      expect(halfWidth(big.y)).toBeGreaterThanOrEqual(radius(4) - 1e-6);
    }
    expect(sank).toBe(true);
  });
  it("gotea cada 15 segundos y derrite la más apagada si no cabe", () => {
    expect([dripSeconds(0), dripSeconds(10)]).toEqual([15, 7.5]);
    const game = empty();
    const dull = game.add([1, 1, 1, 0, 0], 20, 60, 0.5);
    game.add([0, 1, 1, 0, 0], 45, 60, 0.5);
    for (let i = 0; i < 151; i++) game.step();
    expect(total(game)).toBe(6); // 5 + 1: cabe justo
    expect(game.bubbles).toContain(dull);
    for (let i = 0; i < 151; i++) game.step();
    expect(game.bubbles).not.toContain(dull);
  });
  it("sin tocarla una hora, la lámpara sigue viva y con colores", () => {
    const game = new Game(seededRandom(3));
    let vivid = 0, samples = 0;
    for (let i = 0; i < 36_000; i++) {
      game.step();
      for (const b of game.bubbles) (vivid += Number(vividness(b.color.lab) > 0.05)), samples++;
    }
    expect(samples / 36_000).toBeGreaterThan(2.5);
    expect(vivid / samples).toBeGreaterThan(0.8);
  });
});

describe("gotero y descubrimientos", () => {
  it("añade pigmento, cuesta 10 segundos por parte y descubre el color", () => {
    const game = empty();
    const bubble = game.add([0, 1, 0, 0, 0], 36, 80, 0.5);
    game.heat = game.heat.add(100);
    expect(game.closest!.likeness).toBeLessThan(MATCH);
    const before = game.rate;
    expect(game.dosePrice(0.5)).toBeCloseTo(5 * before);
    expect(game.pour(bubble, 2, 1)).toEqual(["Hoja"]);
    expect(bubble.paint).toEqual([0, 1, 1, 0, 0]);
    const raw = 0.15 * 2 * rarity(bubble.color.lab);
    expect(game.heat.toNumber()).toBeCloseTo(100 - 10 * before + raw * 120);
    expect(game.rate).toBeCloseTo(raw * 1.02);
    expect(game.order).toBe("Hoja"); // el cliente sigue esperando su bola
  });
  it("un color solo se premia una vez", () => {
    const game = empty();
    game.heat = game.heat.add(1000);
    game.pour(game.add([0, 1, 0, 0, 0], 36, 80, 0.5), 2, 1);
    expect(game.pour(game.add([0, 1, 0, 0, 0], 36, 80, 0.5), 2, 1)).toEqual([]);
  });
  it("entre dos colores parecidos descubre solo el más cercano", () => {
    for (const { name, paint } of BOOK) {
      const game = empty();
      const half = paint.map((part) => part / 2) as unknown as Paint;
      expect(game.join(game.add(half, 36, 80, 0.5), game.add(half, 36, 80, 0.5))).toEqual([name]);
    }
  });
  it("si no cabe, derrite otra y respeta la elegida", () => {
    const game = empty();
    game.heat = game.heat.add(1000);
    const chosen = game.add([1, 3, 2, 0, 0], 36, 80, 0.5);
    expect(game.pour(chosen, 1, 1)).toBeNull(); // ella sola ya llena la lámpara
    game.levels.cera = 1;
    game.add([1, 0, 0, 0, 0], 36, 30, 0.5);
    expect(game.pour(chosen, 1, 1)).not.toBeNull();
    expect(game.bubbles).toEqual([chosen]);
  });
  it.each([0, -1, NaN])("no echa una cantidad de %s", (size) => {
    const game = empty();
    game.heat = game.heat.add(1000);
    expect(game.pour(game.add([0, 1, 0, 0, 0], 36, 80, 0.5), 2, size)).toBeNull();
  });
  it("sin calor no hay pigmento", () => {
    const game = empty();
    expect(game.pour(game.add([0, 1, 0, 0, 0], 36, 80, 0.5), 2, 1)).toBeNull();
  });
});

describe("manos", () => {
  it("unir suma la cera y no da calor; tampoco si se parte y se une mil veces", () => {
    const game = empty();
    let bubble = game.add([1, 0, 0, 0, 0], 36, 80, 0.5);
    game.join(bubble, game.add([1, 0, 0, 0, 0], 36, 100, 0.5));
    expect(bubble.paint).toEqual([2, 0, 0, 0, 0]);
    for (let i = 0; i < 1000; i++) {
      expect(game.cut(bubble)).toBe(true);
      const [a, b] = game.bubbles;
      expect(game.join(a!, b!)).toEqual([]);
      bubble = a!;
    }
    expect(game.heat.toNumber()).toBe(0);
    expect(total(game)).toBeCloseTo(2);
  });
  it("no se une consigo misma ni con una que ya no está", () => {
    const game = empty();
    const [a, b] = [game.add([1, 0, 0, 0, 0], 36, 80, 0.5), game.add([0, 1, 0, 0, 0], 36, 100, 0.5)];
    expect(game.join(a, a)).toBeNull();
    game.toss(b);
    expect(game.join(a, b)).toBeNull();
    expect(game.bubbles).toEqual([a]);
  });
  it("las migajas no se parten", () => {
    const game = empty();
    expect(game.cut(game.add([0.5, 0, 0, 0, 0], 36, 80, 0.5))).toBe(false);
    expect(game.bubbles.length).toBe(1);
  });
  it("tirar una bola no paga", () => {
    const game = empty();
    game.toss(game.add([1, 0, 0, 0, 0], 36, 80, 0.5));
    expect([game.bubbles.length, game.heat.toNumber()]).toEqual([0, 0]);
  });
  it("la que llevas en la mano no se mueve, no choca y no se derrite", () => {
    const game = empty(seededRandom(2));
    const held = game.add([1, 1, 1, 0, 0], 36, 80, 1);
    game.held = held;
    Object.assign(game.add([0, 0, 1, 0, 0], 36, 81, 0.5), { vy: 60 });
    for (let i = 0; i < 3000; i++) game.step();
    expect(game.bubbles).toContain(held);
    expect([held.x, held.y, wax(held)]).toEqual([36, 80, 3]);
    game.release(500, -20);
    expect(game.held).toBeNull();
    expect(held.y).toBeCloseTo(radius(3));
    expect(Math.abs(held.x - GLASS.width / 2)).toBeLessThanOrEqual(halfWidth(held.y));
  });
});

describe("encargos", () => {
  const green: Paint = [0, 1, 1, 0, 0];
  it("hay uno por color, con 16 dibujos", () => {
    expect(Object.keys(ORDERS).sort()).toEqual(BOOK.map((r) => r.name).sort());
    expect(new Set(Object.values(ORDERS).map((o) => o.thing)).size).toBe(16);
  });
  it.each([
    [green, 0, 130], [[0, 1.45, 1, 0, 0], 1, 70], [[0, 2.1, 1, 0, 0], 2, 30],
  ] as [Paint, number, number][])("%j paga la categoría %i: %i segundos", (paint, tier, seconds) => {
    const game = empty();
    const bubble = game.add(paint, 36, 80, 0.5);
    const rate = game.rate;
    const done = game.deliver(bubble)!;
    expect(done.tier).toBe(tier);
    expect(done.pay.toNumber()).toBeCloseTo(rate * seconds);
    expect(game.heat.toNumber()).toBeCloseTo(rate * seconds);
    expect(game.bubbles).toEqual([]);
    expect(game.order).toBeNull();
  });
  it("si no se parece un 80 %, la devuelve", () => {
    const game = empty();
    const bubble = game.add([1, 0, 0, 0, 0], 36, 80, 0.5);
    expect(game.deliver(bubble)).toBeNull();
    expect([game.bubbles.length, game.order]).toEqual([1, "Hoja"]);
  });
  it("el siguiente cliente llega a los pocos segundos y nadie cobra dos veces", () => {
    const game = empty(seededRandom(1));
    game.deliver(game.add(green, 36, 80, 0.5));
    expect(game.deliver(game.add(green, 36, 80, 0.5))).toBeNull();
    for (let i = 0; i < NEXT_ORDER_SECONDS * 10 - 2; i++) game.step();
    expect(game.order).toBeNull();
    for (let i = 0; i < 4; i++) game.step();
    expect(ORDERS[game.order!]).toBeDefined();
    expect(game.order).not.toBe("Hoja");
  });
  it("6 de cada 7 piden un color que falta, siempre posible y sin repetir los 3 últimos", () => {
    const game = empty(seededRandom(9));
    for (const { name } of BOOK.slice(0, 20)) game.found.add(name);
    let fresh = 0;
    for (let i = 0; i < 7000; i++) {
      const before = [...game.recent, game.order];
      game.skipOrder();
      expect(before.slice(-3)).not.toContain(game.order);
      expect(game.missing(game.order!)).toEqual([]);
      fresh += Number(!game.found.has(game.order!));
    }
    expect(fresh / 7000).toBeCloseTo(6 / 7, 1);
  });
  it("con todo descubierto sigue habiendo encargos", () => {
    const game = empty(seededRandom(9));
    Object.assign(game.levels, { blanco: 1, negro: 1 });
    for (const { name } of BOOK) game.found.add(name);
    game.skipOrder();
    expect(game.found).toContain(game.order);
  });
  it("del abanico solo se piden colores que faltan y se pueden conseguir", () => {
    const game = empty();
    game.found.add("Coral");
    expect(["Coral", "Inventado", "Rubor", "Hoja"].map((name) => game.ask(name))).toEqual([false, false, false, false]);
    expect(game.ask("Miel")).toBe(true);
    expect([game.order, game.recent]).toEqual(["Miel", ["Hoja"]]);
  });
});

describe("partida", () => {
  it("empieza con dos burbujas de cada pigmento y calor para comprar antes de 30 segundos", () => {
    const game = new Game(seededRandom(1));
    expect(game.bubbles.map((b) => b.paint)).toEqual([...PURE.slice(0, 3), ...PURE.slice(0, 3)]);
    for (let i = 0; i < 300; i++) game.step();
    expect(game.buy("cera")).toBe(true);
    expect(game.capacity).toBe(7);
  });
  it("costos del diseño y tope", () => {
    expect([cost("cera", 0), cost("cera", 1), cost("aislante", 1), cost("goteo", 1)]).toEqual([20, 32, 65, 120]);
    expect(cost("cera", UPGRADES.cera.max)).toBeNull();
    const game = empty();
    game.levels.cera = UPGRADES.cera.max;
    game.heat = game.heat.add(1e30);
    expect(game.buy("cera")).toBe(false);
  });
  it("no compra sin calor", () => expect(empty().buy("goteo")).toBe(false));
  it("conserva la partida al guardar y cargar", () => {
    const game = new Game(seededRandom(5));
    for (let i = 0; i < 3000; i++) game.step();
    game.buy("cera");
    game.skipOrder();
    const saved = JSON.parse(JSON.stringify(game.toSave(5)));
    const loaded = new Game(seededRandom(1), saved);
    expect(loaded.toSave(5)).toEqual(saved);
    for (let i = 0; i < 500; i++) loaded.step();
  });
  it.each([
    null, {}, { heat: "NaN" }, { levels: { cera: -1 } }, { levels: { ...empty().levels, cera: 25 } }, { levels: { ...empty().levels, blanco: 2 } },
    { temperature: 2 }, { temperature: null }, { savedAt: "ayer" }, { found: ["Nada"] },
    { order: "Nada" }, { order: undefined }, { recent: null }, { recent: ["Nada"] }, { bubbles: [[1, 2]] }, { bubbles: [[0, 0, 0, 0, 0, 1, 1, 0, 0, 0]] },
    { bubbles: [[1, 0, 0, 0, 0, null, 1, 0, 0, 0]] },
  ])("rechaza datos inválidos %#", (bad) => {
    const good = empty().toSave();
    expect(() => new Game(seededRandom(1), bad && Object.keys(bad).length ? { ...good, ...bad } : bad)).toThrow();
  });
});

describe("temperatura", () => {
  const ride = (temperature: number, level = 10) => {
    const game = new Game(seededRandom(11));
    Object.assign(game.levels, { cera: level, aislante: level, goteo: level });
    game.temperature = temperature;
    let bubbles = 0;
    for (let i = 0; i < 24_000; i++) (game.step(), (bubbles += game.bubbles.length));
    return game.heat.toNumber();
  };
  it("en caliente se produce bastante más que en frío", () => expect(ride(1)).toBeGreaterThan(1.3 * ride(0)));
  it("con calor se parten antes", () => {
    const splits = (temperature: number) => {
      const game = empty();
      game.temperature = temperature;
      game.add([2, 0, 0, 0, 0], 45, 100, 0.5);
      game.step();
      return game.bubbles.length;
    };
    expect([splits(0), splits(1)]).toEqual([1, 2]);
  });
  it("tres posiciones de serie y diez con el termostato", () => {
    const game = empty();
    expect([game.stops.length, game.stop]).toEqual([3, 1]);
    game.setStop(2);
    game.setStop(7); // no existe todavía
    expect(game.temperature).toBe(0.75);
    game.heat = game.heat.add(40_000);
    expect(game.buy("termostato")).toBe(true);
    expect([game.stops.length, game.stops[game.stop]]).toEqual([10, game.temperature]);
    expect(Math.abs(game.temperature - 0.75)).toBeLessThan(0.06);
    game.setStop(9);
    expect(game.temperature).toBe(1);
    expect(game.buy("termostato")).toBe(false);
  });
});

describe("pigmentos y gotero del MVP", () => {
  const rich = () => {
    const game = empty();
    game.heat = game.heat.add(1e6);
    game.levels.cera = 10;
    return game;
  };
  it("blanco y negro necesitan su mejora; el blanco aclara y el negro oscurece", () => {
    const game = rich();
    const bubble = game.add([1, 0, 0, 0, 0], 45, 60, 0.5);
    expect(game.pour(bubble, 3, 1)).toBeNull();
    Object.assign(game.levels, { blanco: 1, negro: 1 });
    const light = bubble.color.lab[0];
    game.pour(bubble, 3, 1);
    expect(bubble.color.lab[0]).toBeGreaterThan(light);
    const dark = game.add([1, 0, 0, 0, 0], 20, 20, 0.5);
    game.pour(dark, 4, 1);
    expect(dark.color.lab[0]).toBeLessThan(light);
  });
  it("un color que pide un pigmento sin comprar no se puede conseguir", () => {
    const game = rich();
    expect(game.missing("Champiñón")).toEqual([3, 4]);
    game.levels.blanco = 1;
    expect(game.missing("Champiñón")).toEqual([4]);
    expect(game.ask("Rubor")).toBe(true);
  });
  it("la bola más parecida al encargo no se derrite", () => {
    const game = empty();
    game.order = "Teja";
    const dull = game.add([2, 1, 0.8, 0, 0], 36, 30, 0);
    game.add([0, 1, 1, 0, 0], 30, 110, 0);
    expect(game.closest!.bubble).toBe(dull);
    // Cera al límite: la próxima gota tiene que hacer sitio.
    game.add([0, 0, 1, 0, 0], 40, 110, 0);
    (game as unknown as { drip(): void }).drip();
    expect(game.bubbles).toContain(dull);
    expect(total(game)).toBeLessThanOrEqual(6);
  });
  it("si solo queda sitio derritiendo la del encargo, no deja teñir otra", () => {
    const game = empty();
    game.heat = game.heat.add(1000);
    game.order = "Teja";
    game.add([2, 1, 0.8, 0, 0], 36, 30, 0);
    const other = game.add([0, 0, 2, 0, 0], 36, 110, 0);
    expect(game.fits(other)).toBe(false);
    expect(game.pour(other, 2, 1)).toBeNull();
    expect(game.bubbles.length).toBe(2);
  });
  it("la brújula dice lo que falta", () => {
    const [red, pink, orange] = [mix([1, 0, 0, 0, 0]), mix([1, 0, 0, 3, 0]), mix([1, 1, 0, 0, 0])];
    expect(compass(red.lab, pink.lab)).toContain("más luz");
    expect(compass(pink.lab, red.lab)).toContain("menos luz");
    expect(compass(orange.lab, mix([0, 1, 1, 0, 0]).lab)).toContain("más verde");
    expect(compass(mix([0, 1, 1, 0, 0]).lab, mix([0, 0, 1, 0, 0]).lab)).toContain("más azul");
  });
  it("cada purpurina da un 10 % más y no tiene tope", () => {
    const game = empty();
    game.add([1, 0, 0, 0, 0], 45, 60, 0.5);
    const base = game.rate;
    game.levels.purpurina = 3;
    expect(game.rate).toBeCloseTo(base * 1.3);
    expect(cost("purpurina", 200)).toBeGreaterThan(0);
  });
});

describe("ausencia", () => {
  const seasoned = () => {
    const game = new Game(seededRandom(4));
    Object.assign(game.levels, { cera: 12, aislante: 12, goteo: 12 });
    for (let i = 0; i < 3000; i++) game.step();
    return game;
  };
  it("solo suma calor: lámpara, colores y encargo quedan igual", () => {
    const game = seasoned();
    const { heat: _, ...before } = game.toSave(1);
    const had = game.heat;
    const gained = game.away(8 * 3600);
    const { heat: __, ...after } = game.toSave(1);
    expect(after).toEqual(before);
    expect(game.heat.toNumber()).toBeCloseTo(had.add(gained).toNumber());
  });
  it("se acerca a lo que daría jugar ese rato", () => {
    const [guess, real] = [seasoned(), seasoned()];
    for (const each of [guess, real]) for (const { name } of BOOK) each.found.add(name);
    const gained = guess.away(3600).toNumber();
    const had = real.heat;
    for (let i = 0; i < 36_000; i++) real.step();
    expect(gained / real.heat.sub(had).toNumber()).toBeGreaterThan(0.75);
    expect(gained / real.heat.sub(had).toNumber()).toBeLessThan(1.25);
  });
});

describe("partidas anteriores", () => {
  const prototype = {
    heat: "1234.5", levels: { cera: 4, aislante: 2, goteo: 1 }, found: ["Coral", "Hoja"], target: "Miel",
    bubbles: [[1, 2, 0, 45, 60, 1, -1, 0.5]],
  };
  it("la del prototipo se convierte sin perder nada", () => {
    const game = new Game(seededRandom(1), fromPanel(fromPrototype(prototype)));
    expect(game.heat.toNumber()).toBe(1234.5);
    expect(UPGRADE_IDS.map((id) => game.levels[id])).toEqual([4, 2, 1, 0, 0, 0, 0, 0]);
    expect([...game.found]).toEqual(["Coral", "Hoja"]);
    expect(game.order).toBe("Miel");
    expect(game.bubbles[0]).toMatchObject({ paint: [1, 2, 0, 0, 0], x: 36, y: 66, vx: 1, vy: -1, heat: 0.5 });
    expect(amount(game.bubbles[0]!.paint)).toBe(3);
  });
  it("la del panel sin objetivo recibe un cliente y sus bolas caben en la botella nueva", () => {
    const panel = {
      heat: "5e7", levels: { ...empty().levels, cera: 10, negro: 1 }, found: ["Coral"], target: null, temperature: 0.75, savedAt: 9,
      bubbles: [[1, 0, 0, 0, 0, 4, 110, 0, 0, 0], [0, 1, 0, 0, 3, 86, 5, 0, 0, 1]],
    };
    const game = new Game(seededRandom(1), fromPanel(panel));
    game.step();
    expect(ORDERS[game.order!]).toBeDefined();
    expect([game.temperature, game.savedAt, game.levels.negro]).toEqual([0.75, 9, 1]);
    for (const b of game.bubbles) expect(Math.abs(b.x - GLASS.width / 2)).toBeLessThanOrEqual(halfWidth(b.y));
  });
  it("una dañada se rechaza", () => {
    expect(() => new Game(seededRandom(1), fromPanel(fromPrototype({ ...prototype, heat: "NaN" })))).toThrow();
    expect(() => fromPanel(fromPrototype({ heat: "NaN" }))).toThrow();
  });
});
