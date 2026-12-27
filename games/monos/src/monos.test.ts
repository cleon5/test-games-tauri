import { describe, expect, it } from "vitest";
import { BOARD_SIZE, cost, fameFor, nextPointAt, prize, SPACE_BAR_BONUS } from "./balance.ts";
import { Detector } from "./detector.ts";
import { Dictionary, encodeDictionary } from "./dictionary.ts";
import { SPACE, spanishLetter, SYMBOLS, uniformLetter } from "./letters.ts";
import { decodeMarks, encodeMarks } from "./marks.ts";
import { PhraseFinder } from "./phrases.ts";
import { RATES } from "./rates.gen.ts";
import { offer } from "./shop.ts";
import { Game, MAX_LETTERS_PER_STEP, migrateFromPrototype, migrateToBooks, type Assets } from "./sim.ts";
import { ReadingModel, trainModel, Writer } from "./writer.ts";

const codes = (text: string) => [...text].map((c) => SYMBOLS.indexOf(c));
const dictionary = (words: string[], blocked: string[] = [], allowed: string[] = []) =>
  new Dictionary(encodeDictionary(words, blocked, allowed));
const show = (d: Dictionary, word: string) => {
  const index = d.find(codes(word), 0, word.length);
  return index < 0 ? null : d.display(word.length, index);
};
/** Escribe el texto y devuelve lo que paga cada palabra. */
const type = (detector: Detector, text: string) =>
  codes(text).flatMap((c) => detector.push(c) ?? []).map((m) => [m.display, m.pay]);
const learn = (text: string) => ({
  two: new ReadingModel(2, trainModel(2, codes(text))),
  three: new ReadingModel(3, trainModel(3, codes(text))),
});
const assets = (words: string[], more: Partial<Assets> = {}): Assets => ({
  dictionary: dictionary(words),
  models: learn("aaaa aaaa aaaa"),
  categories: [],
  rates: [1, 1, 1, 1, 1, 1],
  ...more,
});
const always = () => 0; // en los peldaños 0 y 1 escribe siempre «a»

describe("diccionario", () => {
  it("ignora tildes al buscar y las muestra", () => {
    const d = dictionary(["murciélago", "pingüino", "lingüística"]);
    expect(show(d, "murcielago")).toBe("murciélago");
    expect(show(d, "pinguino")).toBe("pingüino");
    expect(show(d, "linguistica")).toBe("lingüística");
    expect(show(d, "murcielaga")).toBeNull();
  });
  it("la ñ es una letra propia", () => {
    const d = dictionary(["año"]);
    expect(show(d, "año")).toBe("año");
    expect(show(d, "ano")).toBeNull();
  });
  it("prefiere la forma sin tilde", () => {
    expect(show(dictionary(["publicó", "publico", "público"]), "publico")).toBe("publico");
  });
  it("bloquea palabras exactas y prefijos, salvo las permitidas", () => {
    const d = dictionary(["feo", "feos", "malo", "malísimo"], ["feo", "mal*"], ["malo"]);
    expect([show(d, "feo"), show(d, "feos"), show(d, "malo"), show(d, "malisimo")]).toEqual([null, "feos", "malo", null]);
  });
  it("descarta longitudes y letras fuera de rango", () => {
    expect(dictionary(["no", "façade", "a-b", "esternocleidomastoideo", "sol"]).size).toBe(1);
  });
  it("rechaza un archivo cortado", () => {
    expect(() => new Dictionary(encodeDictionary(["sol"], []).slice(0, -1))).toThrow();
  });
});

describe("detector", () => {
  const words = ["mar", "mariposa", "arpa", "posada", "sol", "solo"];
  const d = dictionary(words);
  const known = () => new Detector(d, new Set(words));

  it("la palabra larga sustituye a la que contiene y paga la diferencia", () => {
    expect(type(known(), "mariposa")).toEqual([["mar", 1], ["mariposa", 2999]]);
  });
  it("un solape parcial no cuenta", () => {
    expect(type(known(), "marpa")).toEqual([["mar", 1]]);
    expect(type(known(), "mariposada")).toEqual([["mar", 1], ["mariposa", 2999]]);
  });
  it("el espacio corta la palabra", () => {
    expect(type(known(), "mari posa")).toEqual([["mar", 1]]);
  });
  it("la primera vez vale diez veces más y nunca resta", () => {
    const detector = new Detector(d, new Set(["solo"]));
    expect(type(detector, "solo")).toEqual([["sol", 10], ["solo", 0]]);
    expect(type(detector, "xsolo")).toEqual([["sol", 1], ["solo", 4]]);
  });
  it("sigue funcionando tras miles de letras", () => {
    const detector = known();
    type(detector, "x".repeat(5000));
    expect(type(detector, "solxsol")).toEqual([["sol", 1], ["sol", 1]]);
  });
});

