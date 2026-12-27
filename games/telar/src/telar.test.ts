import { expect, test } from "vitest";
import { boardFor } from "./board.ts";
import type { Cloth } from "./cloth.ts";
import { inventDay } from "./invent.ts";
import { migrations } from "./migrate.ts";
import { Game, type GameEvent } from "./sim.ts";

const NIGHT_LONG = 600;
let clock = 0;
/** Un día inventado, una noche de diez horas y un minuto de uso, que es el que cierra la tela. */
function weaveDay(game: Game, n: number): GameEvent[] {
  if (game.day.last === null) clock = 1000;
  const list = [...inventDay(n), ...Array<number>(NIGHT_LONG).fill(0), 40].map((secs): [number, number] => [clock++, secs]);
  return game.minutes(list);
}
const reopen = (game: Game) => new Game(JSON.parse(JSON.stringify(game.toSave())));
const f = (n: number, secs: number): number[] => Array<number>(n).fill(secs);
const from = (minute: number, list: number[]) => list.map((secs, i): [number, number] => [minute + i, secs]);

test("cada día deja una tela doblada con sus pedidos", () => {
  const game = new Game();
  for (let n = 1; n <= 3; n++) weaveDay(game, n);
  expect(game.pile.map((c) => c.id)).toEqual([1, 2, 3]);
  expect(game.pile[0]!.orders).toEqual(["gorro", "cojin", "bufanda"]);
  expect(game.day.cloth.id).toBe(4);
});

test("la octava tela vende la más vieja, pero nunca la que estás cortando", () => {
  const game = new Game();
  for (let n = 1; n <= 7; n++) weaveDay(game, n);
  game.open = game.pile[0]!;
  const [first, second] = game.pile;
  const events = weaveDay(game, 8);
  expect(events.find((e) => e.type === "auto")).toMatchObject({ cloth: { id: second!.id } });
  expect(game.pile[0]).toBe(first);
  expect(game.pile).toHaveLength(7);
  expect(game.cash).toBe(second!.sold!.scraps);
});

test("una tela se cobra una vez, también tras guardar y abrir", () => {
  const game = new Game();
  weaveDay(game, 1);
  const cloth = game.pile[0]!;
  const pay = game.sell(cloth, [], 5000)!;
  expect(pay).toBeGreaterThan(400);
  expect(game.sell(cloth, [], 5000)).toBeNull();
  const again = reopen(game);
  expect([again.cash, again.pile.length, again.sold.length]).toEqual([pay, 0, 1]);
});

test("un corte imposible no cobra ni pierde la tela", () => {
  const game = new Game();
  weaveDay(game, 1);
  expect(() => game.sell(game.pile[0]!, [{ order: "gorro", at: 470 }], 5000)).toThrow();
  expect([game.cash, game.pile.length]).toEqual([0, 1]);
});

test("guardar a mitad de una pausa y seguir da la misma tela", () => {
  const list = from(1000, [...f(30, 40), ...f(50, 0), ...f(30, 40)]);
  const whole = new Game();
  whole.minutes(list);
  const split = new Game();
  split.minutes(list.slice(0, 60));
  const next = reopen(split);
  next.minutes(list.slice(60));
  expect(next.day.cloth).toEqual(whole.day.cloth);
  expect(next.day.cloth.rows).toHaveLength(110);
});

test("el tiempo con el juego cerrado no se teje", () => {
  const game = new Game();
  game.minutes(from(1000, f(70, 40)));
  const again = reopen(game);
  again.minutes(from(1100, f(5, 40)));
  expect(again.day.cloth.rows).toHaveLength(75);
});

test("una tela llena descansa en el montón, y venderla antes de la noche no rompe nada", () => {
  const game = new Game();
  game.minutes(from(1000, f(500, 40)));
  expect([game.day.resting, game.pile.length]).toEqual([true, 1]);
  expect(game.sell(game.pile[0]!, [], 1500)).toBeGreaterThan(0);
  const again = reopen(game);
  expect([again.day.resting, again.pile.length, again.sold.length]).toEqual([true, 0, 1]);
  again.minutes(from(1500, [...f(240, 0), 40]));
  expect([again.day.cloth.id, again.day.cloth.rows.length, again.day.resting, again.pile.length]).toEqual([2, 1, false, 0]);
});

