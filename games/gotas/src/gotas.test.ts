import Decimal from "break_infinity.js";
import { describe, expect, it, vi } from "vitest";
import { drawPaths } from "../scripts/jugador.ts";
import {
  BUG_SECONDS, chainBonus, CHANNEL_LENGTH, cost, DRY, dropWater, GLASS, holdLimit, KNOCK_SECONDS, MAX_DROPS, PATH_TOP, radius, UPGRADE_IDS,
} from "./balance.ts";
import { Channel, extend, isChannel, lengthOf, type Points } from "./channel.ts";
import { EVENT_IDS, newTimers, tickTimers } from "./events.ts";
import { MISS, MOUTHS, newPot, PLANT_BONUS, type PotKind } from "./pots.ts";
import { seededRandom } from "./random.ts";
import { bugAt, type Fall, fromPanel, fromPrototype, Game } from "./sim.ts";

// Algunas juegan horas enteras: con el equipo ocupado pasan de los 5 segundos.
vi.setConfig({ testTimeout: 30_000 });

/** Sin azar útil ni lluvia que estorbe. */
const still = () => {
  const game = new Game(() => 0.5);
  setPots(game, "olla", "lata", "taza", "bota");
  (game as unknown as { rain: number }).rain = -1e9;
  return game;
};
function setPots(game: Game, ...kinds: PotKind[]): void {
  game.pots = kinds.map((kind) => ({ kind, has: 0, cap: 1e6 }));
}
const units = (game: Game) => game.drops.map((d) => d.units).sort((a, b) => a - b);
const until = (game: Game, limit = 2000): Fall[] => {
  for (let i = 0; i < limit; i++) {
    const falls = game.step(false);
    if (falls.length) return falls;
  }
  return [];
};
const line = (...points: Points): Points => points;
/** Sobre la segunda boca y en el hueco que la separa de la tercera. */
const INSIDE = MOUTHS[1]!.middle;
const GAP = (MOUTHS[1]!.to + MOUTHS[2]!.from) / 2;
const ONE = dropWater({ condensacion: 0, gordas: 0 });
describe("números", () => {
  it("una gota crece como esfera hasta que resbala y después engorda despacio", () => {
    expect(radius(8)).toBeCloseTo(2 * radius(1));
    expect(radius(32) - radius(16)).toBeCloseTo(4.2);
  });
  it("una cadena más larga siempre vale más", () => {
    expect([0, 100].map(chainBonus)).toEqual([1, 4]);
    expect(chainBonus(1001)).toBeGreaterThan(chainBonus(1000));
  });
  it("los precios son los de antes, y el guante cuesta lo que Estela larga", () => {
    expect([cost("condensacion", 1), cost("viento", 1), cost("aljibe", 1)]).toEqual([12, 90, 125]);
    expect([cost("canal", 0), cost("canal", 3), cost("canal", 4)]).toEqual([3000, 139_968_000, null]);
    expect([cost("guante", 0), cost("guante", 1), cost("cristal", 5), cost("cristal", 6), cost("guante", 5), cost("gordas", 3)]).toEqual([
      25_000, 275_000, 327_680_000, null, null, null,
    ]);
  });
});

describe("lluvia", () => {
  const rained = (setup: (game: Game) => void) => {
    const game = new Game(seededRandom(1));
    setup(game);
    for (let i = 0; i < 40; i++) game.step(false);
    return units(game).reduce((a, b) => a + b, 0);
  };
  it("caen 5 gotas por segundo; las gafas traen más y la tetera más agua en cada una", () => {
    expect(rained(() => {})).toBe(20);
    expect(rained((game) => (game.levels.cristal = 1))).toBe(24);
    expect(rained((game) => (game.levels.condensacion = 9))).toBe(20);
    expect(dropWater({ condensacion: 9, gordas: 0 }) / ONE).toBeCloseTo(10);
    expect(dropWater({ condensacion: 0, gordas: 3 }) / ONE).toBeCloseTo(8);
  });
  it("el agua que llueve por segundo es la de antes", () => expect(5 * ONE).toBeCloseTo(0.5));
  it("arriba, donde se escribe, no nacen gotas", () => {
    const game = new Game(seededRandom(3));
    const spawn = game.spawn.bind(game);
    let highest = Infinity;
    game.spawn = (x, y, ...rest) => {
      highest = Math.min(highest, y);
      spawn(x, y, ...rest);
    };
    for (let i = 0; i < 3000; i++) game.step(false);
    expect(highest).toBeGreaterThanOrEqual(DRY);
  });
});

