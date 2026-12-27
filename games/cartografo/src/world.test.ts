import { describe, expect, it } from "vitest";
import { CELLS, cellAt, deltaX, distance, H, W } from "./grid.ts";
import { Fog } from "./fog.ts";
import { cutAt, findPath, lengthOf, nearestSea, pointAlong } from "./path.ts";
import { GOODS, KINDS, World } from "./world.ts";

const worlds = KINDS.flatMap((kind) => [11, 502, 90210].map((seed) => new World(seed, kind.id)));

describe("el mundo", () => {
  it("sale igual con la misma semilla y distinto con otra", () => {
    const [a, b, c] = [new World(5, "archipielago"), new World(5, "archipielago"), new World(6, "archipielago")];
    expect(a.islands.map((i) => i.name)).toEqual(b.islands.map((i) => i.name));
    expect(a.place([])).toEqual(b.place([]));
    expect(a.islands.map((i) => i.name)).not.toEqual(c.islands.map((i) => i.name));
  });

  it("no tiene costura: los bordes de lado a lado encajan", () => {
    for (const world of worlds) {
      let jump = 0;
      for (let y = 0; y < H; y += 3) jump = Math.max(jump, Math.abs(world.heightAt(0, y) - world.heightAt(W - 3, y)));
      expect(jump).toBeLessThan(0.4);
    }
  });

  it("tiene islas de sobra, con nombre propio, puerto en el agua y los tres bienes cerca de casa", () => {
    for (const world of worlds) {
      expect(world.islands.length).toBeGreaterThan(11);
      expect(new Set(world.islands.map((i) => i.name)).size).toBe(world.islands.length);
      for (const island of world.islands) expect(world.sea[cellAt(island.port.x, island.port.y)]).toBe(1);
      const near = [...world.islands].sort((a, b) => distance(world.home, a) - distance(world.home, b)).slice(0, 3);
      expect(near.map((i) => i.good).sort()).toEqual([...GOODS].sort());
    }
  });

  it("reparte diez maravillas y siete criaturas, primero las que faltan", () => {
    for (const world of worlds) {
      const { wonders, lairs } = world.place([]);
      expect(wonders).toHaveLength(10);
      expect(lairs).toHaveLength(7);
      const had = wonders.map((w) => w.id);
      expect(world.place(had).wonders.some((w) => had.includes(w.id))).toBe(false);
    }
  });
});

describe("las rutas", () => {
  it("van por el agua de casa a cualquier isla", () => {
    for (const world of worlds) {
      // Una de cada tres basta para pasar por todas las clases de costa.
      for (const island of world.islands.filter((i) => i.id % 3 === 0)) {
        const path = findPath(world, world.home.port, island.port);
        const end = path.at(-1)!;
        expect(Math.abs(deltaX(end.x, island.port.x))).toBeLessThan(1);
        const total = lengthOf(path);
        let dry = 0;
        for (let far = 0; far < total; far += 4) {
          const at = pointAlong(path, far);
          if (!world.sea[cellAt(at.x, at.y)]) dry++;
        }
        expect(dry / (total / 4 + 1)).toBeLessThan(0.05);
      }
    }
  }, 30_000);

  it("dan la vuelta al mundo por el lado corto", () => {
    const world = worlds[0]!;
    const path = findPath(world, { x: W - 30, y: 10 }, { x: 40, y: 10 });
    expect(lengthOf(path)).toBeLessThan(200);
    expect(path.at(-1)!.x).toBeGreaterThan(W);
  });

  it("se cortan a la medida pedida", () => {
    const path = [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }];
    expect(lengthOf(path)).toBe(70);
    expect(lengthOf(cutAt(path, 50))).toBeCloseTo(50);
    expect(cutAt(path, 500)).toHaveLength(3);
  });

  it("buscan agua cuando el rumbo cae en tierra", () => {
    for (const world of worlds) {
      const sea = nearestSea(world, world.home);
      expect(world.sea[cellAt(sea.x, sea.y)]).toBe(1);
      expect(distance(sea, world.home)).toBeLessThan(120);
    }
  });
});

describe("la niebla", () => {
  it("se aclara una sola vez y se guarda tal cual, también en el borde", () => {
    const fog = new Fog();
    const fresh = fog.clear(2, 100, 30);
    expect(fresh.length).toBeGreaterThan(60);
    expect(fog.clear(2, 100, 30)).toHaveLength(0);
    expect(fog.count).toBe(fresh.length);
    expect(fog.seen[cellAt(W - 10, 100)]).toBe(1);
    const copy = Fog.fromText(fog.toText());
    expect(copy.count).toBe(fog.count);
    expect(copy.seen).toEqual(fog.seen);
    expect(() => Fog.fromText("AAAA")).toThrow();
    expect(fog.share).toBeCloseTo(fresh.length / CELLS);
  });
});
