import { expect, test } from "vitest";
import { clothOf, mix } from "./fixtures.ts";
import { Game } from "./sim.ts";
import { detailText, flaskText, goldText, lackText, missingText, pouredText, threadText } from "./words.ts";

test("la lupa dice qué hilo es, si está teñido y lo que vale en ese telar", () => {
  expect(threadText(clothOf(mix("1f")), 0)).toBe("Hilo frío, vale 1");
  expect(threadText(clothOf(mix("1a"), { warps: 56 }), 0)).toBe("Hilo ámbar, vale 2,5");
  const dyed = clothOf(mix("61c1o"), { dyed: { row: 2, rare: "purpura" } });
  expect([1, 2, 61].map((row) => threadText(dyed, row))).toEqual(["Hilo cálido, vale 1", "Hilo cálido teñido de púrpura, vale 2", "Hilo de oro, vale 20"]);
});

test("el aviso de oro dice lo que vale de verdad", () => {
  expect(goldText(clothOf(mix("1o")), 0)).toBe("Hilo de oro. Ese minuto vale 10.");
  expect(goldText(clothOf(mix("1o"), { warps: 64, dyed: { row: 0, rare: "plata" } }), 0)).toBe("Hilo de oro. Ese minuto vale 30.");
});

test("un detalle se dice corto, y distingue dibujos de hilos", () => {
  expect(detailText("perdiz")).toBe("Con perdiz: ×1,5");
  expect(detailText("pajaros")).toBe("Con pájaros: ×1,5");
  expect(detailText("jade")).toBe("En jade: ×1,5");
});

test("el frasco dice lo que cuesta y lo que falta", () => {
  const game = new Game();
  let minute = 1000;
  const weave = (n: number, secs = 40) => game.minutes(Array.from({ length: n }, () => [minute++, secs]));
  weave(80);
  expect(flaskText(game)).toEqual({ name: "Verdete", cost: "25 reales", note: "Te faltan 25", ready: false });
  game.cash = 30;
  expect(flaskText(game)).toEqual({ name: "Verdete", cost: "25 reales", note: "Una hora al doble", ready: true });
  weave(341);
  expect(flaskText(game).note).toBe("Tela para 59 min");
  game.pour();
  expect(flaskText(game)).toEqual({ name: "Verdete", cost: "Echado", note: "Le quedan 59 min", ready: false });
  weave(58);
  expect(flaskText(game).note).toBe("Le queda 1 min");
  weave(1);
  // El telar descansa: ya enseña el color de mañana.
  expect(flaskText(game)).toEqual({ name: "Hollín", cost: "Mañana", note: "El telar descansa", ready: false });
});
test("un tinte gastado a media tela anuncia que mañana hay otro", () => {
  const game = new Game();
  game.cash = 100;
  game.pour();
  game.minutes(Array.from({ length: 60 }, (_, i) => [1000 + i, 40]));
  expect(flaskText(game)).toEqual({ name: "Verdete", cost: "Gastado", note: "Mañana, hollín", ready: false });
});

test("uno va en singular", () => {
  expect([lackText(1), lackText(2)]).toEqual(["Te falta 1 real", "Te faltan 2 reales"]);
  expect([missingText(1), missingText(40)]).toEqual(["Falta 1 min de tela", "Faltan 40 min de tela"]);
  const poured = (rows: number) => pouredText(clothOf(mix(`${rows}c`), { dyed: { row: rows, rare: "verdete" } }));
  expect([poured(100), poured(440), poured(479)]).toEqual([
    "Verdete al telar. Tiñe la hora que viene: vale el doble.",
    "Verdete al telar. Tiñe los 40 min que quedan de tela: valen el doble.",
    "Verdete al telar. Tiñe el minuto que queda de tela: vale el doble.",
  ]);
  const game = new Game();
  game.cash = 24;
  expect(flaskText(game).note).toBe("Te falta 1");
  game.cash = 100;
  game.minutes(Array.from({ length: 479 }, (_, i) => [1000 + i, 40]));
  expect(flaskText(game).note).toBe("Tela para 1 min");
});
test("lo que dice el frasco cabe en su tarjeta", () => {
  const game = new Game();
  let minute = 1000;
  for (let i = 0; i < 600; i++) {
    game.cash = [0, 100][i % 2]!;
    if (i === 200) game.pour();
    game.minutes([[minute++, 40]]);
    expect(flaskText(game).note.length, flaskText(game).note).toBeLessThanOrEqual(19);
  }
});
test("con una pausa por tejer, el frasco pide esperar", () => {
  const game = new Game();
  game.cash = 100;
  game.minutes([...Array.from({ length: 80 }, (_, i): [number, number] => [1000 + i, 40]), ...Array.from({ length: 3 }, (_, i): [number, number] => [1080 + i, 0])]);
  expect(flaskText(game)).toEqual({ name: "Verdete", cost: "25 reales", note: "Espera un minuto", ready: false });
});
