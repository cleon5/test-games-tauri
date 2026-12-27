import { describe, expect, it } from "vitest";
import { AMULET_IDS, AMULETS, BOSS, CAT, COVEN_PAYS, CREW, FIRE, FIRST_PAYS, IDLE_S, JAR, MOONS, PAY_S, REST, TIP, TOYS, upgradeCost } from "./balance.ts";
import { MIDDLE, SIZE } from "./brew.ts";
import { BROTH_IDS, BROTHS } from "./broths.ts";
import { nextMove } from "./crew.ts";
import { DRINKER_IDS, REACTION_IDS } from "./drinkers.ts";
import { MIGRATIONS } from "./migrations.ts";
import { seededRandom } from "./random.ts";
import { RECIPES, recipeOf, totalOf } from "./recipes.ts";
import { Game, type Happening } from "./sim.ts";

const newGame = (seed = 1) => new Game(seededRandom(seed));
const run = (game: Game, seconds: number): Happening[] => Array.from({ length: Math.round(seconds * 10) }, () => game.step(0.1)).flat();
const measuresOf = (id: string) => totalOf(recipeOf(id)!).reduce((a, b) => a + b);
/** Llena el caldero de golpe con las proporciones de una receta. */
function brewed(game: Game, id: string, filled = 0.5): void {
  const { shares } = recipeOf(id)!;
  const cells = shares.flatMap((share, hue) => Array<number>(Math.round(share * filled * SIZE)).fill(hue + 1));
  game.brew.load(Array.from({ length: SIZE }, (_, i) => cells[i] ?? 0).join(""));
}

describe("echar y remover", () => {
  it("cada frasco tiene cuatro medidas, se gastan de una en una y vuelven", () => {
    const game = newGame();
    for (let i = 0; i < JAR.max; i++) expect(game.pour(1, MIDDLE, MIDDLE)).toBe(true);
    expect(game.pour(1, MIDDLE, MIDDLE)).toBe(false);
    expect(game.jars[1]).toBe(0);
    run(game, 2);
    expect(game.brew.filled).toBeCloseTo(0.5, 2);
    run(game, JAR.recharge);
    expect(game.jars[1]).toBeGreaterThanOrEqual(1);
    expect(game.jars[1]).toBeLessThan(2);
  });
  it("en un caldero lleno, el frasco no se gasta", () => {
    const game = newGame();
    brewed(game, "roja", 1);
    expect(game.pour(3, MIDDLE, MIDDLE)).toBe(false);
    expect(game.jars[3]).toBe(JAR.max);
  });
  it("al soltar la cuchara sigue sola un rato y se para", () => {
    const game = newGame();
    brewed(game, "naranja");
    game.stir(MIDDLE + 12, MIDDLE);
    game.whirl(2, 3);
    const from = { ...game.spoon };
    run(game, 1);
    expect(Math.hypot(game.spoon.x - from.x, game.spoon.y - from.y)).toBeGreaterThan(3);
    run(game, 2);
    const stopped = { ...game.spoon };
    run(game, 1);
    expect(game.spoon).toEqual(stopped);
  });
});

