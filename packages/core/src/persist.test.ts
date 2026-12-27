import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeSave, exportSave, openSave } from "./index.ts";

const fail = () => Promise.reject(new Error("disco"));
function setup(raw: string | null, broken: { load?: boolean; write?: boolean; quarantine?: boolean } = {}) {
  const disk = { raw, aside: [] as string[] };
  const notices: string[] = [];
  const reload = vi.fn();
  const storage = {
    loadSave: () => (broken.load ? fail() : Promise.resolve(disk.raw)),
    writeSave: async (contents: string) => {
      if (broken.write) await fail();
      disk.raw = contents;
    },
    quarantineSave: async () => {
      if (broken.quarantine) await fail();
      if (disk.raw !== null) disk.aside.push(disk.raw);
      disk.raw = null;
    },
  };
  const open = () =>
    openSave({
      version: 1,
      create: (data?: unknown) => {
        if (data === undefined) return { n: 0 };
        if (typeof (data as { n?: unknown }).n !== "number") throw new Error("no se entiende");
        return { n: (data as { n: number }).n };
      },
      dump: (game) => game,
      notice: (text) => notices.push(text),
      storage,
      reload,
    });
  return { disk, notices, reload, broken, open };
}

describe("openSave", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));

  it("carga, guarda y empieza de cero si no hay partida", async () => {
    const first = setup(encodeSave(1, { n: 7 }));
    const slot = await first.open();
    expect(slot.game.n).toBe(7);
    slot.game.n = 8;
    await slot.save();
    expect(first.disk.raw).toBe(encodeSave(1, { n: 8 }));
    expect((await setup(null).open()).game.n).toBe(0);
  });

  it("si no se puede leer, no guarda encima", async () => {
    const s = setup(encodeSave(1, { n: 7 }), { load: true });
    await (await s.open()).save();
    expect(s.disk.raw).toBe(encodeSave(1, { n: 7 }));
    expect(s.notices).toHaveLength(1);
  });

  it("aparta la que no se entiende; si no puede, no guarda encima", async () => {
    const bad = encodeSave(1, { n: "x" });
    const ok = setup(bad);
    await (await ok.open()).save();
    expect(ok.disk).toEqual({ raw: encodeSave(1, { n: 0 }), aside: [bad] });
    const stuck = setup(bad, { quarantine: true });
    await (await stuck.open()).save();
    expect(stuck.disk.raw).toBe(bad);
  });

  it.each(["", '{"version":1,"da'])("con el archivo dañado (%j) lo aparta igual y avisa", async (bad) => {
    const s = setup(bad);
    expect((await s.open()).game.n).toBe(0);
    expect(s.disk).toEqual({ raw: null, aside: [bad] });
    expect(s.notices).toEqual([expect.stringContaining("no se entendía")]);
  });

  it("importa, aparta la anterior y recarga sin que un guardado la pise", async () => {
    const old = encodeSave(1, { n: 7 });
    const s = setup(old);
    const slot = await s.open();
    const next = encodeSave(1, { n: 99 });
    await slot.prepareImport(exportSave(next))();
    await slot.save();
    expect(s.disk).toEqual({ raw: next, aside: [old] });
    expect(s.reload).toHaveBeenCalledOnce();
  });

  it("rechaza un texto inválido y, si falla al escribir, sigue guardando la actual", async () => {
    const s = setup(encodeSave(1, { n: 7 }));
    const slot = await s.open();
    expect(() => slot.prepareImport("hola")).toThrow();
    expect(() => slot.prepareImport(exportSave(encodeSave(1, {})))).toThrow();
    s.broken.write = true;
    await expect(slot.prepareImport(exportSave(encodeSave(1, { n: 99 })))()).rejects.toThrow();
    expect(s.reload).not.toHaveBeenCalled();
    s.broken.write = false;
    await slot.save();
    expect(s.disk.raw).toBe(encodeSave(1, { n: 7 }));
  });
});
