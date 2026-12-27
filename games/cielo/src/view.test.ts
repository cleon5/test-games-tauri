import { describe, expect, it } from "vitest";
import { fit, H, HALF, JAR, limitCam, NEAR, PIVOT, SUNK, toScene, within, zone, type Level } from "./view.ts";
import { PANO } from "./balance.ts";

const SCREENS = [[1024, 768], [1280, 720], [1366, 768], [1920, 1080], [2560, 1440]] as const;
/** Alto de la franja en cada pantalla: 620 px o el 60 % del monitor. */
const strip = (height: number) => Math.min(H, height * 0.6);

describe("la franja en cada pantalla", () => {
  it.each(SCREENS)("a %i × %i cabe entera, con el telescopio dentro de la zona que recibe el ratón", (width, screen) => {
    const height = strip(screen);
    const view = fit(width, height);
    expect(view.k * H).toBeLessThanOrEqual(height + 1e-9);
    for (const level of [0, 1, 2] as Level[]) {
      const [x, y, w, h] = zone(level, view);
      expect(x >= 0 && x + w <= view.w + 1e-9 && y + h <= H).toBe(true);
      const scope = { x: view.cx + PIVOT.x, y: PIVOT.y + (level === 0 ? SUNK : 0) };
      expect(within(level, view, scope.x, scope.y)).toBe(true);
    }
  });

  it("dormida solo escucha junto al telescopio; asomada, los tejados del centro; arriba, todo", () => {
    const view = fit(2560, H);
    expect(within(0, view, view.cx + JAR.x - 60, H - 10)).toBe(false);
    expect(within(0, view, view.cx, H - 60)).toBe(false);
    expect(within(1, view, view.cx - HALF + 1, H - 10)).toBe(true);
    expect(within(1, view, 20, H - 10)).toBe(false);
    expect(within(1, view, view.cx, H - NEAR - 40)).toBe(false);
    expect(within(2, view, 20, 60)).toBe(true);
    expect(within(2, view, 20, -10)).toBe(false);
  });

  it("pasa de la ventana a la escena, apoyada abajo", () => {
    const view = fit(1920, 432);
    const { x, y } = toScene(view, 1920, 432, 432);
    expect([Math.round(x), y]).toEqual([Math.round(view.w), H]);
  });

  it("la vista no sale de los paños", () => {
    expect(limitCam(-50, 3, 1640)).toBe(0);
    expect(limitCam(99_999, 3, 1640)).toBe(PANO * 2);
    // Si caben todos, centrados.
    expect(limitCam(0, 1, 2000)).toBe((PANO - 2000) / 2);
  });
});
