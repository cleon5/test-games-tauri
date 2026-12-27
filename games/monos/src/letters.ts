export const ALPHABET = "abcdefghijklmnñopqrstuvwxyz";

const CODES = new Map([...ALPHABET].map((letter, code) => [letter, code]));
export const codeOf = (letter: string): number => CODES.get(letter) ?? -1;

/** Frecuencia aproximada de cada letra en español, en % y en el orden de ALPHABET. */
const SPANISH = [
  12.53, 1.42, 4.68, 5.86, 13.68, 0.69, 1.01, 0.7, 6.25, 0.44, 0.02, 4.97, 3.15, 6.71, 0.31, 8.68, 2.51, 0.88, 6.87,
  7.98, 4.63, 3.93, 0.9, 0.01, 0.22, 0.9, 0.52,
];
const TOTAL = SPANISH.reduce((a, b) => a + b, 0);

export function uniformLetter(random: number): number {
  return Math.floor(random * ALPHABET.length);
}

export function spanishLetter(random: number): number {
  let rest = random * TOTAL;
  for (let code = 0; code < SPANISH.length; code++) {
    rest -= SPANISH[code]!;
    if (rest < 0) return code;
  }
  return 0;
}

/** El espacio va detrás del alfabeto: ninguna palabra del diccionario lo contiene. */
export const SPACE = ALPHABET.length;
export const SYMBOLS = `${ALPHABET} `;
