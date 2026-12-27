// Juega partidas y mide cuándo llega cada era.
// Uso: pnpm --filter taza simular [--jugador=normal|activo|nada] [--taza=cafe|te|chocolate|mate] [--posos=0] [--partidas=3] [--horas=14]
// «normal» mira cada 5 minutos y usa lo que haya; «activo» no para; «nada» solo compra y elige camino cada 5 minutos.
import { ACT_IDS, CUP_IDS, LAST_ERA, PATHS, UPGRADE_IDS, type CupId } from "../src/balance.ts";
import { N } from "../src/mold.ts";
import { seededRandom } from "../src/random.ts";
import { Game } from "../src/sim.ts";

const option = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const player = option("jugador") ?? "normal";
const cup = (option("taza") ?? "cafe") as CupId;
const posos = Number(option("posos") ?? 0);
const games = Number(option("partidas") ?? 3);
const hours = Number(option("horas") ?? 14);
if (!["normal", "activo", "nada"].includes(player)) throw new Error("--jugador es normal, activo o nada");
if (!CUP_IDS.includes(cup)) throw new Error(`--taza es ${CUP_IDS.join(", ")}`);

function meddle(game: Game, random: () => number): void {
  for (const id of ACT_IDS) {
    while (game.charges[id] >= 1) {
      const at = game.mold.pick(game.era, random) ?? { x: N / 2, y: N / 2 };
      if (id === "gota") game.drop(at.x, at.y);
      else if (id === "soplo") game.blow(at.x, at.y);
      else game.dunk(at.x, at.y);
    }
  }
}

function shop(game: Game): void {
  for (const tech of game.branch) game.learn(tech);
  // Con el camino casi pagado, no se gasta en esporas lo que pide la era.
  for (;;) {
    const id = UPGRADE_IDS.reduce((a, b) => (game.price(b) < game.price(a) ? b : a));
    if (game.era === 1 && game.price(id) > game.goal.cost * 0.12) break;
    if (!game.buy(id)) break;
  }
}

function play(seed: number) {
  const random = seededRandom(seed * 104_729);
  const game = new Game(seededRandom(seed * 7919));
  if (posos || cup !== "cafe") {
    game.legends.push({ name: "", fate: "", cup: "cafe", paths: [], years: 0, posos });
    (game as unknown as { pour(c: CupId): void }).pour(cup);
  }
  const marks: number[] = [];
  const notes: string[] = [];
  let news = 0;
  // Cuándo se cumple cada mitad de la meta: lo que llega más tarde es lo que frena.
  let [grown, paid] = [0, 0];
  const every = player === "activo" ? 5 : 300;
  for (let s = 1; s <= hours * 3600; s++) {
    for (const h of game.step(1)) if (h.type === "news") news++;
    // Los primeros 10 minutos nadie se va.
    if (s % every && !(s < 600 && s % 10 === 0)) continue;
    if (player !== "nada") {
      meddle(game, random);
      if (player === "activo") game.shoo();
    }
    shop(game);
    if (!grown && game.goal.share >= game.goal.need) grown = s / 3600;
    if (!paid && game.stock[game.goal.resource] >= game.goal.cost) paid = s / 3600;
    if (!game.goal.ready) continue;
    marks.push(s / 3600);
    const share = (l: number) => `${Math.round(game.mold.share(l) * 100)}`;
    notes.push(`${game.levels.azucar}/${game.levels.vela} ${share(1)}|${share(game.era)}% mancha ${grown.toFixed(1)} pago ${paid.toFixed(1)}`);
    [grown, paid] = [0, 0];
    if (game.era === LAST_ERA) break;
    game.advance(PATHS[Math.floor(random() * PATHS.length)]!);
  }
  const stuck = marks.length < LAST_ERA
    ? ` · atascada en la era ${game.era}: ${(game.goal.share * 100).toFixed(0)} de ${game.goal.need * 100} %, ${game.stock[game.goal.resource].toExponential(1)} de ${game.goal.cost.toExponential(1)}, técnicas ${game.techs.size}`
    : "";
  return `${marks.map((h, i) => `${h.toFixed(2)} h (${notes[i]})`).join(" → ")} · ${news} crónicas${stuck}`;
}

console.log(`${cup}, jugador «${player}», ${posos} posos. Fin de cada era (azúcar/vela, taza manchada|en la era):`);
for (let seed = 1; seed <= games; seed++) console.log(`${seed}: ${play(seed)}`);