test("la muestra sale en la fila doce, se cobra una vez y ya no está en la tela", () => {
  const game = new Game();
  expect(game.cutSample()).toBe(0);
  expect(game.minutes(from(1000, f(11, 40))).some((e) => e.type === "sample")).toBe(false);
  expect(game.minutes(from(1011, f(1, 40))).some((e) => e.type === "sample")).toBe(true);
  expect([game.cutSample(), game.cutSample(), game.cash, game.day.cloth.trim]).toEqual([25, 0, 25, 12]);
});

test("una muestra sin cortar se queda en su tela", () => {
  const game = new Game();
  weaveDay(game, 1);
  expect([game.sample, game.cutSample(), game.pile[0]!.trim]).toEqual(["done", 0, 0]);
});

test("cambiar de hilos entra en la fila siguiente, y comprar pide dinero", () => {
  const game = new Game();
  game.minutes(from(1000, f(20, 40)));
  expect(game.choose("jade")).toBe("chosen");
  expect(game.choose("espiga")).toBe("chosen");
  expect(game.day.cloth.threads).toEqual([[0, "perdiz", "grana"], [20, "espiga", "jade"]]);
  expect(game.choose("estrella")).toBe("poor");
  game.cash = 1250;
  expect([game.choose("estrella"), game.cash, game.draft]).toEqual(["bought", 50, "estrella"]);
  expect([game.choose("espiga"), game.choose("estrella"), game.cash]).toEqual(["chosen", "chosen", 50]);
  expect(reopen(game).own.has("estrella")).toBe(true);
});

test("la tela nueva sale con lo último que elegiste", () => {
  const game = new Game();
  game.minutes(from(1000, f(500, 40)));
  game.choose("jade");
  expect(game.day.cloth.threads).toEqual([[0, "perdiz", "grana"]]);
  game.minutes(from(1500, [...f(240, 0), 40]));
  expect(game.day.cloth.threads).toEqual([[0, "perdiz", "jade"]]);
});

test("avisa de cada hilo de oro con su fila", () => {
  const game = new Game();
  const gold = game.minutes(from(1000, f(200, 40))).flatMap((e) => (e.type === "gold" ? [e.row] : []));
  expect(gold).toContain(70);
  expect(gold).toEqual(game.day.cloth.rows.flatMap((r, i) => (r.kind === "o" ? [i] : [])));
});

test("una tela de un día pesa cerca de 1 KB", () => {
  const game = new Game();
  weaveDay(game, 1);
  expect(JSON.stringify(game.toSave()).length).toBeLessThan(2500);
});

function savedGame(): any {
  const game = new Game();
  weaveDay(game, 1);
  weaveDay(game, 2);
  game.sell(game.pile[0]!, [{ order: "gorro", at: 100 }], 5000);
  return JSON.parse(JSON.stringify(game.toSave()));
}
test("la partida de prueba está sana", () => expect(new Game(savedGame()).toSave()).toEqual(savedGame()));
test.each<[string, (data: any) => void]>([
  ["reales negativos", (d) => (d.cash = -5)],
  ["reales que no son un número", (d) => (d.cash = null)],
  ["media fila", (d) => (d.cloths[0].rows += "A")],
  ["demasiadas filas", (d) => (d.cloths[1].rows = "AA".repeat(481))],
  ["un dibujo que no existe", (d) => (d.cloths[0].threads[0][1] = "gatos")],
  ["una tela sin horas", (d) => (d.cloths[0].spans = [])],
  ["tramos que retroceden", (d) => (d.cloths[0].spans = [[0, 1000], [50, 1100], [20, 1200]])],
  ["una prenda fuera de la tela", (d) => (d.cloths[0].sold.pieces[0].at = 470)],
  ["un pedido desconocido", (d) => (d.cloths[1].orders = ["capa"])],
  ["dos telas con el mismo número", (d) => (d.cloths[1].id = 1)],
  ["un telar sin tela", (d) => delete d.loom],
  ["un telar de un ancho que no existe", (d) => (d.cloths[1].warps = 50)],
  ["un detalle de un pedido que no está", (d) => (d.cloths[1].details = { poncho: "jade", corbata: "jade", manta: "jade", faja: "jade", gorro: "jade", bolsa: "jade" })],
  ["un detalle que no es dibujo ni hilo", (d) => (d.cloths[1].details = { [d.cloths[1].orders[0]]: "ancho56" })],
  ["un tinte que no existe", (d) => (d.cloths[1].dyed = { row: 3, rare: "azul" })],
  ["un tinte fuera de la tela", (d) => (d.cloths[1].dyed = { row: 481, rare: "plata" })],
  ["una mejora sin la anterior", (d) => d.own.push("ancho64")],
  ["una mejora que no existe", (d) => d.own.push("ancho99")],
  ["una tela doblada vacía", (d) => Object.assign(d.cloths[1], { rows: "", spans: [], threads: [[0, "perdiz", "grana"]] })],
  ["una tela doblada demasiado corta", (d) => Object.assign(d.cloths[1], { rows: d.cloths[1].rows.slice(0, 118), spans: [[0, 1000]], threads: [[0, "perdiz", "grana"]] })],
])("rechaza una partida con %s", (_, change) => {
  const data = savedGame();
  change(data);
  expect(() => new Game(data)).toThrow();
});
test.each([[null], [7], ["hola"], [[]], [{}]])("rechaza %j como partida", (data) => expect(() => new Game(data)).toThrow());