describe("fusión y caída", () => {
  it("dos gotas que se tocan suman; las lejanas no", () => {
    const game = still();
    game.spawn(100, 100);
    game.spawn(112, 100);
    game.spawn(400, 200);
    game.step(false);
    expect(units(game)).toEqual([1, 2]);
    expect(game.drops.find((d) => d.units === 2)).toMatchObject({ x: 106, chain: 2 });
  });
  it("con 300 gotas, la nueva suma su agua a la más cercana", () => {
    const game = still();
    for (let i = 0; i < MAX_DROPS; i++) game.spawn(i * 100, 0);
    game.spawn(210, 0);
    expect(game.drops.length).toBe(MAX_DROPS);
    expect(game.drops[2]!.units).toBe(2);
  });
  it("resbala con 16 gotas juntas", () => {
    const game = still();
    game.spawn(100, 100, 15);
    game.spawn(300, 100, 16);
    game.step(false);
    expect(game.drops.map((d) => d.falling)).toEqual([false, true]);
  });
  it("paga toda su agua, por la cadena y por el embudo", () => {
    const game = still();
    game.levels.aljibe = 5;
    game.spawn(INSIDE, 150);
    game.spawn(INSIDE, 220, 3);
    game.spawn(INSIDE, 10, 16);
    const [fall] = until(game);
    expect(fall).toMatchObject({ chain: 3, golden: false, hand: false, pot: 1 });
    expect(fall!.water).toBeCloseTo(20 * ONE * 1.5 * chainBonus(3));
    expect(game.water.toNumber()).toBeCloseTo(fall!.water);
    expect(game.total.toNumber()).toBeCloseTo(fall!.water);
    expect(game.bestChain).toBe(3);
  });
});

describe("el dedo", () => {
  it("se traga lo que encuentra por el camino, aunque se mueva de golpe", () => {
    const game = still();
    game.spawn(100, 200, 4);
    for (let x = 150; x <= 350; x += 50) game.spawn(x, 200);
    game.spawn(300, 100);
    game.grab(game.drops[0]!);
    expect(game.drag(400, 200)).toBe(true);
    expect(game.held).toMatchObject({ x: 400, y: 200, units: 9, chain: 6 });
    expect(game.drops.length).toBe(2);
  });
  it("sujeta: no resbala aunque pese, y engorda con las que le caen encima", () => {
    const game = still();
    game.spawn(100, 200, 30);
    game.grab(game.drops[0]!);
    game.spawn(100, 100, 16);
    for (let i = 0; i < 40; i++) game.step(false);
    expect(game.drops).toHaveLength(1);
    expect(game.held).toMatchObject({ x: 100, y: 200, units: 46 });
  });
  it("si se pasa del límite se escapa, sin perder agua", () => {
    const game = still();
    game.spawn(INSIDE, 200, 55);
    game.spawn(INSIDE + 60, 200, 10);
    game.grab(game.drops[0]!);
    expect(game.strain).toBeCloseTo(55 / 60);
    expect(game.drag(INSIDE + 60, 200)).toBe(false);
    expect(game.held).toBeNull();
    const fall = until(game)[0]!;
    expect(fall.hand).toBe(false);
    expect(fall.water).toBeCloseTo(65 * ONE * chainBonus(2) * (fall.pot < 0 ? MISS : 1));
    expect(holdLimit(1) / holdLimit(0)).toBeCloseTo(1.35);
  });
  it("también se escapa si la lluvia la engorda mientras está quieta", () => {
    const game = still();
    game.spawn(200, 200, 59);
    game.grab(game.drops[0]!);
    game.spawn(200, 190, 5);
    game.step(false);
    expect(game.held).toBeNull();
    expect(game.slipped).toBe(true);
    game.step(false);
    expect(game.slipped).toBe(false);
  });
  it("lo que sueltas en un cacharro vale la mitad más; fuera, no", () => {
    const worth = (x: number, guante: number) => {
      const game = still();
      game.levels.guante = guante;
      game.spawn(x, 250, 20);
      game.grab(game.drops[0]!);
      game.release();
      return until(game)[0]!.water / (20 * ONE * chainBonus(1));
    };
    expect([worth(INSIDE, 0), worth(INSIDE, 2), worth(GAP, 2)].map((n) => Math.round(n * 100) / 100)).toEqual([1.5, 1.7, 0.5]);
  });
});

