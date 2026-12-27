import { IDLE, ROWS } from "./balance.ts";
import { clamp, rng } from "./random.ts";

/** Segundos de uso de cada minuto en una jornada inventada. Para desarrollar, simular y probar. */
export function inventDay(seed: number): number[] {
  const random = rng(seed + 101);
  const out: number[] = [];
  const pick = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  const use = (minutes: number, level: number) => {
    for (let k = 0; k < minutes; k++) out.push(Math.round(clamp(level + (random() - 0.5) * 24 + 9 * Math.sin(k / 4), IDLE + 2, 60)));
  };
  const rest = (minutes: number) => {
    for (let k = 0; k < minutes; k++) out.push(random() < 0.1 ? pick(2, 10) : 0);
  };
  // Tres clases de día: normal, de concentración y de reuniones.
  const [focus, meeting] = ([[0.35, 0.25], [0.6, 0.08], [0.2, 0.45]] as const)[seed % 3]!;
  const lunch = pick(215, 255);
  let ate = false;
  use(pick(14, 26), 26);
  while (out.length < ROWS) {
    if (!ate && out.length >= lunch) {
      rest(pick(35, 58));
      ate = true;
      continue;
    }
    const x = random();
    if (x < focus) {
      use(pick(50, 90), pick(38, 52));
      rest(pick(4, 14));
    } else if (x < focus + meeting) {
      rest(pick(18, 40));
      use(pick(6, 14), 24);
    } else {
      use(pick(14, 36), pick(24, 48));
      rest(pick(3, 12));
    }
  }
  return out.slice(0, ROWS);
}