describe("embotellar", () => {
  it("paga, apunta la poción, vacía el caldero y deja la receta siguiente", () => {
    const game = newGame();
    brewed(game, "naranja");
    const perSecond = game.production();
    const bottled = game.bottle()!;
    expect(bottled).toMatchObject({ stars: 3, first: true });
    expect(bottled.recipe!.id).toBe("naranja");
    expect(bottled.pays).toBeCloseTo(perSecond * PAY_S[3] * 2, 6);
    expect(game.sparks).toBeCloseTo(bottled.pays, 6);
    expect(game.found.get("naranja")).toBe(3);
    expect(game.brew.filled).toBe(0);
    expect(game.recipe.id).toBe("verde");
  });
  it("dos clics seguidos dan una botella y un pago", () => {
    const game = newGame();
    brewed(game, "verde");
    expect(game.bottle()).not.toBeNull();
    const { sparks } = game;
    expect(game.bottle()).toBeNull();
    expect(game.sparks).toBe(sparks);
    expect(game.bottles).toBe(1);
  });
  it("con poca tinta no se puede; lo que no es nada sale mejunje y paga algo", () => {
    const game = newGame();
    brewed(game, "roja", 0.2);
    expect(game.bottle()).toBeNull();
    game.brew.load(Array.from({ length: SIZE }, (_, i) => (i % 3) + 1).join(""));
    const mess = game.bottle()!;
    expect(mess.recipe).toBeNull();
    expect(mess.pays).toBeGreaterThan(0);
    expect(game.found.size).toBe(0);
  });
  it("repetir paga la mitad que la primera, y guarda la mejor nota", () => {
    const game = newGame();
    brewed(game, "azul");
    const first = game.bottle()!;
    brewed(game, "azul");
    const second = game.bottle()!;
    expect(second.first).toBe(false);
    expect(second.pays).toBeCloseTo(first.pays / 2, 6);
    expect(game.found.get("azul")).toBe(3);
  });
  it("una mezcla paga más que dejar el caldero como está mientras se llena otra vez", () => {
    for (const { id, moon } of RECIPES.filter((r) => r.kind !== "pura")) {
      const game = newGame();
      game.moon = moon;
      game.made.set(id, 1);
      brewed(game, id, measuresOf(id) / 8);
      const refill = Math.max(...totalOf(recipeOf(id)!)) * JAR.recharge + 90;
      expect(PAY_S[1] * game.production(), id).toBeGreaterThan(game.production() * refill);
    }
  });
});

describe("dar de beber", () => {
  it("la botella se cobra una vez, y al beberla; hasta entonces la receta no cambia", () => {
    const game = newGame();
    brewed(game, "naranja");
    const bottle = game.dip()!;
    expect([game.sparks, game.bottles, game.brew.filled, game.recipe.id, game.corked.length]).toEqual([0, 0, 0, "naranja", 1]);
    const drunk = game.drink(bottle, "king", game.recipe);
    expect(drunk).toMatchObject({ first: true, fresh: true, tip: true, novel: true });
    expect(game.sparks).toBeCloseTo(drunk.pays, 6);
    expect([game.bottles, game.recipe.id, game.corked.length]).toEqual([1, "verde", 0]);
  });
  it("quien recibe lo que pidió deja propina; los demás, no", () => {
    const pays = (asks: boolean, id: string) => {
      const game = newGame();
      brewed(game, id);
      return game.drink(game.dip()!, undefined, asks ? game.recipe : null).pays;
    };
    expect(pays(true, "naranja")).toBeCloseTo(pays(false, "naranja") * TIP, 6);
    expect(pays(true, "verde")).toBeCloseTo(pays(false, "verde"), 6);
  });
  it("cada reacción nueva se apunta y paga una vez por cada uno que la prueba", () => {
    const game = newGame();
    const serve = (who: "cat" | "bruma") => {
      brewed(game, "roja");
      return game.drink(game.dip()!, who).novel;
    };
    expect([serve("cat"), serve("cat"), serve("bruma")]).toEqual([true, false, true]);
    expect(game.witnessed).toBe(2);
    expect(new Set(REACTION_IDS)).toEqual(new Set([...RECIPES.map((r) => r.effect), "plano"]));
  });
  it("la cola pide la de ahora y las que vendrán", () => {
    const game = newGame();
    expect(game.queue(3).map((r) => r.id)).toEqual(["naranja", "verde", "morada"]);
    for (const r of RECIPES.filter((q) => q.moon === 1)) {
      expect(game.queue(1)[0]).toBe(game.recipe);
      const next = game.queue(2)[1];
      brewed(game, r.id);
      game.bottle();
      expect(game.recipe).toBe(next);
    }
    game.choose("azul");
    expect(game.queue(3).map((r) => r.id)).toEqual(["azul", "azul", "azul"]);
  });
  it("una botella sin beber no se pierde al cerrar", () => {
    const game = newGame();
    brewed(game, "naranja");
    const { pays } = game.dip()!;
    const back = new Game(seededRandom(1), JSON.parse(JSON.stringify(game.toSave(5))));
    expect(back.sparks).toBeCloseTo(pays * FIRST_PAYS, 6);
    expect([back.found.get("naranja"), back.corked.length, back.bottles]).toEqual([3, 0, 1]);
  });
});

