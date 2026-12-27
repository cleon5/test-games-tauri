import { describe, expect, it } from "vitest";
import { MIDDLE, type Ink } from "./brew.ts";
import { nextLesson } from "./lesson.ts";
import { seededRandom } from "./random.ts";
import { recipeOf, sayRecipe } from "./recipes.ts";
import { Game } from "./sim.ts";

describe("el primer minuto", () => {
  it("cada paso espera a que lo hagas, en orden, y se acaba", () => {
    const game = new Game(seededRandom(2));
    const wait = (seconds: number) => {
      for (let i = 0; i < seconds * 10; i++) game.step(0.1);
    };
    const pour = (ink: Ink) => {
      expect(game.pour(ink, MIDDLE, MIDDLE)).toBe(true);
      wait(1);
    };
    expect(nextLesson(game)?.on).toBe("bowl-1");
    pour(1);
    expect(nextLesson(game)?.on).toBe("bowl-2");
    pour(2);
    expect(nextLesson(game)?.on).toBe("bowl-1");
    pour(1);
    pour(2);
    expect(nextLesson(game)?.on).toBe("spoon");
    for (let i = 0; i < 300 && !game.result; i++) {
      game.stir(MIDDLE + 14 * Math.cos(i * 0.3), MIDDLE + 14 * Math.sin(i * 0.3));
      game.step(0.1);
    }
    expect(nextLesson(game)?.on).toBe("flask");
    const bottle = game.dip()!;
    expect(nextLesson(game)?.on).toBe("guest");
    expect(game.drink(bottle, "king", game.recipe)).toMatchObject({ first: true, tip: true, novel: true });
    expect(nextLesson(game)?.on).toBe("lena");
    expect(game.buy("lena")).toBe(true);
    expect(nextLesson(game)?.on).toBe("bowl-3");
    pour(3);
    expect(nextLesson(game)).toBeNull();
    // Con lo suyo dentro y sin mezclar, el fuelle.
    for (const ink of [2, 3, 2] as const) pour(ink);
    wait(1);
    expect(nextLesson(game)?.on).toBe("bellows");
    game.blow();
    expect(nextLesson(game)).toBeNull();
  });
  it("quien echa a su manera no se queda atascado", () => {
    const game = new Game(seededRandom(3));
    for (const ink of [2, 2, 2] as const) game.pour(ink, MIDDLE, MIDDLE);
    // Una tinta sola ya es una poción.
    expect(nextLesson(game)?.on).toBe("bowl-1");
    for (const ink of [1, 1] as const) game.pour(ink, MIDDLE, MIDDLE);
    expect(nextLesson(game)?.on).toBe("spoon");
  });
  it("en cada luna nueva cuenta cómo se prepara, hasta que sale la primera", () => {
    const game = new Game(seededRandom(5));
    game.bottles = 30;
    game.levels.lena = 1;
    game.found.set("naranja", 2).set("verde", 2);
    game.moon = 3;
    game.boss = "retama";
    game.recipe = recipeOf("ascua")!;
    expect(nextLesson(game)?.text).toMatch(/no remuevas/);
    game.pour(1, MIDDLE, MIDDLE);
    for (let i = 0; i < 20; i++) game.step(0.1);
    expect(nextLesson(game)?.text).toBe("4 tomates y 4 limones, cada cosa por su lado. Sin remover.");
    game.found.set("trigal", 1);
    expect(nextLesson(game)).toBeNull();
  });
  it("la receta dicha: qué echar, y cuándo la segunda tanda", () => {
    const say = (id: string) => sayRecipe(recipeOf(id)!);
    expect(say("naranja")).toBe("2 tomates y 2 limones, y remueve.");
    expect(say("azul")).toBe("3 arándanos, y nada más.");
    expect(say("arlequin")).toBe("2 tomates, 2 limones y 2 arándanos, cada cosa por su lado. Sin remover.");
    expect(say("oro")).toBe("1 tomate y 1 arándano, y remueve. Cuando esté mezclado, 5 limones, y remueve.");
  });
  it("con la luna lista dice qué tocar la primera noche, y no todas", () => {
    const game = new Game(seededRandom(6));
    game.bottles = 9;
    game.levels.lena = 1;
    game.found.set("morada", 2).set("naranja", 2);
    game.made.set("morada", 2);
    game.sparks = 1e6;
    expect(nextLesson(game)?.on).toBe("moon");
    game.covens = 1;
    expect(nextLesson(game)).toBeNull();
  });
  it("calla mientras trabajan ellas", () => {
    const game = new Game(seededRandom(4));
    for (let i = 0; i < 480; i++) game.step(0.1);
    expect(game.working).toBe(true);
    expect(nextLesson(game)).toBeNull();
  });
});
