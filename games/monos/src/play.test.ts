import { describe, expect, it } from "vitest";
import { BANANA, ORDER, THIEF, type UpgradeId } from "./balance.ts";
import { CATEGORIES } from "./categories.gen.ts";
import { Dictionary, encodeDictionary } from "./dictionary.ts";
import { parseFrames, type Gap } from "./frames.ts";
import { SYMBOLS } from "./letters.ts";
import { chooseOrder, fits, say, type Order } from "./orders.ts";
import { Play } from "./play.ts";
import { Game } from "./sim.ts";
import { ReadingModel, trainModel } from "./writer.ts";

const codes = [..."aaaa aaaa aaaa"].map((c) => SYMBOLS.indexOf(c));
const model = (order: 2 | 3) => new ReadingModel(order, trainModel(order, codes));
const zero = () => 0;
/** Tasa 1 y sin mejoras: cada mono da 2 de tinta por segundo. */
function setup(levels: Partial<Record<UpgradeId, number>>, random = zero, frames = "La sopa está {fem}") {
  const game = new Game({
    dictionary: new Dictionary(encodeDictionary(["sol"], [], [])),
    models: { two: model(2), three: model(3) },
    categories: [],
    rates: [1, 1, 1, 1, 1, 1],
  });
  Object.assign(game.levels, levels);
  return { game, play: new Play(game, CATEGORIES, parseFrames(frames), random) };
}
const animals: Order = { kind: "theme", name: "Animales", words: ["gato", "foca"] };

describe("cazar", () => {
  it("la racha sube hasta ×5 y se pierde a los 3 segundos", () => {
    const { play } = setup({ mono: 9 });
    const streaks = Array.from({ length: 6 }, () => (play.step(1, [], true), play.catchWord("casa", false).streak));
    expect(streaks).toEqual([1, 2, 3, 4, 5, 5]);
    play.step(3.1, [], true);
    expect(play.streak).toBe(0);
    expect(play.catchWord("casa", false).streak).toBe(1);
  });
  it("paga medio segundo por racha, y el doble con un mono", () => {
    const { play, game } = setup({ mono: 9 });
    expect(play.catchWord("casa", false).ink.toNumber()).toBeCloseTo(9.6);
    expect(play.catchWord("casa", true).ink.toNumber()).toBeCloseTo(38.4);
    expect(game.ink.toNumber()).toBeCloseTo(48);
  });
  it("al principio paga al menos 1 por racha, para que se note", () => {
    const { play } = setup({ mono: 0 });
    expect([1, 2].map(() => play.catchWord("sol", false).ink.toNumber())).toEqual([1, 2]);
  });
  it("sale una palabra cada 2,4 segundos como mucho, la más larga primero, y solo despierta", () => {
    const { play } = setup({ mono: 0 });
    const texts = (seconds: number, written: string[], awake = true) =>
      play.step(seconds, written, awake).flatMap((e) => (e.type === "bubble" ? [e.text] : []));
    expect(texts(60, ["sol", "murciélago", "casa"], false)).toEqual([]);
    expect(texts(0.1, [])).toEqual(["murciélago"]);
    expect(texts(2.2, [])).toEqual([]);
    expect(texts(0.2, [])).toEqual(["casa"]);
    expect(texts(2.4, [])).toEqual(["sol"]);
    expect(texts(2.4, [])).toEqual([]);
  });
});

