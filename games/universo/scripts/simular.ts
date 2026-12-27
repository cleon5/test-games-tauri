// Juega partidas comprando siempre lo más barato que puede pagar y mide el ritmo.
// Uso: pnpm --filter universo simular [--partidas=2] [--horas=48] [--desde=1] [--jugador=nada|manos|quieto]
// Los primeros 20 minutos se simulan enteros; después, tramos de 4 minutos cuya producción se aplica al rato siguiente.
// Con --constantes mide, con la caja llena, lo que cambian el imán, la lupa y el cajón. Con --premios compara jugar con mirar.
// En las dos, --solo=n mide un solo caso: así se pueden lanzar varios a la vez.
import { BASE_WIDTH, type Currency, HIGH, UPGRADE_IDS, type UpgradeId, UPGRADES } from "../src/balance.ts";
import { seededRandom } from "../src/random.ts";
import { Game } from "../src/sim.ts";
import { hands } from "./manos.ts";

const option = (name: string, fallback: number) =>
  Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback);
const player = process.argv.find((a) => a.startsWith("--jugador="))?.split("=")[1] ?? "nada";
/** Semillas dispersas: las correlativas daban esperas más cortas que las de la app. */
const seedOf = (n: number) => Math.imul(n, 0x9e3779b1);
const CURRENCIES: Currency[] = ["mass", "energy", "elements"];
const clock = (s: number) => (s < 120 ? `${s.toFixed(0)} s` : s < 5400 ? `${(s / 60).toFixed(0)} min` : `${(s / 3600).toFixed(1)} h`);

/** Lo que hace el jugador antes de cada paso. */
function playerOf(kind: string, game: Game, seed: number): () => void {
  if (kind === "manos") return hands(game, seededRandom(seed * 77 + 5));
  if (kind === "quieto") return () => void (game.finger = { x: game.width / 4, y: HIGH / 2, vx: 0, vy: 0 });
  return () => {};
}

interface Case {
  name: string;
  levels: Partial<Record<UpgradeId, number>>;
  magnet?: boolean;
  lens?: boolean;
  closed?: boolean;
}

/** Produce durante 11 minutos a niveles fijos. Antes, 9 de calentamiento; el jugador entra en el último. */
function produce({ levels, magnet = true, lens = true, closed = false }: Case, kind: string) {
  const sum = { mass: 0, energy: 0, elements: 0, bursts: 0, holes: 0, alive: 0, lit: 0, boom: 0, seconds: 0 };
  for (let seed = 1; seed <= option("partidas", 3); seed++) {
    const game = new Game(seededRandom(seedOf(seed)));
    Object.assign(game.levels, levels);
    game.slideTo(closed ? BASE_WIDTH : game.widest);
    game.width = game.target;
    const middle = { x: game.width / 2, y: HIGH / 2 };
    if (magnet) game.place("gravedad", middle);
    if (lens) game.place("nuclear", middle);
    const act = playerOf(kind, game, seed);
    let start = CURRENCIES.map(() => 0);
    for (let step = 1; step <= 12_000; step++) {
      if (step > 4800) act();
      const before = game.hole;
      const { burst, prizes } = game.step();
      if (step === 5400) start = CURRENCIES.map((c) => game[c].toNumber());
      if (step <= 5400) continue;
      sum.seconds += 0.1;
      sum.bursts += burst.length;
      sum.holes += Number(game.hole !== null && !before);
      sum.alive += game.stars.length;
      for (const { kind: prize } of prizes) sum[prize === "lit" ? "lit" : "boom"]++;
    }
    CURRENCIES.forEach((c, i) => (sum[c] += game[c].toNumber() - start[i]!));
  }
  return sum;
}

/** `--solo=n`, o todos. */
const chosen = <T>(list: T[]): T[] => (option("solo", 0) ? [list[option("solo", 0) - 1]!] : list);
const FULL = { polvo: 30, gravedad: 20, nuclear: 20, oscura: 20 };

function constants(): void {
  const cases: Case[] = [
    { name: "Imán y lupa puestos, cajón abierto", levels: FULL },
    { name: "Igual, con el cajón a 100", levels: FULL, closed: true },
    { name: "Solo el imán", levels: FULL, lens: false },
    { name: "Solo la lupa", levels: FULL, magnet: false },
    { name: "Sin imán ni lupa", levels: FULL, magnet: false, lens: false },
  ];
  for (const each of chosen(cases)) {
    const s = produce(each, "nada");
    const minutes = s.seconds / 60;
    console.log(
      `${each.name}: ${(s.energy / s.seconds).toFixed(0)} de energía por segundo, ${(s.elements / minutes).toFixed(0)} elementos, ` +
        `${(s.bursts / minutes).toFixed(1)} supernovas y ${(s.holes / minutes).toFixed(2)} agujeros por minuto, ${(s.alive / s.seconds / 10).toFixed(1)} estrellas`,
    );
  }
}