describe("el fuego", () => {
  const mixing = (blows: number) => {
    const game = newGame(4);
    for (const ink of [1, 2, 1, 2] as const) game.pour(ink, MIDDLE + (ink === 1 ? -9 : 9), MIDDLE);
    run(game, 1);
    let t = 0;
    for (; t < 60 && !game.result; t += 0.1) {
      if (game.heat < 0.25 * blows) game.blow();
      const far = 11 + 10 * Math.sin(t * 0.9);
      game.stir(MIDDLE + far * Math.cos(t * 5), MIDDLE + far * Math.sin(t * 5));
      game.step(0.1);
    }
    return t;
  };
  it("al remover, mezcla bastante antes", () => {
    expect(mixing(3)).toBeLessThan(mixing(0) * 0.7);
  });
  it("si te pasas se sale, se queda a medias y no se pierde nada; y se apaga solo", () => {
    const game = newGame();
    brewed(game, "naranja");
    const { filled } = game.brew;
    let blows = 1;
    while (!game.blow()) blows++;
    expect(blows).toBe(Math.ceil(FIRE.over / FIRE.puff - 1e-9));
    expect([game.heat, game.brew.filled]).toEqual([FIRE.after, filled]);
    run(game, FIRE.after / FIRE.cools + 1);
    expect(game.heat).toBe(0);
  });
  it("sin fuego y sin tocar, el líquido es el de siempre", () => {
    const game = newGame();
    const { body } = game.brew;
    game.blow();
    expect(game.brew.body.calm).toBeGreaterThan(body.calm);
    run(game, 30);
    expect(game.brew.body).toEqual(body);
  });
});

describe("los juguetes", () => {
  it("dan algo siempre, y nunca lo que una poción", () => {
    const game = newGame();
    expect(game.toy("bubble")).toBe(1);
    brewed(game, "naranja");
    game.levels.lena = 30;
    run(game, 200);
    game.touch();
    const potion = PAY_S[1] * game.production();
    for (const id of Object.keys(TOYS) as (keyof typeof TOYS)[]) expect(game.toy(id), id).toBeLessThan(potion / 5);
  });
  it("con el caldero vacío también crecen con las mejoras", () => {
    const [poor, rich] = [newGame(), newGame()];
    rich.levels.lena = 20;
    expect(rich.toy("moon")).toBeGreaterThan(poor.toy("moon") * 5);
  });
  it("lo cogido del cuenco vuelve a estar solo con el tiempo, y al caldero lleno no entra", () => {
    const game = newGame();
    expect(game.take(2)).toBe(true);
    expect(game.jars[2]).toBe(JAR.max - 1);
    brewed(game, "roja", 1);
    expect(game.drop(2, MIDDLE, MIDDLE)).toBe(false);
    game.jars[2] = 0;
    expect(game.take(2)).toBe(false);
  });
});

