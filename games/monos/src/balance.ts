export type UpgradeId = "mono" | "cafe" | "tinta" | "escritura";

export interface Upgrade {
  name: string;
  effect: string;
  base: number;
  growth: number;
}

export const UPGRADES: Record<Exclude<UpgradeId, "escritura">, Upgrade> = {
  mono: { name: "Contratar mono", effect: "+1 mono", base: 10, growth: 1.15 },
  cafe: { name: "Café", effect: "+25 % de velocidad", base: 50, growth: 1.5 },
  tinta: { name: "Tinta china", effect: "+10 % de tinta por palabra", base: 100, growth: 1.25 },
};

/** Peldaños de escritura, en orden. El nivel 0 es teclear sin más. */
export const RUNGS = [
  { name: "Teclado español", effect: "Más e, a y o: más palabras", cost: 150 },
  { name: "Barra espaciadora", effect: "Salen frases; las palabras valen ×4", cost: 1e7 },
  { name: "Clases de sílabas", effect: "Escriben «pa», «tro», «mie»", cost: 5e7 },
  { name: "Lectura", effect: "Aprenden de Don Quijote", cost: 5e9 },
  { name: "Gran lectura", effect: "Releen a Don Quijote: casi español", cost: 1e11 },
];
export const UPGRADE_IDS: UpgradeId[] = ["mono", "cafe", "tinta", "escritura"];

export const LETTERS_PER_SECOND = 2;
export const FIRST_TIME_BONUS = 10;
export const GOLDEN_LENGTH = 7;
export const SPACE_BAR_BONUS = 4;
export const CATEGORY_BONUS = 0.1;
export const LONG_WORD = { length: 10, goal: 50 };
export const BOARD_SIZE = 10;
export const PHRASE_SECONDS = 60;
/** Cada punto de fama da +10 % de tinta para siempre. */
export const FAME_BONUS = 0.1;
export const PUBLISH = { minWords: 60_000, wordsPerPoint: 2000, freeLetters: 10 };

/**
 * Lo que da jugar, en segundos de producción media. Tiempos en segundos. Medido con `simular --activo`:
 * jugando sin parar se llega un 59 % antes a «Gran lectura» y un 53 % antes al primer libro.
 */
export const BUBBLE = { every: 2.4, pays: 0.48 };
/**
 * El cordel. `least`: lo mínimo por hueco, para que la primera frase ya luzca. `share`: qué parte de las palabras que flotan son para la frase; con la lora esperando, `sharedWithOrder`.
 * Leerla paga `pays` por hueco si sus palabras tienen `letters` letras, y en proporción si tienen más o menos.
 */
export const LINE = { share: 0.5, sharedWithOrder: 0.25, pays: 12, letters: 6, least: 4 };
export const STREAK = { lasts: 3, max: 5 };
export const ORDER = { every: 180, monkeys: 5, lasts: 50, words: 3, share: 0.35, pays: 135, bananas: 2 };
export const THIEF = { every: [120, 180], pays: 90 } as const;
export const NAP = { every: [60, 120], pays: 15 } as const;
export const BANANA = { max: 5, start: 3, refill: 20, frenzy: 12, monkeys: 2 };
/** Lo que toca un mono lanzado vale el doble. */
export const THROWN = 2;

const PRIZES = [1, 5, 25, 120, 600, 3000, 15_000];

/** Tinta por una palabra de `length` letras (3 o más). */
export function prize(length: number): number {
  return length <= 9 ? PRIZES[length - 3]! : 15_000 * 5 ** (length - 9);
}

/** Fama por publicar un libro con `words` palabras distintas; 0 si aún no llega al mínimo. */
export function fameFor(words: number, longestLength: number): number {
  const { minWords, wordsPerPoint, freeLetters } = PUBLISH;
  if (words < minWords) return 0;
  return 1 + Math.floor((words - minWords) / wordsPerPoint) + Math.max(0, longestLength - freeLetters);
}

/** Con cuántas palabras llega el siguiente punto de fama. */
export function nextPointAt(words: number): number {
  const { minWords, wordsPerPoint } = PUBLISH;
  return words < minWords ? minWords : minWords + wordsPerPoint * (Math.floor((words - minWords) / wordsPerPoint) + 1);
}

/** Costo del siguiente nivel, o `null` si no hay más. */
export function cost(id: UpgradeId, level: number): number | null {
  if (id === "escritura") return RUNGS[level]?.cost ?? null;
  const { base, growth } = UPGRADES[id];
  return Math.ceil(base * growth ** level - 1e-9);
}
