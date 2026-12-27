import { describe, expect, it } from "vitest";
import { ACTS, CUPS, ERAS, LAST_ERA, SPOON, TECHS, type CupId, type Path } from "./balance.ts";
import { chronicle, eraStory, fill, STORIES, TEMPLATES } from "./chronicles.ts";
import { INSIDE, Mold, N, SIZE } from "./mold.ts";
import { seededRandom } from "./random.ts";
import { Game } from "./sim.ts";

const center = N / 2;
const newGame = (seed = 1) => new Game(seededRandom(seed));
/** Deja la partida a punto de cambiar de era. */
function fund(game: Game): void {
  game.mold.seed(center, center, 40, game.era);
  game.mold.count();
  game.stock[game.goal.resource] = game.goal.cost * 1.01;
}
function reachEnd(game: Game, paths: Path[] = ["pacifico", "pacifico", "pacifico", "cientifico"]): void {
  for (const path of paths) {
    fund(game);
    expect(game.advance(path)).toBe(true);
  }
  fund(game);
}

describe("la mancha", () => {
  it("solo crece junto a lo que ya hay, y dentro de la taza", () => {
    const mold = new Mold();
    expect(mold.pulse(0.9, 1, () => 0)).toBe(0);
    mold.seed(center, center, 0.8, 1);
    for (let i = 0; i < 200; i++) mold.pulse(0.9, 1, () => 0);
    expect(mold.cells[1]).toBe(SIZE);
    const inside = new Set(INSIDE);
    expect(mold.level.every((level, i) => level === 0 || inside.has(i))).toBe(true);
  });
  it("respeta los mares, salvo con galleta encima o recién mojados", () => {
    const grow = (help: (mold: Mold) => void) => {
      const mold = new Mold();
      mold.flood(12);
      const sea = INSIDE.filter((i) => mold.isSea(i % N, Math.floor(i / N)));
      expect(sea.length / SIZE).toBeCloseTo(0.27, 2);
      const land = INSIDE.find((i) => !mold.isSea(i % N, Math.floor(i / N)))!;
      mold.seed(land % N, Math.floor(land / N), 0.5, 1);
      for (let i = 0; i < 150; i++) {
        help(mold);
        mold.pulse(0.9, 1, () => 0);
      }
      return sea.filter((i) => mold.level[i]).length;
    };
    expect(grow(() => {})).toBe(0);
    expect(grow((mold) => mold.cookie(center, center, 45))).toBeGreaterThan(300);
    expect(grow((mold) => mold.soak(center, center, 45, 9))).toBeGreaterThan(300);
  });
  it("deja sitio para llegar a la última meta en cualquier taza", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const game = newGame(seed);
      for (let i = 0; i < 4000; i++) game.mold.pulse(0.5, 1, game.random);
      expect(game.mold.share(1), `semilla ${seed}`).toBeGreaterThan(ERAS.at(-1)!.goal.share);
    }
  });
  it("nunca pasa del nivel de la era ni se salta uno", () => {
    const mold = new Mold();
    mold.seed(center, center, 6, 1);
    mold.seed(center, center, 1, 3);
    const random = seededRandom(3);
    for (let i = 0; i < 300; i++) mold.pulse(0.2, 3, random);
    expect(Math.max(...mold.level)).toBe(3);
    expect(mold.cells[1]).toBeGreaterThanOrEqual(mold.cells[2]!);
    expect(mold.cells[2]).toBeGreaterThanOrEqual(mold.cells[3]!);
  });
  it("mojada crece más deprisa", () => {
    const grow = (wet: number) => {
      const mold = new Mold();
      const random = seededRandom(9);
      mold.seed(center, center, 6, 1);
      let grown = 0;
      for (let i = 0; i < 12; i++) {
        mold.soak(center, center, 12, wet);
        grown += mold.pulse(0.03, 1, random);
      }
      return grown;
    };
    expect(grow(3)).toBeGreaterThan(grow(0) * 1.5);
  });
  it("la galleta vale el triple y acaba deshecha", () => {
    const mold = new Mold();
    mold.seed(center, center, 5, 1);
    mold.count();
    const before = mold.worth[1]!;
    mold.cookie(center, center, 13);
    mold.count();
    expect(mold.worth[1]).toBe(before * 3);
    const random = seededRandom(5);
    let pulses = 0;
    while (mold.landCells && pulses < 1000) {
      mold.pulse(0, 1, random);
      pulses++;
    }
    // Entre 5 minutos y una hora: da tiempo a aprovecharla.
    expect(pulses).toBeGreaterThan(10);
    expect(pulses).toBeLessThan(120);
  });
  it("la cuchara mezcla sin quitar", () => {
    const mold = new Mold();
    mold.seed(30, 40, 9, 2);
    mold.count();
    const before = mold.cells[2]!;
    const was = mold.level.slice();
    mold.stir(1.5);
    expect(Math.abs(mold.cells[2]! - before)).toBeLessThan(before * 0.12);
    expect(mold.level).not.toEqual(was);
  });
  it("se guarda y se lee igual, y rechaza lo que no encaja", () => {
    const mold = new Mold();
    mold.flood(8);
    mold.seed(30, 40, 9, 2);
    mold.cookie(50, 50, 8);
    mold.count();
    const { nivel, galleta, mar } = mold.toSave();
    const copy = new Mold();
    copy.load(nivel, galleta, mar);
    expect(copy.level).toEqual(mold.level);
    expect(copy.land).toEqual(mold.land);
    expect(copy.toSave()).toEqual(mold.toSave());
    expect(() => copy.load(nivel.slice(1), "", mar)).toThrow();
    expect(() => copy.load(nivel.replace(/^./, "9"), "", mar)).toThrow();
  });
});