describe("lo que compensa", () => {
  it("repetir una tinta sola rinde mucho menos que preparar una mezcla", () => {
    const paid = (id: string) => {
      const game = newGame();
      game.made.set(id, 3);
      brewed(game, id, measuresOf(id) / 8);
      // Con los tres frascos se pueden ir alternando las puras.
      const wait = (Math.max(...totalOf(recipeOf(id)!)) * JAR.recharge) / (recipeOf(id)!.kind === "pura" ? 3 : 1);
      return game.bottle()!.pays / wait;
    };
    expect(paid("roja")).toBeLessThan(paid("naranja") / 3);
  });
  it("una botella tuya vale más que una de ellas, y tras un rato fuera, hasta el triple", () => {
    const pays = (idle: number) => {
      const game = newGame();
      game.bottles = 1;
      game.made.set("naranja", 2);
      run(game, 1);
      game.touch();
      (game as unknown as { rest(s: number): void }).rest(idle);
      brewed(game, "naranja");
      return game.bottle()!.pays;
    };
    expect(CREW.pays * BOSS.retama.alone).toBeLessThan(1);
    expect(pays(REST.seconds) / pays(0)).toBeCloseTo(REST.pays, 6);
    expect(pays(9999)).toBeCloseTo(pays(REST.seconds), 6);
  });
  it("el descanso se gasta con una botella", () => {
    const game = newGame();
    game.bottles = 1;
    game.away(3600);
    expect(game.treat).toBe(REST.pays);
    brewed(game, "naranja");
    game.bottle();
    expect(game.treat).toBe(1);
  });
});

describe("elegir receta", () => {
  it("la que eliges se queda, y al soltarla vuelven a rotar", () => {
    const game = newGame();
    expect(game.choose("roja")).toBe(true);
    for (let i = 0; i < 2; i++) {
      brewed(game, "roja");
      game.bottle();
      expect(game.recipe.id).toBe("roja");
    }
    game.choose("roja");
    brewed(game, "roja");
    game.bottle();
    expect(game.recipe.id).not.toBe("roja");
  });
  it("no deja elegir una de otra luna", () => {
    const game = newGame();
    expect(game.choose("brasa")).toBe(false);
    expect(game.choose("nada")).toBe(false);
  });
});

describe("compras y luna", () => {
  it("la leña sube lo que rinde y la despensa llena antes los frascos", () => {
    const game = newGame();
    brewed(game, "naranja");
    const before = game.production();
    expect(game.buy("lena")).toBe(false);
    game.sparks = upgradeCost("lena", 0) + upgradeCost("despensa", 0);
    expect(game.buy("lena")).toBe(true);
    expect(game.buy("despensa")).toBe(true);
    expect(game.sparks).toBeCloseTo(0, 6);
    expect(game.production()).toBeCloseTo(before * 1.2, 6);
    expect(game.recharge).toBeCloseTo(JAR.recharge * 0.9, 6);
    expect(game.price("lena")).toBeGreaterThan(upgradeCost("lena", 0));
  });
  it("la luna crece con destellos y su poción a dos estrellas; las dos cosas", () => {
    const game = newGame();
    const { cost, potion } = MOONS[0]!.goal;
    game.sparks = cost;
    expect(game.advance("bruma")).toBe(false);
    game.made.set(potion, 1);
    expect(game.advance("bruma")).toBe(false);
    game.made.set(potion, 2);
    expect(game.goal).toMatchObject({ ready: true });
    expect(game.advance("bruma")).toBe(true);
    expect([game.moon, game.sparks, game.recipe.moon, game.boss]).toEqual([2, 0, 2, "bruma"]);
    expect(game.advance("bruma")).toBe(false);
  });
  it("cada bruja al mando hace lo que dice", () => {
    const game = newGame();
    const [wood, recharge] = [game.price("lena"), game.recharge];
    game.boss = "bruma";
    expect(game.price("lena")).toBeCloseTo(wood * BOSS.bruma.price, 6);
    game.boss = "centella";
    expect(game.price("lena")).toBeCloseTo(wood, 6);
    expect(game.recharge).toBeCloseTo(recharge * BOSS.centella.recharge, 6);
    brewed(game, "naranja");
    const perSecond = game.production();
    game.made.set("naranja", 3);
    expect(game.bottle()!.pays).toBeCloseTo(perSecond * PAY_S[3] * BOSS.centella.yours, 6);
  });
});

