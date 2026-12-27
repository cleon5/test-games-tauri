/**
 * Simula partidas y mide cuándo llega cada cosa.
 * `--jugador=activo` mira cada minuto; `casual`, cada doce; `nada` solo compra de vez en cuando.
 */
import { MARKETS } from "../src/balance.ts";
import { seeded } from "../src/random.ts";
import { envAt, Game, type Item } from "../src/sim.ts";
import { UPGRADE_IDS } from "../src/worlds.ts";

const arg = (name: string, fallback: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const PLAYERS = {
  activo: { every: 45, kick: 0.5, patience: 1.25 },
  casual: { every: 12 * 60, kick: 0, patience: 1 },
  nada: { every: 3 * 3600, kick: 0, patience: Infinity },
} as const;
const name = arg("jugador", "activo") as keyof typeof PLAYERS;
const player = PLAYERS[name];
const HOURS = Number(arg("horas", "60"));
const RUNS = Number(arg("partidas", "3"));

/** El mejor bulto para un mercado: lo que ahí se paga mejor de lo normal, o todo si ya no cabe. */
function bestLoad(game: Game): { market: number; items: Item[]; value: number } | null {
  const { here } = game;
  const crowded = here.items.length >= here.slots - 2;
  let best: { market: number; items: Item[]; value: number } | null = null;
  for (let market = 0; market < here.contacts; market++) {
    const items = here.items
      .filter((it) => here.matesOf(it).length === 0)
      // Uno suelto común espera a su pareja mientras haya sitio.
      .filter((it) => it.set || crowded || (market === 1 && it.kind >= 1))
      .filter((it) => crowded || (game.boost(market, it.kind) >= player.patience && game.stretch(it) >= 1))
      .sort((a, b) => game.worth(b, market) - game.worth(a, market))
      .slice(0, here.bagSize);
    const value = game.offer(items, market) * (1 - game.risk(market) * 0.2);
    if (items.length && value > (best?.value ?? 0)) best = { market, items, value };
  }
  return best;
}

function look(game: Game, rng: () => number): void {
  const { here } = game;
  for (const c of here.couriers) if (c.state === "parada") game.escape(c.id, game.bait ? "senuelo" : "mordida");
  if (game.happening?.celeb) while (game.gift()) continue;
  if (player.patience < Infinity) {
    for (const it of [...here.items]) if (here.find(it.id) && here.matesOf(it).length) here.join(it.id);
    while (here.idle > 0) {
      const load = bestLoad(game);
      if (!load) break;
      here.bag = load.items.map((it) => it.id);
      game.send(load.market);
    }
  }
  const contact = here.contactPrice;
  if (contact !== null && contact <= here.money) here.meet();
  const options = UPGRADE_IDS.map((id) => ({ id, price: here.price(id) ?? Infinity })).sort((a, b) => a.price - b.price);
  // Guarda para el mundo siguiente cuando la mejora cuesta más de un tercio.
  const goal = game.nextWorld && game.current === game.worlds.length - 1 ? game.worldPrice : Infinity;
  for (const { id, price } of options) if (price <= here.money && price < goal * 0.35) here.buy(id, rng);
}

function play(seed: number): void {
  const rng = seeded(seed);
  const game = new Game(rng);
  const start = new Date(2026, 10, 9, 9).getTime();
  const marks: string[] = [];
  const mark = (text: string, s: number) => marks.push(`${text} ${s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`}`);
  let [bought, contacts, worlds] = [0, 1, 1];
  const wealth: string[] = [];
  for (let s = 0; s < HOURS * 3600; s++) {
    // En la vida real hay unas 8 horas al día con el equipo encendido: aquí se cuentan solo esas.
    const env = envAt(new Date(start + s * 1000));
    game.step(1, env);
    if (rng() < player.kick / 10) for (let p = 0; p < game.here.portals.length; p++) game.here.kick(p);
    if (s % player.every === 0 || (player.every < 100 && s < 300 && s % 8 === 0)) look(game, rng);
    const level = Object.values(game.here.levels).reduce((a, b) => a + b, 0);
    if (game.current === 0 && level > bought) {
      if (level <= 6 || level % 5 === 0) mark(`${level}ª mejora`, s);
      bought = level;
    }
    if (game.current === 0 && game.here.contacts > contacts) mark(MARKETS[contacts++]!.keeper, s);
    if ([600, 3600, 4 * 3600, 10 * 3600].includes(s)) wealth.push(`${s / 3600 < 1 ? "10 min" : `${s / 3600} h`}: ${Math.round(game.here.total)}`);
    if (game.canOpen) {
      mark(`MUNDO ${++worlds}`, s);
      if (worlds > 4) break;
      game.open();
      if (worlds === 4) mark("(el último)", s);
    }
  }
  const { here } = game;
  console.log(`  ${marks.join(" · ")}`);
  console.log(`  Ganado: ${wealth.join(" · ")}. Ventas ${game.sales}, mejor ${Math.round(game.best)}, legendarios ${game.worlds.map((w) => w.legends).join("/")}, caídos ${game.worlds.map((w) => w.dropped).join("/")}`);
  console.log(`  Acaba en ${here.def.name} con ${JSON.stringify(here.levels)}`);
}

console.log(`Jugador ${name}, ${HOURS} h encendido`);
for (let i = 1; i <= RUNS; i++) {
  console.log(`Partida ${i}`);
  play(i * 97);
}