describe("la lora", () => {
  it("se cumple con tres que sirvan, y las copiadas no entran en el libro", () => {
    const { play, game } = setup({ mono: 9 });
    play.order = { order: animals, got: 0, left: 50 };
    play.bananas = 4;
    expect(play.catchWord("mesa", false).fits).toBe(false);
    expect(play.catchWord("gato", false)).toMatchObject({ fits: true, done: null });
    play.catchWord("foca", false);
    expect(play.catchWord("gato", false).done!.toNumber()).toBeCloseTo(2700);
    expect([play.order, play.bananas, game.found.size, game.bookWords.size]).toEqual([null, 5, 0, 0]);
  });
  it("con un encargo de tema, los monos copian palabras de la lista", () => {
    const { play } = setup({ mono: 9 });
    play.order = { order: animals, got: 0, left: 50 };
    expect(play.step(0.1, ["murciélago"], true)).toContainEqual({ type: "bubble", text: "gato", copied: true });
  });
  it("con uno de letras, sale antes una que sirva", () => {
    const { play } = setup({ mono: 9 });
    play.order = { order: { kind: "starts", letter: "s" }, got: 0, left: 50 };
    expect(play.step(0.1, ["murciélago", "sol"], true)).toContainEqual({ type: "bubble", text: "sol", copied: false });
  });
  it("su reloj se detiene si la franja no está despierta", () => {
    const { play } = setup({ mono: 9 });
    play.order = { order: { kind: "starts", letter: "m" }, got: 0, left: 1 };
    expect(play.step(60, [], false)).not.toContainEqual({ type: "gaveUp" });
    expect(play.step(1.1, [], true)).toContainEqual({ type: "gaveUp" });
    expect(play.order).toBeNull();
  });
  it("espera a tener cinco monos y luego vuelve cada tres minutos", () => {
    const visits = (monkeys: number, seconds: number) => {
      const { play } = setup({ mono: monkeys - 1 });
      let count = 0;
      for (let t = 0; t < seconds; t++) {
        count += play.step(1, [], false).filter((e) => e.type === "order").length;
        play.order = null;
      }
      return count;
    };
    expect(visits(4, 1000)).toBe(0);
    expect(visits(5, ORDER.every * 3)).toBe(3);
  });
  it("pide lo que ya sale a menudo", () => {
    const recent = [...Array(20).fill("mar"), ...Array(80).fill("sol")] as string[];
    const order = chooseOrder(recent, CATEGORIES, () => 0.9);
    expect(recent.filter((w) => fits(order, w)).length).toBe(20);
    expect(chooseOrder(["mar"], CATEGORIES, () => 0.9).kind).toBe("theme");
    expect(chooseOrder(recent, CATEGORIES, () => 0.1).kind).toBe("theme");
  });
  it("entiende las tildes y dice lo que quiere", () => {
    expect(fits({ kind: "starts", letter: "a" }, "águila")).toBe(true);
    expect(fits({ kind: "ends", letter: "o" }, "voló")).toBe(true);
    expect(fits({ kind: "long", length: 5 }, "casa")).toBe(false);
    expect(fits({ kind: "theme", name: "Animales", words: ["león"] }, "león")).toBe(true);
    expect(say({ kind: "starts", letter: "m" })).toBe("Quiero 3 que empiecen por M");
    expect(say({ kind: "long", length: 5 })).toBe("Quiero 3 de 5 letras o más");
    for (const { name, words } of CATEGORIES) expect(say({ kind: "theme", name, words })).toMatch(/^Quiero 3 [a-záéíóúñ ]+$/);
  });
});

describe("plátanos, siestas y ladrón", () => {
  it("un plátano triplica a un mono 12 segundos y una ausencia no lo nota", () => {
    const { play, game } = setup({ mono: 0 });
    play.eat();
    expect(game.lettersPerSecond).toBe(6);
    expect(game.away(10, zero, 0).ink.toNumber()).toBeCloseTo(20);
    play.step(12.1, [], true);
    expect(game.lettersPerSecond).toBe(2);
  });
  it("los plátanos se acaban y se reponen cada 20 segundos, hasta cinco", () => {
    const { play } = setup({ mono: 0 });
    expect([1, 2, 3, 4].map(() => play.throwBanana())).toEqual([true, true, true, false]);
    play.step(BANANA.refill + 0.1, [], false);
    expect(play.bananas).toBe(1);
    for (let i = 0; i < 20; i++) play.step(BANANA.refill, [], false);
    expect(play.bananas).toBe(5);
    // Con el racimo lleno no se acumula tiempo.
    play.throwBanana();
    play.step(BANANA.refill - 1, [], false);
    expect(play.bananas).toBe(4);
  });
  it("el ladrón paga 90 segundos, o 180 con un mono; despertar a uno, 15", () => {
    const { play, game } = setup({ mono: 9 });
    expect([play.catchThief(false), play.catchThief(true), play.wake()].map((d) => d.toNumber())).toEqual([1800, 3600, 300]);
    expect(game.ink.toNumber()).toBe(5700);
  });
  it("cada uno llega a su ritmo, aunque la franja esté en reposo", () => {
    const { play } = setup({ mono: 0 });
    const seen: string[] = [];
    for (let t = 0; t < THIEF.every[0]; t++) seen.push(...play.step(1, [], false).map((e) => e.type));
    // La segunda siesta y el ladrón caen en el mismo segundo: el orden da igual.
    expect(seen.sort()).toEqual(["nap", "nap", "thief"]);
  });
  it("al publicar no queda nada a medias", () => {
    const { play, game } = setup({ mono: 9 });
    play.catchWord("casa", false);
    play.eat();
    play.order = { order: animals, got: 2, left: 50 };
    play.step(0.1, ["murciélago"], false);
    game.levels.mono = 0;
    play.reset();
    expect([play.streak, play.order, game.boost, game.lettersPerSecond]).toEqual([0, null, 0, 2]);
    expect(play.step(2, [], true).filter((e) => e.type === "bubble")).toEqual([]);
  });
});