describe("los amuletos", () => {
  it("se ofrecen de uno en uno, dos por luna, y se quedan colgados", () => {
    const game = newGame();
    expect([1, 2, 3, 4, 5].map((moon) => AMULET_IDS.filter((id) => AMULETS[id].moon === moon).length)).toEqual([2, 2, 2, 2, 2]);
    expect(game.offer?.id).toBe("cuchara");
    expect(game.hang()).toBeNull();
    game.sparks = 1e9;
    expect([game.hang(), game.hang(), game.hang()]).toEqual(["cuchara", "embudo", null]);
    game.moon = 2;
    expect(game.offer?.id).toBe("fuelle");
    expect(game.jarMax).toBe(6);
  });
  it("el fuelle, el colador, el lacre y el espejo pagan lo que dicen", () => {
    const pays = (id: string, ...amulets: (typeof AMULET_IDS)[number][]) => {
      const game = newGame();
      game.moon = 5;
      for (const a of amulets) game.amulets.add(a);
      game.made.set(id, 3);
      if (id === "mejunje") game.brew.load(Array.from({ length: SIZE }, (_, i) => (i % 3) + 4).join(""));
      else brewed(game, id);
      return game.bottle()!.pays;
    };
    expect(pays("naranja", "fuelle") / pays("naranja")).toBeCloseTo(1.5, 6);
    expect(pays("naranja", "lacre") / pays("naranja")).toBeCloseTo(1.5, 6);
    expect(pays("cohete", "espejo") / pays("cohete")).toBeCloseTo(1.5, 6);
    expect(pays("naranja", "espejo") / pays("naranja")).toBeCloseTo(1, 6);
    expect(pays("mejunje", "colador") / pays("mejunje")).toBeCloseTo(PAY_S[1] / 20, 6);
  });
  it("el reloj frena las tintas en reposo y la cuchara de encina sigue más rato", () => {
    const game = newGame();
    const { calm } = game.brew.body;
    game.sparks = 1e9;
    game.moon = 3;
    while (game.hang());
    expect(game.amulets.size).toBe(6);
    expect(game.brew.body.calm).toBeCloseTo(calm / 2, 6);
    brewed(game, "naranja");
    game.stir(MIDDLE + 12, MIDDLE);
    game.coast(2, 3);
    run(game, 4);
    expect(game.stirring).toBe(true);
    run(game, 3);
    expect(game.stirring).toBe(false);
  });
});

describe("el gato", () => {
  const peeking = () => {
    const game = newGame(3);
    game.moon = 2;
    game.boss = "bruma";
    brewed(game, "naranja");
    game.touch();
    let came = false;
    for (let i = 0; i < CAT.first * 10 + 20 && !came; i++) came = game.step(0.1).some((h) => h.type === "cat" && h.does === "comes");
    expect(came).toBe(true);
    return game;
  };
  it("no aparece en la luna nueva", () => {
    const game = newGame();
    expect(run(game, CAT.first + 60).some((h) => h.type === "cat")).toBe(false);
  });
  it("si lo espantas paga una vez y tarda en volver", () => {
    const game = peeking();
    const before = game.sparks;
    const pays = game.shoo();
    expect(pays).toBeGreaterThanOrEqual(CAT.min);
    expect(game.sparks).toBeCloseTo(before + pays, 6);
    expect(game.shoo()).toBe(0);
    expect(game.cat.waiting).toBeGreaterThanOrEqual(CAT.every[0]);
    expect(game.cat.waiting).toBeLessThanOrEqual(CAT.every[1]);
  });
  it("si lo dejas, mete la pata y la siguiente que bebe sale con bigotes; solo ella", () => {
    const game = peeking();
    expect(run(game, CAT.warns + 0.5).some((h) => h.type === "cat" && h.does === "stirs")).toBe(true);
    expect(game.stirring).toBe(true);
    brewed(game, "naranja");
    expect(game.bottle()!.whiskers).toBe(true);
    brewed(game, "naranja");
    expect(game.bottle()!.whiskers).toBe(false);
  });
});

