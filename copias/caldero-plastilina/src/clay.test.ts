import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AMULET_IDS } from "./balance.ts";
import { GUEST_IDS } from "./drinkers.ts";
import MAP from "./piezas.json" with { type: "json" };
import { RECIPES } from "./recipes.ts";

const has = (name: string) => expect(Object.hasOwn(MAP.sprites, name), `falta «${name}»`).toBe(true);

describe("la plastilina horneada", () => {
  it("sale de las piezas de ahora: si falla, `pnpm --filter caldero hornear`", () => {
    const pieces = readFileSync(new URL("../scripts/piezas.ts", import.meta.url), "utf8").replaceAll("\r", "");
    expect(MAP.seal).toBe(createHash("sha256").update(pieces).digest("hex").slice(0, 16));
  });
  it("tiene todo lo que se dibuja", () => {
    for (const { id } of RECIPES) has(`potion-${id}`);
    for (const id of AMULET_IDS) has(`charm-${id}`);
    for (const id of GUEST_IDS) has(`lump-${id}`);
    for (let i = 0; i <= 8; i++) has(`bottle${i}`);
    for (let i = 1; i <= 5; i++) for (const name of ["moon", "placa"]) has(`${name}${i}`);
    // Y las que se nombran a mano en el código.
    const here = new URL(".", import.meta.url);
    const code = readdirSync(here).filter((f) => f.endsWith(".ts") && !f.includes(".test.")).map((f) => readFileSync(new URL(f, here), "utf8")).join("\n");
    const named = [...code.matchAll(/(?:put\((?:c|to), |part\(|smoke\(|piece: )"([\w-]+)"/g)].map((m) => m[1]!);
    expect(named.length).toBeGreaterThan(40);
    named.forEach(has);
  });
});
