import { PANO } from "../balance.ts";
import { H, HORIZON } from "../view.ts";
import { circle, curve, dot, ink, INK, TAU, type Ctx } from "./pen.ts";

const BANDS = ["#18225f", "#20317c", "#2b4799", "#3b63b6"] as const;
const DUSK = "#ffb27d";
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] as const;

/** El borde de arriba son nubes, para que no sea un rectángulo sobre tus ventanas. */
export function cloudEdge(w: number): Path2D {
  const p = new Path2D();
  p.moveTo(-60, H + 20);
  p.lineTo(-60, 34);
  for (let x = -60, i = 0; x < w + 60; i++) {
    const wide = 74 + ((i * 47) % 62);
    p.quadraticCurveTo(x + wide / 2, -8 - ((i * 31) % 22), x + wide, 30 + ((i * 17) % 9));
    x += wide;
  }
  p.lineTo(w + 200, 34);
  p.lineTo(w + 200, H + 20);
  p.closePath();
  return p;
}
function band(c: Ctx, w: number, y: number, amp: number, color: string, shift: number): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-10, H);
  for (let x = -10; x <= w + 40; x += 40) c.lineTo(x, y + Math.sin((x + shift) / 170) * amp + Math.sin((x + shift) / 67) * amp * 0.35);
  c.lineTo(w + 40, H);
  c.fill();
}
/** Bandas planas, el nombre de cada mes escrito en ellas y lo que `more` pinte encima. */
export function paintNight(c: Ctx, edge: Path2D, w: number, cam: number, months: number, first: number, more: () => void): void {
  c.save();
  c.clip(edge);
  c.fillStyle = BANDS[0];
  c.fillRect(-60, -60, w + 260, H + 80);
  band(c, w, 150, 15, BANDS[1], cam * 0.25);
  band(c, w, 282, 13, BANDS[2], cam * 0.4 + 300);
  band(c, w, 404, 10, BANDS[3], cam * 0.55 + 90);
  band(c, w, HORIZON - 4, 6, DUSK, cam * 0.7);
  c.translate(-cam, 0);
  c.font = '700 132px "Segoe Print", "Comic Sans MS", cursive';
  c.textAlign = "center";
  c.fillStyle = "#2f4ba0";
  for (let m = 0; m < months; m++) {
    const x = (m + 0.5) * PANO;
    if (x > cam - 700 && x < cam + w + 700) c.fillText(MONTHS[(first + m) % 12]!, x, 330);
  }
  more();
  c.restore();
}

export const MOON_AT = { x: PANO - 150, y: 118, r: 46 } as const;
/** De 0 a 1 desde la luna nueva del 6 de enero de 2000. */
export const phaseOf = (at: Date): number => {
  const turns = (at.getTime() / 86_400_000 - 10_962.76) / 29.530588;
  return turns - Math.floor(turns);
};
/** La luna de hoy, dormida salvo que la pulses. */
export function drawMoon(c: Ctx, x: number, awake: boolean, phase: number): void {
  const { y, r } = MOON_AT;
  c.save();
  c.translate(x, y);
  c.rotate(-0.3);
  ink(c, circle(0, 0, r), BANDS[3], null, { w: 4 });
  const swell = Math.cos(phase * TAU);
  const waxing = phase < 0.5;
  const lit = new Path2D();
  lit.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, !waxing);
  lit.ellipse(0, 0, Math.abs(swell) * r, r, 0, Math.PI / 2, -Math.PI / 2, waxing ? swell > 0 : swell < 0);
  ink(c, lit, "#fff3c9", "#f1d58f", { w: 3 });
  // Sin luz bastante, la cara se lee en claro sobre lo oscuro.
  const face = swell > 0.2 ? "#cfdcff" : INK;
  for (const s of [-1, 1]) {
    if (awake) {
      dot(c, s * 13, -4, 5, face);
      dot(c, s * 13 - 1.5, -5.5, 1.7, "#fff");
    } else curve(c, face, 3.4, s * 13 - 6, -4, s * 13, 2, s * 13 + 6, -4);
  }
  curve(c, face, 3.4, -9, 13, 0, awake ? 25 : 19, 9, 13);
  c.restore();
}