describe("cacharros", () => {
  const drop = (game: Game, x: number, amount = 20) => {
    game.spawn(x, 330, amount);
    return until(game)[0]!;
  };
  it("entre dos vale la mitad, y la planta paga el doble", () => {
    const game = still();
    setPots(game, "olla", "maceta", "taza", "bota");
    const full = drop(game, MOUTHS[0]!.middle).water;
    expect(drop(game, INSIDE).water / full).toBeCloseTo(PLANT_BONUS);
    expect(drop(game, GAP)).toMatchObject({ pot: -1 });
    expect(drop(game, GAP).water / full).toBeCloseTo(MISS);
    expect(game.pots.map((p) => p.has)).toEqual([20, 20, 0, 0]);
  });
  it("el ventilador lleva al cacharro lo que caería fuera", () => {
    const game = still();
    game.levels.viento = 10;
    expect([1, 2]).toContain(drop(game, GAP).pot);
  });
  it("al llenarse da un premio, según la producción, y entra otro distinto", () => {
    const game = new Game(seededRandom(2));
    for (let i = 0; i < 6000; i++) game.step(false);
    const perSecond = game.bugPrize / 300;
    setPots(game, "olla", "maceta", "taza", "bota");
    game.pots[2]!.cap = 10;
    game.drops = [];
    game.spawn(MOUTHS[2]!.middle, 340, 16);
    const [fall] = until(game);
    expect(fall!.filled!.kind).toBe("taza");
    expect(fall!.filled!.prize / perSecond).toBeCloseTo(8, 0);
    expect(game.pots[2]!.has).toBe(0);
    expect(new Set(game.pots.map((p) => p.kind)).size).toBe(4);
    // El premio no engorda el siguiente.
    expect(game.bugPrize / 300).toBeLessThan(perSecond * 1.05);
  });
  it("nunca hay dos iguales", () => {
    const random = seededRandom(8);
    const { pots } = new Game(random);
    for (let i = 0; i < 500; i++) {
      pots[i % 4] = newPot(pots, 0, random);
      expect(new Set(pots.map((p) => p.kind)).size).toBe(4);
    }
  });
});

