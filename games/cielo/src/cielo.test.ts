import type { FocusMinute } from "@testgames/core";
import { describe, expect, it } from "vitest";
import { FIELD, MOON, PANO, type Grade } from "./balance.ts";
import { crosses, groups, loopsOf, shapeOf, worth, type Link, type Star } from "./figure.ts";
import { feed, gradeOf, newStreak } from "./focus.ts";
import { rng } from "./random.ts";
import { Game } from "./sim.ts";

const DAY = new Date(2026, 11, 26, 9);
const START = 29_500_000;
const newGame = (now = () => DAY, seed = 1) => new Game(undefined, { now, random: rng(seed) });
/** `n` minutos seguidos de foco en un programa, desde `from`. */
const work = (from: number, n: number, app = "Código"): FocusMinute[] => Array.from({ length: n }, (_, i) => [from + i, 60, [[app, 60, 0]]]);
const born = (game: Game, minutes: FocusMinute[]) => game.minutes(minutes).flatMap((e) => (e.type === "born" ? [e.star] : []));

let id = 0;
const star = (x: number, y: number, grade: Grade = 2): Star => ({ id: ++id, x, y, grade, minute: 1, fresh: false });
/** Estrellas en fila, y líneas por sus números. */
function figure(n: number, pairs: [number, number][], grade: Grade = 2) {
  const stars = Array.from({ length: n }, (_, i) => star(i * 50, (i % 2) * 50, grade));
  return { stars, links: pairs.map(([a, b]): Link => [stars[a]!, stars[b]!]) };
}

describe("el foco", () => {
  it("la primera estrella tarda 10 minutos, la segunda 30 y las demás 60", () => {
    const game = newGame();
    const stars = born(game, work(START, 160));
    expect(stars.map((s) => s.minute! - START + 1)).toEqual([10, 40, 100, 160]);
  });

  it("el brillo sale del tramo seguido más largo", () => {
    expect([0, 29, 30, 49, 50, 60].map(gradeOf)).toEqual([1, 1, 2, 2, 3, 3]);
    const game = newGame();
    game.minutes(work(START, 40));
    expect(born(game, work(START + 40, 60))[0]!.grade).toBe(3);
  });

  it("una pausa de cuatro minutos no corta la racha; una de cinco, sí", () => {
    for (const [pause, run] of [[4, 21], [5, 1]] as const) {
      const s = newStreak();
      for (let i = 0; i < 20; i++) feed(s, START + i, 60, 60);
      for (let i = 0; i < pause; i++) feed(s, START + 20 + i, 60, 0);
      feed(s, START + 20 + pause, 60, 60);
      expect([s.run, s.best, s.sum]).toEqual([run, Math.max(20, run), 21]);
    }
  });

  it("con menos de doce segundos el minuto no cuenta", () => {
    const s = newStreak();
    feed(s, START, 60, 11);
    feed(s, START + 1, 60, 12);
    expect(s.sum).toBe(1);
  });

  it("ocho estrellas al día, y otro día tras cuatro horas sin uso", () => {
    const game = newGame();
    expect(born(game, work(START, 900))).toHaveLength(8);
    expect(game.resting).toBe(true);
    expect(born(game, work(START + 900 + 239, 60))).toHaveLength(0);
    const later = START + 900 + 239 + 60 + 240;
    expect(born(game, work(later, 60))).toHaveLength(1);
  });

  it("el equipo dormido no inventa foco y corta la racha", () => {
    const game = newGame();
    game.minutes(work(START, 9));
    expect(born(game, [[START + 600, 0, []]])).toHaveLength(0);
    expect([game.streak.sum, game.streak.run]).toEqual([9, 0]);
  });

  it("sigue si alguien corrige el reloj, y no repite minutos", () => {
    const s = newStreak();
    expect(feed(s, START, 60, 60)).toBe(true);
    expect(feed(s, START, 60, 60)).toBe(false);
    expect(feed(s, START - 3, 60, 60)).toBe(false);
    expect(feed(s, START - 1000, 60, 60)).toBe(true);
    expect(s.sum).toBe(2);
  });

  it("no cuenta lo que dices que no es trabajo, ni la pantalla completa si no lo pides", () => {
    const game = newGame();
    const video = (from: number, full: boolean): FocusMinute[] => [[from, 60, [["Vídeos", full ? 0 : 60, full ? 60 : 0]]]];
    game.minutes(video(START, true));
    expect(game.streak.sum).toBe(0);
    expect(game.apps.get("Vídeos")).toMatchObject({ sawFull: true });
    game.minutes(video(START + 1, false));
    expect(game.streak.sum).toBe(1);
    game.setApp("Vídeos", "full", true);
    game.minutes(video(START + 2, true));
    expect(game.streak.sum).toBe(2);
    game.setApp("Vídeos", "no", true);
    game.minutes([...video(START + 3, true), ...video(START + 4, false)]);
    expect(game.streak.sum).toBe(2);
  });

  it("olvida los programas viejos de los que no dijiste nada", () => {
    const game = newGame();
    game.minutes([[START, 60, [["Raro", 60, 0]]]]);
    game.setApp("Raro", "no", true);
    game.minutes(Array.from({ length: 60 }, (_, i): FocusMinute => [START + 1 + i, 60, [[`App ${i}`, 60, 0]]]));
    expect(game.apps.size).toBe(30);
    expect(game.apps.has("Raro") && game.apps.has("App 59") && !game.apps.has("App 0")).toBe(true);
  });
});