describe("la frase del cordel", () => {
  const bubbles = (play: Play, seconds: number, written: string[] = []) => {
    const texts: { text: string; copied: boolean }[] = [];
    for (let t = 0; t < seconds; t += 0.1) for (const e of play.step(0.1, t ? [] : written, true)) if (e.type === "bubble") texts.push(e);
    return texts;
  };
  it("desde el primer segundo salen palabras de su tema, copiadas y sin repetirse", () => {
    const { play } = setup({ mono: 0 }, Math.random, "Mi jefe tiene cara de {animal}");
    const animals = CATEGORIES.find((c) => c.name === "Animales")!.words;
    const seen = bubbles(play, 15);
    expect(seen.length).toBeGreaterThanOrEqual(6);
    expect(new Set(seen.map((b) => b.text)).size).toBe(seen.length);
    for (const { text, copied } of seen) expect([animals.includes(text), copied]).toEqual([true, true]);
  });
  it("una que sirve para la lora y para la frase cuenta para las dos, y no entra en el libro", () => {
    const { play, game } = setup({ mono: 9 }, zero, "Mi jefe tiene cara de {animal}");
    play.order = { order: animals, got: 0, left: 50 };
    expect(play.catchWord("gato", false, { x: 5, y: 6 })).toMatchObject({ fits: true, hung: 0, swapped: false });
    expect(play.line.hung[0]).toMatchObject({ word: "gato", from: { x: 5, y: 6 } });
    expect(play.catchWord("foca", false)).toMatchObject({ fits: true, hung: 0, swapped: true });
    expect([play.order.got, game.found.size]).toEqual([2, 0]);
  });
  it("no pide una forma hasta que los monos la escriben de verdad", () => {
    const { play } = setup({ mono: 9 }, Math.random, "Cara de {animal}\nSabe {inf}\nHabla {ger}");
    const kinds = () => new Set(Array.from({ length: 60 }, () => (play.line.reset(), play.line.frame.gaps[0] as Gap)));
    expect([...kinds()]).toEqual(["animal"]);
    play.step(0.1, ["besar", "leer", "riendo"], true);
    expect([...kinds()]).toEqual(["animal"]);
    play.step(0.1, ["comer"], true);
    expect([...kinds()].sort()).toEqual(["animal", "inf"]);
    play.step(61, [], true);
    expect([...kinds()]).toEqual(["animal"]);
  });
  it("si la palabra se escapa, vuelve", () => {
    const { play } = setup({ mono: 9 }, zero, "Prohibido {inf}");
    expect(bubbles(play, 9, ["besar", "leer"]).map((b) => b.text)).toEqual(["besar", "leer", "besar", "leer"]);
  });
  it("leerla paga una vez, y más con palabras largas", () => {
    const pays = (word: string) => {
      const { play, game } = setup({ mono: 9 }, zero, "Cara de {animal}");
      play.step(1, [], true);
      play.catchWord(word, false);
      const before = game.ink.toNumber();
      play.line.read();
      const reads = Array.from({ length: 100 }, () => play.step(0.1, [], false)).flat().filter((e) => e.type === "read");
      expect(reads).toHaveLength(1);
      return game.ink.toNumber() - before;
    };
    expect(pays("gato")).toBeCloseTo((20 * 12 * 4) / 6);
    expect(pays("elefante")).toBeCloseTo((20 * 12 * 8) / 6);
  });
  it("al publicar se descuelga todo", () => {
    const { play, game } = setup({ mono: 9 }, zero, "Cara de {animal}");
    play.step(1, [], true);
    play.catchWord("gato", false);
    play.line.read();
    const before = game.ink.toNumber();
    play.reset();
    for (let i = 0; i < 100; i++) play.step(0.1, [], true);
    expect([game.ink.toNumber(), play.line.hung[0]]).toEqual([before, null]);
  });
});