describe("caminos", () => {
  it("el trazo nunca sube", () => {
    const points: Points = [];
    for (const [x, y] of [[60, 150], [120, 180], [180, 60], [60, 0]] as const) extend(points, x, y);
    const heights = points.filter((_, i) => i % 2);
    expect(points.length).toBe(8);
    expect([...heights].sort((a, b) => a - b)).toEqual(heights);
    extend(points, 60, 0);
    expect(points.length).toBe(8);
  });
  it("se para al llegar al largo máximo y no se sale del cristal", () => {
    const points: Points = [];
    for (let i = 0; i < 20; i++) extend(points, i % 2 ? 1500 : -500, 30);
    expect(lengthOf(points)).toBeCloseTo(CHANNEL_LENGTH);
    expect(isChannel(points)).toBe(true);
    expect(isChannel(line(0, 0, GLASS.width + 9, 10))).toBe(false);
    expect(isChannel(line(0, 50, 20, 10))).toBe(false);
  });
  it("la gota sigue el camino y sale por su final", () => {
    const game = still();
    expect(game.addChannel(line(60, 30, 300, 180, 300, 230))).toBe(true);
    game.spawn(66, 15, 16);
    for (let i = 0; i < 20; i++) game.step(false);
    expect(game.drops[0]!.x).toBeGreaterThan(130);
    expect(until(game)[0]!.x).toBeCloseTo(300, 0);
  });
  it("un trazo muy corto no cuenta y, sin caminos libres, sale el más antiguo", () => {
    const game = still();
    expect(game.addChannel(line(10, 10, 15, 15))).toBe(false);
    expect(game.addChannel(line(10, 10))).toBe(false);
    game.addChannel(line(10, 0, 10, 100));
    game.addChannel(line(20, 0, 20, 100));
    expect(game.channels.map((c) => c.points[0])).toEqual([20]);
    game.levels.canal = 1;
    game.addChannel(line(30, 0, 30, 100));
    expect(game.channels.map((c) => c.points[0])).toEqual([20, 30]);
  });
  it("cinco caminos al azar nunca atascan una gota ni la hacen subir", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = seededRandom(seed * 7919);
      const game = new Game(random);
      game.levels.canal = 4;
      for (let i = 0; i < 5; i++) {
        const points: Points = [];
        // Trazos casi horizontales, donde es más fácil volver a entrar en el mismo camino.
        for (let j = 0; j < 8; j++) extend(points, random() * GLASS.width, 57 * i + random() * 85);
        game.addChannel(points);
      }
      for (let i = 0; i < 900; i++) game.step(false);
      const before = game.total;
      for (let i = 0; i < 600; i++) {
        const heights = new Map(game.drops.filter((d) => d.falling).map((d) => [d, d.y]));
        game.step(false);
        for (const [drop, y] of heights) expect(drop.y).toBeGreaterThanOrEqual(y - 1e-9);
      }
      expect(game.total.gt(before)).toBe(true);
    }
  });
  it("muestrea el trazo entero", () => {
    const channel = new Channel(line(0, 0, 30, 40, 30, 90));
    expect(channel.length).toBe(100);
    expect(channel.pointAt(50)).toEqual({ x: 30, y: 40 });
    expect(channel.pointAt(500)).toEqual({ x: 30, y: 90 });
    expect(channel.nearest(33, 60)!.at).toBeCloseTo(70);
    expect(channel.nearest(30, 95)).toBeNull();
  });
});

describe("golpe", () => {
  it("cae a la vez lo que ya pesa, comparte cadena y se recarga", () => {
    const game = still();
    game.spawn(INSIDE, 200, 4);
    game.spawn(MOUTHS[3]!.middle, 200, 8);
    game.spawn(30, 200, 3);
    // Sin azar, el chaparrón cae todo en el mismo punto y resbala por su propio peso.
    expect(game.knock()).toBe(2);
    const falls: Fall[] = [];
    for (let i = 0; i < 60; i++) falls.push(...game.step(false));
    expect(falls.length).toBe(3);
    const knocked = falls.filter((f) => f.pot >= 0);
    expect(knocked.length).toBe(2);
    expect(knocked.reduce((sum, f) => sum + f.water, 0)).toBeCloseTo(knocked.at(-1)!.total);
    expect(units(game)).toEqual([3]);
    expect(game.knock()).toBe(0);
    for (let i = 0; i < KNOCK_SECONDS * 10; i++) game.step(false);
    expect(game.knockLeft).toBe(0);
  });
  it("no te quita la gota que llevas", () => {
    const game = still();
    game.spawn(100, 200, 20);
    game.grab(game.drops[0]!);
    game.knock();
    expect(game.held!.falling).toBe(false);
  });
});