describe("las eras", () => {
  it("cada una se paga con lo suyo y pide camino", () => {
    const game = newGame();
    expect(game.goal.ready).toBe(false);
    expect(game.advance("pacifico")).toBe(false);
    fund(game);
    expect(game.advance("guerrero")).toBe(true);
    expect([game.era, game.path, game.goal.resource]).toEqual([2, "guerrero", "cultura"]);
    // Las capitales de la era nueva ya están puestas.
    expect(game.mold.cells[2]).toBeGreaterThan(0);
    expect(game.rates().cultura).toBeGreaterThan(0);
  });
  it("tener dinero sin mancha, o al revés, no basta", () => {
    const game = newGame();
    game.stock.esporas = 1e12;
    expect(game.goal.ready).toBe(false);
    game.stock.esporas = 0;
    game.mold.seed(center, center, 40, 1);
    game.mold.count();
    expect(game.goal.ready).toBe(false);
  });
  it("solo enseña las técnicas del camino elegido, y la primera abre las demás", () => {
    const game = newGame();
    fund(game);
    game.advance("cientifico");
    expect(game.branch.map((t) => t.id)).toEqual(["fuego", "pintura", "rueda", "siete"]);
    game.stock.cultura = 1e9;
    const [root, second] = game.branch;
    expect(game.learn(second!)).toBe(false);
    expect(game.learn(root!)).toBe(true);
    expect(game.learn(second!)).toBe(true);
    expect(game.learn(second!)).toBe(false);
    expect(game.learn(TECHS.find((t) => t.id === "palillos")!)).toBe(false);
  });
  it("cada era tiene tres técnicas comunes y, desde la segunda, una por camino", () => {
    ERAS.forEach((_, i) => {
      const own = TECHS.filter((t) => t.era === i + 1);
      expect(own.filter((t) => !t.path)).toHaveLength(3);
      expect(new Set(own.filter((t) => t.path).map((t) => t.path)).size).toBe(i ? 3 : 0);
      expect(own.filter((t) => t.root)).toHaveLength(1);
    });
    expect(new Set(TECHS.map((t) => t.id)).size).toBe(TECHS.length);
  });
});

describe("tus torpezas", () => {
  it("gastan carga, pagan y la recuperan con el tiempo", () => {
    const game = newGame();
    expect(game.drop(center, center)?.esporas).toBeGreaterThan(0);
    game.drop(center, center);
    expect(game.drop(center, center)).toBeNull();
    for (let i = 0; i < ACTS.gota.recharge + 1; i++) game.step(1);
    expect(game.drop(center, center)).not.toBeNull();
  });
  it("una gota nunca mata la única colonia", () => {
    const game = newGame();
    const before = game.mold.cells[1]!;
    const at = game.mold.pick(1, () => 0.5)!;
    game.drop(at.x, at.y);
    expect(game.mold.cells[1]).toBe(before);
  });
  it("soplar funda pueblos lejos, y sin nada debajo no gasta", () => {
    const game = newGame();
    expect(game.blow(4, center)).toBeNull();
    expect(game.charges.soplo).toBe(1);
    const before = game.mold.cells[1]!;
    const at = game.mold.pick(1, () => 0.5)!;
    expect(game.blow(at.x, at.y)!.towns.length).toBeGreaterThan(0);
    expect(game.mold.cells[1]).toBeGreaterThan(before);
  });
  it("la primera galleta es un descubrimiento", () => {
    const game = newGame();
    expect(game.dunk(center, center)).toBeNull();
    game.charges.galleta = 1;
    expect(game.dunk(center, center)).not.toBeNull();
    expect(game.news.at(-1)!.text).toMatch(/^¡Tierra!/);
    expect(game.mold.landCells).toBeGreaterThan(100);
  });
  it("espantar la cuchara paga; dejarla remover no quita nada", () => {
    const visit = (shoo: boolean) => {
      const game = newGame(4);
      game.mold.seed(center, center, 20, 1);
      game.mold.count();
      while (!game.spoon) game.step(1);
      const [cells, stock] = [game.mold.cells[1]!, game.stock.esporas];
      if (shoo) expect(game.shoo()!.esporas).toBeGreaterThan(0);
      for (let i = 0; i <= SPOON.warns + SPOON.stirs; i++) game.step(1);
      expect(game.spoon).toBeNull();
      expect(game.mold.cells[1]).toBeGreaterThan(cells * 0.88);
      return game.stock.esporas - stock;
    };
    expect(visit(true)).toBeGreaterThan(visit(false) * 3);
  });
});

