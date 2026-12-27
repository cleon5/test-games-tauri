import { describe, expect, it } from "vitest";
import { cycle, describeDust, describeStar, targets } from "./aim.ts";
import { cloud, empty, rich, star } from "./pruebas.ts";

describe("lo que dice la etiqueta de una estrella", () => {
  const say = (mass: number, more = {}, rest: Partial<Parameters<typeof describeStar>[1]> = {}) =>
    describeStar(star(1, 1, mass, more), { holding: null, room: true, hole: false, ...rest });
  it("cuánto le falta y qué le va a pasar", () => {
    expect(say(120)).toEqual({ text: "120 de 300", hot: false });
    expect(say(300)).toEqual({ text: "300: va a estallar", hot: true });
    expect(say(500)).toEqual({ text: "500: dejará un agujero", hot: true });
    expect(say(500, {}, { hole: true }).text).toBe("500: va a estallar");
    expect(say(400, { fixed: true })).toEqual({ text: "Clavada. Un clic la suelta y estalla", hot: false });
  });
  it("si lo que llevas en la mano sirve ahí", () => {
    expect(say(80, {}, { holding: "canica" }).text).toBe("Aquí dará vueltas");
    expect(say(80, {}, { holding: "canica", room: false }).text).toBe("Ya tiene tres");
    expect([299, 300, 499, 500].map((mass) => say(mass, {}, { holding: "chincheta" }).text))
      .toEqual(["Solo desde 300", "Clavarla", "Clavarla", "Demasiado grande"]);
    expect(say(400, { fixed: true }, { holding: "chincheta" }).text).toBe("Ya está clavada");
    expect([299, 300].map((mass) => say(mass, {}, { holding: "cerilla" }).text)).toEqual(["Aún no estalla: 299 de 300", "Estallarla"]);
  });
});

describe("lo que dice la etiqueta del dedo", () => {
  it("cuenta el polvo hasta los 60 que hacen falta", () => {
    expect([12, 40, 60, 70].map((grains) => describeDust(grains, false))).toEqual([
      { text: "12 de 60", hot: false }, { text: "40 de 60", hot: true }, { text: "60 de 60", hot: true }, { text: "60 de 60", hot: true },
    ]);
  });
  it("junto a otra estrella explica por qué no nace", () => {
    expect(describeDust(30, true).text).toBe("30 de 60");
    expect(describeDust(70, true)).toEqual({ text: "Aquí no cabe otra estrella", hot: false });
    const game = empty();
    cloud(game, 80, 50, 34);
    game.stars = [star(56, 34, 60)];
    expect(game.crowded({ x: 50, y: 34 })).toBe(true);
    expect(game.step().born).toEqual([]);
    game.stars = [star(56, 34, 300, { fixed: true })];
    expect(game.crowded({ x: 50, y: 34 })).toBe(false);
    expect(game.step().born.length).toBe(1);
  });
});

describe("elegir con las flechas", () => {
  it("da la vuelta por los dos lados", () => {
    expect([cycle(3, -1, 1), cycle(3, 2, 1), cycle(3, 0, -1), cycle(3, -1, -1), cycle(0, -1, 1)]).toEqual([0, 0, 2, 2, -1]);
  });
  it("ofrece solo donde sirve, de izquierda a derecha", () => {
    const game = rich();
    const [a, b, c, d] = [star(80, 34, 320), star(20, 34, 90), star(50, 34, 600), star(65, 10, 400, { fixed: true })];
    game.stars = [a, b, c, d];
    expect(targets(game, "chincheta")).toEqual([a]);
    expect(targets(game, "canica")).toEqual([b, c, d, a]);
    for (let i = 0; i < 3; i++) game.buy("planeta", b);
    expect(targets(game, "canica")).toEqual([c, d, a]);
    expect(targets(game, "cerilla")).toEqual([c, a]);
  });
  it("la cerilla ofrece también las nubes", () => {
    const game = empty();
    cloud(game, 40, 50, 34, 4);
    game.stars = [star(20, 34, 320)];
    const spots = targets(game, "cerilla");
    expect(spots.length).toBe(2);
    expect(spots[0]).toBe(game.stars[0]);
    expect(Math.abs(spots[1]!.x - 50)).toBeLessThan(4);
  });
});
