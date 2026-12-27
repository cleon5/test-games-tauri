/** Segundos de ausencia que cuentan: nunca negativos ni por encima del tope. */
export function awaySeconds(savedAt: number | null, now: number, capHours = 8): number {
  if (savedAt === null || !Number.isFinite(savedAt)) return 0;
  return Math.min(Math.max(0, (now - savedAt) / 1000), capHours * 3600);
}
