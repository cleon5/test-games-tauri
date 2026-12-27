import { describe, expect, it } from "vitest";
import { DESKS_X, FLOOR, homeOf, HOLLOW, maxCam, SHELF_X, topAt, View, worldWidth } from "./layout.ts";

describe("medidas", () => {
  it("los monos se sientan en fila y siempre queda una mesa vacía", () => {
    expect([0, 1, 8].map(homeOf)).toEqual([472, 528, 920]);
    expect([1, 9, 150].map(worldWidth)).toEqual([576, 1024, 8920]);
    expect([SHELF_X, DESKS_X].map((x) => x % HOLLOW)).toEqual([0, 0]);
  });
  it("la vista no se sale de la biblioteca", () => {
    expect(maxCam(1, 960)).toBe(0);
    expect(maxCam(9, 960)).toBe(64);
    expect(maxCam(150, 960)).toBe(7960);
  });
  it("ni en los valles baja el tronco hasta la cara de un mono sentado", () => {
    // Los ojos quedan 34 u por encima del suelo y las cejas, 40.
    for (let x = 0; x < 9000; x += 7) expect(topAt(x)).toBeLessThanOrEqual(FLOOR - 42);
  });
});

describe("la vista", () => {
  const over = FLOOR - 20;
  const near = topAt(480) - 60;
  const run = (view: View, seconds: number, monkeys = 9) => {
    for (let t = 0; t < seconds - 1e-9; t += 0.05) view.step(0.05, monkeys);
  };

  it("despierta al tocar el tronco y se duerme a los 1,5 s de irse, no por acercarse", () => {
    const view = new View();
    view.point(480, near);
    run(view, 1);
    expect(view.awake).toBe(false);
    view.point(480, over);
    run(view, 0.05);
    expect(view.awake).toBe(true);
    view.point(480, near);
    run(view, 5);
    expect(view.awake).toBe(true);
    view.point(480, near - 40);
    run(view, 1.4);
    expect(view.awake).toBe(true);
    run(view, 0.2);
    expect(view.awake).toBe(false);
  });
  it("sigue despierta mientras se lleva algo en la mano", () => {
    const view = new View();
    view.point(480, over);
    view.busy = true;
    view.step(0.05, 9);
    view.point(480, 10);
    run(view, 5);
    expect(view.awake).toBe(true);
  });
  it("agachada baja hasta dejar 15 u, ni despierta ni se recorre, y vuelve", () => {
    const view = new View();
    view.duck(true);
    run(view, 0.5);
    expect(view.drop).toBe(FLOOR + 11 - 189 - 15);
    view.point(480, FLOOR);
    run(view, 0.1);
    expect(view.awake).toBe(false);
    view.duck(false);
    run(view, 0.5);
    expect(view.drop).toBe(0);
  });
  it("se recorre sin salirse y vuelve a las compras", () => {
    const view = new View();
    view.width = 960;
    view.scroll(5000, 150);
    run(view, 3, 150);
    expect(view.cam).toBeCloseTo(5000, 0);
    view.scroll(1e6, 150);
    expect(view.goal).toBe(7960);
    // Al publicar queda un mono: la vista vuelve sola.
    run(view, 3);
    expect(view.cam).toBeCloseTo(64, 0);
    view.scroll(-1e6, 9);
    run(view, 3);
    expect(view.cam).toBeCloseTo(0, 0);
  });
});
