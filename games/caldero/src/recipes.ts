import type { Shares } from "./brew.ts";

export type WitchId = "retama" | "centella" | "bruma";
export const WITCH_IDS: readonly WitchId[] = ["retama", "centella", "bruma"];
export type EffectId =
  | "humo" | "luz" | "nieve" | "barba" | "sapo" | "flota"
  | "fuego" | "risa" | "brote" | "pez" | "gemela" | "siesta"
  | "encoge" | "estira" | "reves" | "rombos"
  | "calabaza" | "sombra" | "volador" | "plumas"
  | "ausente" | "cohete" | "oro" | "luna";

/** Medidas de roja, amarilla y azul que se echan juntas. */
export type Batch = readonly [red: number, yellow: number, blue: number];
/** Cómo se prepara. Cambia lo que tarda y lo que paga. */
export type Kind = "pura" | "mezcla" | "media" | "veta" | "tresvetas" | "doble" | "seis" | "luzcolor" | "luz";

export interface Recipe {
  id: string;
  /** Desde qué luna se puede preparar. */
  moon: number;
  name: string;
  /** Lo que pide, en el orden de los colores: roja, amarilla, azul, naranja, verde, morada y luz. */
  shares: Shares;
  /** Lo que se echa. Con dos tandas, la segunda va cuando la primera ya se ha mezclado. */
  steps: readonly Batch[];
  kind: Kind;
  who: WitchId;
  effect: EffectId;
  verse: readonly [string, string];
}

const ROWS: readonly [moon: number, kind: Kind, id: string, name: string, shares: Shares, steps: Recipe["steps"], who: WitchId, effect: EffectId, verse: Recipe["verse"]][] = [
  [1, "mezcla", "naranja", "Barba de un rato", [0.1, 0.1, 0, 0.8, 0, 0, 0], [[2, 2, 0]], "centella", "barba", ["Con la naranja, a Centella", "la barba ya la atropella."]],
  [1, "mezcla", "verde", "Croar de oído", [0, 0.1, 0.1, 0, 0.8, 0, 0], [[0, 2, 2]], "retama", "sapo", ["Retama bebió la verde:", "reta a los sapos y pierde."]],
  [1, "mezcla", "morada", "Pies de pluma", [0.1, 0, 0.1, 0, 0, 0.8, 0], [[2, 0, 2]], "bruma", "flota", ["Bruma probó la morada:", "hay que tenerla amarrada."]],
  [1, "pura", "roja", "Guindilla mansa", [1, 0, 0, 0, 0, 0, 0], [[3, 0, 0]], "centella", "humo", ["Probó Centella la roja", "y ahora humea si se moja."]],
  [1, "pura", "amarilla", "Bostezo de sol", [0, 1, 0, 0, 0, 0, 0], [[0, 3, 0]], "retama", "luz", ["Retama, con la amarilla,", "da más luz que una bombilla."]],
  [1, "pura", "azul", "Relente", [0, 0, 1, 0, 0, 0, 0], [[0, 0, 3]], "bruma", "nieve", ["Bebió Bruma la azulada", "y en su sombrero, nevada."]],

  [2, "media", "brasa", "Chispa suelta", [0.5, 0, 0, 0.5, 0, 0, 0], [[3, 1, 0]], "centella", "fuego", ["Cada vez que estornudaba,", "Centella un pajar quemaba."]],
  [2, "media", "miel", "Risa floja", [0, 0.5, 0, 0.5, 0, 0, 0], [[1, 3, 0]], "retama", "risa", ["Le entró a Retama la risa", "y ahora tiembla la cornisa."]],
  [2, "media", "prado", "Brote", [0, 0.5, 0, 0, 0.5, 0, 0], [[0, 3, 1]], "retama", "brote", ["Retama bebió un traguito", "y es jardín su sombrerito."]],
  [2, "media", "charca", "Agua de charca", [0, 0, 0.5, 0, 0.5, 0, 0], [[0, 1, 3]], "bruma", "pez", ["Bruma lleva en el sombrero", "un pez que llegó primero."]],
  [2, "media", "vino", "Doble o nada", [0.5, 0, 0, 0, 0, 0.5, 0], [[3, 0, 1]], "centella", "gemela", ["Bebió Centella, y salieron", "dos, y las dos discutieron."]],
  [2, "media", "noche", "Siesta honda", [0, 0, 0.5, 0, 0, 0.5, 0], [[1, 0, 3]], "bruma", "siesta", ["Bruma se durmió de pie", "y ronca pompas de té."]],

  [3, "veta", "ascua", "Medio palmo", [0.45, 0.45, 0, 0.1, 0, 0, 0], [[4, 4, 0]], "centella", "encoge", ["Centella encogió de un trago:", "cabe en la bota de un mago."]],
  [3, "veta", "trigal", "Vistas al campanario", [0, 0.45, 0.45, 0, 0.1, 0, 0], [[0, 4, 4]], "retama", "estira", ["Retama estiró el pescuezo", "y da a las nubes un beso."]],
  [3, "veta", "mora", "Patas arriba", [0.45, 0, 0.45, 0, 0, 0.1, 0], [[4, 0, 4]], "bruma", "reves", ["Bruma se volvió al revés:", "saluda usando los pies."]],
  [3, "tresvetas", "arlequin", "Traje de rombos", [0.3, 0.3, 0.3, 0.03, 0.03, 0.04, 0], [[2, 2, 2]], "retama", "rombos", ["Retama salió de rombos", "y la aplauden con los bombos."]],

  [4, "doble", "calabaza", "Cabeza hueca", [0, 0.08, 0.04, 0.46, 0.42, 0, 0], [[2, 2, 0], [0, 2, 2]], "centella", "calabaza", ["Centella lleva a la plaza", "cabeza de calabaza."]],
  [4, "doble", "sombra", "Sin sombra", [0, 0, 0.1, 0.06, 0.44, 0.4, 0], [[0, 2, 2], [2, 0, 2]], "bruma", "sombra", ["Se fue la sombra de Bruma,", "más ligera que una pluma."]],
  [4, "doble", "viento", "Se lo llevó el viento", [0.1, 0.04, 0, 0.4, 0, 0.46, 0], [[2, 0, 2], [2, 2, 0]], "retama", "volador", ["El sombrero de Retama", "vuela, y nunca más la llama."]],
  [4, "seis", "pavo", "Pavo real", [0.19, 0.16, 0.22, 0.2, 0.14, 0.09, 0], [[2, 2, 2]], "centella", "plumas", ["A Centella, de repente,", "le salió un pavo en la frente."]],

  [5, "luzcolor", "ausente", "Ausente", [0, 0, 0.4, 0, 0.05, 0.05, 0.5], [[1, 1, 0], [0, 0, 5]], "bruma", "ausente", ["De Bruma queda el sombrero", "y un suspiro en el perchero."]],
  [5, "luzcolor", "cohete", "Ida y vuelta", [0.4, 0, 0, 0.05, 0, 0.05, 0.5], [[0, 1, 1], [5, 0, 0]], "centella", "cohete", ["Centella salió lanzada", "y volvió recién peinada."]],
  [5, "luzcolor", "oro", "Baño de oro", [0, 0.4, 0, 0.05, 0.05, 0, 0.5], [[1, 0, 1], [0, 5, 0]], "retama", "oro", ["Retama se quedó de oro", "y el gato cuida el tesoro."]],
  [5, "luz", "luna", "Visita ilustre", [0, 0, 0.1, 0.08, 0.06, 0.05, 0.71], [[2, 2, 0], [0, 0, 4]], "bruma", "luna", ["Bajó la luna a mirar", "y pidió para llevar."]],
];
export const RECIPES: readonly Recipe[] = ROWS.map(([moon, kind, id, name, shares, steps, who, effect, verse]) => ({ moon, kind, id, name, shares, steps, who, effect, verse }));

