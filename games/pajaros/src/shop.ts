import { formatNumber } from "@testgames/core";
import { DECOR, DECOR_HINT, FOOD_IDS, FOODS, PERCHES_PER_WIRE, SECOND_WIRE, SERVINGS_GROWTH, UPGRADE_IDS, UPGRADES, type DecorId, type UpgradeId } from "./balance.ts";
import type { FoodOffer, Offer } from "./hits.ts";
import type { Game } from "./sim.ts";

const LENSES = ["Te avisan de cuándo llega la siguiente", "Dejan ver su silueta antes de que llegue", "Dicen quién es, y vienen más raras"];

function effect(game: Game, id: UpgradeId): string {
  const level = game.levels[id];
  if (game.price(id) === null) return "Ya no puede ser mejor";
  if (id === "cable") return `Caben ${game.perches + PERCHES_PER_WIRE} pájaros en vez de ${game.perches}${level + 1 === SECOND_WIRE ? ", en dos cables" : ""}`;
  if (id === "comedero") return `${level + 2} comederos: otra comida a la vez`;
  if (id === "costal") return `${Math.round(game.capacity * SERVINGS_GROWTH)} raciones por comedero en vez de ${game.capacity}`;
  if (id === "camara") return "Las poses duran más y las fotos pagan 25 % más";
  return LENSES[level]!;
}

export const upgradeOffers = (game: Game): Offer<UpgradeId>[] =>
  UPGRADE_IDS.map((id) => {
    const price = game.price(id);
    return {
      id, name: UPGRADES[id].name, effect: effect(game, id), level: `${game.levels[id]} de ${UPGRADES[id].max}`,
      price: price === null ? null : formatNumber(price), can: price !== null && game.feathers >= price,
    };
  });

export function decorOffer(game: Game): (Offer<DecorId> & { near: boolean }) | null {
  const id = game.nextDecor;
  if (!id) return null;
  const { name, price, effect: text } = DECOR[id];
  return { id, name, effect: text, level: "", price: formatNumber(price), can: game.feathers >= price, near: game.feathers >= price * DECOR_HINT };
}

export const foodOffers = (game: Game, index: number): FoodOffer[] =>
  FOOD_IDS.map((food) => {
    const feeder = game.feeders[index]!;
    const current = feeder.food === food;
    const full = current && feeder.left >= game.capacity;
    const price = game.fillPrice(index, food);
    return { food, name: FOODS[food].name, effect: FOODS[food].effect, price: full ? "lleno" : price ? formatNumber(price) : "gratis", can: !full && game.feathers >= price, current };
  });