describe("escritura", () => {
  const write = (rung: number, n: number, text = "la casa de la mesa y la cama de la sala ") => {
    const writer = new Writer(learn(text.repeat(3)));
    return Array.from({ length: n }, () => SYMBOLS[writer.next(rung, Math.random)]).join("");
  };
  it("las letras cubren el alfabeto y la e es la más común", () => {
    expect([uniformLetter(0), uniformLetter(0.99999)]).toEqual([0, 26]);
    const counts = Array(27).fill(0);
    for (let i = 0; i < 100_000; i++) counts[spanishLetter(i / 100_000)]++;
    expect(counts.indexOf(Math.max(...counts))).toBe(codes("e")[0]);
    expect(Math.min(...counts)).toBeGreaterThan(0);
  });
  it("los espacios aparecen desde la barra espaciadora", () => {
    expect(write(1, 2000)).not.toContain(" ");
    for (const rung of [2, 3, 4, 5]) expect(write(rung, 2000)).toContain(" ");
  });
  it("las sílabas nunca juntan tres consonantes iguales ni letras fuera del alfabeto", () => {
    expect(write(3, 5000)).toMatch(/^[a-zñ ]+$/);
    expect(write(3, 5000)).not.toMatch(/[^aeiou ]{4}/);
  });
  it("con Gran lectura solo salen secuencias vistas en el libro", () => {
    const text = "la casa de la mesa y la cama de la sala ";
    const out = write(5, 3000).slice(20);
    const looped = text.repeat(3);
    for (let i = 0; i + 4 <= out.length; i++) expect(looped).toContain(out.slice(i, i + 4));
  });
  it("rechaza una tabla cortada", () => expect(() => new ReadingModel(2, new Uint8Array(5))).toThrow());
});

describe("frases", () => {
  const phrases = (text: string) => {
    const finder = new PhraseFinder(dictionary(["cabeza", "mono", "murciélago", "sol"]));
    return codes(text).flatMap((c) => finder.push(c) ?? []).map((p) => [p.text, p.words, p.value]);
  };
  it("suma las palabras y multiplica por cuántas hay", () => {
    expect(phrases("cabeza mono ")).toEqual([["cabeza mono", 2, (120 + 5) * 2]]);
  });
  it("las palabras cortas unen pero no cuentan ni empiezan", () => {
    expect(phrases("de la cabeza de mono ")).toEqual([["cabeza de mono", 2, 250]]);
    expect(phrases("cabeza de la ")).toEqual([]);
  });
  it("crece palabra a palabra, con sus tildes", () => {
    expect(phrases("sol mono murcielago ").map((p) => p[0])).toEqual(["sol mono", "sol mono murciélago"]);
  });
  it("una palabra desconocida o demasiado larga la corta", () => {
    expect(phrases("sol xyz mono ")).toEqual([]);
    expect(phrases(`sol ${"a".repeat(40)} mono `)).toEqual([]);
    expect(phrases("xsol mono ")).toEqual([]);
  });
});