describe("eventos", () => {
  it("llegan con la media del diseño y nunca seguidos", () => {
    const random = seededRandom(5);
    const timers = newTimers(random);
    expect(timers.dorada).toBeGreaterThanOrEqual(180);
    expect(timers.dorada).toBeLessThanOrEqual(300);
    const count = { dorada: 0, mariquita: 0, arcoiris: 0, granizo: 0 };
    const hours = 2000;
    for (let i = 0; i < hours * 360; i++) for (const id of tickTimers(timers, 10, random)) count[id]++;
    const minutes = EVENT_IDS.map((id) => (hours * 60) / count[id]);
    [10, 15, 20, 45].forEach((mean, i) => expect(minutes[i]! / mean).toBeCloseTo(1, 1));
  });
  it("la gota dorada contagia a la que la lleva y paga ×10", () => {
    const game = still();
    game.spawn(INSIDE, 200, 1, true);
    game.spawn(INSIDE, 20, 16);
    const [fall] = until(game);
    expect(fall!.golden).toBe(true);
    expect(fall!.water).toBeCloseTo(17 * ONE * 10 * chainBonus(2));
  });
  it("el arcoíris dobla el agua durante un minuto", () => {
    const game = still();
    game.trigger("arcoiris");
    game.spawn(INSIDE, 200, 16);
    expect(until(game)[0]!.water).toBeCloseTo(32 * ONE * chainBonus(1));
    for (let i = 0; i < 600; i++) game.step(false);
    game.spawn(INSIDE, 200, 16);
    expect(until(game)[0]!.water).toBeCloseTo(16 * ONE * chainBonus(1));
  });
  it("el granizo trae un minuto de lluvia en 40 gotas", () => {
    const game = still();
    game.levels.cristal = 1;
    game.trigger("granizo");
    expect(game.stones.length).toBe(10);
    let melted = 0;
    game.spawn = (_x, _y, amount = 1) => void (melted += amount);
    for (let i = 0; i < 90; i++) game.step(false);
    expect(game.stones.length).toBe(0);
    expect(melted).toBeCloseTo(60 * 5 * 1.2);
  });
  it("la mariquita cruza en 15 segundos y da el agua de los últimos 5 minutos, una vez", () => {
    const game = new Game(seededRandom(4));
    for (let i = 0; i < 6000; i++) game.step(false);
    expect(game.catchBug()).toBe(0);
    game.trigger("mariquita");
    expect(bugAt(game.bug!).x < 0 || bugAt(game.bug!).x > GLASS.width).toBe(true);
    const { water, bugPrize } = game;
    const prize = game.catchBug();
    expect(prize).toBeGreaterThan(0);
    expect(game.water.sub(water).toNumber()).toBeCloseTo(prize);
    expect(game.bugPrize).toBeCloseTo(bugPrize);
    expect(game.catchBug()).toBe(0);
    game.trigger("mariquita");
    for (let i = 0; i < BUG_SECONDS * 10 + 1; i++) game.step(false);
    expect(game.bug).toBeNull();
  });
});

