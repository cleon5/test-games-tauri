import { expect, test } from "vitest";
import { LOOM, PEEK, place, SCENE, sceneHeight, wakesAt } from "./layout.ts";

const sizes = [[1920, 620], [1366, 460], [1000, 620], [2560, 620]] as const;
test.each(sizes.flatMap(([w, h]) => ([48, 56, 64] as const).map((warps) => [w, h, warps] as const)))("a %i × %i, un telar de %i cabe y dormido asoma lo justo", (width, height, warps) => {
  const up = place(true, width, height, warps);
  expect(up.x).toBeGreaterThanOrEqual(0);
  expect(up.x + SCENE.w * up.k).toBeLessThanOrEqual(width + 0.001);
  expect(up.y + sceneHeight(warps) * up.k).toBeCloseTo(height);
  expect(up.y).toBeGreaterThanOrEqual(0);
  const down = place(false, width, height, warps);
  expect(height - (down.y + LOOM.y * down.k)).toBeCloseTo(PEEK * down.k);
});

test("dormida despierta sobre lo que se ve, y no en el resto del borde", () => {
  const end = LOOM.x + 300 * LOOM.cell;
  expect([-5, 100, end, end + 200].map((x) => wakesAt(x, 300, false))).toEqual([false, true, true, false]);
  // Recién empezada, el principio del telar basta.
  expect([300, 500].map((x) => wakesAt(x, 0, false))).toEqual([true, false]);
  expect([1500, 1600, 1700].map((x) => wakesAt(x, 0, true))).toEqual([false, true, false]);
  expect(wakesAt(1600, 0, false)).toBe(false);
});
test("con el telar descansando solo se ven el peine y las tijeras", () => {
  expect([100, 400, 1000, 1500].map((x) => wakesAt(x, null, true))).toEqual([true, false, false, false]);
  expect(wakesAt(1600, null, true)).toBe(true);
});
