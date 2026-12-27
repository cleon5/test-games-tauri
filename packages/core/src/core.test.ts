import { describe, expect, it, test } from "vitest";
import { awaySeconds, createStepper, decodeSave, encodeSave, exportSave, formatNumber, importSave } from "./index.ts";

test.each([
  [0, "0"], [999, "999"], [1000, "1 K"], [1200, "1,2 K"], [3.4e6, "3,4 M"], [5.6e9, "5,6 B"],
  [999_999, "999,9 K"], [2.5e12, "2,5 T"], [1.5e18, "1,5e18"],
])("formatNumber(%s) = %s", (n, text) => expect(formatNumber(n)).toBe(text));

describe("createStepper", () => {
  const count = () => {
    let steps = 0;
    return { stepper: createStepper(() => steps++), steps: () => steps };
  };
  it("guarda el tiempo sobrante", () => {
    const c = count();
    expect(c.stepper.advance(250)).toBe(2);
    expect(c.stepper.advance(50)).toBe(1);
    expect(c.steps()).toBe(3);
  });
  it("descarta lo que pasa de 60 segundos", () => {
    const c = count();
    expect(c.stepper.advance(10 * 60_000)).toBe(600);
    expect(c.stepper.advance(99)).toBe(0);
  });
  it("avisa del tiempo que se salta", () => {
    const skipped: number[] = [];
    createStepper(() => {}, { onSkipped: (ms) => skipped.push(ms) }).advance(90_000);
    expect(skipped).toEqual([30_000]);
  });
  it("ignora tiempo negativo o inválido", () => {
    const c = count();
    expect(c.stepper.advance(-5)).toBe(0);
    expect(c.stepper.advance(NaN)).toBe(0);
    expect(c.stepper.advance(100)).toBe(1);
  });
});

describe("guardado", () => {
  it("ida y vuelta", () => expect(decodeSave(encodeSave(1, { a: 1 }), 1)).toEqual({ a: 1 }));
  it("migra", () => {
    const migrations = { 1: (d: unknown) => ({ ...(d as object), b: 2 }) };
    expect(decodeSave(encodeSave(1, { a: 1 }), 2, migrations)).toEqual({ a: 1, b: 2 });
  });
  it.each([encodeSave(9, {}), "{}", "null", "[]", '{"version":"1","data":{}}', "no json"])(
    "rechaza %s", (raw) => expect(() => decodeSave(raw, 1)).toThrow(),
  );
});

test.each([
  [null, 5000, 0], [0, 90_000, 90], [90_000, 0, 0], [0, 100 * 3_600_000, 8 * 3600], [NaN, 5, 0],
])("awaySeconds(%s, %s) = %s", (savedAt, now, seconds) => expect(awaySeconds(savedAt, now)).toBe(seconds));

describe("exportar e importar", () => {
  const raw = encodeSave(1, { palabra: "año ñandú" });
  it("ida y vuelta, aunque el texto se parta en líneas", () => {
    expect(importSave(exportSave(raw).replace(/(.{10})/g, "$1\n"))).toBe(raw);
  });
  it.each(["", "hola", "TG1:%%%", "TG1:/w=="])("rechaza «%s»", (text) => expect(() => importSave(text)).toThrow());
});
