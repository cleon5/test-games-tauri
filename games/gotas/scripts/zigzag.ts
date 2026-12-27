import { CHANNEL_LENGTH, DRY, GLASS } from "../src/balance.ts";
import { extend, type Points } from "../src/channel.ts";

/** Más arriba no nacen gotas. */
const TOP = DRY * 0.9;

/** Canales de un jugador con buen pulso: un solo zigzag de arriba abajo, repartido entre todos. */
export function zigzag(count: number): Points[] {
  const left = GLASS.width * 0.08;
  const width = GLASS.width * 0.84;
  const length = CHANNEL_LENGTH * count;
  const turns = Math.sqrt(length ** 2 - (GLASS.height - TOP) ** 2) / width;
  const at = (part: number) => {
    const turn = Math.floor(part * turns);
    const across = part * turns - turn;
    return [left + width * (turn % 2 ? 1 - across : across), TOP + (GLASS.height - TOP) * part] as const;
  };
  return Array.from({ length: count }, (_, i) => {
    const points: Points = [];
    for (let step = 0; step <= 40; step++) extend(points, ...at((i + step / 40) / count));
    return points;
  });
}