describe("lavar la taza", () => {
  it("deja una leyenda, conserva los posos y estrena las reglas de la siguiente", () => {
    const game = newGame();
    expect(game.wash("te")).toBeNull();
    reachEnd(game);
    const legend = game.wash("te")!;
    expect(legend.name).toMatch(/^La Mancomunidad de/);
    expect([game.cup, game.era, game.paths.length, game.techs.size, game.stock.esporas]).toEqual(["te", 1, 0, 0, 0]);
    expect(game.posos).toBe(legend.posos);
    expect(game.posos).toBeGreaterThan(0);
    // Las tres hojas del té ya flotan.
    expect(game.mold.landCells).toBeGreaterThan(200);
    const plain = newGame();
    expect(game.stat("crecer")).toBeGreaterThan(plain.stat("crecer"));
  });
  it("cada taza cambia algo de verdad", () => {
    const start = (cup: CupId) => {
      const game = newGame(7);
      reachEnd(game);
      game.wash(cup);
      return game;
    };
    expect(start("chocolate").price("azucar")).toBeLessThan(start("cafe").price("azucar"));
    expect(start("mate").recharge("gota")).toBe(start("cafe").recharge("gota") / 2);
    const mate = start("mate");
    const events = Array.from({ length: CUPS.mate.sip! + 1 }, () => mate.step(1)).flat();
    expect(events.some((e) => e.type === "sip")).toBe(true);
    const chocolate = start("chocolate");
    const at = chocolate.mold.pick(1, () => 0.5)!;
    expect(chocolate.blow(at.x, at.y)!.towns).toEqual([]);
  });
});

describe("las crónicas", () => {
  const cast = { towns: ["el valle del Asa", "Villa Poso"], leaders: ["la doctora Levadura"] };
  it("contraen, ponen mayúscula y no dejan huecos", () => {
    const text = fill("{a} manda flores a {a}. {l} llora. Es culpa de {a}.", { ...cast, towns: ["el valle del Asa", "el valle del Asa"] }, () => 0);
    expect(text).toBe("El valle del Asa manda flores al valle del Asa. La doctora Levadura llora. Es culpa del valle del Asa.");
  });
  it("caben en el titular, en todas las eras", () => {
    const long = { towns: ["la marca del pintalabios", "la marca del pintalabios"], leaders: ["la poeta Lúa Micelio"] };
    const all = [...TEMPLATES.map((t) => t.text), ...Object.values(STORIES).flat(), ...ERAS.map((_, i) => eraStory(i + 1))];
    for (const text of all) {
      const full = fill(text, long, () => 0.5);
      expect(full).not.toMatch(/[{}]/);
      expect(full.length, full).toBeLessThanOrEqual(120);
    }
  });
  it("hay bastantes para no repetirse en cada era y camino", () => {
    const random = seededRandom(2);
    for (let era = 1; era <= LAST_ERA; era++) {
      const seen = new Set<number>();
      for (let i = 0; i < 400; i++) seen.add(chronicle({ era, path: era > 1 ? "pacifico" : null, cup: "cafe" }, cast, [], random).index);
      expect(seen.size, `era ${era}`).toBeGreaterThanOrEqual(9);
    }
  });
});

describe("la partida", () => {
  it("se guarda y se abre igual", () => {
    const game = newGame();
    for (let i = 0; i < 400; i++) game.step(1);
    fund(game);
    game.advance("guerrero");
    game.stock.cultura = 1e6;
    game.learn(game.branch[0]!);
    const saved = JSON.parse(JSON.stringify(game.toSave(5)));
    const copy = new Game(seededRandom(2), saved);
    expect(JSON.parse(JSON.stringify(copy.toSave(5)))).toEqual(saved);
    expect(copy.rates()).toEqual(game.rates());
  });
  it("rechaza lo que no se entiende", () => {
    const saved = () => JSON.parse(JSON.stringify(newGame().toSave(5)));
    for (const broken of [{ ...saved(), taza: "sopa" }, { ...saved(), era: 3 }, { ...saved(), reservas: { esporas: -1, cultura: 0, ciencia: 0 } }, { ...saved(), mancha: { nivel: "12", galleta: "", mar: "" } }, {}]) {
      expect(() => new Game(seededRandom(1), broken)).toThrow();
    }
  });
  it("una ausencia de 8 horas produce, no cambia de era y se calcula en un momento", () => {
    const game = newGame();
    const start = performance.now();
    const { gains, grown, stories } = game.away(8 * 3600);
    expect(performance.now() - start).toBeLessThan(3000);
    expect(gains.esporas).toBeGreaterThan(1000);
    expect(grown).toBeGreaterThan(500);
    expect(stories).toBeGreaterThan(60);
    expect(game.era).toBe(1);
    expect(game.spoon).toBeNull();
  });
});
