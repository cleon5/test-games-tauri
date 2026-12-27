/** Los que vienen de visita, y el plátano. */
import { at, d, ellipse, INK, shape, stroke, type Pen } from "./pen.ts";

export function banana(c: Pen, x: number, y: number, turn = 0, size = 1) {
  at(c, x, y, turn, size, () => {
    shape(c, d("M-6 -3.6C-5 1.4 0 4.4 6 1.2C6.8 0.8 6.6 -0.6 5.8 -0.6C1.6 0.4 -2.2 -1.2 -3.8 -5C-4.2 -5.8 -6.2 -5 -6 -3.6Z"), "#ffd23f", 0.8);
    stroke(c, d("M-4.4 -1.8C-2.8 1.2 0.6 2.2 4 1"), 0.7, "#fff0a6");
    shape(c, ellipse(-5, -4.8, 1.1, 0.9), "#7d4f33", 0.5);
  });
}

export function parrot(c: Pen, x: number, y: number, t: number, flying: boolean) {
  const flap = Math.sin(t * 26), bob = flying ? 0 : Math.sin(t * 3) * 0.6;
  c.save(); c.translate(x, y);
  shape(c, d("M1 -6C5 0 7 6 5.6 11C3 8 -1 2 -3 -5Z"), "#3f8aa8"); shape(c, d("M-1 -6C1 0 2.4 5 1 9C-1.6 6 -3.6 1 -4 -5Z"), "#3a9450");
  if (!flying) { stroke(c, d("M-3 -3L-3.4 0M1 -3L1.4 0"), 1.1, "#e9a03a", 0.4); }
  shape(c, d(`M-6.4 -13C-8 -4 -3 -2 1 -3C6 -4 7.4 -11 5 -16C2 -20 -5 -19 -6.4 -13Z`), "#4fbb5f");
  shape(c, d("M-5.4 -10C-6 -5 -3 -3.4 -0.6 -3.8C-2.4 -6 -3 -9 -2.4 -12Z"), "#f0d35b", 0);
  c.translate(0, bob);
  shape(c, d("M-1 -27C1 -31 4 -31 5 -30C3.6 -29.4 3.4 -28 3.6 -26.6C5.6 -28.6 7.4 -28 8 -26.8C5.6 -26.6 5 -25 4.8 -23Z"), "#f0d35b", 0.7);
  shape(c, d("M-7.4 -20.4C-7.6 -26 -3.4 -28.4 0.4 -27.6C5.4 -26.6 6.6 -21 5 -16.4C2 -13.6 -4 -13.6 -6.4 -16Z"), "#e9574a");
  shape(c, ellipse(-2.6, -21.8, 2.9, 2.8), "#fff", 0.4); shape(c, ellipse(-3.1, -21.7, 1.4), INK, 0); shape(c, ellipse(-3.6, -22.3, 0.5), "#fff", 0);
  shape(c, d("M-6.6 -22.6C-11.6 -23 -12.4 -18.6 -10.8 -16C-9.8 -17.4 -8 -17.8 -6.2 -17.6Z"), "#ffc94a", 0.8);
  c.translate(0, -bob);
  if (flying) at(c, 2, -13, flap * 0.7 - 0.5, 1, () => { shape(c, d("M-3 3C2 -6 12 -10 20 -8C17 -4 18 -3 14 -1C14 1 10 3 8 3C5 6 0 6 -3 3Z"), "#3a9450"); shape(c, d("M12 -7.4C15 -9 18 -9 20 -8C17 -4 18 -3 14 -1C14 1 10 3 8 3C10 0 11 -4 12 -7.4Z"), "#3f8aa8", 0.6); });
  else { shape(c, d("M-0.6 -14C5 -16 8 -11 7.4 -6C6.6 -2 4.6 0.6 3 2C0 -2 -2.4 -9 -0.6 -14Z"), "#3a9450"); stroke(c, d("M2 -10C3.4 -8 4 -5.6 3.8 -3.4"), 0.8, "#7fd884"); shape(c, d("M3 2C4.6 0.6 6 -1.6 6.8 -4C4.6 -4 2 -3 1 -2Z"), "#3f8aa8", 0.5); }
  c.restore();
}

/** El ladrón es un mapache: ya trae el antifaz puesto. */
export function raccoon(c: Pen, x: number, y: number, t: number, dir: number, caught: boolean) {
  const run = Math.sin(t * 20);
  c.save(); c.translate(x, y - Math.abs(run) * 2); c.scale(dir, 1);
  if (caught) c.rotate(t * 5);
  stroke(c, d(`M-9 -9C-18 -6 -23 -12 ${-25} ${-18 + run * 1.5}`), 7, "#8b8597", 0.8);
  for (const [a, b] of [[-14.6, -7.8], [-19.4, -9.8], [-23.2, -14]] as const) stroke(c, d(`M${a} ${b - 2.6}L${a - 1} ${b + 2.6}`), 2, "#3b3445");
  for (const [px, s] of [[-7, 1], [-3, -1], [6, -1], [9, 1]] as const) stroke(c, d(`M${px} -5L${px + run * 4 * s} -0.8`), 3, "#3b3445", 0.6);
  shape(c, d("M-11 -9C-11 -16 -3 -17.4 4 -16C11 -15 13 -9 11 -5.6C6 -3 -6 -3 -9.6 -4.6C-10.8 -6 -11 -7.6 -11 -9Z"), "#8b8597");
  c.translate(11, -16);
  for (const s of [-1, 1]) { shape(c, d(`M${s * 3} -6C${s * 4} -12 ${s * 9} -11.4 ${s * 9} -4Z`), "#8b8597"); }
  shape(c, d("M-10 -1C-10 -7.4 -5 -9 0 -9C5 -9 10 -7.4 10 -1C10 4 5 7.4 1 7.4C-4 7.4 -10 4 -10 -1Z"), "#a49eae");
  shape(c, d("M-9.6 -1C-8 -4.6 -3 -4.4 0 -2.6C3 -4.4 8 -4.6 9.6 -1C9 3 4 3.4 0 1C-4 3.4 -9 3 -9.6 -1Z"), "#2f2838", 0);
  for (const s of [-1, 1]) { shape(c, ellipse(s * 4.2, -0.8, 1.9, 2.1), "#fff", 0); shape(c, ellipse(s * 4.2 + 0.7, -0.6, 1.1), INK, 0); }
  shape(c, ellipse(1, 3.6, 1.7, 1.2), INK, 0);
  c.restore();
  if (!caught) {
    c.save(); c.translate(x, y - 34 - Math.abs(run) * 2); c.rotate(run * 0.08);
    for (const s of [-1, 1]) stroke(c, d(`M${s * 8} 19C${s * 10} 14 ${s * 9} 8 ${s * 8} 4`), 2.6, "#3b3445", 0.6);
    shape(c, d("M-14 4C-15 0 -13 -4 -14 -8C-6 -10 5 -6 14 -9C13 -5 15 0 14 4C6 7 -6 2 -14 4Z"), "#ffd23f"); stroke(c, d("M-10 -4C-4 -5 4 -3 10 -4.6M-10 0C-5 -1 1 0.4 5 0"), 0.9, "#b27a1c");
    c.restore();
  }
}