describe("las figuras", () => {
  it("cruzarse no es compartir una estrella", () => {
    const [a, b, c, d] = [star(0, 0), star(100, 100), star(0, 100), star(100, 0)];
    expect(crosses([a, b], [c, d])).toBe(true);
    expect(crosses([a, b], [a, d])).toBe(false);
    expect(crosses([a, c], [b, d])).toBe(false);
  });

  it("reconoce las cinco formas y sus vueltas", () => {
    const path = figure(4, [[0, 1], [1, 2], [2, 3]]);
    const branch = figure(4, [[0, 1], [0, 2], [0, 3]]);
    const loop = figure(4, [[0, 1], [1, 2], [2, 3], [3, 0]]);
    const comet = figure(4, [[0, 1], [1, 2], [2, 0], [2, 3]]);
    const glasses = figure(6, [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 3]]);
    expect([path, branch, loop, comet, glasses].map(shapeOf)).toEqual(["path", "branch", "loop", "comet", "glasses"]);
    expect([path, branch, loop, comet, glasses].map((f) => loopsOf(f).map((l) => l.length))).toEqual([[], [], [4], [3], [3, 3]]);
  });

  it("paga estrellas por forma por tamaño", () => {
    // Tres brillantes en camino: 15. Siete en lazo: 35 × 1,5 × 1,4 = 73,5.
    expect(worth(figure(3, [[0, 1], [1, 2]]), false)).toBe(15);
    expect(worth(figure(7, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]]), false)).toBe(74);
    // El tamaño deja de sumar en doce.
    const row = (n: number) => figure(n, Array.from({ length: n - 1 }, (_, i) => [i, i + 1]));
    expect(worth(row(12), false)).toBe(Math.round(60 * 1.9));
    expect(worth(row(14), false)).toBe(Math.round(70 * 1.9));
    expect(worth(row(12), true)).toBe(Math.round(60 * 1.9 * 2));
  });

  it("separa los grupos abiertos", () => {
    const f = figure(5, [[0, 1], [2, 3], [3, 4]]);
    expect(groups(f.links).map((g) => g.stars.length)).toEqual([2, 3]);
  });
});

