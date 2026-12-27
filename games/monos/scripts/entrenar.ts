// Aprende de textos/quijote.txt y genera public/lectura2.bin y public/lectura3.bin.
// El texto viene de https://www.gutenberg.org/cache/epub/2000/pg2000.txt
import { readFileSync, writeFileSync } from "node:fs";
import { withoutAccents } from "../src/dictionary.ts";
import { SYMBOLS } from "../src/letters.ts";
import { trainModel } from "../src/writer.ts";

const book = readFileSync(new URL("../textos/quijote.txt", import.meta.url), "utf8");
const body = book.split(/^\*\*\* (?:START|END) OF.*$/m)[1];
if (!body) throw new Error("No encuentro el comienzo y el final del libro");
const codes = [...withoutAccents(body).replace(/[^a-zñ]+/g, " ")].map((c) => SYMBOLS.indexOf(c));
for (const order of [2, 3]) {
  const weights = trainModel(order, codes);
  writeFileSync(new URL(`../public/lectura${order}.bin`, import.meta.url), weights);
  console.log(`lectura${order}.bin: ${(weights.length / 1000).toFixed(0)} KB, de ${codes.length} letras`);
}
