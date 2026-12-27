type Data = Record<string, unknown>;

/** Antes del taller no había anchos, detalles ni tintes. */
const plain = (cloth: unknown): unknown => (cloth === null ? null : { ...(cloth as Data), warps: 48, details: {}, dyed: null });

/** `migrations[n]` lleva una partida de la versión n a la n + 1. */
export const migrations: Record<number, (data: unknown) => unknown> = {
  1: (data) => {
    const old = data as { cloths: unknown[]; loom: { cloth: unknown } };
    return { ...old, cloths: old.cloths.map(plain), loom: { ...old.loom, cloth: plain(old.loom.cloth) } };
  },
};
