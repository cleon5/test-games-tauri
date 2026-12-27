import type { Grade } from "../balance.ts";
import type { Point } from "../figure.ts";
import { box, circle, curve, dot, ink, INK, line, outline, oval, poly, starPath, type Ctx, type Tone } from "./pen.ts";
import { drawStar, TONE } from "./star.ts";

/** El tarro del polvo, con su número encima. */
export function drawJar(c: Ctx, x: number, dust: number): void {
  const glass = box(x - 23, 482, 46, 38, 9);
  c.save();
  c.clip(glass);
  c.fillStyle = "#e9f1ff";
  c.fillRect(x - 30, 470, 60, 60);
  c.fillStyle = "#ffd34d";
  c.fillRect(x - 30, 520 - 36 * Math.min(1, Math.max(0.06, dust / 200)), 60, 40);
  c.restore();
  outline(c, glass);
  ink(c, box(x - 19, 474, 38, 9, 3), "#e2604a", "#b83e33", { w: 3, dy: -2 });
  c.font = '700 17px Candara, "Trebuchet MS", sans-serif';
  c.textAlign = "center";
  c.fillStyle = INK;
  c.fillText(String(dust), x, 508, 40);
}
export function drawSpool(c: Ctx, x: number): void {
  ink(c, box(x + 110, 494, 22, 26, 3), "#ffe27a", "#eda421", { w: 3 });
  for (const y of [490, 514]) ink(c, box(x + 105, y, 32, 7, 3), "#d98a6a", null, { w: 3 });
}
export function drawScope(c: Ctx, { x, y }: Point, angle: number, brass: boolean, big: boolean): void {
  for (const dx of [-17, 0, 17]) {
    line(c, INK, 8, x, y + 2, x + dx, 519);
    line(c, "#d98a4b", 3.4, x, y + 2, x + dx, 519);
  }
  const tone: Tone = brass ? ["#ffc93d", "#d98f1c"] : ["#e2604a", "#b83e33"];
  const cream: Tone = ["#fff3dc", "#d9c39a"];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  // Mirando a la izquierda, la sombra sigue abajo.
  if (Math.cos(angle) < 0) c.scale(1, -1);
  if (big) c.scale(1.1, 1.1);
  ink(c, box(-34, -6, 18, 12, 3), ...cream, { dy: -3, dx: 0 });
  ink(c, box(-20, -9, 40, 18, 3), ...tone, { dy: -5, dx: 0 });
  ink(c, box(16, -12, 22, 24, 4), ...tone, { dy: -6, dx: 0 });
  ink(c, box(35, -14, 8, 28, 3), ...cream, { dy: -5, dx: 0 });
  c.restore();
  ink(c, circle(x, y, 6), cream[0]);
}
/** La estrella que se está haciendo: se llena con el foco, del color de lo que saldrá. */
export function drawCradle(c: Ctx, { x, y }: Point, level: number, grade: Grade, going: boolean, now: number): void {
  const r = 23;
  const shape = starPath(x, y, r, 0.56);
  const top = y + r * 0.86 - level * r * 1.86;
  const liquid = (color: string, dx: number, dy: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - r + dx, y + r);
    for (let i = -r; i <= r; i += 4) c.lineTo(x + i + dx, top + dy + Math.sin(i / 6 + (going ? now * 3 : 0)) * 1.8);
    c.lineTo(x + r + dx, y + r);
    c.fill();
  };
  c.save();
  c.clip(shape);
  c.fillStyle = "#26397f";
  c.fill(shape);
  if (level > 0) {
    liquid(TONE[grade]![1], 0, 0);
    liquid(TONE[grade]![0], -4, 2);
  }
  c.restore();
  outline(c, shape, 3.8);
  const ink = (at: number) => (level > at ? INK : "#dfe8ff");
  for (const s of [-1, 1]) {
    if (going) dot(c, x + s * 5, y + 1, 2.3, ink(0.5));
    else curve(c, ink(0.5), 2.2, x + s * 5 - 3, y + 1, x + s * 5, y + 4, x + s * 5 + 3, y + 1);
  }
  curve(c, ink(0.4), 2, x - 3, y + 6, x, y + (going ? 10 : 7), x + 3, y + 6);
}
/** Caída y dormida sobre las tejas. */
export function drawFallen(c: Ctx, x: number, y: number, big: boolean): void {
  c.save();
  c.translate(x, y - 9);
  c.rotate(0.35);
  drawStar(c, 0, -2, 1, { size: big ? 1.35 : 1.08 });
  curve(c, INK, 1.8, -5, 0, -3, 2.5, -1, 0);
  curve(c, INK, 1.8, 1, 0, 3, 2.5, 5, 0);
  c.restore();
}
export function drawCat(c: Ctx, x: number, floor: number, now: number, since: number, look: Point): void {
  const coat: Tone = ["#f2a14a", "#cf7526"];
  const y = floor - (since < 0.5 ? Math.sin((since / 0.5) * Math.PI) * 18 : 0);
  const sway = x + 34 + Math.sin(now * 1.6) * 6;
  curve(c, INK, 13, x + 17, y - 6, x + 38, y - 2, sway, y - 26);
  curve(c, coat[0], 7, x + 17, y - 6, x + 38, y - 2, sway, y - 26);
  ink(c, oval(x, y - 13, 20, 15), ...coat);
  ink(c, poly([x - 23, y - 31], [x - 21, y - 48], [x - 8, y - 41], [x + 2, y - 41], [x + 13, y - 48], [x + 13, y - 31]), ...coat);
  ink(c, oval(x - 5, y - 30, 19, 14), ...coat);
  const angle = Math.atan2(look.y - y + 30, look.x - x);
  for (const s of [-1, 1]) {
    const ex = x - 5 + s * 8;
    ink(c, oval(ex, y - 32, 5.6, 6.4), "#ffffff", null, { w: 2.4 });
    dot(c, ex + Math.cos(angle) * 1.8, y - 32 + Math.sin(angle) * 2, 3, INK);
  }
  dot(c, x - 5, y - 25, 2.2, "#ff7f6e");
  curve(c, INK, 2, x - 9, y - 22, x - 7, y - 19, x - 5, y - 22);
  curve(c, INK, 2, x - 5, y - 22, x - 3, y - 19, x - 1, y - 22);
}
export function drawSatellite(c: Ctx, { x, y }: Point, now: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(0.25);
  for (const side of [-27, 9]) ink(c, box(side, -6, 18, 12, 2), "#6fa8ff", "#4478cf", { w: 2.6 });
  ink(c, box(-9, -8, 18, 16, 5), "#ffffff", "#c9d2e6", { w: 2.8 });
  if (Math.sin(now * 7) > 0) dot(c, 0, 0, 3, "#ff5a4a");
  c.restore();
}
export function drawShooter(c: Ctx, { x, y }: Point, angle: number, now: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const tail = new Path2D();
  tail.moveTo(0, -10);
  tail.quadraticCurveTo(-50, -9, -104, 0);
  tail.quadraticCurveTo(-50, 9, 0, 10);
  tail.closePath();
  ink(c, tail, "#fff6d8", "#ffcf5a", { dx: 0, dy: -4 });
  c.rotate(-angle + now * 5);
  drawStar(c, 0, 0, 2, { size: 1.15, face: false });
  c.restore();
}
/** Una línea del cielo, con su borde. */
export function drawWire(c: Ctx, a: Point, b: Point, color: string): void {
  line(c, INK, 9.5, a.x, a.y, b.x, b.y);
  line(c, color, 4.5, a.x, a.y, b.x, b.y);
}
