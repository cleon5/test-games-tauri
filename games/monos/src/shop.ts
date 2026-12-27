import { RUNGS, UPGRADES, type UpgradeId } from "./balance.ts";
import type { Game } from "./sim.ts";

export interface Offer {
  name: string;
  effect: string;
  level: string;
  /** `null` cuando ya no se puede comprar más. */
  price: number | null;
}

const LEARNED = { name: "Casi español", effect: "Ya no les queda nada por aprender" };

/** Lo que dice el cartel de cada compra. */
export function offer(game: Game, id: UpgradeId): Offer {
  const { name, effect } = id === "escritura" ? (RUNGS[game.levels.escritura] ?? LEARNED) : UPGRADES[id];
  const level = id === "escritura" ? `${game.levels.escritura}/${RUNGS.length}` : `×${game.levels[id]}`;
  return { name, effect, level, price: game.nextCost(id) };
}