function prizes(): void {
  const cases: Case[] = [
    { name: "A los 3 min", levels: { polvo: 5, gravedad: 1 } },
    { name: "A los 15 min", levels: { polvo: 12, gravedad: 5, nuclear: 4, oscura: 1 } },
    { name: "A la hora y pico", levels: { polvo: 20, gravedad: 10, nuclear: 10, oscura: 5 } },
    { name: "Con todo al tope", levels: FULL },
  ];
  const kind = player === "nada" ? "manos" : player;
  for (const each of chosen(cases)) {
    const [idle, busy] = [produce(each, "nada"), produce(each, kind)];
    const gain = CURRENCIES.map((c) => `${c} ${((busy[c] / idle[c] - 1) * 100).toFixed(0)} %`).join(", ");
    const minutes = busy.seconds / 60;
    console.log(`${each.name}, ${kind} frente a nada: ${gain}. Por minuto, ${(busy.lit / minutes).toFixed(1)} prendidas y ${(busy.boom / minutes).toFixed(2)} estalladas`);
  }
}

function play(seed: number): void {
  const game = new Game(seededRandom(seedOf(seed)));
  const act = playerOf(player, game, seed);
  const end = option("horas", 48) * 3600;
  const marks: Record<string, number> = {};
  const mark = (name: string) => void (marks[name] ??= now);
  const buys: number[] = [];
  const spent: Record<Currency, number> = { mass: 0, energy: 0, elements: 0 };
  let now = 0;

  function shop(): void {
    for (;;) {
      let best: { id: UpgradeId; share: number } | null = null;
      for (const id of UPGRADE_IDS) {
        if (!game.canBuy(id)) continue;
        const share = game.nextCost(id)! / game[UPGRADES[id].currency].toNumber();
        if (!best || share < best.share) best = { id, share };
      }
      if (!best) return;
      const { id } = best;
      spent[UPGRADES[id].currency] += game.nextCost(id)!;
      game.buy(id);
      buys.push(now);
      if (game.levels[id] === 1) mark(UPGRADES[id].name);
      if (game.nextCost(id) === null) mark(`${UPGRADES[id].name}, tope`);
    }
  }

  function simulate(seconds: number): Record<Currency, number> {
    const before = CURRENCIES.map((c) => game[c].toNumber() + spent[c]);
    const richness = game.richness;
    for (let i = 0; i < seconds * 10; i++) {
      now += 0.1;
      act();
      game.step();
      if (game.stage >= 4) mark("Etapa 4");
      if (game.stage >= 5) mark("Etapa 5");
      if (game.hole) mark("Agujero negro");
      if (i % 5) continue;
      shop();
      const middle = { x: game.width / 2, y: HIGH / 2 };
      game.place("gravedad", middle);
      game.place("nuclear", middle);
      const big = game.stars.filter((s) => !s.fixed && game.canToggle(s)).sort((a, b) => b.mass - a.mass)[0];
      if (big) game.toggle(big);
    }
    const middle = (richness + game.richness) / 2;
    // Lo gastado también se ganó.
    return Object.fromEntries(CURRENCIES.map((c, i) => [c, (game[c].toNumber() + spent[c] - before[i]!) / seconds / middle])) as Record<Currency, number>;
  }

  simulate(Math.min(end, 1200));
  const report: string[] = [];
  const hours = [1, 4, 8, 16, 24, 48];
  while (now < end) {
    const rate = simulate(240);
    const planets = game.levels.planeta;
    const until = Math.min(end, now + Math.min(now * 0.25, 5400));
    while (now < until) {
      now += 10;
      for (const c of CURRENCIES) game[c] = game[c].add(rate[c] * 10 * game.richness);
      game.elements = game.elements.add((game.levels.planeta - planets) * 0.05 * 10 * game.richness);
      shop();
    }
    while (hours.length && now >= hours[0]! * 3600) {
      const levels = UPGRADE_IDS.map((id) => `${id} ${game.levels[id]}`).join(", ");
      report.push(`  ${hours.shift()} h: ${levels}; ${(rate.energy * game.richness).toFixed(0)} de energía por segundo; ${game.stars.length} estrellas; ${buys.length} compras`);
    }
  }
  const waits = buys.slice(1).map((at, i) => ({ at, wait: at - buys[i]! })).sort((a, b) => b.wait - a.wait).slice(0, 3);
  console.log(`Partida ${seed}. Primera compra ${clock(buys[0]!)}. ${Object.entries(marks).map(([k, at]) => `${k} ${clock(at)}`).join(" · ")}`);
  if (report.length) console.log(report.join("\n"));
  console.log(`  Mayores esperas: ${waits.map((w) => `${clock(w.wait)} hasta las ${clock(w.at)}`).join(", ")}`);
}

if (process.argv.includes("--constantes")) constants();
else if (process.argv.includes("--premios")) prizes();
else for (let i = 0; i < option("partidas", 2); i++) play(option("desde", 1) + i);
