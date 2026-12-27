import { decodeSave, encodeSave, exportSave, importSave, type Migration } from "./save.ts";
import { shell } from "./window.ts";

const SAVE_EVERY_MS = 30_000;

export interface SaveOptions<G> {
  version: number;
  migrations?: Record<number, Migration>;
  /** Sin datos, partida nueva. Lanza si los datos no se entienden. */
  create: (data?: unknown) => G;
  dump: (game: G) => unknown;
  notice: (text: string) => void;
  storage?: Pick<typeof shell, "loadSave" | "writeSave" | "quarantineSave">;
  reload?: () => void;
}

/** Carga la partida. Si no se puede leer ni apartar, se juega sin guardar para no pisarla. */
export async function openSave<G>(options: SaveOptions<G>) {
  const { version, migrations, create, dump, notice, storage = shell, reload = () => location.reload() } = options;
  let canSave = true;

  async function load(): Promise<G> {
    let raw: string | null;
    try {
      raw = await storage.loadSave();
    } catch (error) {
      console.error(error);
      canSave = false;
      notice("No se pudo leer tu partida. Esta sesión no se guardará.");
      return create();
    }
    if (raw === null) return create();
    try {
      return create(decodeSave(raw, version, migrations));
    } catch (error) {
      console.error(error);
    }
    try {
      await storage.quarantineSave();
      notice("Tu partida no se entendía. Está apartada en la carpeta de datos y empiezas una nueva.");
    } catch (error) {
      console.error(error);
      canSave = false;
      notice("Tu partida no se entiende y no se pudo apartar. Esta sesión no se guardará.");
    }
    return create();
  }

  const game = await load();
  const current = () => encodeSave(version, dump(game));
  return {
    game,
    save: async (): Promise<void> => {
      if (canSave) await storage.writeSave(current());
    },
    exportText: () => exportSave(current()),
    /** Valida el texto y devuelve cómo aplicarlo. Lanza si no sirve. */
    prepareImport: (text: string) => {
      const raw = importSave(text);
      create(decodeSave(raw, version, migrations));
      return async (): Promise<void> => {
        const before = canSave;
        canSave = false;
        try {
          await storage.quarantineSave();
          await storage.writeSave(raw);
        } catch (error) {
          // La partida en curso sigue en memoria y volverá a guardarse.
          canSave = before;
          throw error;
        }
        reload();
      };
    },
  };
}

/** Guarda cada 30 segundos y al salir. */
export function autosave(save: () => Promise<void>, notice: (text: string) => void): void {
  window.setInterval(() => {
    save().catch((error) => {
      console.error(error);
      notice("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
    });
  }, SAVE_EVERY_MS);
  shell.onQuitRequested(() => {
    save()
      .catch(console.error)
      .finally(() => void shell.quit());
  });
}
