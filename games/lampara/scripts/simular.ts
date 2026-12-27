// Juega partidas comprando siempre lo más barato y mide el ritmo, o compara atender encargos con mirar.
// Uso: pnpm --filter lampara simular [--modo=ritmo|premios] [--partidas=3] [--horas=16] [--jugador=manos|nada] [--desde=1]
// «manos» juega 10 minutos de cada hora en frío: un gesto cada 6 segundos y 1 de cada 5 mal elegido.
import { BOOK, MATCH, type Pigment, PIGMENT_IDS, TIERS, UPGRADE_IDS, type UpgradeId } from "../src/balance.ts";
import { distance, likeness, mix, pour, type Lab, type Paint } from "../src/color.ts";
import { seededRandom } from "../src/random.ts";
import { type Bubble, Game } from "../src/sim.ts";

const option = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const mode = option("modo") ?? "ritmo";
const games = Number(option("partidas") ?? 3);
const hours = Number(option("horas") ?? 16);
const first = Number(option("desde") ?? 1);
const player = option("jugador") ?? "manos";
if (!["ritmo", "premios"].includes(mode)) throw new Error("--modo es ritmo o premios");
if (!["manos", "nada"].includes(player)) throw new Error("--jugador es manos o nada");

const PLAY_SECONDS = 600;
const ACT_EVERY_STEPS = 60;
const MISTAKES = 0.2;
const PATIENCE = 14;
const COLOR_MARKS = [1, 10, 15, 25, 30, 35, 40];
const HOUR_MARKS = [1, 4, 8, 16, 24].filter((h) => h <= hours);

/** Un jugador que une, tiñe y entrega. Si un encargo se le resiste, cambia de cliente. */
class Hands {
  readonly done = [0, 0, 0];
  skipped = 0;
  private tries = 0;
  private order: string | null = null;
  private readonly game: Game;
  private readonly random: () => number;

  constructor(game: Game, random: () => number) {
    this.game = game;
    this.random = random;
  }

  act(): void {
    const { game, random } = this;
    if (game.order !== this.order) [this.order, this.tries] = [game.order, 0];
    const goal = BOOK.find((r) => r.name === game.order)?.color.lab;
    const best = game.closest;
    if (!goal || !best) return;
    const value = (paint: Paint) => likeness(mix(paint).lab, goal);
    const moves: { value: number; go: () => void }[] = [];
    for (const a of game.bubbles) {
      for (const b of game.bubbles) {
        if (a.x < b.x) moves.push({ value: value(a.paint.map((part, i) => part + b.paint[i]!) as unknown as Paint), go: () => game.join(a, b) });
      }
      for (const pigment of PIGMENT_IDS) if (game.hasPigment(pigment)) moves.push(...[0.25, 0.5, 0.75, 1].map((size) => this.drop(a, pigment, size, value)));
    }
    moves.sort((a, b) => b.value - a.value);
    const hopeless = this.tries >= 8 || !moves[0] || moves[0].value < best.likeness + 0.01;
    if (best.likeness >= MATCH || (best.likeness >= TIERS[2].from && hopeless)) {
      this.done[game.deliver(best.bubble)!.tier]!++;
      return;
    }
    if (this.tries++ >= PATIENCE) {
      this.skipped++;
      game.skipOrder();
      return;
    }
    (moves[random() < MISTAKES ? Math.min(3, moves.length - 1) : 0] ?? moves[0])?.go();
  }

  /** Nadie suelta el gotero justo a tiempo: se pasa o se queda corto. */
  private drop(bubble: Bubble, pigment: Pigment, size: number, value: (paint: Paint) => number) {
    const slip = (this.random() - 0.5) * (this.game.levels.fino ? 0.15 : 0.35);
    return { value: value(pour(bubble.paint, pigment, size)), go: () => void this.game.pour(bubble, pigment, Math.max(0.1, size + slip)) };
  }
}