describe("unir y cerrar", () => {
  const first = (game: Game, ...at: number[]) => at.map((i) => game.stars[i]!);

  it("dice por qué no se puede", () => {
    const game = newGame();
    const [a, b, c, d, e] = first(game, 0, 1, 2, 3, 4) as [Star, Star, Star, Star, Star];
    expect(game.join(a, b)).toBe(true);
    expect(game.refusal(a, a)).toBe("used");
    expect(game.refusal(b, a)).toBe("twice");
    expect(game.refusal(b, d)).toBe("far");
    game.dust = 90;
    expect(game.buy("thread")).toBe(true);
    expect(game.join(b, d)).toBe(true);
    expect(game.refusal(c, e)).toBe("cross");
    game.cut(game.links[1]!);
    expect(game.refusal(c, e)).toBeNull();
  });

  it("al cerrar cobra, libera las líneas y no deja reutilizar estrellas", () => {
    const game = newGame();
    const [a, b, c, d] = first(game, 0, 1, 2, 3) as [Star, Star, Star, Star];
    game.join(a, b);
    expect(game.close(a)).toBeNull();
    game.join(b, c);
    const { con, pay } = game.close(b)!;
    expect([pay, game.dust, game.links.length, con.gold]).toEqual([3, 3, 0, false]);
    expect(game.refusal(c, d)).toBe("used");
    expect(game.waiting).toBe(true);
    game.rename(con, "   La   tetera de la abuela Carmen ");
    expect(con.name).toBe("La tetera de la abuela");
    game.rename(con, "  ");
    expect(con.name).toBe("La tetera de la abuela");
  });

  it("la grande del mes paga el doble una sola vez", () => {
    const game = newGame();
    const row = (y: number) => Array.from({ length: 12 }, (_, i) => {
      const s = star(100 + i * 100, y);
      game.stars.push(s);
      return s;
    });
    game.have.add("thread");
    game.stars.length = 0;
    for (const [y, pay, gold] of [[100, 228, true], [400, 114, false]] as const) {
      const stars = row(y);
      stars.slice(1).forEach((s, i) => expect(game.join(stars[i]!, s)).toBe(true));
      expect(game.ready()[0]!.pay).toBe(pay);
      expect(game.close(stars[0]!)!.con.gold).toBe(gold);
    }
  });
});

describe("el cielo", () => {
  const weak = (game: Game, month: number) => game.stars.filter((s) => s.grade === 0 && Math.floor(s.x / PANO) === month).length;

  it("doce débiles al mes, veinticuatro con el telescopio de latón", () => {
    let today = DAY;
    const game = newGame(() => today);
    expect(weak(game, 0)).toBe(12);
    game.dust = 30;
    expect(game.buy("brass") && game.buy("brass")).toBe(false);
    expect([weak(game, 0), game.dust]).toEqual([24, 0]);
    today = new Date(2027, 0, 1);
    expect(game.minutes([])).toEqual([{ type: "month" }]);
    expect([game.months, weak(game, 1)]).toEqual([2, 24]);
  });

  it("tras meses sin abrirlo aparecen todos los paños; un reloj loco no crea cien, ni uno atrasado los quita", () => {
    let today = DAY;
    const game = newGame(() => today);
    today = new Date(2027, 3, 2);
    game.syncMonth();
    expect(game.months).toBe(5);
    today = new Date(2020, 0, 1);
    expect(game.syncMonth()).toBe(false);
    today = new Date(2126, 0, 1);
    game.syncMonth();
    expect(game.months).toBe(24);
  });

  it("nace junto a la mira y, si no cabe, más lejos, sin salir del mes ni tapar la luna", () => {
    const game = newGame(() => new Date(2026, 11, 1));
    game.syncMonth();
    game.aimAt(5000, -50);
    expect(game.aim).toEqual({ x: PANO - 60, y: 96 });
    game.aimAt(500, 200);
    let minute = START;
    for (let day = 0; day < 25; day++, minute += 900) game.minutes(work(minute, 480));
    const mine = game.stars.filter((s) => s.grade > 0);
    expect(mine.length).toBe(200);
    expect(Math.hypot(mine[0]!.x - 500, mine[0]!.y - 200)).toBeLessThanOrEqual(61);
    for (const s of mine) {
      expect(s.x >= FIELD.left && s.x <= FIELD.right && s.y >= FIELD.top && s.y <= FIELD.bottom).toBe(true);
      expect(s.x > MOON.left && s.y < MOON.bottom).toBe(false);
      expect(Math.min(...game.stars.filter((o) => o !== s).map((o) => Math.hypot(o.x - s.x, o.y - s.y)))).toBeGreaterThanOrEqual(22);
    }
  });

  it("un año de mucho trabajo cabe en doce paños sin que se toquen las estrellas", () => {
    let today = new Date(2026, 0, 2, 9);
    const random = rng(5);
    const game = newGame(() => today, 9);
    for (let day = 0; day < 365; day++) {
      today = new Date(2026, 0, 2 + day, 9);
      if (today.getDay() % 6 === 0 || today.getFullYear() > 2026) continue;
      const from = Math.floor(today.getTime() / 60_000);
      const list: FocusMinute[] = [];
      while (list.length < 480) {
        const [on, off, counts] = [15 + random() * 75, 3 + random() * 30, random() < 0.8];
        for (let i = 0; i < on; i++) list.push([from + list.length, 60, [[counts ? "Código" : "Vídeos", counts ? 60 : 0, counts ? 0 : 60]]]);
        for (let i = 0; i < off; i++) list.push([from + list.length, 0, []]);
      }
      game.minutes(list);
    }
    expect(game.months).toBe(12);
    // Más de las mil que se esperan: si caben estas, caben las tuyas.
    expect(game.total).toBeGreaterThan(1200);
    const gaps = game.stars.map((s) => Math.min(...game.stars.filter((o) => o !== s && Math.abs(o.x - s.x) < 60).map((o) => Math.hypot(o.x - s.x, o.y - s.y)), 60));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(22);
  });
});

