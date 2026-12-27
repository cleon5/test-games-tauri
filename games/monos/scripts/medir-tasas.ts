// Mide la tinta media por letra de cada peldaño, con todas las palabras ya conocidas,
// y genera src/rates.gen.ts. Uso: pnpm --filter monos medir [--letras=30000000]
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Detector } from "../src/detector.ts";
import { PhraseFinder } from "../src/phrases.ts";
import { Writer } from "../src/writer.ts";
import { assets, fork, generator, option } from "./common.ts";

const letters = Number(option("letras") ?? 30_000_000);
const rung = option("peldano");

if (rung !== undefined) {
  const { dictionary, models } = assets();
  const known = { has: () => true, add: () => known } as unknown as Set<string>;
  const detector = new Detector(dictionary, known);
  const finder = new PhraseFinder(dictionary);
  const writer = new Writer(models);
  const random = generator(Number(rung) + 1);
  const tenths: number[] = [];
  let phrases = 0;
  for (let part = 0; part < 10; part++) {
    let ink = 0;
    for (let i = 0; i < letters / 10; i++) {
      const code = writer.next(Number(rung), random);
      ink += detector.push(code)?.pay ?? 0;
      if (finder.push(code)?.words === 2) phrases++;
    }
    tenths.push(ink / (letters / 10));
  }
  console.log(JSON.stringify({ tenths, phrases: (phrases / letters) * 1e6 }));
} else {
  const results = await fork<{ tenths: number[]; phrases: number }>(
    fileURLToPath(import.meta.url),
    [0, 1, 2, 3, 4, 5].map((n) => [`--peldano=${n}`, `--letras=${letters}`]),
  );
  const rates = results.map((r) => Number((r.tenths.reduce((a, b) => a + b) / 10).toPrecision(3)));
  results.forEach((r, i) =>
    console.log(
      `peldaño ${i}: ${rates[i]} de tinta por letra (décimas partes: ${Math.min(...r.tenths).toPrecision(3)} a ${Math.max(...r.tenths).toPrecision(3)}), ${r.phrases.toFixed(0)} frases por millón`,
    ),
  );
  writeFileSync(
    new URL("../src/rates.gen.ts", import.meta.url),
    `// Generado por scripts/medir-tasas.ts con ${letters} letras por peldaño.\nexport const RATES = [${rates.join(", ")}];\n`,
  );
}
