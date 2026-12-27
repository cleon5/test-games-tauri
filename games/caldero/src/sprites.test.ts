import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { AMULET_IDS } from "./balance.ts";
import { CAST } from "./people.ts";
import { DRAW } from "./pieces.ts";
import { RECIPES } from "./recipes.ts";

// Los personajes traen las bocas dibujadas, y aquí no hay navegador.
vi.hoisted(() => vi.stubGlobal("Path2D", class {}));
const has = (name: string) => expect(DRAW.has(name), `falta «${name}»`).toBe(true);

describe("las piezas", () => {
  it("solo usan el SVG que entiende `svg.ts`", () => {
    const known: Record<string, string> = { g: "transform clip-path", clipPath: "id", path: "d fill stroke stroke-width stroke-linecap stroke-linejoin transform opacity clip-rule", circle: "cx cy r fill stroke stroke-width fill-opacity transform", ellipse: "cx cy rx ry fill stroke stroke-width transform", rect: "x y width height fill" };
    for (const [name, [, , , , body]] of DRAW) for (const [, tag, rest] of body.matchAll(/<([a-zA-Z]+)([^>]*)>/g)) {
      expect(Object.keys(known), name).toContain(tag);
      for (const [, attribute, value] of rest!.matchAll(/([\w-]+)="([^"]*)"/g)) {
        expect(known[tag!]!.split(" "), `${name}: <${tag}>`).toContain(attribute);
        expect(value, `${name}: ${attribute}`).not.toMatch(/NaN|undefined/);
      }
    }
  });
  it("tiene todo lo que se dibuja", () => {
    for (const { id } of RECIPES) has(`potion-${id}`);
    for (const id of AMULET_IDS) has(`charm-${id}`);
    // Las de cada personaje.
    for (const { body, head, top, under, nose, arm } of Object.values(CAST)) for (const name of [body, head, top, under, nose?.[0], arm?.[0]]) if (name) has(name);
    for (let i = 0; i <= 8; i++) has(`bottle${i}`);
    for (let i = 1; i <= 5; i++) has(`moon${i}`);
    for (const kind of ["", "-row", "-crowd", "-rows", "-both"]) has(`thought${kind}`);
    // Y las que se nombran a mano en el código.
    const here = new URL(".", import.meta.url);
    const code = readdirSync(here).filter((f) => f.endsWith(".ts") && !f.includes(".test.")).map((f) => readFileSync(new URL(f, here), "utf8")).join("\n");
    const named = [...code.matchAll(/(?:put\((?:c|to), |part\(|smoke\(|piece: )"([\w-]+)"/g)].map((m) => m[1]!);
    expect(named.length).toBeGreaterThan(40);
    named.forEach(has);
  });
  it("no se pintan con suavizado alto: la gráfica copiaría la hoja en cada cuadro", () => {
    const paint = readFileSync(new URL("./paint.ts", import.meta.url), "utf8");
    const smooth = [...paint.matchAll(/imageSmoothingQuality = "high";([^]*?)imageSmoothingQuality = "low";/g)].map((m) => m[1]!);
    expect(smooth.length).toBe(paint.split('"high"').length - 1);
    for (const code of smooth) expect(code).not.toMatch(/put\(/);
  });
});
