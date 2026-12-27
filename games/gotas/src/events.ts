export type EventId = "dorada" | "mariquita" | "arcoiris" | "granizo";

/** Minutos entre uno y otro, de media. */
const MEAN_MINUTES: Record<EventId, number> = { dorada: 10, mariquita: 15, arcoiris: 20, granizo: 45 };
export const EVENT_IDS = Object.keys(MEAN_MINUTES) as EventId[];
/** Parte de la media que siempre pasa entre dos iguales. */
const MIN_SHARE = 0.3;
/** Al abrir, la mariquita espera a que haya agua reciente que premiar. */
const BUG_AFTER_OPEN = 120;

/** Segundos que faltan para cada evento. */
export type Timers = Record<EventId, number>;

function wait(id: EventId, random: () => number): number {
  return MEAN_MINUTES[id] * 60 * (MIN_SHARE - (1 - MIN_SHARE) * Math.log(1 - random()));
}

export function newTimers(random: () => number): Timers {
  return {
    // La primera llega pronto, para que el jugador sepa que existen.
    dorada: 180 + 120 * random(),
    mariquita: wait("mariquita", random),
    arcoiris: wait("arcoiris", random),
    granizo: wait("granizo", random),
  };
}

/** Avanza las cuentas y devuelve los eventos que tocan ahora. */
export function tickTimers(timers: Timers, seconds: number, random: () => number): EventId[] {
  return EVENT_IDS.filter((id) => {
    timers[id] -= seconds;
    if (timers[id] > 0) return false;
    timers[id] = wait(id, random);
    return true;
  });
}

export function restoreTimers(data: unknown): Timers | null {
  const timers = data as Timers | null;
  if (!timers || !EVENT_IDS.every((id) => Number.isFinite(timers[id]))) return null;
  const { dorada, mariquita, arcoiris, granizo } = timers;
  return { dorada, mariquita: Math.max(BUG_AFTER_OPEN, mariquita), arcoiris, granizo };
}
