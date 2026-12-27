import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { CATEGORIES } from "../src/categories.gen.ts";
import { Dictionary } from "../src/dictionary.ts";
import { RATES } from "../src/rates.gen.ts";
import type { Assets } from "../src/sim.ts";
import { ReadingModel } from "../src/writer.ts";

const read = (name: string) => readFileSync(new URL(`../public/${name}`, import.meta.url));

export const assets = (): Assets => ({
  dictionary: new Dictionary(read("diccionario.bin")),
  models: { two: new ReadingModel(2, read("lectura2.bin")), three: new ReadingModel(3, read("lectura3.bin")) },
  categories: CATEGORIES,
  rates: RATES,
});

export function generator(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const option = (name: string): string | undefined =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

/** Lanza este mismo script varias veces a la vez y junta sus respuestas JSON. */
export function fork<T>(script: string, argSets: string[][]): Promise<T[]> {
  return Promise.all(
    argSets.map(
      (args) =>
        new Promise<T>((resolve, reject) => {
          const child = spawn(process.execPath, [...process.execArgv, script, ...args], { stdio: ["ignore", "pipe", "inherit"] });
          let out = "";
          child.stdout.on("data", (d) => (out += d));
          child.on("exit", (code) => (code === 0 ? resolve(JSON.parse(out) as T) : reject(new Error(`${args}: código ${code}`))));
        }),
    ),
  );
}