test("un telar más ancho y un tablón mayor entran con la tela siguiente", () => {
  const game = new Game();
  game.minutes(from(1000, f(80, 40)));
  game.cash = 20_000;
  expect(game.improve("ancho64")).toBe("locked");
  expect([game.improve("ancho56"), game.improve("tablon4"), game.improve("ancho56")]).toEqual(["bought", "bought", "owned"]);
  expect(game.cash).toBe(20_000 - 3000 - 1800);
  expect([game.day.cloth.warps, game.day.cloth.orders.length]).toEqual([48, 3]);
  game.minutes(from(1080, [...f(400, 0), 40]));
  expect([game.day.cloth.warps, game.day.cloth.orders.length]).toEqual([56, 4]);
  expect(game.pile[0]!.warps).toBe(48);
  expect([game.improve("ancho64"), game.improve("tablon5")]).toEqual(["bought", "bought"]);
  const again = reopen(game);
  expect([again.day.cloth.warps, again.own.has("tablon5")]).toEqual([56, true]);
  again.minutes(from(1481, [...f(70, 40), ...f(400, 0), 40]));
  expect([again.day.cloth.warps, again.day.cloth.orders.length]).toEqual([64, 5]);
});
test("sin dinero no hay mejora", () => {
  const game = new Game();
  game.cash = 2999;
  expect([game.improve("ancho56"), game.cash, game.own.has("ancho56")]).toEqual(["poor", 2999, false]);
});

test("el frasco tiñe la hora siguiente, una vez por tela, y cuesta la décima parte de tu última venta", () => {
  const game = new Game();
  expect([game.flaskPrice, game.pour()]).toEqual([25, "poor"]);
  game.minutes(from(1000, f(80, 40)));
  game.cash = 1000;
  expect([game.pour(), game.cash, game.pour(), game.cash]).toEqual(["poured", 975, "used", 975]);
  expect(game.day.cloth.dyed).toEqual({ row: 80, rare: "verdete" });
  game.minutes(from(1080, [...f(100, 40), ...f(400, 0), 40]));
  // La tela nueva tiene su propio frasco, de otro color.
  expect(game.day.cloth.dyed).toBeNull();
  const pay = game.sell(game.pile[0]!, [], 1600)!;
  expect(game.flaskPrice).toBe(Math.round(pay / 10));
  expect(reopen(game).flaskPrice).toBe(game.flaskPrice);
  game.pour();
  expect(reopen(game).day.cloth.dyed).toEqual({ row: 1, rare: "hollin" });
});
test("con el telar descansando no hay nada que teñir", () => {
  const game = new Game();
  game.cash = 1000;
  game.minutes(from(1000, f(500, 40)));
  expect([game.pour(), game.cash]).toEqual(["resting", 1000]);
});
test("el tablón mira tus cinco últimas telas, con la recién acabada", () => {
  const game = new Game();
  let minute = 1000;
  let [few, late] = [0, 0];
  for (let id = 1; id <= 24; id++) {
    // Telas sin llenar: se cierran de noche, cuando ya se ha pedido la siguiente.
    // Rachas de telas frías y de telas de uso: así cada ventana de telas da un tablón distinto.
    const cold = Math.floor(id / 3) % 2 === 0;
    const day = f(300, 40).map((secs, i) => (cold && i % 60 < 58 ? 0 : secs));
    game.minutes(from(minute, [...day, ...f(600, 0), 40]));
    minute += 901;
    const { orders, details } = game.day.cloth;
    expect(game.day.cloth.id).toBe(id + 1);
    const done = game.finished();
    expect({ orders, details }).toEqual(boardFor(id + 1, 3, game.own, done.slice(-5)));
    const other = (recent: Cloth[]) => Number(boardFor(id + 1, 3, game.own, recent).orders.join() !== orders.join());
    few += other(done.slice(-1));
    late += other(done.slice(-6, -1));
  }
  // Si diera igual mirar una que cinco, la prueba no probaría nada.
  expect([few > 0, late > 0]).toEqual([true, true]);
  expect(reopen(game).pile.map((c) => [c.orders, c.details])).toEqual(game.pile.map((c) => [c.orders, c.details]));
});

