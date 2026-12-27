import { SHAPES, THEMES } from "./palabras.gen.ts";

export type Shape = "inf" | "ger" | "masc" | "fem" | "plural";
export type Theme = "animal" | "comida" | "color" | "insulto";
export type Gap = Shape | Theme;
/** `cards`: lo que va en cada cartel; los signos sueltos (`pre`, `post`) se cuelgan con la palabra de su hueco. */
export interface Frame { parts: string[]; gaps: Gap[]; cards: string[]; pre: string[]; post: string[] }

const TEXT = `
Mi jefe tiene cara de {animal}
Helado con sabor a {animal}
No es amor, es {comida}
Aquí yace un {insulto}. Murió {ger}
Receta de la abuela: {comida} con {animal}
Mi psicólogo es un {animal} {color}
Prohibido {inf} después de las diez
Hay que {inf} antes de {inf}
El doctor me ha prohibido {inf}
Mi abuela no sabe {inf}, pero lo hace {ger}
Se vende burro {masc}, poco uso
Perdí las llaves {ger} en el baño
Busco piso con vecinos {plural}
Dos {plural} por el precio de uno
La sopa está {fem} otra vez
Hoy ya he {masc} dos veces
Llegué tarde por culpa de unos {plural}
Se busca {animal} que sepa {inf}
El rey ha muerto {ger}
Me han {masc} en la cola del pan
¡{insulto}! ¡Deja de {inf}!
`;
export const FRAMES: Frame[] = TEXT.trim().split("\n").map((line) => {
  const bits = line.split(/\{(\w+)\}/);
  const parts = bits.filter((_, i) => i % 2 === 0), gaps = bits.filter((_, i) => i % 2) as Gap[];
  const opens = (part: string) => /[¡¿]*$/.exec(part)![0], closes = (part: string) => /^[,.!?]*/.exec(part)![0];
  const cards = parts.map((part, i) => part.slice(i ? closes(part).length : 0, i < gaps.length ? part.length - opens(part).length : undefined).trim());
  return { parts, gaps, cards, pre: gaps.map((_, i) => opens(parts[i]!)), post: gaps.map((_, i) => closes(parts[i + 1]!)) };
});
const THEMED = new Set<Gap>(["animal", "comida", "color", "insulto"]);
export const isTheme = (gap: Gap): gap is Theme => THEMED.has(gap);
export const easy = (frame: Frame): boolean => frame.gaps.every(isTheme);

/** Lo que pide el hueco vacío, escrito dentro. */
export const HINT: Record<Gap, string> = {
  inf: "…ar …er …ir", ger: "…ando …iendo", masc: "…ado …ido", fem: "…ada …ida", plural: "…os",
  animal: "animal", comida: "comida", color: "color", insulto: "insulto",
};
export const wordsFor = (gap: Gap): string[] => (isTheme(gap) ? THEMES[gap] : SHAPES[gap]);
const sets = new Map(Object.keys(HINT).map((gap) => [gap as Gap, new Set(wordsFor(gap as Gap))]));
export const fits = (word: string, gap: Gap): boolean => sets.get(gap)!.has(word);
export const FILLER = SHAPES.otras, SHORT = SHAPES.cortas;