describe("el caldo y el aquelarre", () => {
  const ready = () => {
    const game = newGame();
    game.moon = 5;
    game.boss = "retama";
    game.levels.lena = 9;
    game.sparks = MOONS[4]!.goal.cost + 5;
    game.found.set("naranja", 3).set("luna", 2);
    game.made.set("naranja", 3).set("luna", 2);
    game.amulets.add("embudo");
    return game;
  };
  it("solo con la luna llena, su poción y los destellos", () => {
    const game = ready();
    game.sparks = 5;
    expect(game.coven("leche")).toBe(false);
    const early = ready();
    early.moon = 4;
    expect(early.coven("leche")).toBe(false);
    expect(ready().advance("bruma")).toBe(false);
  });
  it("deja una estrella y el pliego, y lo demás empieza en otro caldo", () => {
    const game = ready();
    expect(game.coven("leche")).toBe(true);
    expect([game.covens, game.moon, game.sparks, game.boss, game.levels.lena, game.amulets.size, game.broth]).toEqual([1, 1, 0, null, 0, 0, "leche"]);
    expect(game.found.get("naranja")).toBe(3);
    expect(game.made.size).toBe(0);
    expect(game.recipe.id).toBe("naranja");
    expect(game.boost).toBeCloseTo(COVEN_PAYS * BROTHS.leche.pays, 6);
    // Volver a hacer una ya conocida es otra vez la primera de esta noche.
    brewed(game, "naranja");
    expect(game.bottle()!.first).toBe(true);
    // Y la luna pide otra vez su poción.
    game.sparks = 1e9;
    expect(game.goal.ready).toBe(false);
  });
  it("cada caldo cambia lo que dice", () => {
    const of = (id: (typeof BROTH_IDS)[number]) => {
      const game = newGame();
      game.broth = id;
      return game;
    };
    expect(of("ortigas").recharge).toBeCloseTo(of("pozo").recharge / 2, 6);
    expect(of("leche").boost).toBeCloseTo(2, 6);
    expect(of("leche").brew.body.mix).toBeLessThan(1);
    expect(run(of("pozo"), 300).some((h) => h.type === "bolt")).toBe(false);
    const storm = of("tormenta");
    storm.found.set("naranja", 1);
    expect(run(storm, BROTHS.tormenta.bolt + 1).filter((h) => h.type === "bolt")).toHaveLength(1);
  });
  it("con una receta de luna llena en el atril el caldero da luz; con otra, no", () => {
    const game = newGame();
    game.moon = 5;
    game.choose("oro");
    expect(game.brew.light).toBe(true);
    game.choose("calabaza");
    expect(game.brew.light).toBe(false);
  });
});