describe("ausencia", () => {
  const advanced = () => {
    const game = new Game(seededRandom(21));
    Object.assign(game.levels, { condensacion: 40, canal: 1 });
    drawPaths(game);
    for (let i = 0; i < 1200; i++) game.step(false);
    return game;
  };
  it("paga una hora más o menos como si la hubieras mirado, sin premios", () => {
    const played = advanced();
    let prizes = 0;
    let plant = 0;
    const before = played.total;
    for (let i = 0; i < 36_000; i++) {
      for (const fall of played.step(false)) {
        prizes += fall.filled?.prize ?? 0;
        if (fall.pot >= 0 && !fall.filled && played.pots[fall.pot]!.kind === "maceta") plant += fall.water / 2;
      }
    }
    const away = advanced().away(3600).toNumber();
    const ratio = away / (played.total.sub(before).toNumber() - prizes - plant);
    expect(ratio).toBeGreaterThan(0.85);
    expect(ratio).toBeLessThan(1.15);
  });
  it("los cacharros se llenan pero nadie los cambia hasta que vuelves", () => {
    const game = advanced();
    const kinds = game.pots.map((p) => p.kind);
    game.away(3600);
    expect(game.pots.map((p) => p.kind)).toEqual(kinds);
    expect(game.pots.some((p) => p.has === p.cap)).toBe(true);
    let filled = 0;
    for (let i = 0; i < 1200; i++) filled += game.step(false).filter((f) => f.filled).length;
    expect(filled).toBeGreaterThan(0);
  });
  it("una ausencia corta se juega entera, sin eventos", () => {
    const game = advanced();
    const timers = { ...game.timers };
    game.knockLeft = 50;
    const { water } = game;
    const earned = game.away(30);
    expect(game.water.sub(water).toNumber()).toBeCloseTo(earned.toNumber());
    expect(game.knockLeft).toBeCloseTo(20);
    expect(game.timers).toEqual(timers);
    expect(game.away(0).toNumber()).toBe(0);
  });
});

describe("partida", () => {
  it("con las gafas todo sigue en su sitio", () => {
    const game = still();
    game.water = new Decimal(1e12);
    game.addChannel(line(260, 0, 260, 300));
    game.spawn(260, 170);
    expect(game.buy("cristal")).toBe(true);
    expect(game.drops[0]!.x / game.scale).toBeCloseTo(260);
    expect(game.drops[0]!.y / game.scale).toBeCloseTo(170);
    expect(game.channels[0]!.points).toEqual([260, 0, 260, 300]);
    while (game.buy("cristal"));
    expect([game.levels.cristal, game.nextCost("cristal")]).toEqual([6, null]);
  });
  it("empieza cargada: la primera caída llega a los 10 segundos y pronto da para comprar", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const game = Game.fresh(seed);
      expect(game.water.toNumber()).toBe(0);
      expect(game.drops.length).toBeGreaterThan(20);
      let steps = 1;
      while (!game.step().length) steps++;
      expect(steps / 10).toBeCloseTo(10, 0);
      while (!game.buy("condensacion")) (game.step(), steps++);
      expect(steps / 10).toBeLessThan(60);
    }
  });
  it("no compra sin agua", () => expect(still().buy("viento")).toBe(false));
});

