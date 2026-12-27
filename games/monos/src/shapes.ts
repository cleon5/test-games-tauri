import { withoutAccents } from "./dictionary.ts";
import { SHAPES } from "./shapes.gen.ts";

/** La forma que pide un hueco: besar, besando, besado, besada, besos. */
export type Shape = "inf" | "ger" | "masc" | "fem" | "plural";

const known = new Map<string, { shape: Shape; display: string }>();
for (const [shape, words] of Object.entries(SHAPES)) {
  for (const display of words.split(" ")) known.set(withoutAccents(display), { shape: shape as Shape, display });
}

/** La forma de una palabra que sirve para las frases, y cómo se escribe; `null` si no sirve. */
export const shapeOf = (word: string): { shape: Shape; display: string } | null => known.get(withoutAccents(word)) ?? null;