describe("las brujas solas", () => {
  it("echan lo que falta, remueven y embotellan cuando ya sale bien", () => {
    const idle = { todo: [], more: false, since: 50, stars: 0, own: true, right: true, enough: true, unmixed: 0.5, still: false } as const;
    expect(nextMove({ ...idle, todo: [2, 1] })).toEqual({ type: "pour", ink: 2 });
    expect(nextMove(idle)).toEqual({ type: "stir" });
    expect(nextMove({ ...idle, stars: 1 })).toEqual({ type: "stir" });
    expect(nextMove({ ...idle, stars: 2 })).toEqual({ type: "bottle" });
    expect(nextMove({ ...idle, stars: 3, since: 8 })).toEqual({ type: "stir" });
    expect(nextMove({ ...idle, stars: 1, since: CREW.settle + 1 })).toEqual({ type: "bottle" });
    expect(nextMove({ ...idle, since: CREW.giveUp + 1 })).toEqual({ type: "bottle" });
    // Casi vacío no hay nada que embotellar: echan ellas lo que haga falta.
    expect(nextMove({ ...idle, enough: false, since: 400 })).toEqual({ type: "refill" });
  });
  it("esperan a que mezcle para la segunda tanda, no remueven las vetas y no embotellan otra por error", () => {
    const idle = { todo: [], more: true, since: 30, stars: 2, own: true, right: false, enough: true, unmixed: 0.5, still: false } as const;
    expect(nextMove(idle)).toEqual({ type: "stir" });
    expect(nextMove({ ...idle, unmixed: 0.1 })).toEqual({ type: "add" });
    expect(nextMove({ ...idle, since: CREW.patience + 1 })).toEqual({ type: "add" });
    expect(nextMove({ ...idle, more: false })).toEqual({ type: "stir" });
    expect(nextMove({ ...idle, more: false, still: true, stars: 0 })).toEqual({ type: "wait" });
  });
  it("lo que dejas a medias lo acaban pronto, salga lo que salga", () => {
    const yours = { todo: [], more: false, since: 30, stars: 2, own: false, right: false, enough: true, unmixed: 0.5, still: false } as const;
    expect(nextMove(yours)).toEqual({ type: "bottle" });
    expect(nextMove({ ...yours, stars: 0 })).toEqual({ type: "stir" });
    expect(nextMove({ ...yours, stars: 0, since: CREW.leftover + 1 })).toEqual({ type: "bottle" });
    // Un caldero turbio no las atasca aunque vuelvas cada cinco minutos.
    const game = newGame(2);
    game.bottles = 1;
    game.brew.load(Array.from({ length: SIZE }, (_, i) => (i % 3) + 4).join(""));
    game.touch();
    expect(run(game, 150).some((h) => h.type === "bottled")).toBe(true);
  });
  it("no se meten mientras juegas, y sin ti preparan pociones", () => {
    const game = newGame(4);
    game.bottles = 1;
    game.pour(1, MIDDLE, MIDDLE);
    expect(run(game, IDLE_S - 1).some((h) => h.type === "pour")).toBe(false);
    const happened = run(game, 600);
    expect(happened.some((h) => h.type === "pour")).toBe(true);
    const bottles = happened.filter((h) => h.type === "bottled");
    expect(bottles.length).toBeGreaterThan(2);
    expect(game.found.size).toBeGreaterThan(1);
    // Sus tintas no salen de tus frascos.
    expect(game.jars[2]).toBe(JAR.max);
    game.touch();
    expect(run(game, IDLE_S - 1)).toEqual([]);
  }, 20_000);
});

