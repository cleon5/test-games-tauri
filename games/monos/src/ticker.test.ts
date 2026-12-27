import { describe, expect, it } from "vitest";
import type { Match } from "./detector.ts";
import { SYMBOLS } from "./letters.ts";
import { Ticker } from "./ticker.ts";

const codes = (text: string) => [...text].map((c) => SYMBOLS.indexOf(c));
const match = (start: number, word: string): Match => ({ start, length: word.length, word, display: word, pay: 1, first: false });
/** Enseña durante `seconds` y junta el texto y las palabras con lo que se ve en su sitio. */
const watch = (ticker: Ticker, seconds: number) => {
  let text = "";
  const words: Match[] = [];
  for (let i = 0; i < seconds * 10; i++) {
    const shown = ticker.advance(0.1);
    text += shown.codes.map((c) => SYMBOLS[c]).join("");
    words.push(...shown.matches);
  }
  return { text, seen: words.map((m) => [m.word, text.slice(m.start, m.start + m.length)]) };
};

describe("ticker", () => {
  it("con pocos monos enseña todo, y la palabra aparece al completarse", () => {
    const ticker = new Ticker(20);
    ticker.write(0, codes("xxmar"), [match(2, "mar")]);
    ticker.write(5, codes("iposa"), [match(2, "mariposa")]);
    expect(watch(ticker, 2)).toEqual({ text: "xxmariposa", seen: [["mar", "mar"], ["mariposa", "mariposa"]] });
  });

  it("une palabras escritas en trozos seguidos", () => {
    const ticker = new Ticker(20);
    ticker.write(0, codes("xxca"), []);
    const first = watch(ticker, 1).text;
    ticker.write(4, codes("sa"), [match(2, "casa")]);
    const shown = ticker.advance(1);
    expect(first).toBe("xxca");
    expect(shown.matches.map((m) => m.start)).toEqual([2]);
  });

  it("con muchos monos salta al trozo de la palabra más larga y no pasa de su velocidad", () => {
    const ticker = new Ticker(20);
    const text = `${"x".repeat(500)}sol${"x".repeat(500)}mariposa${"x".repeat(900)}`;
    ticker.write(0, codes(text), [match(500, "sol"), match(1003, "mariposa")]);
    const { text: shown, seen } = watch(ticker, 1);
    expect(shown.length).toBeLessThanOrEqual(21);
    const rest = watch(ticker, 3);
    expect(shown + rest.text).toContain("mariposa");
    expect([...seen, ...rest.seen].map((s) => s[0])).toEqual(["mariposa"]);
  });

  it("aguanta miles de letras por segundo durante minutos y siempre ilumina en su sitio", () => {
    const ticker = new Ticker(20);
    let at = 0;
    let shown = "";
    const words: Match[] = [];
    for (let i = 0; i < 1200; i++) {
      const block = `${"x".repeat(200)}casa${"x".repeat(150)}`;
      ticker.write(at, codes(block), [match(at + 200, "casa")]);
      at += block.length;
      const { codes: c, matches } = ticker.advance(0.1);
      shown += c.map((code) => SYMBOLS[code]).join("");
      words.push(...matches);
    }
    expect(shown.length).toBeGreaterThan(2000);
    expect(shown.length).toBeLessThanOrEqual(2420);
    expect(words.length).toBeGreaterThan(20);
    for (const m of words) expect(shown.slice(m.start, m.start + m.length)).toBe("casa");
  });

  it("sigue tras un salto en la cinta, como al volver de una ausencia", () => {
    const ticker = new Ticker(20);
    ticker.write(0, codes("abc"), []);
    watch(ticker, 1);
    ticker.write(200_003, codes("xsol"), [match(200_004, "sol")]);
    const { codes: c, matches } = ticker.advance(1);
    expect(c.length).toBe(4);
    expect(matches[0]!.start).toBe(4);
  });

  it("al empezar otro libro olvida lo que faltaba por enseñar", () => {
    const ticker = new Ticker(20);
    ticker.write(0, codes("casa".repeat(12)), [match(40, "casa")]);
    ticker.advance(0.5);
    ticker.clear();
    ticker.write(48, codes("xsol"), [match(49, "sol")]);
    const { codes: c, matches } = ticker.advance(1);
    expect(c.map((code) => SYMBOLS[code]).join("")).toBe("xsol");
    expect(matches.map((m) => [m.start, m.length])).toEqual([[11, 3]]);
  });
});
