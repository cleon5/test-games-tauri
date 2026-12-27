import { describe, expect, it } from "vitest";
import { BLOOM, BRANCH_S, contestPoints, MAX_TREES, MOON_BONUS, NEST, PATIENCE, PLANT_PRICES, POTS, SEASON_S } from "./balance.ts";
import { seededRandom } from "./random.ts";
import { branchesOf, judge, skeleton } from "./shape.ts";
import { Garden } from "./sim.ts";

const NOON = new Date(2026, 11, 23, 12).getTime();
const MIDNIGHT = new Date(2026, 11, 24, 0).getTime();
const garden = (seed = 1) => new Garden(seededRandom(seed));
const first = (g: Garden) => g.trees[0]!;

describe("forma", () => {
  it("la misma semilla da el mismo árbol, y otra da otro", () => {
    const draw = (seed: number) => JSON.stringify(skeleton({ seed, born: 20, cuts: [[4, 9]] }, 0.5, 90));
    expect(draw(7)).toBe(draw(7));
    expect(draw(7)).not.toBe(draw(8));
  });
  it("crecer no mueve las ramas que ya estaban", () => {
    const [before, after] = [branchesOf({ seed: 3, born: 12, cuts: [] }), branchesOf({ seed: 3, born: 30, cuts: [] })];
    expect(after.slice(0, 12)).toEqual(before);
  });
  it("un corte se lleva la rama y todo lo que sale de ella", () => {
    const all = branchesOf({ seed: 3, born: 30, cuts: [] });
    const host = all.find((b) => all.some((c) => c.parent === b.id))!;
    const left = branchesOf({ seed: 3, born: 30, cuts: [[host.id, 30]] });
    expect(left.length).toBeLessThan(all.length - 1);
    expect(left.every((b) => b.id !== host.id && b.parent !== host.id)).toBe(true);
    // Un corte viejo cambia lo que brota después, pero no lo que ya había.
    const old = branchesOf({ seed: 3, born: 30, cuts: [[host.id, 15]] });
    expect(old).toHaveLength(30 - (branchesOf({ seed: 3, born: 15, cuts: [] }).length - branchesOf({ seed: 3, born: 15, cuts: [[host.id, 15]] }).length));
  });
  it("nada da números rotos ni se sale de la nota", () => {
    for (let seed = 0; seed < 60; seed++) {
      for (const born of [1, 6, 20, 42]) {
        const s = skeleton({ seed, born, cuts: [] }, 1, born * 10);
        expect(s.limbs).toHaveLength(born);
        expect(s.limbs.flatMap((l) => l.points.flat()).every(Number.isFinite)).toBe(true);
        const { form } = judge(s);
        expect(form >= 0 && form <= 10).toBe(true);
      }
    }
  });
});

describe("paciencia", () => {
  it("sube sola hasta el tope y tocar la parte por la mitad", () => {
    const g = garden();
    g.advance(60, NOON);
    expect(g.patience).toBeCloseTo(1 + PATIENCE.perMinute);
    g.advance(3 * 3600, NOON);
    expect(g.patience).toBe(PATIENCE.max);
    const bowl = g.bowl;
    expect(g.touch()).toBe(bowl);
    expect([g.savia, g.bowl, g.patience]).toEqual([bowl, 0, PATIENCE.max / 2]);
    // Volver a llamar con el jardín abierto no vuelve a cobrar ni a castigar.
    expect(g.touch()).toBe(0);
    expect(g.patience).toBe(PATIENCE.max / 2);
  });
  it("con el jardín abierto no sube, y al soltarlo sí", () => {
    const g = garden();
    g.touch();
    g.advance(600, NOON);
    expect([g.patience, g.bowl]).toEqual([1, 0]);
    expect(g.savia).toBeGreaterThan(0);
    g.leave();
    g.advance(600, NOON);
    expect(g.patience).toBeGreaterThan(2);
  });
  it("ignorarlo da más savia y más árbol que mirarlo cada minuto", () => {
    const [calm, fussy] = [garden(), garden()];
    first(calm).pot = first(fussy).pot = 2;
    calm.advance(1800, NOON);
    for (let i = 0; i < 30; i++) {
      fussy.advance(60, NOON);
      fussy.touch();
      fussy.leave();
    }
    expect(calm.bowl).toBeGreaterThan(fussy.savia * 2.5);
    expect(first(calm).born).toBeGreaterThan(first(fussy).born);
  });
});