describe("fugaces y deseos", () => {
  it("una espera a que levantes el cielo y las demás caen, hasta cinco o hasta doce con el gato", () => {
    const game = new Game(undefined, { now: () => DAY, random: () => 0.1 });
    game.minutes(work(START, 200));
    expect([game.waiting, game.fallen.length]).toEqual([true, 5]);
    game.dust = 180;
    game.buy("cat");
    game.minutes(work(START + 200, 200));
    expect(game.fallen).toHaveLength(12);
    const slot = game.fallen[3]!;
    expect([game.pick(slot), game.pick(slot), game.dust, game.fallen.length]).toEqual([true, false, 1, 11]);
  });

  it("concede cada deseo una vez", () => {
    const game = newGame();
    game.grant("dust");
    expect(game.dust).toBe(0);
    game.caught();
    game.grant("dust");
    game.grant("dust");
    expect([game.dust, game.wish]).toEqual([10, "none"]);
    game.caught();
    game.grant("brighter");
    expect(born(game, work(START, 10))[0]!.grade).toBe(2);
    expect(game.brighter).toBe(false);
    game.caught();
    game.grant("weak");
    const [taken] = game.stars;
    const before = game.stars.length;
    expect([game.place(taken!.x, taken!.y), game.place(300, 600), game.wish]).toEqual([false, false, "placing"]);
    let x = 60;
    while (!game.free(x, 300, 40)) x += 10;
    expect([game.place(x, 300), game.wish, game.stars.length]).toEqual([true, "none", before + 1]);
  });
});

describe("la partida", () => {
  function played(): Game {
    const game = newGame();
    game.minutes(work(START, 200));
    const [a, b, c, d, e] = game.stars as [Star, Star, Star, Star, Star];
    game.join(a, b);
    game.join(b, c);
    game.rename(game.close(a)!.con, "Pato");
    game.join(d, e);
    game.setApp("Código", "full", true);
    game.aimAt(300, 300);
    game.fall();
    game.caught();
    game.grant("weak");
    return game;
  }
  const load = (data: unknown) => new Game(data, { now: () => DAY, random: rng(3) });
  const broken = (change: (save: any) => void) => {
    const save = JSON.parse(JSON.stringify(played().toSave()));
    change(save);
    return () => load(save);
  };

  it("vuelve igual, con lo que estaba a medias", () => {
    const text = JSON.stringify(played().toSave());
    const back = load(JSON.parse(text));
    expect(JSON.stringify(back.toSave())).toBe(text);
    expect([back.wish, back.links.length, back.cons[0]!.name, back.cons[0]!.stars.length]).toEqual(["placing", 1, "Pato", 3]);
    expect(back.closed(back.stars[0]!)).toBe(true);
  });

  it("rechaza una partida estropeada", () => {
    expect(broken(() => {})).not.toThrow();
    expect(broken((s) => s.links.push([0, 999]))).toThrow();
    expect(broken((s) => s.links.push([3, 3]))).toThrow();
    expect(broken((s) => s.links.push([4, 3]))).toThrow();
    expect(broken((s) => s.links.push([0, 5]))).toThrow();
    expect(broken((s) => s.cons.push({ ...s.cons[0] }))).toThrow();
    expect(broken((s) => (s.cons[0].links = [[0, 1]]))).toThrow();
    expect(broken((s) => (s.stars[0][2] = 7))).toThrow();
    expect(broken((s) => (s.dust = -1))).toThrow();
    expect(broken((s) => (s.have = ["cohete"]))).toThrow();
    expect(broken((s) => (s.months = 0))).toThrow();
    expect(broken((s) => delete s.streak)).toThrow();
    expect(() => load(null)).toThrow();
  });
});
