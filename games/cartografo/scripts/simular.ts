/**
 * Juega solo unos días y cuenta cuándo llega cada cosa.
 *   pnpm --filter cartografo simular [--dias=7] [--cada=10] [--horas=9] [--semillas=2] [--desde=1]
 * Cambia de era cuando ya tiene las maravillas del mundo. «Novedades» cuenta maravillas y rutas nuevas de cada día.
 * `cada` son los minutos entre un vistazo y otro; `horas`, las que pasa delante al día.
 */
import { LEGACY_IDS, UPGRADE_IDS, type TripKind } from "../src/balance.ts";
import { cellAt, distance, H, wrap, type Point } from "../src/grid.ts";
import { seeded, type Random } from "../src/random.ts";
import { Game } from "../src/sim.ts";

const option = (name: string, fallback: number) => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback);
const [days, every, hours, seeds, first] = [option("dias", 7), option("cada", 10), option("horas", 9), option("semillas", 2), option("desde", 1)];

/** El punto con más niebla de unos cuantos al alcance. */
function aimAt(game: Game, random: Random): Point {
  let best: Point = { x: 0, y: 0 }, most = -Infinity;
  for (let i = 0; i < 60; i++) {
    const port = game.world.islands[game.s.ports[Math.floor(random() * game.s.ports.length)]!]!.port;
    const at = { x: wrap(port.x + (random() - 0.5) * 2 * game.range), y: 25 + random() * (H - 50) };
    let fog = 0;
    for (let dx = -40; dx <= 40; dx += 16) for (let dy = -40; dy <= 40; dy += 16) {
      const y = at.y + dy;
      if (y > 0 && y < H) fog += game.fog.seen[cellAt(at.x + dx, y)] ? 0 : 1;
    }
    const others = game.s.ships.some((s) => s.trip && distance(s.trip.aim, at) < 120) ? 12 : 0;
    const value = fog - others - distance(port, at) / 120;
    if (value > most) [best, most] = [at, value];
  }
  return best;
}

function glance(game: Game, random: Random): void {
  for (let i = 0; i < game.s.ships.length; i++) {
    if (game.asking(game.s.ships[i]!)) game.decide(i, random() < 0.7 ? 0 : 1);
    // Tienta a la suerte dos veces y se planta.
    for (let step = 0; step < 2 && game.daring(game.s.ships[i]!); step++) game.dare(i);
    game.open(i);
  }
  const { islands } = game.world;
  // Con el catalejo apunta lo más cercano que no conoce y recoge dos cosas de las tres.
  while (game.look()) {
    const home = islands[game.s.ports[Math.floor(random() * game.s.ports.length)]!]!.port;
    const hidden = [...game.s.placed.lairs, ...islands].filter((p) => distance(home, p) < 900).map((p) => game.hiddenAt(p)).filter((p) => p !== null)
      .sort((a, b) => distance(home, a.at) - distance(home, b.at))[0];
    if (hidden) game.jot(hidden);
    game.grab();
    game.grab();
  }
  for (const order of [...game.s.orders]) game.deliver(order.id);
  for (let bought = true; bought;) {
    bought = false;
    const wanted = game.s.found.filter((id) => !game.s.ports.includes(id)).sort((a, b) => far(b) - far(a));
    function far(id: number): number {
      return Math.min(...game.s.ports.map((p) => distance(islands[p]!, islands[id]!)));
    }
    if (game.s.ports.length <= game.routeSlots && wanted.length && game.foundPort(wanted[0]!)) bought = true;
    // Si una maravilla queda lejos, un puerto en la isla conocida que más acerque.
    const away = game.s.rumors.find((r) => r.kind === "maravilla" && game.plan(r, r).short);
    if (away) {
      const gap = (id: number) => distance(islands[id]!.port, away);
      const step = game.s.found.reduce((a, b) => (gap(b) < gap(a) ? b : a));
      if (game.foundPort(step)) bought = true;
    }
    while (game.s.routes.length < game.routeSlots) {
      const pairs = game.s.ports.flatMap((a, i) => game.s.ports.slice(i + 1).map((b) => [a, b] as const))
        .filter(([a, b]) => !game.s.routes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)))
        .sort((p, q) => distance(islands[q[0]]!, islands[q[1]]!) - distance(islands[p[0]]!, islands[p[1]]!));
      if (!pairs.length || typeof game.connect(...pairs[0]!) === "string") break;
    }
    const cheap = UPGRADE_IDS.filter((id) => game.priceOf(id)).sort((a, b) => game.priceOf(a)!.oro! - game.priceOf(b)!.oro!);
    for (const id of cheap) if (game.buy(id)) bought = true;
  }
  while (game.idleShip >= 0) {
    const free = game.s.rumors.filter((r) => !game.s.ships.some((s) => s.trip?.rumor === r.id));
    let plan = null;
    for (const rumor of free) {
      const tried = game.plan(rumor, rumor);
      if (!tried.short) {
        plan = tried;
        break;
      }
    }
    const kind: TripKind = random() < 0.25 ? "carga" : random() < 0.3 ? "leyenda" : "cartografia";
    game.launch(plan ?? game.plan(aimAt(game, random)), kind);
  }
}

