import { DRYER_S, FAME, MARKETS, SLOTS, SLOTS_PER_LEVEL, TIDY_LEVEL, UPGRADES } from "./balance.ts";
import type { Game } from "./sim.ts";
import { o, UPGRADE_IDS, type UpgradeId } from "./worlds.ts";

export type Goal = { type: "upgrade"; id: UpgradeId } | { type: "contact" } | { type: "world" };
export interface Offer {
  goal: Goal;
  name: string;
  effect: string;
  level: string;
  /** Cuántos niveles lleva y cuántos hay, si tiene. */
  steps?: [now: number, max: number];
  price: number | null;
  can: boolean;
}

function effectOf(game: Game, id: UpgradeId): string {
  const { def, levels } = game.here;
  const level = levels[id];
  const [thing, a] = [def.thing.one, o(def)];
  switch (id) {
    case "portal": return `Un${a === "a" ? "a" : ""} ${thing} más cada ${def.every} segundos`;
    case "secadora": return level ? `Devuelve un gemelo cada ${DRYER_S[Math.min(level + 1, DRYER_S.length - 1)]} s` : `Segundo portal: cada ${DRYER_S[1]} s devuelve el gemelo de algo que cuelga`;
    case "almacen": return `Cuelgan ${SLOTS_PER_LEVEL} más: ${SLOTS + (level + 1) * SLOTS_PER_LEVEL} en total`;
    case "pelusas": return level + 1 === TIDY_LEVEL ? "Otra pelusa y un hueco más por bulto. Emparejan solas lo común" : "Otra pelusa, y un hueco más en cada bulto";
    case "informantes": return ["La aguja señala el precio del minuto que viene", "Avisan del próximo pico: qué y dónde", "Leen el periódico de la hora que viene y saben qué suceso llega"][Math.min(level, 2)]!;
    case "suavizante": return "Cae más de lo raro";
  }
}
export function upgradeOffer(game: Game, id: UpgradeId): Offer {
  const { here } = game;
  const price = here.price(id);
  return { goal: { type: "upgrade", id }, name: here.def.upgrades[id], effect: price === null ? "Al máximo" : effectOf(game, id), level: `${here.levels[id]} de ${UPGRADES[id].max}`, steps: [here.levels[id], UPGRADES[id].max], price, can: price !== null && here.money >= price };
}
export function contactOffer(game: Game): Offer | null {
  const { here } = game;
  const market = MARKETS[here.contacts];
  const price = here.contactPrice;
  return market && price !== null ? { goal: { type: "contact" }, name: market.keeper, effect: `${market.name}. ${market.about}`, level: "Contacto", price, can: here.money >= price } : null;
}
export function worldOffer(game: Game): Offer | null {
  const next = game.nextWorld;
  if (!next || game.current !== game.worlds.length - 1) return null;
  return { goal: { type: "world" }, name: next.name, effect: `Otro mundo, con su moneda y su regla. Todos los precios suben ${FAME * 100}\u00a0%`, level: "Mundo nuevo", price: game.worldPrice, can: game.canOpen };
}
export const offers = (game: Game): Offer[] => [...UPGRADE_IDS.map((id) => upgradeOffer(game, id)), contactOffer(game), worldOffer(game)].filter((it) => it !== null);
/** Lo siguiente que te alcanzará: lo más barato. */
export function nextGoal(game: Game): Offer | null {
  return offers(game).filter((it) => it.price !== null).sort((a, b) => a.price! - b.price!)[0] ?? null;
}
export function buy(game: Game, goal: Goal, rng: () => number): boolean {
  if (goal.type === "upgrade") return game.here.buy(goal.id, rng);
  return goal.type === "contact" ? game.here.meet() : game.open();
}
