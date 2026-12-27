// Mide Gotas con jugadores simulados y el código del juego.
// Uso: pnpm --filter gotas simular [--partidas=2] [--horas=1] [--jugador=camino] [--activo=10] [--desde=1]
//   Juega partidas comprando siempre lo más barato. Con --activo, además usa el dedo y golpea esos minutos de cada hora.
// --formas compara cada forma de jugar con solo mirar; --piezas, cada mejora de cero al tope.
//   Las dos aceptan --partidas y --minutos.
import { UPGRADE_IDS, UPGRADES, type Levels, type UpgradeId } from "../src/balance.ts";
import { seededRandom } from "../src/random.ts";
import { Game } from "../src/sim.ts";
import { createPlayer, type Style } from "./jugador.ts";

const text = (name: string, fallback: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const option = (name: string, fallback: number) => Number(text(name, String(fallback)));
const clock = (s: number) => (s < 60 ? `${s.toFixed(0)} s` : s < 5400 ? `${(s / 60).toFixed(0)} min` : `${(s / 3600).toFixed(1)} h`);
const seeds = (count: number) => Array.from({ length: count }, (_, i) => (option("desde", 1) + i) * 7919);
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const percent = (value: number, base: number) => `${value >= base ? "+" : ""}${((value / base - 1) * 100).toFixed(0)} %`;

/** Litros por minuto, tras un minuto para que el cristal se llene. */
function rate(levels: Partial<Levels>, style: Style, seed: number, minutes: number): number {
  const game = new Game(seededRandom(seed));
  Object.assign(game.levels, levels);
  game.pots.forEach((pot) => (pot.cap *= 1.2 ** game.levels.cristal));
  const act = createPlayer(game, style);
  let before = game.total;
  for (let i = -600; i < minutes * 600; i++) {
    if (i === 0) before = game.total;
    act();
    game.step(false);
  }
  return game.total.sub(before).toNumber() / minutes;
}

const STAGES: Record<string, Partial<Levels>> = {
  inicio: {},
  mitad: { condensacion: 60, aljibe: 30, viento: 5, canal: 2, cristal: 2, guante: 1, gordas: 1 },
  final: { condensacion: 110, aljibe: 58, viento: 9, canal: 4, cristal: 6, guante: 5, gordas: 2 },
};

function styles(): void {
  const list = seeds(option("partidas", 4));
  const only = text("etapa", "");
  for (const [stage, levels] of Object.entries(STAGES).filter(([name]) => !only || name === only)) {
    let base = 0;
    for (const style of ["nada", "camino", "golpe", "dedo", "camino golpe", "camino golpe dedo"]) {
      const each = list.map((seed) => rate(levels, style, seed, option("minutos", 8)));
      base ||= mean(each);
      console.log(`${stage}, ${style}: ${mean(each).toFixed(0)} litros/min, ${percent(mean(each), base)} (${each.map((n) => percent(n, base)).join(", ")})`);
    }
  }
}

function pieces(): void {
  const list = seeds(option("partidas", 6));
  for (const style of text("jugador", "nada,camino,camino golpe dedo").split(",")) {
    const each = (["viento", "canal", "cristal", "guante"] as UpgradeId[]).map((id) => {
      const at = (level: number) => mean(list.map((seed) => rate({ ...STAGES.mitad, [id]: level }, style, seed, option("minutos", 5))));
      return `${UPGRADES[id].name} ${percent(at(UPGRADES[id].max!), at(0))}`;
    });
    console.log(`${style}, de cero al tope: ${each.join(", ")}`);
  }
}

function play(seed: number, hours: number, style: Style, active: number): void {
  const game = Game.fresh(seed);
  const quiet = createPlayer(game, style);
  const busy = createPlayer(game, "golpe dedo");
  const buys: { id: UpgradeId; level: number; at: number }[] = [];
  let caught = 0;
  for (let step = 1; step <= hours * 36_000; step++) {
    quiet();
    if (step % 36_000 < active * 600) {
      busy();
      // Ve una de cada tres mariquitas.
      if (game.bug && game.bug.age > 5 && game.bug.age < 5.1 && ++caught % 3 === 0) game.catchBug();
    } else if (game.held) game.release();
    if (!game.step().length) continue;
    for (;;) {
      const id = UPGRADE_IDS.reduce((a, b) => ((game.nextCost(b) ?? Infinity) < (game.nextCost(a) ?? Infinity) ? b : a));
      if (!game.buy(id)) break;
      buys.push({ id, level: game.levels[id], at: step / 10 });
    }
  }
  const goals = buys.filter((b) => ["canal", "cristal", "guante", "gordas"].includes(b.id));
  console.log(`Semilla ${seed}, ${style}, ${active} min activos por hora: primera compra ${clock(buys[0]?.at ?? Infinity)}, ${buys.filter((b) => b.at <= 300).length} compras en 5 min y ${buys.length} en total`);
  console.log(`  ${goals.map((b) => `${UPGRADES[b.id].name} ${b.level} ${clock(b.at)}`).join(", ")}`);
}

if (process.argv.includes("--formas")) styles();
else if (process.argv.includes("--piezas")) pieces();
else for (const seed of seeds(option("partidas", 2))) play(seed, option("horas", 1), text("jugador", "camino"), option("activo", 0));
