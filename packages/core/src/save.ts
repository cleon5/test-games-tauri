export type Migration = (data: unknown) => unknown;

export function encodeSave(version: number, data: unknown): string {
  return JSON.stringify({ version, data });
}

/** `migrations[n]` lleva los datos de la versión n a la n + 1. */
export function decodeSave(raw: string, version: number, migrations: Record<number, Migration> = {}): unknown {
  const parsed = JSON.parse(raw) as { version?: unknown; data?: unknown } | null;
  const found = parsed?.version;
  if (typeof found !== "number" || !Number.isInteger(found) || parsed?.data === undefined) {
    throw new Error("La partida no tiene un formato válido");
  }
  if (found > version) throw new Error(`La partida es de una versión más nueva (${found})`);
  let data: unknown = parsed.data;
  for (let v = found; v < version; v++) {
    const migrate = migrations[v];
    if (!migrate) throw new Error(`Falta la migración desde la versión ${v}`);
    data = migrate(data);
  }
  return data;
}

const EXPORT_PREFIX = "TG1:";

/** La partida como texto de una línea, para copiarla. */
export function exportSave(raw: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(raw)) binary += String.fromCharCode(byte);
  return EXPORT_PREFIX + btoa(binary);
}

export function importSave(text: string): string {
  const clean = text.replace(/\s+/g, "");
  if (!clean.startsWith(EXPORT_PREFIX)) throw new Error("El texto no es una partida exportada");
  const binary = atob(clean.slice(EXPORT_PREFIX.length));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}
