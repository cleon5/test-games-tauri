import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { shapeOf } from "./shapes.ts";

it("reconoce la forma de las palabras del Quijote", () => {
  expect(shapeOf("hacer")).toEqual({ shape: "inf", display: "hacer" });
  expect(shapeOf("leyendo")?.shape).toBe("ger");
  expect(shapeOf("cansado")?.shape).toBe("masc");
  expect(shapeOf("encantada")?.shape).toBe("fem");
  expect(shapeOf("caballeros")?.shape).toBe("plural");
});
it("no se deja engañar por la terminación, ni acepta las que no salen en el libro", () => {
  for (const word of ["lugar", "mujer", "cuando", "marido", "espada", "estos", "menos", "bular"]) expect(shapeOf(word), word).toBeNull();
});
it("devuelve la tilde que le toca", () => {
  expect(shapeOf("caido")).toEqual({ shape: "masc", display: "caído" });
  expect(shapeOf("pajaros")?.display).toBe("pájaros");
});
it("ocupa poco", () => expect(readFileSync(new URL("./shapes.gen.ts", import.meta.url)).length).toBeLessThan(25_000));
