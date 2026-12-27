/** Lectores de la partida: lanzan si algo no es lo que debe. */
export function check(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(`Partida no válida: ${what}`);
}
export function object(value: unknown): Record<string, unknown> {
  check(typeof value === "object" && value !== null && !Array.isArray(value), "se esperaba un objeto");
  return value as Record<string, unknown>;
}
export function list(value: unknown): unknown[] {
  check(Array.isArray(value), "se esperaba una lista");
  return value;
}
export function whole(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  check(typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max, `número ${String(value)}`);
  return value;
}
export function flag(value: unknown): boolean {
  check(typeof value === "boolean", "se esperaba sí o no");
  return value;
}
export function words(value: unknown, max: number): string {
  check(typeof value === "string" && value.length > 0 && value.length <= max, "texto vacío o demasiado largo");
  return value;
}
export function one<T extends string>(options: readonly T[], value: unknown): T {
  check(options.includes(value as T), `opción ${String(value)}`);
  return value as T;
}
export const maybe = <T>(value: unknown, read: (value: unknown) => T): T | null => (value === null ? null : read(value));
