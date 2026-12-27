import { describe, expect, it } from "vitest";
import { AMULET_IDS } from "./balance.ts";
import { BOWLS, charmSpot, inPot, place, POT, RACK, SCENE, SPOTS } from "./layout.ts";

/** El borde de arriba y los lados de la escena, en píxeles desde abajo. */
const box = (...args: Parameters<typeof place>) => {
  const { k, x, y } = place(...args);
  return { left: x, right: x + SCENE.w * k, top: -y };
};

describe("dónde va la mesa", () => {
  it("despierta cabe en la ventana de 500, y nunca se sale por los lados", () => {
    for (const width of [1280, 1366, 1920, 2560]) for (const at of [0, 0.3, 0.5, 1]) {
      const { left, right, top } = box("awake", at, width);
      expect(top).toBeLessThanOrEqual(500);
      expect(left).toBeGreaterThanOrEqual(-0.01);
      expect(right).toBeLessThanOrEqual(width + 0.01);
    }
  });
  it("al despertar crece alrededor de su centro: lo que ibas a tocar no se va", () => {
    for (const width of [1366, 1920]) for (const at of [0, 0.4, 1]) expect(place("rest", at, width).anchor).toBeCloseTo(place("awake", at, width).anchor);
  });
  it("en reposo ocupa menos de la mitad, y bajada apenas asoma", () => {
    expect(box("rest", 0.5, 1920).top).toBeLessThan(230);
    const { top } = box("ducked", 0.5, 1920);
    expect(top).toBeGreaterThan(40);
    expect(top).toBeLessThan(80);
  });
  it("la boca del caldero es una elipse", () => {
    expect(inPot({ x: POT.x + POT.rx - 1, y: POT.y })).toBe(true);
    expect(inPot({ x: POT.x + POT.rx - 1, y: POT.y + POT.ry - 1 })).toBe(false);
  });
  it("todo lo que se toca está dentro de la escena, y los amuletos en la panza del caldero", () => {
    for (const { x, y } of [...BOWLS, ...RACK, ...Object.values(SPOTS)]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(SCENE.w);
      expect(y).toBeLessThan(SCENE.h);
    }
    AMULET_IDS.forEach((_, i) => expect(Math.abs(charmSpot(i).x - POT.x)).toBeLessThan(POT.rx));
  });
});