describe("partida", () => {
  it("premios y costos del diseño", () => {
    expect([3, 4, 5, 6, 7, 8, 9, 10, 11].map(prize)).toEqual([1, 5, 25, 120, 600, 3000, 15_000, 75_000, 375_000]);
    expect([cost("mono", 0), cost("mono", 1), cost("cafe", 1), cost("tinta", 1)]).toEqual([10, 12, 75, 125]);
    expect([cost("escritura", 0), cost("escritura", 5)]).toEqual([150, null]);
    expect([cost("escritura", 3), cost("escritura", 4)]).toEqual([5e9, 1e11]);
  });
  it("ningún peldaño baja la tinta por letra", () => {
    const real = RATES.map((r, i) => r * (i >= 2 ? SPACE_BAR_BONUS : 1));
    for (let i = 1; i < real.length; i++) expect(real[i]).toBeGreaterThan(real[i - 1]! * 1.2);
  });
  it("un mono escribe 2 letras por segundo y el café suma", () => {
    const game = new Game(assets(["aaa"]));
    let letters = 0;
    for (let i = 0; i < 100; i++) letters += game.step(0.1, always).codes.length;
    expect(letters).toBe(20);
    game.levels.cafe = 4;
    expect(game.lettersPerSecond).toBe(4);
  });
  it("no compra sin tinta ni pasa del último peldaño", () => {
    const game = new Game(assets(["aaa"]));
    expect(game.buy("mono")).toBe(false);
    game.ink = game.ink.add(1e30);
    for (let i = 0; i < 5; i++) expect(game.buy("escritura")).toBe(true);
    expect(game.buy("escritura")).toBe(false);
    expect(game.multiplier).toBe(SPACE_BAR_BONUS);
  });
  it("una categoría completa da +10 %, también al cargar", () => {
    const shared = assets(["aaa"], { categories: [{ name: "Aes", words: ["aáa"] }] });
    const game = new Game(shared);
    expect(game.multiplier).toBe(1);
    game.step(2, always);
    expect(game.categories[0]).toMatchObject({ found: 1, goal: 1, complete: true });
    expect(game.multiplier).toBeCloseTo(1.1);
    expect(new Game(shared, game.toSave(0)).multiplier).toBeCloseTo(1.1);
  });
  it("recortar paga una vez y, con el tablón lleno, no guarda", () => {
    const game = new Game(assets(["aaa"]));
    game.levels.tinta = 10;
    const offer = () => (game.phrase = { text: "sol mono", words: 2, value: 12 });
    offer();
    expect(game.clip()).toEqual({ phrase: { text: "sol mono", words: 2 }, stored: true });
    expect(game.ink.toNumber()).toBe(24);
    expect(game.clip()).toBeNull();
    for (let i = 1; i < BOARD_SIZE; i++) offer(), game.clip();
    offer();
    expect(game.clip()?.stored).toBe(false);
    expect(game.board.length).toBe(BOARD_SIZE);
    expect(game.longestPhrase).toEqual({ text: "sol mono", words: 2 });
  });
  it("ofrece la frase que sale y caduca a los 60 segundos", () => {
    const game = new Game(assets(["sol", "mono"], { models: learn("sol mono ".repeat(4)) }));
    game.levels.escritura = 5;
    for (let i = 0; i < 600 && !game.phrase; i++) game.step(0.1, Math.random);
    expect(game.phrase).toMatchObject({ words: 2, value: 12 });
    game.levels.escritura = 0;
    game.step(59, always);
    expect(game.phrase).not.toBeNull();
    game.step(2, always);
    expect(game.phrase).toBeNull();
  });
  it("una ausencia larga escribe una muestra y paga el resto con la tasa", () => {
    const game = new Game(assets([], { rates: [3, 1, 1, 1, 1, 1] }));
    const { ink, words } = game.away(1000, always, 500);
    expect([ink.toNumber(), words]).toEqual([1500 * 3, 0]);
    expect(new Game(assets(["aaa"])).away(0, always)).toMatchObject({ words: 0 });
    expect(new Game(assets(["aaa"])).away(10, always).words).toBe(1);
  });
  it("conserva la partida al guardar y cargar", () => {
    const shared = assets(["aaa"]);
    const game = new Game(shared);
    game.ink = game.ink.add(12_345);
    game.buy("cafe");
    game.step(5, always);
    game.phrase = { text: "sol mono", words: 2, value: 12 };
    game.clip();
    const saved = JSON.parse(JSON.stringify(game.toSave(77)));
    expect(new Game(shared, saved).toSave(77)).toEqual(saved);
    expect(saved).toMatchObject({ longest: "aaa", savedAt: 77 });
  });
  it("migra una partida del prototipo sin perder nada", () => {
    const old = { ink: "1234.5", levels: { mono: 3, cafe: 2, tinta: 1, teclado: 1 }, found: ["sol", "mar"], longest: "sol" };
    const game = new Game(assets(["sol"]), migrateToBooks(migrateFromPrototype(old)));
    expect(game.toSave(0)).toMatchObject({ ink: "1234.5", levels: { mono: 3, cafe: 2, tinta: 1, escritura: 1 }, found: ["sol", "mar"] });
    expect(game.savedAt).toBeNull();
  });
  it.each([
    null, {}, { ink: "NaN" }, { levels: { mono: -1 } }, { levels: { mono: 0, cafe: 0, tinta: 0, escritura: 9 } },
    { board: [{ text: 3 }] }, { found: [1] }, { savedAt: "ayer" },
    { books: [{ title: 3 }] }, { books: [{ title: "a", words: 1, longest: "a", fame: -1, at: 0 }] },
    { book: { marks: "AAAA", longest: "" } }, { book: null },
  ])("rechaza datos inválidos %#", (bad) => {
    const good = new Game(assets([])).toSave(0);
    expect(() => new Game(assets([]), bad && Object.keys(bad).length ? { ...good, ...bad } : bad)).toThrow();
  });
  it("limita las letras por paso y escala el premio", () => {
    const game = new Game(assets(["aaa"]));
    game.bookWords.add("aaa");
    game.levels.mono = 10 * MAX_LETTERS_PER_STEP - 1;
    const result = game.step(0.5, always);
    expect(result.codes.length).toBe(MAX_LETTERS_PER_STEP);
    expect(result.earned.toNumber()).toBeCloseTo(result.matches.length * 10);
  });
  it("el espacio no es letra de ninguna palabra", () => expect(SPACE).toBe(27));
});

