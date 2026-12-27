// Genera public/diccionario.bin y src/categories.gen.ts.
// Entradas editables: diccionario/bloqueadas.txt y categorias/*.txt
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Dictionary, encodeDictionary, withoutAccents } from "../src/dictionary.ts";
import { codeOf } from "../src/letters.ts";

const file = (path: string) => new URL(`../${path}`, import.meta.url);
const lines = (path: string) =>
  readFileSync(file(path), "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));

const INSULTS = "Insultos de abuela";
const CATEGORIES = [
  ["Animales", "animales"], ["Colores", "colores"], ["Comida", "comida"], ["Cuerpo", "cuerpo"],
  [INSULTS, "insultos-de-abuela"], ["Palíndromos", "palindromos"],
];

const words = createRequire(import.meta.url)("an-array-of-spanish-words") as string[];
const categories = CATEGORIES.map(([name, id]) => ({ name: name!, words: lines(`categorias/${id}.txt`) }));
const insults = categories.find((c) => c.name === INSULTS)!.words;
const bytes = encodeDictionary(words, lines("diccionario/bloqueadas.txt"), insults);
const dictionary = new Dictionary(bytes);

const missing = (word: string) => dictionary.find([...withoutAccents(word)].map(codeOf), 0, word.length) < 0;
const problems = categories.flatMap((c) => [
  ...c.words.filter(missing).map((w) => `${c.name}: «${w}» no está en el diccionario`),
  ...c.words.filter((w, i) => c.words.indexOf(w) !== i).map((w) => `${c.name}: «${w}» está repetida`),
]);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
writeFileSync(file("public/diccionario.bin"), bytes);
writeFileSync(
  file("src/categories.gen.ts"),
  `// Generado por scripts/preparar-diccionario.ts. Edita categorias/*.txt.\nexport const CATEGORIES = ${JSON.stringify(categories, null, 2)};\n`,
);
console.log(`${words.length} palabras de origen, ${dictionary.size} incluidas, ${(bytes.length / 1e6).toFixed(1)} MB`);
console.log(categories.map((c) => `${c.name} ${c.words.length}`).join(", "));
