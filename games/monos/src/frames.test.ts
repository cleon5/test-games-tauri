import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chooseFrame, isTheme, parseFrames, REST, THEMES, type Gap, type Theme } from "./frames.ts";

const source = readFileSync(new URL("../frases/plantillas.txt", import.meta.url), "utf8");
const frames = parseFrames(source);
const themes = new Set(Object.keys(THEMES) as Theme[]);
const everything = new Set<Gap>([...themes, "inf", "ger", "masc", "fem", "plural"]);

describe("las plantillas", () => {
  it("se leen todas las del archivo, sin repetir", () => {
    const written = source.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
    expect(frames).toHaveLength(written.length);
    expect(new Set(written).size).toBe(written.length);
    expect(frames.length).toBeGreaterThanOrEqual(120);
    expect(frames.filter((f) => f.gaps.every(isTheme)).length).toBeGreaterThan(REST);
  });
  it("una línea mal escrita se ignora y las demás valen", () => {
    const text = "Hola {inf}\n# nota\nHola {verbo}\nSin huecos\n{inf} {ger} {fem}\nEsta frase es tan larga que no cabe en el cordel {inf}\r\nAdiós {ger}";
    expect(parseFrames(text).map((f) => f.parts[0])).toEqual(["Hola ", "Adiós "]);
  });
  it("los signos sueltos van con la palabra de su hueco", () => {
    expect(parseFrames("¡{insulto}! ¡Deja de {inf}!")[0]).toMatchObject({ cards: ["", "¡Deja de", ""], pre: ["¡", ""], post: ["!", "!"] });
    expect(parseFrames("No sabe {inf}, pero lo hace {ger}")[0]).toMatchObject({ cards: ["No sabe", "pero lo hace", ""], post: [",", ""] });
  });
});

describe("elegir frase", () => {
  const random = () => Math.random();
  it("solo salen las que se pueden llenar", () => {
    for (let i = 0; i < 200; i++) {
      expect(frames[chooseFrame(frames, themes, [], random)]!.gaps.every(isTheme)).toBe(true);
      expect(frames[chooseFrame(frames, new Set<Gap>([...themes, "inf"]), [], random)]!.gaps).not.toContain("ger");
    }
  });
  it("ninguna se repite hasta que han salido otras 40", () => {
    const seen: number[] = [];
    for (let i = 0; i < 400; i++) {
      const next = chooseFrame(frames, everything, seen, random);
      expect(seen.slice(-REST)).not.toContain(next);
      seen.push(next);
    }
  });
  it("si todas han salido hace poco, repite la más antigua", () => {
    const few = parseFrames("Uno {animal}\nDos {animal}\nTres {animal}\nCuatro {ger}");
    expect(chooseFrame(few, themes, [1, 0, 2], random)).toBe(1);
    expect(chooseFrame(few, themes, [1, 0, 2, 1], random)).toBe(0);
  });
});
