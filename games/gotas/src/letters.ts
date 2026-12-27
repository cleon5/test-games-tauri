/** Letra propia, de un solo trazo, como la del dedo en el vaho. Línea base en 0, altura de la x en -10 y ascendentes en -17. */
const RING = "a4 5 0 1 0-8 0a4 5 0 1 0 8 0";
const STROKES: Record<string, [width: number, path: string]> = {
  a: [9, "M8-5" + RING + "M8-10V0"], b: [9, "M0-17V0M8-5" + RING], c: [8, "M7-8.500a4.500 5 0 1 0 0 7"], d: [9, "M8-5" + RING + "M8-17V0"], e: [8.500, "M0-5.500H8a4 5 0 1 0-1.500 4.500"],
  f: [6, "M6-16.500q-4-1.500-4 3V0M-.500-9.500H5.500"], g: [9, "M8-5" + RING + "M8-10V2q0 4-4 4-3 0-4-2"], h: [8, "M0-17V0M0-6q1-4 4-4t3.500 4V0"], i: [1.500, "M.500-10V0M.500-14.500v.100"], j: [3, "M2.500-10V3q0 3-3.500 3M2.500-14.500v.100"],
  l: [2.500, "M0-17V-2.500Q0 0 2.500 0"], m: [13, "M0-10V0M0-6q1-4 3.500-4T6.500-6V0M6.500-6q1-4 3.500-4T13-6V0"], n: [8, "M0-10V0M0-6q1-4 4-4t3.500 4V0"], o: [9, "M8-5" + RING], p: [9, "M0-10V6M8-5" + RING], q: [9, "M8-5" + RING + "M8-10V6"],
  r: [5.500, "M0-10V0M0-5.500q1-4.500 5-4.500"], s: [7, "M6.500-8.500Q5.500-10 3.500-10 .500-10 .500-7.700.500-5.600 3.500-5 7-4.400 7-2.300 7 0 3.700 0 1 0 0-1.800"], t: [6, "M2.500-15V-2.500Q2.500 0 5.500-.500M-.500-10H5.500"], u: [8, "M0-10V-4q0 4 3.500 4t4-4M7.500-10V0"], v: [8, "M0-10L4 0 8-10"], x: [7.500, "M0-10L7.500 0M7.500-10L0 0"], y: [8, "M0-10L4-.500M8-10L3 6"], z: [7.500, "M0-10H7L0 0H7.500"], "ó": [9, "M8-5" + RING + "M4-13L7-17"], "á": [9, "M8-5" + RING + "M8-10V0M4-13L7-17"],
  0: [10, "M9-8.500a4.500 8 0 1 0-9 0a4.500 8 0 1 0 9 0"], 1: [5, "M0-13L4.500-17V0"], 2: [9.500, "M.500-13.500Q1-17 5-17q4 0 4 4 0 3-9 13H9.500"], 3: [9, "M.500-15.500Q2-17 4.500-17 8.500-17 8.500-13 8.500-9.500 3.500-9.500 9-9.500 9-4.800 9 0 4.500 0 1 0 0-2.500"], 4: [10, "M7.500 0V-17L0-5H10"], 5: [9, "M8.500-17H1.500L.800-9.800Q2.500-11 4.800-11 9-11 9-5.500 9 0 4.500 0 1.500 0 0-2"], 6: [9, "M8-16.500Q0-15 0-5.500 0 0 4.500 0 9 0 9-5 9-9.500 4.800-9.500 1-9.500 0-5.500"], 7: [9, "M0-17H9L3 0"], 8: [9, "M4.500-9.500a3.700 3.750 0 1 1 .010 0a4.500 4.750 0 1 1-.010 0"], 9: [9, "M8.500-12.500a4.200 4.500 0 1 0-8.400 0a4.200 4.500 0 1 0 8.400 0Q8.500-3 3 0"],
  B: [9, "M0-17V0H4.500a4.500 4.500 0 1 0 0-9H0M4 -9a4 4 0 1 0 0-8H0"], T: [10, "M0-17H10M5-17V0"], K: [9, "M0-17V0M8.500-17L0-7M3-10L9 0"], M: [13, "M0 0V-17L6.500-5 13-17V0"], ",": [4.500, "M3.500-1.500L.500 5"], "+": [9, "M4.500-12V-3M0-7.500H9"], "×": [8, "M.500-11L7.500-4M7.500-11L.500-4"], " ": [5, ""],
};
const CAPITAL = 17;
const GAP = 4.4;
const paths = new Map<string, Path2D>();

function glyph(letter: string): Path2D {
  let path = paths.get(letter);
  if (!path) paths.set(letter, (path = new Path2D(STROKES[letter]?.[1] ?? "")));
  return path;
}

const known = (text: string) => [...text].filter((letter) => letter in STROKES);

export const fingerWidth = (text: string, size: number): number =>
  ((known(text).reduce((sum, letter) => sum + STROKES[letter]![0] + GAP, 0) - GAP) * size) / CAPITAL;

/** Escribe `text` con el dedo. `done` de 0 a 1 deja la frase a medias. */
export function writeFinger(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, width: number, done = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / CAPITAL, size / CAPITAL);
  ctx.lineWidth = (width * CAPITAL) / size;
  ctx.lineCap = ctx.lineJoin = "round";
  const letters = known(text);
  letters.slice(0, Math.ceil(letters.length * done)).forEach((letter, i) => {
    ctx.save();
    ctx.translate(0, Math.sin(i * 2.3) * 0.7);
    ctx.rotate(Math.sin(i * 1.7) * 0.035);
    ctx.stroke(glyph(letter));
    ctx.restore();
    ctx.translate(STROKES[letter]![0] + GAP, 0);
  });
  ctx.restore();
}