describe("guardado", () => {
  const played = () => {
    const game = Game.fresh(5);
    while (!game.buy("condensacion")) game.step();
    drawPaths(game);
    game.knock();
    game.lesson = 2;
    for (let i = 0; i < 300; i++) game.step();
    return game;
  };
  it("conserva la partida al guardar y cargar", () => {
    const saved = JSON.parse(JSON.stringify(played().toSave(1000)));
    const loaded = new Game(seededRandom(1), saved);
    expect([loaded.savedAt, loaded.lesson]).toEqual([1000, 2]);
    expect(loaded.toSave(1000)).toEqual(saved);
    for (let i = 0; i < 500; i++) loaded.step();
  });
  const panel = {
    water: "500", total: "900", bestChain: 21, tapLeft: 12, savedAt: 1000,
    levels: { condensacion: 9, viento: 3, aljibe: 4, canal: 1, cristal: 1, estela: 2, gordas: 1 },
    drops: [[80, 60, 4, 0, 0, 0], [40, 30, 32, 1, 7, 1]],
    channels: [[80, 0, 80, 120], [0, 0, 160, 20, 0, 40, 80, 50]],
    timers: { dorada: 100, mariquita: 500, arcoiris: 600, granizo: 700 },
  };
  it("abre una partida del panel sin perder agua, mejoras ni caminos", () => {
    const game = new Game(seededRandom(1), fromPanel(panel));
    expect([game.water.toNumber(), game.total.toNumber(), game.bestChain, game.knockLeft, game.savedAt]).toEqual([500, 900, 21, 12, 1000]);
    expect(game.levels).toEqual({ condensacion: 9, viento: 3, aljibe: 4, canal: 1, cristal: 1, guante: 2, gordas: 1 });
    expect(game.channels.map((c) => c.points.slice(0, 2))).toEqual([[260, PATH_TOP], [0, PATH_TOP]]);
    expect(game.channels[1]!.length).toBeLessThanOrEqual(CHANNEL_LENGTH + 1);
    const [quiet, falling] = game.drops as [Game["drops"][0], Game["drops"][0]];
    expect([quiet.x, quiet.y, quiet.falling, quiet.golden]).toEqual([260, 172, false, false]);
    // Cada gota lleva la misma agua que antes.
    expect(quiet.units * dropWater(game.levels)).toBeCloseTo(4);
    expect(falling.units * dropWater(game.levels)).toBeCloseTo(32);
    expect([falling.falling, falling.golden, falling.chain]).toEqual([true, true, 7]);
    expect(game.pots.length).toBe(4);
    expect(game.timers.dorada).toBe(100);
  });
  it("abre una partida del prototipo y devuelve el Viento que sobra", () => {
    const old = { water: "500", levels: { condensacion: 9, viento: 12, aljibe: 4 }, bestChain: 21, drops: [[10, 20, 3, 0, 0], [50, 60, 16, 1, 4]] };
    const game = new Game(seededRandom(1), fromPanel(fromPrototype(old)));
    expect(game.water.toNumber()).toBe(500 + Math.ceil(50 * 1.4 ** 10) + Math.ceil(50 * 1.4 ** 11));
    expect(game.levels).toEqual({ condensacion: 9, viento: 10, aljibe: 4, canal: 0, cristal: 0, guante: 0, gordas: 0 });
    expect(game.drops.map((d) => [d.falling, d.chain])).toEqual([[false, 1], [true, 4]]);
    expect([game.bestChain, game.savedAt, game.channels.length]).toEqual([21, null, 0]);
  });
  const level = (id: string, value: unknown) => ({ levels: { ...still().levels, [id]: value } });
  it.each([
    null, {}, { water: "NaN" }, { total: undefined }, level("condensacion", -1), level("viento", 11), level("canal", undefined),
    { drops: [[1, 2]] }, { drops: [[1, 2, 0, 0, 0, 0]] }, { drops: [[null, 2, 1, 0, 0, 0]] }, { bestChain: "x" },
    { channels: null }, { channels: [[1, 2]] }, { channels: [[1, 2, "x", 4]] }, { channels: [[0, 0, 0, 100], [9, 0, 9, 100]] },
    { knockLeft: null }, { lesson: "a" },
  ])("rechaza datos inválidos %#", (bad) => {
    const good = still().toSave();
    expect(() => new Game(seededRandom(1), bad && Object.keys(bad).length ? { ...good, ...bad } : bad)).toThrow();
  });
  it.each([[null], [[["olla", 1, 2]]], [[["olla", 9, 2], ["lata", 0, 9], ["taza", 0, 9], ["bota", 0, 9]]], [[["x", 0, 9], ["lata", 0, 9], ["taza", 0, 9], ["bota", 0, 9]]]])(
    "sin cacharros válidos pone unos nuevos %#", (pots) => {
      const game = new Game(seededRandom(1), { ...still().toSave(), pots });
      expect(game.pots.map((p) => p.has)).toEqual([0, 0, 0, 0]);
    });
  it("sin cuentas de eventos válidas empieza unas nuevas", () => {
    const game = new Game(seededRandom(1), { ...still().toSave(), timers: { dorada: 1 } });
    expect(EVENT_IDS.every((id) => game.timers[id] > 0)).toBe(true);
  });
  it("todas las mejoras tienen nivel en una partida nueva", () => {
    expect(Object.keys(still().levels)).toEqual(UPGRADE_IDS);
  });
});