describe("ausencias y partida", () => {
  it.each([1, 2, 3])("con la luna %i, una ausencia da casi lo mismo que mirar sin tocar", (moon) => {
    const start = (seed: number) => {
      const game = newGame(seed);
      game.moon = moon;
      for (const { id } of RECIPES.filter((r) => r.moon <= moon)) game.made.set(id, 2);
      game.recipe = RECIPES.find((r) => r.moon === moon)!;
      game.bottles = 6;
      return game;
    };
    // Tres partidas: en una sola manda el azar de cada mezcla.
    let watched = 0;
    for (const seed of [5, 6, 7]) {
      const game = start(seed);
      run(game, 1200);
      watched += game.sparks / 3;
    }
    const absent = start(5);
    const { sparks, bottles } = absent.away(1200);
    expect(sparks).toBe(absent.sparks);
    expect(bottles).toBeGreaterThan(5);
    expect(absent.sparks / watched).toBeGreaterThan(0.85);
    expect(absent.sparks / watched).toBeLessThan(1.15);
  }, 20_000);
  it("en una ausencia descubren pociones, pero la luna te espera", () => {
    const game = newGame(6);
    const { fresh } = game.away(8 * 3600);
    expect(fresh).toBe(6);
    expect(game.found.size).toBe(6);
    expect(game.moon).toBe(1);
    expect(newGame().away(5)).toEqual({ sparks: expect.any(Number), bottles: 0, fresh: 0, rest: 5 });
  });
  it("se guarda y se abre idéntica", () => {
    const game = newGame(7);
    game.sparks = 1234.5;
    game.moon = 2;
    game.levels.lena = 4;
    game.found.set("naranja", 3).set("brasa", 1);
    game.made.set("naranja", 3);
    game.boss = "centella";
    game.amulets.add("embudo").add("reloj");
    game.covens = 2;
    game.broth = "tormenta";
    game.choose("brasa");
    game.pour(1, 20, 30);
    run(game, 1);
    const saved = JSON.parse(JSON.stringify(game.toSave(99)));
    const back = new Game(seededRandom(8), saved);
    expect(back.savedAt).toBe(99);
    expect(back.toSave(99)).toEqual(saved);
    expect(back.recipe.id).toBe("brasa");
  });
  it("guardada en cualquier momento de una noche movida, se abre", () => {
    const game = newGame(11);
    game.moon = 5;
    game.boss = "centella";
    game.broth = "tormenta";
    game.bottles = 3;
    game.amulets.add("embudo").add("cascabel");
    let peeks = 0;
    for (let i = 0; i < 14_000; i++) {
      game.step(0.1);
      if (!game.cat.peeking && i % 200) continue;
      peeks += +game.cat.peeking;
      expect(() => new Game(seededRandom(1), JSON.parse(JSON.stringify(game.toSave(i)))), `paso ${i}`).not.toThrow();
    }
    expect(peeks).toBeGreaterThan(100);
  }, 30_000);
  it("una partida de la primera entrega se abre, y te deja elegir quién manda", () => {
    const old = { guardada: 9, destellos: 77, luna: 2, botellas: 12, niveles: { lena: 5, despensa: 2 }, frascos: [4, 1.5, 0], pociones: { naranja: 3, morada: 2 }, receta: "brasa", fijada: false, caldero: "0".repeat(SIZE) };
    const game = new Game(seededRandom(1), MIGRATIONS[2]!(MIGRATIONS[1]!(old)));
    expect([game.moon, game.sparks, game.found.size, game.made.get("morada"), game.broth, game.leaderless]).toEqual([2, 77, 2, 2, "pozo", true]);
    // Las brujas ya habían probado lo suyo.
    expect([game.witnessed, game.reactions.get("barba")]).toEqual([2, 1 << DRINKER_IDS.indexOf("centella")]);
    expect(game.advance("bruma")).toBe(true);
    expect([game.moon, game.boss, game.leaderless]).toEqual([2, "bruma", false]);
  });
  it("una partida imposible no se abre", () => {
    const good = JSON.parse(JSON.stringify(newGame().toSave(1)));
    const open = (change: object) => () => new Game(seededRandom(1), { ...good, ...change });
    expect(open({})).not.toThrow();
    for (const change of [{ destellos: -1 }, { destellos: null }, { luna: 9 }, { luna: 1.5 }, { receta: "sopa" }, { receta: "brasa" }, { pociones: { sopa: 3 } }, { pociones: { roja: 7 } }, { frascos: [1, 2] }, { niveles: { lena: 1 } }, { caldero: "xyz" }, { manda: "merlin" }, { amuletos: ["pata"] }, { amuletos: null }, { caldo: "gazpacho" }, { caldo: "toString" }, { aquelarres: -1 }, { hechas: { roja: 9 } }, { gato: -4 }, { descanso: 1e9 }, { corchadas: null }, { corchadas: [["sopa", 1, 5]] }, { corchadas: [["roja", 0, 5]] }, { corchadas: [["roja", 2, -5]] }, { reacciones: { sopa: 1 } }, { reacciones: { barba: 999 } }]) {
      expect(open(change), JSON.stringify(change)).toThrow();
    }
  });
});
