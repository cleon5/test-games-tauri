/**
 * Simula partidas con reloj real y mide cuándo cae cada página.
 * `--jugador=activo` atiende casi todo; `casual` mira de vez en cuando; `nada` solo rellena por la mañana.
 */
import { formatNumber } from "../../../packages/core/src/format.ts";
import { DECOR, DECOR_IDS, FOOD_IDS, UPGRADE_IDS } from "../src/balance.ts";
import { envAt, Game, type Stars } from "../src/sim.ts";
import { PAGES, SPECIES, type Food } from "../src/species.ts";

const PLAYERS = {
  activo: { sees: 0.8, perfect: 0.6, call: 0.5, fills: 0.05 },
  casual: { sees: 0.3, perfect: 0.35, call: 0, fills: 0.004 },
  nada: { sees: 0.02, perfect: 0.2, call: 0, fills: 0.0002 },
} as const;
const name = (process.argv.find((a) => a.startsWith("--jugador="))?.slice(10) ?? "activo") as keyof typeof PLAYERS;
const player = PLAYERS[name];
const DAYS = Number(process.argv.find((a) => a.startsWith("--dias="))?.slice(7) ?? 45);
const RUNS = Number(process.argv.find((a) => a.startsWith("--partidas="))?.slice(11) ?? 5);
/** Con el equipo encendido: entre semana de 9 a 14 y de 16 a 19, y un rato de noche; el fin de semana, de 11 a 14 y de 20 a 23. */
const on = (hour: number, weekend: boolean) => (weekend ? (hour >= 11 && hour < 14) || (hour >= 20 && hour < 23) : (hour >= 9 && hour < 14) || (hour >= 16 && hour < 19) || (hour >= 21 && hour < 22));

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pone la comida de quien le falta y puede venir ahora. */
function chooseFood(game: Game, index: number, env: ReturnType<typeof envAt>): Food {
  const score = (food: Food) => game.missing.filter((s) => s.food.includes(food) && game.canCome(s, env)).length;
  const order = [...FOOD_IDS].sort((a, b) => score(b) - score(a));
  const affordable = order.filter((f) => game.fillPrice(index, f) <= game.feathers * 0.5);
  return affordable[index % Math.min(2, affordable.length)] ?? "semillas";
}

function play(seed: number) {
  const rng = seeded(seed);
  const game = new Game();
  const start = new Date(2026, 11, 28, 9);
  const pages: string[] = [];
  const marks: Record<string, string> = {};
  let hours = 0;
  let seasonAt = 0;
  let found = 0;
  const pending = new Map<number, number>();
  for (let minute = 0; minute < DAYS * 24 * 60; minute++) {
    const now = new Date(start.getTime() + minute * 60_000);
    const env = envAt(now);
    if (!on(env.hour, env.weekend)) {
      // Al apagar se cobra lo que dejaron, como hace el juego al volver.
      if (minute % 60 === 0) game.away(3600, now, rng);
      continue;
    }
    hours += 1 / 60;
    for (let s = 0; s < 60; s++) {
      for (const e of game.step(1, env, rng)) {
        if (e.type === "arrive" && rng() < (e.visit.unknown ? Math.min(0.95, player.sees * 1.6) : player.sees)) pending.set(e.visit.id, 6 + rng() * 20);
      }
      for (const [id, left] of pending) {
        if (left > 0) {
          pending.set(id, left - 1);
          continue;
        }
        pending.delete(id);
        const guest = game.guests.find((g) => g.id === id);
        if (guest?.letter) {
          const letter = game.openLetter(id, rng)!;
          game.accept(letter.guest ? "invitacion" : "plumas", letter.guest);
        } else if (guest) {
          game.photo(id, (rng() < player.perfect ? 3 : 2) as Stars, env, rng);
          if (guest.shots && rng() < player.sees) pending.set(id, 5 + rng() * 6);
        }
      }
      if (rng() < player.call / 40) game.call();
      game.feeders.forEach((f, i) => {
        if (f.left <= 1 && rng() < player.fills) game.fill(i, chooseFood(game, i, env));
      });
    }
    // Compra lo más barato que pueda, guardando para comida.
    for (const id of UPGRADE_IDS) {
      const price = game.price(id);
      if (price !== null && price < game.feathers * 0.7 && game.buy(id) && game.levels[id] === 1) marks[id] ??= `${hours.toFixed(1)} h`;
    }
    const decor = game.nextDecor;
    if (decor && DECOR[decor].price < game.feathers * 0.8 && game.decorate(decor)) marks[decor] = `${hours.toFixed(1)} h (${((hours - seasonAt) | 0)} h de temporada)`;
    if (game.album.size > found) found = game.album.size;
    if (game.canMigrate) {
      pages.push(`día ${(minute / 1440 + 1).toFixed(1)} (${hours.toFixed(0)} h), ${formatNumber(Math.round(game.total))} ganadas, ${formatNumber(Math.round(game.feathers))} sin gastar`);
      game.migrate();
      seasonAt = hours;
      if (game.pages === PAGES.length) break;
    }
    if (minute === 30) marks["a los 30 min"] = `${game.album.size} especies, ${Math.round(game.total)} plumas`;
    if (minute === 180) marks["a las 3 h"] = `${game.album.size} especies, ${Math.round(game.total)} plumas`;
  }
  return { pages, marks, found, missing: game.missing.map((s) => s.id), total: Math.round(game.total), rate: Math.round(game.visits / hours) };
}

console.log(`Jugador ${name}, ${DAYS} días como mucho, ${SPECIES.length} especies`);
for (let i = 1; i <= RUNS; i++) {
  const { pages, marks, found, missing, total, rate } = play(i * 77);
  console.log(`\nPartida ${i}: ${found} especies, ${total} plumas, ${rate} visitas por hora encendido`);
  pages.forEach((p, n) => console.log(`  ${PAGES[n]!.name.padEnd(20)} ${p}`));
  if (missing.length && pages.length < PAGES.length) console.log(`  Faltan: ${missing.join(", ")}`);
  const last = DECOR_IDS.filter((id) => marks[id]).at(-1);
  if (last) console.log(`  Último adorno: ${DECOR[last].name}, ${marks[last]}`);
  if (i === 1) console.log(`  ${Object.entries(marks).map(([k, v]) => `${k}: ${v}`).join(" · ")}`);
}
