import type { Grade } from "../balance.ts";
import { curve, dot, ink, INK, starPath, TAU, type Ctx, type Tone } from "./pen.ts";

export const RADIUS = [7, 13, 16.5, 21] as const;
export const TONE: readonly Tone[] = [["#e3ecff", "#a9bdf0"], ["#ffe789", "#f0bd48"], ["#ffd743", "#eda421"], ["#ffc52e", "#ec8a1c"]];

export function drawStar(c: Ctx, x: number, y: number, grade: Grade, { size = 1, t = 0, face = true } = {}): void {
  const r = RADIUS[grade] * size;
  if (r < 1) return;
  const [light, dark] = TONE[grade]!;
  if (grade === 0) return ink(c, starPath(x, y, r * 1.35, 0.5, 0, 4), light, dark, { w: 2.6, dx: -1, dy: -1 });
  if (grade === 3) {
    // Rayos planos que se mecen despacio.
    c.fillStyle = "#ffe98f";
    for (let i = 0; i < 5; i++) {
      const angle = (i * TAU) / 5 + Math.PI / 2 + Math.sin(t * 1.4) * 0.09;
      const far = r * (1.42 + 0.1 * Math.sin(t * 2.4 + i));
      c.beginPath();
      c.ellipse(x + Math.cos(angle) * far, y + Math.sin(angle) * far, r * 0.2, r * 0.09, angle, 0, TAU);
      c.fill();
    }
  }
  ink(c, starPath(x, y, r, 0.56, Math.sin(t * 1.1) * 0.07), light, dark, { w: grade === 1 ? 3 : 3.4, dx: -r * 0.14, dy: -r * 0.16 });
  if (!face || grade < 2) return;
  const [eye, top] = [r * 0.24, y + r * 0.02];
  for (const s of [-1, 1]) dot(c, x + s * eye, top, r * 0.1 + 0.4, INK);
  if (grade === 3) for (const s of [-1, 1]) dot(c, x + s * eye * 1.8, top + r * 0.2, r * 0.1, "#ff7f5c");
  curve(c, INK, 2, x - r * 0.12, top + r * 0.2, x, top + r * 0.36, x + r * 0.12, top + r * 0.2);
}
