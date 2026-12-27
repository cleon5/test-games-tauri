import { describe, expect, it } from "vitest";
import { charmSpot, POT, SCENE, liquidAt, place, skyline, type Pose } from "./layout.ts";

const H = 500;
/** ¿Recibe el clic ese punto de la ventana? Lo mismo que mira la ventana nativa. */
const solid = (pose: Pose, at: number, width: number, x: number, y: number) => {
  const { skyline: tops, step } = skyline(pose, at, width, H);
  return y >= tops[Math.floor(x / step)]!;
};
const tallest = (pose: Pose) => H - Math.min(...skyline(pose, 0.5, 1920, H).skyline);

describe("dónde se puede hacer clic", () => {
  it("en el caldero sí; al lado y encima, el clic es para la ventana de abajo", () => {
    for (const pose of ["awake", "rest"] as const) {
      const { k, x, y } = place(pose, 0.5, 1920);
      const pot = { x: x + POT.x * k, y: H + y + POT.y * k };
      expect(solid(pose, 0.5, 1920, pot.x, pot.y), pose).toBe(true);
      expect(solid(pose, 0.5, 1920, pot.x, H + y + (POT.y - POT.ry - 14) * k), pose).toBe(false);
      expect(solid(pose, 0.5, 1920, x - 20, H - 1), pose).toBe(false);
      expect(solid(pose, 0.5, 1920, x + SCENE.w * k + 20, H - 1), pose).toBe(false);
    }
  });
  it("en reposo tapa menos de 160 píxeles, despierta menos de 320 y agachada menos de 32", () => {
    expect(tallest("rest")).toBeLessThan(160);
    expect(tallest("rest")).toBeGreaterThan(120);
    expect(tallest("awake")).toBeLessThanOrEqual(320);
    expect(tallest("ducked")).toBeLessThan(32);
    expect(tallest("ducked")).toBeGreaterThan(16);
  });
  it("la mesa cabe entera en cualquier pantalla y sitio, y el caldero no salta al despertar", () => {
    for (const width of [1280, 1366, 1920, 2560, 3440]) {
      for (const at of [0, 0.3, 0.5, 1]) {
        const awake = place("awake", at, width);
        expect(awake.x, `${width} ${at}`).toBeGreaterThanOrEqual(-1);
        expect(awake.x + SCENE.w * awake.k, `${width} ${at}`).toBeLessThanOrEqual(width + 1);
        const rest = place("rest", at, width);
        expect(rest.x + POT.x * rest.k).toBeCloseTo(awake.x + POT.x * awake.k, 5);
      }
    }
  });
  it("los diez amuletos cuelgan donde el caldero ya recoge el ratón, sin tapar el líquido ni salirse", () => {
    const { k, x, y } = place("awake", 0.5, 1920);
    for (let i = 0; i < 10; i++) {
      const spot = charmSpot(i);
      expect(liquidAt({ x: spot.x, y: spot.y + 6 }), String(i)).toBeNull();
      expect(solid("awake", 0.5, 1920, x + spot.x * k, H + y + (spot.y + 25) * k), String(i)).toBe(true);
      expect(spot.y + 50).toBeLessThan(SCENE.h - 30);
    }
  });
  it("del ratón al líquido: el centro es el centro y fuera no es líquido", () => {
    expect(liquidAt({ x: 700, y: 176 })).toEqual({ u: 0, v: 0 });
    expect(liquidAt({ x: 700, y: 20 })).toBeNull();
    expect(liquidAt({ x: 700 + 214, y: 176 }, 1.2)).not.toBeNull();
  });
});
