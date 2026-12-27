/** Partes de rojo, amarillo, azul, blanco y negro. */
export type Paint = readonly [number, number, number, number, number];
/** Color en OKLab: luz, verde-rojo, azul-amarillo. */
export type Lab = readonly [number, number, number];

export interface Color {
  lab: Lab;
  /** De 0 a 255, como lo pinta la pantalla. */
  rgb: readonly [number, number, number];
  css: string;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toScreen = (c: number) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
/** Evita el logaritmo de cero en pigmentos sin nada de un canal. */
const DARKEST = 0.004;

/** Logaritmo de la luz que refleja cada pigmento en rojo, verde y azul. */
const PIGMENTS = ["ee2b4f", "ffdc1a", "1487e6", "f7f2ea", "1f1a28"].map((hex) =>
  [0, 2, 4].map((i) => Math.log(Math.max(DARKEST, toLinear(parseInt(hex.slice(i, i + 2), 16) / 255)))),
);

/** Suma `size` partes de un pigmento. */
export const pour = (paint: Paint, pigment: number, size: number): Paint =>
  paint.map((part, i) => part + (i === pigment ? size : 0)) as unknown as Paint;

export const amount = (p: Paint): number => p.reduce((sum, part) => sum + part, 0);

/** Mezcla como la pintura: cada pigmento quita luz, y amarillo con azul da verde. */
export function mix(paint: Paint): Color {
  const total = amount(paint);
  const [r, g, b] = [0, 1, 2].map((channel) =>
    Math.exp(paint.reduce((sum, part, i) => sum + part * PIGMENTS[i]![channel]!, 0) / total),
  ) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const rgb = [toScreen(r), toScreen(g), toScreen(b)] as const;
  return {
    rgb,
    css: `rgb(${rgb.join(" ")})`,
    lab: [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ],
  };
}

export const distance = (a: Lab, b: Lab): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Cuánto se aleja del gris. */
export const vividness = (c: Lab): number => Math.hypot(c[1], c[2]);

/** De 0 a 1; a partir de media unidad de distancia ya no se parecen en nada. */
export const likeness = (a: Lab, b: Lab): number => Math.max(0, 1 - distance(a, b) / 0.5);

/** Lo que le falta a un color para parecerse a otro, empezando por lo que más. */
export function compass(from: Lab, to: Lab): string {
  const words = [["más luz", "menos luz"], ["más rojo", "más verde"], ["más amarillo", "más azul"]] as const;
  const gaps = words
    .map(([more, less], i) => ({ word: to[i]! > from[i]! ? more : less, size: Math.abs(to[i]! - from[i]!) }))
    .sort((a, b) => b.size - a.size);
  return gaps.filter((gap, i) => i === 0 || (i === 1 && gap.size > gaps[0]!.size / 2)).map((gap) => gap.word).join(" y ");
}