describe("carteles", () => {
  it("con todos los peldaños comprados no hay precio", () => {
    const game = new Game(assets(["sol"]));
    expect(offer(game, "escritura")).toEqual({ name: "Teclado español", effect: "Más e, a y o: más palabras", level: "0/5", price: 150 });
    game.levels.escritura = 5;
    expect(offer(game, "escritura")).toEqual({ name: "Casi español", effect: "Ya no les queda nada por aprender", level: "5/5", price: null });
    expect(offer(game, "mono")).toEqual({ name: "Contratar mono", effect: "+1 mono", level: "×0", price: 10 });
  });
});

describe("jugar activo", () => {
  // Tasa 1 y un mono: 2 de tinta por segundo.
  it("un premio paga segundos de producción media, y al menos lo pedido", () => {
    const game = new Game(assets(["sol"]));
    expect([game.reward(30).toNumber(), game.reward(0.1, 1).toNumber()]).toEqual([60, 1]);
    expect(game.ink.toNumber()).toBe(61);
  });
  it("el frenesí escribe más, pero no sube los premios ni las ausencias", () => {
    const game = new Game(assets(["sol"]));
    game.boost = 2;
    expect(game.lettersPerSecond).toBe(6);
    expect([game.reward(30).toNumber(), game.away(100, always, 0).ink.toNumber()]).toEqual([60, 200]);
  });
});