/** Las vetas se estropean si se remueven. */
export const isStill = ({ kind }: Pick<Recipe, "kind">): boolean => kind === "veta" || kind === "tresvetas";
/** Todas las medidas juntas. */
export const totalOf = ({ steps }: Pick<Recipe, "steps">): Batch =>
  steps.reduce<[number, number, number]>((sum, batch) => [sum[0] + batch[0], sum[1] + batch[1], sum[2] + batch[2]], [0, 0, 0]);
/** Cada color sale de una comida: roja, amarilla y azul. */
export const FOODS = [["tomate", "tomates"], ["limón", "limones"], ["arándano", "arándanos"]] as const;
const inWords = (batch: Batch): string => batch.flatMap((n, i) => (n ? [`${n} ${FOODS[i]![n === 1 ? 0 : 1]}`] : [])).join(", ").replace(/, (?=[^,]*$)/, " y ");
/** La receta, dicha: qué echar y cuándo remover. */
export function sayRecipe(recipe: Recipe): string {
  const [first, second] = recipe.steps;
  if (isStill(recipe)) return `${inWords(first!)}, cada cosa por su lado. Sin remover.`;
  if (recipe.kind === "pura") return `${inWords(first!)}, y nada más.`;
  return second ? `${inWords(first!)}, y remueve. Cuando esté mezclado, ${inWords(second)}, y remueve.` : `${inWords(first!)}, y remueve.`;
}
/** La luna en la que un color y su opuesto dan luz. */
export const FULL_MOON = 5;

export const recipeOf = (id: string): Recipe | undefined => RECIPES.find((r) => r.id === id);

export type Stars = 1 | 2 | 3;
const STARS = [0.75, 0.85, 0.95];
/** Parte del caldero que hace falta para llenar una botella. */
export const ENOUGH = 0.35;

/** Cuánto se parece, de 0 a 1. */
export const match = (shares: Shares, recipe: Pick<Recipe, "shares">): number =>
  1 - shares.reduce((sum, share, i) => sum + Math.abs(share - recipe.shares[i]!), 0) / 2;

/** Qué poción es. `null` es un mejunje. */
export function judge(shares: Shares, moon: number): { recipe: Recipe; stars: Stars } | null {
  let [best, how] = [RECIPES[0]!, 0];
  for (const recipe of RECIPES) {
    const close = recipe.moon <= moon ? match(shares, recipe) : 0;
    if (close > how) [best, how] = [recipe, close];
  }
  const stars = STARS.filter((least) => how >= least).length;
  return stars && shares.some((s) => s > 0) ? { recipe: best, stars: stars as Stars } : null;
}