for (let seed = first; seed < first + seeds; seed++) {
  const random = seeded(seed * 1000);
  const game = new Game(undefined, random);
  const marks = new Map<string, number>();
  const mark = (name: string, minute: number) => {
    if (!marks.has(name)) marks.set(name, minute);
  };
  const news: number[] = [];
  let played = 0;
  console.log(`\nSemilla ${seed}: ${game.world.name}, ${game.world.islands.length} islas`);
  for (let day = 1; day <= days; day++) {
    if (game.canLeave && game.wondersHere.length === game.s.placed.wonders.length && game.newEra()) {
      for (let learnt = true; learnt;) learnt = LEGACY_IDS.some((id) => game.learn(id));
      mark(`era ${game.s.era}`, played);
    }
    const before = game.s.wonders.length + game.s.routes.length;
    for (let minute = 0; minute < hours * 60;) {
      glance(game, random);
      mark(`barco ${game.s.ships.length}`, played);
      mark(`ruta ${game.s.routes.length}`, played);
      if (game.s.wonders.length) mark(`maravilla ${game.s.wonders.length}`, played);
      if (game.canLeave) mark("puede cambiar de era", played);
      // El primer cuarto de hora se mira con atención.
      const wait = played < 15 ? 1 : every;
      game.away(wait * 60);
      minute += wait;
      played += wait;
    }
    game.away((24 - hours) * 3600);
    const { s } = game;
    news.push(s.wonders.length + s.routes.length - before);
    console.log(`día ${day}: mapa ${(game.fog.share * 100).toFixed(0)} % · islas ${s.found.length} · maravillas ${s.wonders.length} · criaturas ${Object.keys(s.creatures).length} · viajes ${s.trips} · puertos ${s.ports.length} · oro/min ${game.income.toFixed(1)} · niveles ${UPGRADE_IDS.map((id) => s.levels[id]).join("/")} · oro ${Math.round(s.gold)} · ${Object.values(s.goods).map(Math.round).join("/")} · leyendas ${game.legendsNow} · encargos ${s.stats.orders} · rumores ${s.rumors.length}`);
  }
  const time = (m: number) => (m < 60 ? `${m} min` : m < hours * 60 ? `${(m / 60).toFixed(1)} h` : `día ${Math.floor(m / 60 / hours) + 1}`);
  console.log([...marks].filter(([n]) => !/ [01]$/.test(n) || n.startsWith("maravilla")).map(([name, m]) => `${name}: ${time(m)}`).join(" · "));
  console.log(`Novedades por día: ${news.join(" ")}`);
}
