import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { AMULET_IDS } from "./balance.ts";
import { CAST } from "./people.ts";
import MAP from "./piezas.json" with { type: "json" };
import { RECIPES } from "./recipes.ts";

// Los personajes traen las bocas dibujadas, y aquí no hay navegador.
vi.hoisted(() => vi.stubGlobal("Path2D", class {}));
const has = (name: string) => expect(Object.hasOwn(MAP.sprites, name), `falta «${name}»`).toBe(true);

describe("las piezas horneadas", () => {
  it("sale de las piezas de ahora: si falla, `pnpm --filter caldero hornear`", () => {
    const pieces = ["../scripts/piezas.ts", "./palette.ts"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("").replaceAll("\r", "");
    expect(MAP.seal).toBe(createHash("sha256").update(pieces).digest("hex").slice(0, 16));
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