describe("crecer", () => {
  it("una hoja cada 30 segundos y una rama cada 5 minutos, a paciencia ×1", () => {
    const g = garden();
    first(g).species = "arce";
    g.open = true;
    g.advance(300, NOON);
    expect([first(g).leaves, first(g).born]).toEqual([13, 2]);
  });
  it("se detiene al llenar la maceta y sigue con una más grande", () => {
    const g = garden();
    g.advance(4 * 3600, NOON);
    expect(g.branches(first(g))).toHaveLength(POTS[0]!.room);
    g.savia = 1e12;
    g.buy("maceta", first(g));
    g.advance(4 * 3600, NOON);
    expect(g.branches(first(g))).toHaveLength(POTS[1]!.room);
  });
  it("da lo mismo ausentarse que quedarse", () => {
    const [away, here] = [garden(5), garden(5)];
    away.advance(3600, NOON);
    for (let i = 0; i < 3600; i++) here.advance(1, NOON + i * 1000);
    expect(away.bowl / here.bowl).toBeCloseTo(1, 1);
    expect(first(away).born).toBe(first(here).born);
  });
});

describe("podar y plantar", () => {
  const grown = () => {
    const g = garden();
    first(g).pot = 2;
    g.advance(3 * 3600, NOON);
    g.touch();
    return g;
  };
  it("da esquejes, quita hojas y se puede deshacer", () => {
    const g = grown();
    const before = JSON.stringify(first(g));
    const shape = JSON.stringify(g.skeleton(first(g)));
    expect(g.prune(first(g), 0)).toBeGreaterThan(0);
    expect(g.cuttings).toBeGreaterThan(0);
    expect(g.branches(first(g)).some((b) => b.id === 0)).toBe(false);
    expect(g.prune(first(g), 0)).toBe(0);
    g.undoCut();
    expect([JSON.stringify(first(g)), g.cuttings, g.canUndo]).toEqual([before, 0, false]);
    expect(JSON.stringify(g.skeleton(first(g)))).toBe(shape);
  });
  it("la vista previa del corte acierta", () => {
    const g = grown();
    const preview = g.afterCut(first(g), 3);
    expect(g.prune(first(g), 3)).toBe(preview.cuttings);
    expect(g.judge(first(g)).form).toBeCloseTo(preview.verdict.form, 0);
  });
  it("plantar gasta un esqueje y ya no deja deshacer el corte", () => {
    const g = grown();
    g.savia = 1e12;
    expect(g.plant("olmo")).toBeNull();
    g.prune(first(g), 0);
    const had = g.cuttings;
    expect(g.plant("pino")).toBeNull();
    expect(g.unlock("pino")).toBe(true);
    expect(g.plant("pino")?.species).toBe("pino");
    expect([g.cuttings, g.trees.length, g.canUndo]).toEqual([had - 1, 2, false]);
    g.cuttings = 99;
    while (g.plant("olmo"));
    expect(g.trees).toHaveLength(MAX_TREES);
    expect(PLANT_PRICES).toHaveLength(MAX_TREES);
  });
});