test("una partida de la entrega 1 se abre igual, con pausas esperando y telas dobladas", () => {
  const game = new Game();
  weaveDay(game, 1);
  weaveDay(game, 2);
  game.sell(game.pile[0]!, [{ order: "gorro", at: 100 }], 5000);
  game.minutes(from(clock, [...f(90, 40), ...f(10, 0)]));
  // Así la escribía la versión 1.
  const old = JSON.parse(JSON.stringify(game.toSave()));
  for (const cloth of [...old.cloths, old.loom.cloth]) for (const key of ["warps", "details", "dyed"]) delete cloth[key];
  const again = new Game(migrations[1]!(old));
  expect(again.day.held).toHaveLength(8);
  expect(again.pile[0]!.rows).toEqual(game.pile[0]!.rows);
  expect([again.cash, again.pile[0]!.warps, again.pile[0]!.details, again.day.cloth.dyed]).toEqual([game.cash, 48, {}, null]);
  again.minutes(from(clock + 100, f(3, 40)));
  expect(again.day.cloth.rows).toHaveLength(game.day.cloth.rows.length + 11);
});
test("una partida vieja con el telar descansando también se abre", () => {
  const game = new Game();
  game.minutes(from(1000, f(500, 40)));
  const old = JSON.parse(JSON.stringify(game.toSave()));
  for (const key of ["warps", "details", "dyed"]) delete old.cloths[0][key];
  expect(new Game(migrations[1]!(old)).day.resting).toBe(true);
  expect(() => new Game(migrations[1]!(null))).toThrow();
});

test("el tinte no se gasta en una pausa que aún no se ha tejido", () => {
  const game = new Game();
  game.cash = 1000;
  game.minutes(from(1000, [...f(200, 40), ...f(60, 0)]));
  expect([game.pour(), game.cash, game.day.cloth.dyed]).toEqual(["wait", 1000, null]);
  // Al cerrarse el primer minuto de vuelta, la pausa ya está en la tela.
  game.minutes(from(1260, f(1, 40)));
  expect([game.pour(), game.day.cloth.dyed!.row]).toEqual(["poured", 261]);
});
test("por la mañana, el frasco espera a la tela nueva, también al abrir el juego", () => {
  const game = new Game();
  game.cash = 1000;
  game.minutes(from(1000, [...f(200, 40), ...f(600, 0)]));
  expect([game.pour(), game.cash]).toEqual(["wait", 1000]);
  const closed = new Game();
  closed.minutes(from(1000, f(200, 40)));
  closed.cash = 1000;
  const again = reopen(closed);
  expect([again.pour(), again.cash]).toEqual(["wait", 1000]);
  again.minutes(from(2000, f(1, 40)));
  expect([again.pour(), again.day.cloth.id, again.day.cloth.dyed!.row]).toEqual(["poured", 2, 1]);
});
test("un aviso de oro lleva su tela, aunque en el mismo lote empiece otra", () => {
  const game = new Game();
  const events = game.minutes(from(1000, [...f(300, 40), ...f(600, 0), 40, 40]));
  const gold = events.filter((e) => e.type === "gold");
  expect(gold.length).toBeGreaterThan(0);
  expect(game.day.cloth.id).toBe(2);
  for (const { cloth, row } of gold) expect(cloth.rows[row]!.kind).toBe("o");
});
