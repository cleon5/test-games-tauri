import type { Shape } from "./shapes.ts";

/** Los temas que puede pedir un hueco, con el nombre de su lista. */
export const THEMES = { animal: "Animales", comida: "Comida", color: "Colores", cuerpo: "Cuerpo", insulto: "Insultos de abuela" } as const;
export type Theme = keyof typeof THEMES;
export type Gap = Shape | Theme;
export const isTheme = (gap: Gap): gap is Theme => gap in THEMES;

/** Lo que se lee dentro de un hueco vacío. */
export const HINTS: Record<Gap, string> = {
  inf: "…ar …er …ir", ger: "…ando …iendo", masc: "…ado …ido", fem: "…ada …ida", plural: "…os",
  animal: "animal", comida: "comida", color: "color", cuerpo: "del cuerpo", insulto: "insulto",
};

/** Una frase con huecos. */
export interface Frame {
  /** El texto alrededor de los huecos: siempre uno más que ellos. */
  parts: string[];
  gaps: Gap[];
  /** Lo que va en cada cartel. Los signos sueltos cuelgan con la palabra del hueco: `pre` delante y `post` detrás. */
  cards: string[];
  pre: string[];
  post: string[];
}

/** Letras que caben en el cordel, sin contar los huecos, según cuántos haya. */
export const ROOM = [0, 38, 34];
/** Frases que tienen que pasar para que una se repita. */
export const REST = 40;

function parse(line: string): Frame | null {
  const bits = line.split(/\{(\w+)\}/);
  const parts = bits.filter((_, i) => i % 2 === 0);
  const gaps = bits.filter((_, i) => i % 2) as Gap[];
  if (!gaps.every((gap) => gap in HINTS) || parts.join("").length > (ROOM[gaps.length] ?? 0)) return null;
  const opens = (part: string) => /[¡¿]*$/.exec(part)![0];
  const closes = (part: string) => /^[,.:;!?]*/.exec(part)![0];
  return {
    parts, gaps,
    cards: parts.map((part, i) => part.slice(i ? closes(part).length : 0, i < gaps.length ? part.length - opens(part).length : undefined).trim()),
    pre: gaps.map((_, i) => opens(parts[i]!)),
    post: gaps.map((_, i) => closes(parts[i + 1]!)),
  };
}

/** Una frase por línea. Las que no se entienden o no caben se ignoran. */
export const parseFrames = (text: string): Frame[] =>
  text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map(parse).filter((f) => f !== null);

/** Elige una con huecos que se puedan llenar y que no haya salido hace poco; si todas han salido, la más antigua. */
export function chooseFrame(frames: Frame[], ready: ReadonlySet<Gap>, seen: readonly number[], random: () => number): number {
  const all = frames.map((_, i) => i);
  const able = all.filter((i) => frames[i]!.gaps.every((gap) => ready.has(gap)));
  const choices = able.length ? able : all;
  const recent = seen.slice(-REST);
  const fresh = choices.filter((i) => !recent.includes(i));
  if (fresh.length) return fresh[Math.floor(random() * fresh.length)]!;
  return choices.reduce((a, b) => (recent.lastIndexOf(a) <= recent.lastIndexOf(b) ? a : b));
}