describe("eventos", () => {
  it("el cerezo florece cada hora", () => {
    const g = garden();
    first(g).species = "cerezo";
    g.advance(BLOOM.every, NOON);
    expect(first(g).blooming).toBe(true);
    const inBloom = g.baseRate(NOON);
    g.advance(BLOOM.lasts, NOON);
    expect(first(g).blooming).toBe(false);
    expect(inBloom / g.baseRate(NOON)).toBeGreaterThan(4);
  });
  it("la luna llena sale a medianoche", () => {
    const g = garden();
    expect(g.baseRate(MIDNIGHT) / g.baseRate(NOON)).toBeCloseTo(MOON_BONUS);
    expect(g.baseRate(MIDNIGHT + 3600_000)).toBeCloseTo(g.baseRate(NOON));
  });
  it("el pájaro anida, da un extra y se va si le cortas la rama", () => {
    const g = garden();
    let waited = 0;
    for (; g.bird.tree === null; waited += 10) g.advance(10, NOON);
    expect(waited).toBeGreaterThanOrEqual(NEST.every[0]);
    const nested = g.baseRate(NOON);
    g.prune(first(g), g.bird.branch);
    expect(g.bird.tree).toBeNull();
    g.undoCut();
    expect(g.baseRate(NOON)).toBeCloseTo(nested);
    g.advance(NEST.lasts + 10, NOON);
    expect(g.bird.tree).toBeNull();
  });
  it("las estaciones dan la vuelta y el arce rinde en otoño", () => {
    const g = garden();
    expect(g.season).toBeNull();
    g.savia = 1e12;
    g.buy("estaciones", first(g));
    expect(g.season).toBe("primavera");
    expect(g.price("estaciones", first(g))).toBeNull();
    first(g).species = "arce";
    g.seasonT = SEASON_S * 2;
    const autumn = g.baseRate(NOON);
    g.seasonT = SEASON_S * 3;
    expect(autumn / g.baseRate(NOON)).toBeCloseTo(3);
  });
});

describe("concurso", () => {
  it("uno al día, el árbol va a la galería y el premio se queda", () => {
    const g = garden();
    expect(g.show(first(g), NOON)).toBeNull();
    first(g).pot = 1;
    g.advance(4 * 3600, NOON);
    const tree = first(g);
    const drawn = JSON.stringify(g.skeleton(tree).limbs.map((l) => l.id));
    const shown = g.show(tree, NOON)!;
    expect(shown.points).toBe(g.points);
    expect(JSON.stringify(branchesOf(shown).map((b) => b.id))).toBe(drawn);
    // Era el único: queda un brote nuevo.
    expect([g.trees.length, first(g).born]).toEqual([1, 1]);
    expect(first(g).seed).not.toBe(shown.seed);
    expect(g.contestToday(NOON)).toBe(false);
    expect(g.contestToday(MIDNIGHT)).toBe(true);
  });
  it("cuentan la forma, la edad y las ramas", () => {
    const base = contestPoints(5, 12, 1);
    expect(contestPoints(8, 12, 1)).toBeGreaterThan(base);
    expect(contestPoints(5, 20, 1)).toBeGreaterThan(base);
    expect(contestPoints(5, 12, 9)).toBeGreaterThan(base);
  });
});

describe("partida", () => {
  it("se guarda y vuelve igual", () => {
    const g = garden();
    first(g).pot = 1;
    g.advance(5 * 3600, NOON);
    g.touch();
    g.prune(first(g), 2);
    g.show(first(g), NOON);
    const saved = JSON.parse(JSON.stringify(g.toSave(NOON)));
    const back = new Garden(seededRandom(9), saved);
    expect(back.toSave(NOON)).toEqual(g.toSave(NOON));
    expect(back.open).toBe(false);
  });
  it("rechaza una partida rota", () => {
    const good = JSON.parse(JSON.stringify(garden().toSave(NOON)));
    for (const bad of [null, {}, { ...good, savia: null }, { ...good, trees: [] }, { ...good, species: ["cactus"] }, { ...good, patience: 40 }]) {
      expect(() => new Garden(seededRandom(1), bad)).toThrow();
    }
  });
  it("una rama a medias se guarda sin pasarse", () => {
    const g = garden();
    g.advance(9 * 3600, NOON);
    expect(first(g).branchT).toBeLessThanOrEqual(BRANCH_S);
  });
});
