import { expect, it } from "vitest";
import { parseFrames } from "./frames.ts";
import { View } from "./layout.ts";
import { Lesson } from "./lesson.ts";
import { Line } from "./line.ts";
import { World } from "./world.ts";

const start = (frame = "Cara de {animal}") => {
  const world = new World(1, () => 0.5);
  const view = new View();
  view.awake = true;
  const line = new Line(() => parseFrames(frame)[0]!, () => true);
  const lesson = new Lesson(world, line, true);
  const run = (seconds: number, asked = false) => {
    for (let t = 0; t < seconds; t += 0.05) {
      if (line.step(0.05)) lesson.heard();
      lesson.step(0.05, view, asked);
      world.step(0.05, view);
    }
  };
  return { world, view, line, lesson, run, says: () => world.parrot?.say };
};

it("a quien empieza, la lora le enseña a rellenar la frase y a leerla", () => {
  const { world, line, run, says } = start("{animal} con {animal}");
  run(5);
  expect(world.parrot).toMatchObject({ state: "sits", say: "Caza una palabra con pinza" });
  line.hang("gato");
  run(0.1);
  expect(says()).toBe("Ahora otra con pinza");
  line.hang("perro");
  run(0.1);
  expect(says()).toBe("Ahora toca la campanilla");
  line.read();
  run(4);
  expect(world.parrot).toMatchObject({ state: "goes", say: "¡Eso es! Con la tinta, contrata más" });
  run(20);
  expect(world.parrot).toBeNull();
});
it("los plátanos se los cuenta pasado el primer minuto, y se calla cuando un mono come", () => {
  const { world, line, lesson, run, says } = start();
  run(1);
  line.hang("gato");
  line.read();
  run(50);
  expect(world.parrot).toBeNull();
  run(15);
  expect(says()).toBe("Lánzales un plátano del racimo");
  lesson.ate();
  run(15);
  expect(world.parrot).toBeNull();
  lesson.ate();
  run(60);
  expect(world.parrot).toBeNull();
});
it("no insiste con los plátanos", () => {
  const { world, line, run } = start();
  run(1);
  line.hang("gato");
  line.read();
  run(120);
  expect(world.parrot).toBeNull();
});
it("si llega un encargo, es lo que dice", () => {
  const { world, run, says } = start();
  run(5);
  run(0.1, true);
  expect(says()).toBe("");
  run(5);
  expect([world.parrot?.state, says()]).toEqual(["sits", ""]);
});
it("no molesta a quien ya ha jugado, ni con la franja agachada", () => {
  const veteran = new World(3, () => 0.5);
  const view = new View();
  const line = new Line(() => parseFrames("Cara de {animal}")[0]!, () => true);
  new Lesson(veteran, line, false).step(1, view);
  expect(veteran.parrot).toBeNull();
  const { world, view: low, run } = start();
  low.duck(true);
  run(2);
  expect(world.parrot).toBeNull();
});
