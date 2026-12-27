import { describe, expect, it } from "vitest";
import { parseFrames } from "./frames.ts";
import { Line } from "./line.ts";
import { shapeOf } from "./shapes.ts";

/** Un cordel que cuelga las frases de `text` por orden, ya listo para rellenar. */
function hanging(text: string): Line {
  const frames = parseFrames(text);
  let i = 0;
  const line = new Line(() => frames[i++ % frames.length]!, (word, gap) => shapeOf(word)?.shape === gap);
  line.step(1);
  return line;
}
/** Deja pasar el tiempo y cuenta las veces que se cobra. */
function pass(line: Line, seconds: number): number {
  let paid = 0;
  for (let t = 0; t < seconds; t += 0.05) if (line.step(0.05)) paid++;
  return paid;
}
const words = (line: Line) => line.hung.map((h) => h?.word ?? null);

describe("colgar", () => {
  it("cada palabra va al hueco de su forma; las demás no sirven", () => {
    const line = hanging("No sabe {inf}, pero lo hace {ger}");
    expect([line.hang("leyendo"), line.hang("casa"), line.hang("besar")]).toEqual([1, null, 0]);
    expect(line.ready).toBe(true);
    expect(line.text).toBe("No sabe besar, pero lo hace leyendo");
  });
  it("en un hueco ocupado cambia la palabra, y de dos, la más antigua", () => {
    const line = hanging("Hay que {inf} antes de {inf}");
    line.hang("besar");
    line.step(0.1);
    line.hang("leer");
    line.step(0.1);
    line.hang("bailar");
    line.hang("comer");
    line.step(0.1);
    line.hang("dormir");
    expect(words(line)).toEqual(["comer", "dormir"]);
  });
  it("la misma palabra no ocupa los dos huecos", () => {
    const line = hanging("Hay que {inf} antes de {inf}");
    expect([line.hang("besar"), line.hang("besar")]).toEqual([0, null]);
  });
  it("se puede descolgar", () => {
    const line = hanging("Prohibido {inf}");
    line.hang("besar");
    expect([line.drop(0), line.drop(0), line.ready]).toEqual([true, false, false]);
  });
  it("la frase que empieza por un hueco lleva mayúscula", () => {
    const line = hanging("{inf} adelgaza");
    line.hang("besar");
    expect(line.text).toBe("Besar adelgaza");
  });
});

describe("leer", () => {
  it("a medias no se lee, y completa se cobra una sola vez aunque se insista", () => {
    const line = hanging("Hay que {inf} antes de {inf}\nProhibido {inf}");
    line.hang("besar");
    expect(line.read()).toBe(false);
    line.hang("leer");
    expect([line.read(), line.read()]).toEqual([true, false]);
    expect(line.hang("comer")).toBeNull();
    expect(pass(line, 5)).toBe(1);
    expect(line.phase).toBe("done");
    expect(line.read()).toBe(false);
    expect(pass(line, 20)).toBe(0);
    expect(line.frame.cards[0]).toBe("Prohibido");
    expect(words(line)).toEqual([null]);
  });
  it("va señalando cada trozo por orden y se salta los vacíos", () => {
    const line = hanging("¡{ger}! ¡Deja de {inf}!");
    line.hang("leyendo");
    line.hang("comer");
    line.read();
    const lit: number[] = [];
    while (line.phase === "read") {
      if (line.lit !== lit.at(-1)) lit.push(line.lit);
      line.step(0.02);
    }
    expect(lit).toEqual([-1, 1, 2, 3]);
  });
  it("leída, se guarda una vez; antes no", () => {
    const line = hanging("Hay que {inf} antes de {inf}");
    line.hang("besar");
    line.hang("leer");
    expect(line.keep()).toBeNull();
    line.read();
    pass(line, 5);
    expect(line.keep()).toEqual({ text: "Hay que besar antes de leer", words: 5 });
    expect(line.keep()).toBeNull();
    pass(line, 1.5);
    expect([line.open, line.kept]).toEqual([true, false]);
  });
  it("al publicar se queda sin palabras, aunque la estén leyendo", () => {
    const line = hanging("Prohibido {inf}\nNací para {inf}");
    line.hang("besar");
    line.read();
    line.step(0.5);
    line.reset();
    expect(pass(line, 30)).toBe(0);
    expect([words(line), line.text]).toEqual([[null], "Nací para …"]);
  });
});