/** Una hora en tres momentos de la partida: dejarla sola en caliente frente a atender encargos. */
function rewards(seed: number): string[] {
  const moments: [string, Partial<Record<UpgradeId, number>>][] = [
    ["inicio", { cera: 3, aislante: 3, goteo: 2 }],
    ["media partida", { cera: 12, aislante: 15, goteo: 10, purpurina: 15, blanco: 1, fino: 1 }],
    ["final", { cera: 24, aislante: 35, goteo: 20, purpurina: 40, blanco: 1, fino: 1, termostato: 1, negro: 1 }],
  ];
  return moments.map(([name, levels]) => {
    const earn = (stop: "frío" | "medio" | null) => {
      const game = new Game(seededRandom(seed * 7919));
      Object.assign(game.levels, levels);
      for (const recipe of BOOK) game.found.add(recipe.name);
      game.setStop(stop === null ? game.stops.length - 1 : stop === "frío" ? 0 : Math.floor(game.stops.length / 2));
      for (let i = 0; i < 3000; i++) game.step();
      game.heat = game.heat.add(1e6);
      const before = game.heat;
      const hands = new Hands(game, seededRandom(seed * 104_729));
      for (let i = 1; i <= 36_000; i++) {
        game.step();
        if (stop !== null && i % ACT_EVERY_STEPS === 0) hands.act();
      }
      return { heat: game.heat.sub(before).toNumber(), hands };
    };
    const alone = earn(null).heat;
    const [cold, middle] = [earn("frío"), earn("medio")];
    const gain = (heat: number) => `${heat >= alone ? "+" : ""}${((heat / alone - 1) * 100).toFixed(0)} %`;
    return `semilla ${seed}, ${name}: en frío ${gain(cold.heat)} (${cold.hands.done.join("/")} entregas), a media temperatura ${gain(middle.heat)}`;
  });
}

function hues(game: Game): number {
  const seen: Lab[] = [];
  for (const { color } of game.bubbles) if (!seen.some((s) => distance(s, color.lab) < 0.05)) seen.push(color.lab);
  return seen.length;
}

function pace(seed: number): Record<string, number> {
  const game = new Game(seededRandom(seed * 7919));
  const hands = new Hands(game, seededRandom(seed * 104_729));
  const result: Record<string, number> = { "primera compra": Infinity };
  let [buys, colors, lastNews, drought] = [0, 0, 0, 0];
  for (let step = 1; step <= hours * 36_000; step++) {
    const now = step / 10;
    const had = game.found.size;
    game.step();
    const playing = player === "manos" && now % 3600 < PLAY_SECONDS;
    game.setStop(playing ? 0 : game.stops.length - 1);
    if (playing && step % ACT_EVERY_STEPS === 0) hands.act();
    if (game.found.size > had) {
      drought = Math.max(drought, now - lastNews);
      lastNews = now;
      for (const n of COLOR_MARKS) if (had < n && game.found.size >= n) result[`${n} colores`] = now;
    }
    if (step % 50 === 0) colors += hues(game);
    if (step % 10 === 0) {
      for (;;) {
        const price = (id: UpgradeId) => game.nextCost(id) ?? Infinity;
        const id = UPGRADE_IDS.reduce((a, b) => (price(b) < price(a) ? b : a));
        if (!game.buy(id)) break;
        buys++;
        if (buys === 1) result["primera compra"] = now;
        if (["blanco", "fino", "termostato", "negro"].includes(id)) result[id] = now;
      }
    }
    for (const h of HOUR_MARKS) {
      if (step !== h * 36_000) continue;
      result[`${h} h: colores`] = game.found.size;
      result[`${h} h: compras`] = buys;
      result[`${h} h: calor por segundo`] = game.rate;
    }
  }
  result["mayor espera entre colores"] = drought;
  result["tonos a la vez"] = colors / (hours * 720);
  result.entregas = hands.done.reduce((a, b) => a + b);
  result["clientes cambiados"] = hands.skipped;
  return result;
}

const TIMES = /^(primera compra|\d+ colores|blanco|fino|termostato|negro|mayor espera.*)$/;
function show(key: string, value: number): string {
  if (value === Infinity) return "no llega";
  if (!TIMES.test(key)) return value.toFixed(value < 100 && value % 1 ? 1 : 0);
  return value < 100 ? `${value.toFixed(0)} s` : value < 5400 ? `${(value / 60).toFixed(0)} min` : `${(value / 3600).toFixed(1)} h`;
}

const seeds = Array.from({ length: games }, (_, i) => first + i);
if (mode === "premios") {
  for (const seed of seeds) console.log(rewards(seed).join("\n"));
} else {
  const results = seeds.map(pace);
  console.log(`${games} partidas de ${hours} h, jugador «${player}», desde la semilla ${first} (mínimo · mediana · máximo)`);
  const keys = ["primera compra", ...COLOR_MARKS.map((n) => `${n} colores`), "blanco", "fino", "termostato", "negro",
    ...HOUR_MARKS.flatMap((h) => [`${h} h: colores`, `${h} h: compras`, `${h} h: calor por segundo`]),
    "mayor espera entre colores", "tonos a la vez", "entregas", "clientes cambiados"];
  for (const key of keys) {
    const values = results.map((r) => r[key] ?? Infinity).sort((a, b) => a - b);
    const at = (q: number) => show(key, values[Math.floor((values.length - 1) * q)]!);
    console.log(`${key.padEnd(28)} ${at(0)} · ${at(0.5)} · ${at(1)}`);
  }
}
