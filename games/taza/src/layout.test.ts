import { describe, expect, it } from "vitest";
import { CUP, place, SCENE, skyline, type Pose } from "./layout.ts";

const H = 500;
/** ¿Recibe el clic ese punto de la ventana? Lo mismo que mira la ventana nativa. */
const solid = (pose: Pose, at: number, width: number, x: number, y: number) => {
  const { skyline: tops, step } = skyline(pose, at, width, H);
  return y >= tops[Math.floor(x / step)]!;
};

describe("dónde se puede hacer clic", () => {
  it("en la taza sí; al lado y encima, el clic es para la ventana de abajo", () => {
    for (const pose of ["awake", "rest"] as const) {
      const { k, x, y } = place(pose, 0.5, 1920);
      const cup = { x: x + CUP.x * k, y: H + y + CUP.y * k };
      expect(solid(pose, 0.5, 1920, cup.x, cup.y), pose).toBe(true);
      expect(solid(pose, 0.5, 1920, cup.x, H + y + (CUP.y - CUP.ry) * k - 6), pose).toBe(false);
      expect(solid(pose, 0.5, 1920, x - 20, H - 1), pose).toBe(false);
      expect(solid(pose, 0.5, 1920, x + SCENE.w * k + 20, H - 1), pose).toBe(false);
    }
  });
  it("en reposo tapa menos de 160 píxeles de alto, y agachada menos de 30", () => {
    const tallest = (pose: Pose) => H - Math.min(...skyline(pose, 0.5, 1920, H).skyline);
    expect(tallest("rest")).toBeLessThan(160);
    expect(tallest("rest")).toBeGreaterThan(100);
    expect(tallest("ducked")).toBeLessThan(30);
    expect(tallest("ducked")).toBeGreaterThan(12);
  });
  it("la mesa cabe entera en cualquier pantalla y sitio, y la taza no salta al despertar", () => {
    for (const width of [1280, 1366, 1920, 2560, 3440]) {
      for (const at of [0, 0.3, 0.5, 1]) {
        const awake = place("awake", at, width);
        expect(awake.x, `${width} ${at}`).toBeGreaterThanOrEqual(-1);
        expect(awake.x + SCENE.w * awake.k, `${width} ${at}`).toBeLessThanOrEqual(width + 1);
        const rest = place("rest", at, width);
        expect(rest.x + CUP.x * rest.k).toBeCloseTo(awake.x + CUP.x * awake.k, 5);
      }
    }
  });
});