describe("publicar", () => {
  const LONGEST = "constantemente";
  /** Deja el libro con `words` palabras distintas. */
  const ready = (game: Game, words = 60_000) => {
    for (let i = 0; i < words; i++) game.bookWords.add(`w${i}`);
    game.bookLongest = LONGEST;
    return game;
  };

  it("fama: nada bajo el mínimo, luego por tramos y por letras", () => {
    expect([59_999, 60_000, 61_999, 62_000].map((w) => fameFor(w, 10))).toEqual([0, 1, 1, 2]);
    expect([fameFor(60_000, 12), fameFor(72_000, 15), fameFor(97_800, 15), fameFor(60_000, 3)]).toEqual([3, 12, 24, 1]);
    expect([0, 59_999, 60_000, 61_999, 62_000].map(nextPointAt)).toEqual([60_000, 60_000, 62_000, 62_000, 64_000]);
  });
  it("publicar reinicia la vuelta y conserva lo demás", () => {
    const game = ready(new Game(assets(["aaa"], { categories: [{ name: "Aes", words: ["aaa"] }] })));
    game.step(2, always);
    game.bookWords.delete("aaa");
    game.ink = game.ink.add(1e6);
    Object.assign(game.levels, { mono: 3, cafe: 2, tinta: 1, escritura: 4 });
    game.board = [{ text: "sol mono", words: 2 }, { text: "mar azul", words: 2 }];
    game.longestPhrase = { text: "sol mono", words: 2 };
    game.phrase = { text: "pan mar", words: 2, value: 4 };
    const book = { title: "sol mono", words: 60_000, longest: LONGEST, fame: 5, at: 5 };
    expect(game.fameOnPublish).toBe(5);
    expect(game.publish(5, 0)).toEqual(book);
    expect(game.toSave(0)).toMatchObject({
      ink: "0", levels: { mono: 0, cafe: 0, tinta: 0, escritura: 0 }, found: ["aaa"], longest: "aaa",
      longestPhrase: { text: "sol mono", words: 2 }, board: [{ text: "mar azul", words: 2 }], books: [book],
    });
    expect([game.phrase, game.bookWords.size, game.bookLongest, game.fameOnPublish]).toEqual([null, 0, "", 0]);
    expect([game.fame, game.categories[0]!.complete]).toEqual([5, true]);
    expect(game.multiplier).toBeCloseTo(1.5 * 1.1);
  });
  it("no se publica antes de tiempo, sin título ni dos veces", () => {
    const early = ready(new Game(assets([])), 59_999);
    expect(early.publish(0)).toBeNull();
    const game = ready(new Game(assets([])));
    game.board = [{ text: "sol mono", words: 2 }];
    expect([game.publish(0), game.publish(0, 9), game.publish(0, -1)]).toEqual([null, null, null]);
    expect([game.bookWords.size, game.board.length]).toEqual([60_000, 1]);
    expect(game.publish(0, 0)).not.toBeNull();
    expect(game.publish(0, 0)).toBeNull();
    expect(game.books.length).toBe(1);
  });
  it("publicar acaba con el frenesí", () => {
    const game = ready(new Game(assets([])));
    game.boost = 2;
    game.publish(0);
    expect(game.lettersPerSecond).toBe(2);
  });
  it("con el tablón vacío titula la palabra más larga", () => {
    expect(ready(new Game(assets([]))).publish(0)?.title).toBe(LONGEST);
  });
  it("en el segundo libro el ×10 vuelve y la categoría no se cuenta otra vez", () => {
    const game = new Game(assets(["aaa"], { categories: [{ name: "Aes", words: ["aaa"] }] }));
    expect(game.step(2, always).matches[0]).toMatchObject({ first: true, pay: 10 });
    ready(game).publish(0);
    expect(game.step(2, always).matches[0]).toMatchObject({ first: true, pay: 10 });
    expect([game.categories[0]!.found, game.bookWords.size, game.found.size, game.bookLongest]).toEqual([1, 1, 1, "aaa"]);
  });
  it("una ausencia cuenta las palabras nuevas del libro, aunque ya estén en la colección", () => {
    const game = new Game(assets(["aaa"]));
    game.found.add("aaa");
    expect(game.away(10, always).words).toBe(1);
  });
  it("las marcas van y vuelven, y rechazan otro tamaño", () => {
    for (const n of [0, 1, 8, 9]) {
      const all = Array.from({ length: n }, (_, i) => `w${i}`);
      const marked = new Set(all.filter((_, i) => i % 3 !== 1));
      expect(decodeMarks(encodeMarks(all, marked), all)).toEqual(marked);
      expect(() => decodeMarks(encodeMarks([...all, ...Array(8).fill("x")], marked), all)).toThrow();
      if (n) expect(() => decodeMarks("", all)).toThrow();
    }
  });
  it("guarda el libro a medias y los publicados", () => {
    const game = ready(new Game(assets(["aaa"])));
    game.publish(3);
    game.step(2, always);
    game.found.add("de otro libro");
    const saved = JSON.parse(JSON.stringify(game.toSave(9)));
    const back = new Game(assets(["aaa"]), saved);
    expect(back.toSave(9)).toEqual(saved);
    expect([[...back.bookWords], back.bookLongest, back.fame]).toEqual([["aaa"], "aaa", 5]);
  });
  it("migra de la versión 2: todo lo encontrado es del primer libro", () => {
    const { books: _, book: __, ...old } = new Game(assets([])).toSave(0);
    const game = new Game(assets([]), migrateToBooks({ ...old, ink: "77", found: ["sol", "mar"], longest: "sol" }));
    expect([[...game.bookWords], game.bookLongest, game.books, game.ink.toString()]).toEqual([["sol", "mar"], "sol", [], "77"]);
  });
});
