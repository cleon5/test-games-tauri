// Genera src/shapes.gen.ts: las palabras del Quijote que sirven para rellenar un hueco de frase, por su forma.
// Entradas editables: frases/quitar.txt, con las que no son lo que parecen, y frases/plurales.txt.
import { readFileSync, writeFileSync } from "node:fs";
import { Dictionary, MAX_LENGTH, MIN_LENGTH, withoutAccents } from "../src/dictionary.ts";
import { codeOf } from "../src/letters.ts";

const file = (path: string) => new URL(`../${path}`, import.meta.url);
/** Con menos apariciones salen nombres raros y castellano viejo. */
const ENOUGH = 3;
/** La primera que encaja gana. */
const ENDINGS: [string, RegExp][] = [
  ["inf", /^.{2,}[aei]r$/], ["ger", /^.{2,}(ando|iendo|yendo)$/], ["masc", /^.{2,}(ado|ido)$/], ["fem", /^.{2,}(ada|ida)$/],
];

const dictionary = new Dictionary(readFileSync(file("public/diccionario.bin")));
const known = (plain: string) => plain.length >= MIN_LENGTH && plain.length <= MAX_LENGTH && dictionary.find([...plain].map(codeOf), 0, plain.length) >= 0;
const list = (path: string) => readFileSync(file(path), "utf8").split(/\r?\n/).filter((l) => !l.startsWith("#")).join(" ").split(/\s+/).filter(Boolean);
const out = new Set(list("frases/quitar.txt").map(withoutAccents));

/** Cuántas veces sale cada palabra con cada tilde. */
const spelled = new Map<string, Map<string, number>>();
for (const word of readFileSync(file("textos/quijote.txt"), "utf8").toLowerCase().match(/[a-záéíóúüñ]+/g)!) {
  const plain = withoutAccents(word);
  const forms = spelled.get(plain) ?? new Map<string, number>();
  forms.set(word, (forms.get(word) ?? 0) + 1);
  spelled.set(plain, forms);
}

const shapes = Object.fromEntries(ENDINGS.map(([shape]) => [shape, [] as string[]]));
for (const [plain, forms] of [...spelled].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const total = [...forms.values()].reduce((a, b) => a + b, 0);
  if (total < ENOUGH || out.has(plain) || !known(plain)) continue;
  const shape = ENDINGS.find(([, ending]) => ending.test(plain))?.[0];
  if (shape) shapes[shape]!.push([...forms].sort((a, b) => b[1] - a[1])[0]![0]);
}
// Los plurales se eligen a mano: por la terminación entrarían adjetivos y pronombres.
shapes.plural = list("frases/plurales.txt");
const strange = shapes.plural.filter((word, i, all) => !known(withoutAccents(word)) || all.indexOf(word) !== i);
if (strange.length) {
  console.error(`Repetidas o fuera del diccionario: ${strange.join(" ")}`);
  process.exit(1);
}
const lines = Object.entries(shapes).map(([shape, words]) => `  ${shape}: "${words.join(" ")}",`);
writeFileSync(file("src/shapes.gen.ts"), `// Generado por scripts/preparar-formas.ts. Edita frases/quitar.txt y frases/plurales.txt.\nexport const SHAPES = {\n${lines.join("\n")}\n};\n`);
console.log(Object.entries(shapes).map(([shape, words]) => `${shape} ${words.length}`).join(", "));
