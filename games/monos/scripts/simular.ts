// Juega partidas completas con todas las letras y mide cuándo llega cada peldaño y cada libro.
// Hasta «Teclado español» compra lo más barato; después, lo que antes se amortiza.
// Publica con el último peldaño comprado, cuando la fama por hora empieza a bajar.
// Uso: pnpm --filter monos simular [--partidas=8] [--libros=1] [--horario=continuo|normal]
//      [--costos=150,1e7,5e7,5e9,1e11] [--activo] [--comprobar]
// `normal` son 8 horas abierto y 16 cerrado al día. `--activo` juega sin parar mientras está
// abierto y acierta 8 de cada 10: palabras con racha de cuatro, frases, encargos, ladrones, siestas y plátanos.
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import {
  BANANA, BUBBLE, fameFor, LINE, NAP, ORDER, PUBLISH, RUNGS, SPACE_BAR_BONUS, THIEF, UPGRADE_IDS,
} from "../src/balance.ts";
import type { UpgradeId } from "../src/balance.ts";
import { Game } from "../src/sim.ts";
import type { Assets } from "../src/sim.ts";
import { assets, generator, option } from "./common.ts";
import { createTable, FastGame } from "./rapido.ts";
import type { Table } from "./rapido.ts";

interface Book {
  /** Segundos desde que empezó el libro hasta la primera compra y cada peldaño. */
  first: number;
  rungs: number[];
  ready: number;
  end: number;
  words: number;
  fame: number;
  ink: number;
  lettersPerSecond: number;
}

interface Options {
  seed: number;
  books: number;
  normal: boolean;
  active?: boolean;
  /** Segundos por libro; sin esto, publica cuando más conviene. */
  length?: number;
}

/** Lo que hace falta para jugar, sea con el juego real o con el rápido. */
type Player = Pick<FastGame, "levels" | "lettersPerSecond" | "away" | "nextCost" | "buy" | "publish" | "ink" | "words" | "longest"> &
  Partial<Pick<FastGame, "boost" | "reward">>;

const DAY = 86_400;
const OPEN = 8 * 3600;
const LIMIT = 30 * DAY;
const HITS = 0.8;
const middle = ([min, max]: readonly [number, number]) => (min + max) / 2;
/** Segundos de producción media que da cada segundo jugando. Uno de cada tres ladrones cae con un mono lanzado. */
const PLAYING = HITS * ((BUBBLE.pays * 4) / BUBBLE.every + ORDER.pays / ORDER.every + (THIEF.pays * 4) / 3 / middle(THIEF.every) + NAP.pays / middle(NAP.every));
/** Una frase tras otra: llenar los huecos, leerla, el rato que se queda y la siguiente. Medido en `line.ts` y en las plantillas. */
const GAPS = 1.35;
const PHRASES = (LINE.pays * GAPS) / ((GAPS * BUBBLE.every) / LINE.share / HITS + 3.6 + 7 + 1);
const FED = (HITS * BANANA.monkeys * BANANA.frenzy) / BANANA.refill;

function play(game: Player, rates: number[], { seed, books, normal, active, length }: Options): Book[] {
  const random = generator(seed);
  const gain: Record<UpgradeId, () => number> = {
    mono: () => 1 / (1 + game.levels.mono),
    cafe: () => 0.25 / (1 + 0.25 * game.levels.cafe),
    tinta: () => 0.1 / (1 + 0.1 * game.levels.tinta),
    escritura: () => {
      const r = game.levels.escritura;
      return (rates[r + 1]! / rates[r]!) * (r === 1 ? SPACE_BAR_BONUS : 1) - 1;
    },
  };
  const shop = (onBuy: (id: UpgradeId) => void) => {
    for (;;) {
      const early = game.levels.escritura === 0;
      const score = (id: UpgradeId) => (early ? game.nextCost(id)! : game.nextCost(id)! / gain[id]());
      const [next] = UPGRADE_IDS.filter((id) => game.nextCost(id) !== null).sort((a, b) => score(a) - score(b));
      if (!next || !game.buy(next)) return;
      onBuy(next);
    }
  };

  const done: Book[] = [];
  let clock = 0;
  while (done.length < books) {
    const began = clock;
    const book: Book = { first: 0, rungs: [], ready: 0, end: 0, words: 0, fame: 0, ink: 0, lettersPerSecond: 0 };
    let produced = 0;
    let checked = { at: 0, fame: 0 };
    for (;;) {
      const today = clock % DAY;
      if (normal && today >= OPEN) {
        game.away(OPEN, random);
        produced += OPEN;
        clock += DAY - today;
      } else {
        const dt = Math.min(300, Math.max(game.levels.escritura === 0 ? 0.5 : 1, produced / 300));
        if (active) {
          game.boost = FED;
          game.reward!(dt * (PLAYING + PHRASES));
        }
        game.away(dt, random, Infinity);
        if (active) game.boost = 0;
        produced += dt;
        clock += dt;
      }
      const elapsed = clock - began;
      shop((id) => {
        book.first ||= elapsed;
        if (id === "escritura") book.rungs.push(elapsed);
      });
      const fame = fameFor(game.words, game.longest);
      if (fame) book.ready ||= elapsed;
      if (clock > LIMIT) throw new Error("La partida no avanza");
      if (length) {
        if (elapsed >= length) break;
      } else if (produced - checked.at >= Math.max(600, produced / 10)) {
        // Sin redondear: si no, el ritmo salta con cada punto entero.
        const smooth = fame && fame + ((game.words - PUBLISH.minWords) % PUBLISH.wordsPerPoint) / PUBLISH.wordsPerPoint;
        const last = game.levels.escritura === RUNGS.length;
        if (smooth && last && (smooth - checked.fame) / (produced - checked.at) < smooth / produced) break;
        checked = { at: produced, fame: smooth };
      }
    }
    Object.assign(book, { end: clock - began, words: game.words, ink: game.ink, lettersPerSecond: game.lettersPerSecond });
    book.fame = game.publish();
    if (!book.fame) throw new Error(`No llega a ${PUBLISH.minWords} palabras`);
    done.push(book);
  }
  return done;
}

/** El juego real, con la misma forma que el rápido. */
function real(shared: Assets): Player {
  const game = new Game(shared);
  return {
    levels: game.levels,
    get lettersPerSecond() { return game.lettersPerSecond; },
    get ink() { return game.ink.toNumber(); },
    get words() { return game.bookWords.size; },
    get longest() { return game.bookLongest.length; },
    away: (seconds, random, sample) => void game.away(seconds, random, sample),
    nextCost: (id) => game.nextCost(id),
    buy: (id) => game.buy(id),
    publish: () => game.publish(0)?.fame ?? 0,
  };
}

function check(): void {
  // Un mínimo bajo deja pasar por tres libros y los cinco peldaños en pocos minutos de juego.
  PUBLISH.minWords = 3000;
  [1, 5, 10, 20, 40].forEach((c, i) => (RUNGS[i]!.cost = c * 1e6 ** Math.min(1, i)));
  const shared = assets();
  const options: Options = { seed: 1, books: 3, normal: false, length: 900 };
  const slow = play(real(shared), shared.rates, options);
  const fast = play(new FastGame(createTable(shared.dictionary), shared), shared.rates, options);
  const same = slow.every((a, i) => {
    const b = fast[i]!;
    return Math.abs(a.ink - b.ink) <= 1e-6 * a.ink && JSON.stringify({ ...a, ink: 0 }) === JSON.stringify({ ...b, ink: 0 });
  });
  console.log(`Juego real:       ${JSON.stringify(slow)}\nSimulador rápido: ${JSON.stringify(fast)}`);
  console.log(same ? "Coinciden." : "NO coinciden.");
  if (!same) process.exitCode = 1;
}

async function report(): Promise<void> {
  const games = Number(option("partidas") ?? 8);
  const books = Number(option("libros") ?? 1);
  const normal = option("horario") === "normal";
  const active = process.argv.includes("--activo");
  const costs = option("costos")?.split(",").map(Number) ?? RUNGS.map((r) => r.cost);
  const table = createTable(assets().dictionary);
  const results: Book[][] = [];
  let seed = 0;
  const workers = Math.max(1, Math.min(8, games, availableParallelism() - 2));
  await Promise.all(Array.from({ length: workers }, () => new Promise<void>((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { table, costs } });
    const give = () => {
      if (seed < games) worker.postMessage({ seed: ++seed, books, normal, active } satisfies Options);
      else void worker.terminate().then(() => resolve());
    };
    worker.on("message", (played: Book[]) => {
      results.push(played);
      give();
    });
    worker.on("error", reject);
    give();
  })));

  const time = (s: number) => (s < 120 ? `${s.toFixed(0)} s` : s < 7200 ? `${(s / 60).toFixed(0)} min` : `${(s / 3600).toFixed(1)} h`);
  const line = (name: string, value: (book: Book) => number, index: number, show: (n: number) => string = time) => {
    const sorted = results.map((r) => value(r[index]!) || Infinity).sort((a, b) => a - b);
    const at = (q: number) => (Number.isFinite(sorted[Math.floor((sorted.length - 1) * q)]!) ? show(sorted[Math.floor((sorted.length - 1) * q)]!) : "nunca");
    console.log(`  ${name}: mediana ${at(0.5)}, de ${at(0.1)} a ${at(0.9)}`);
  };
  console.log(`${games} partidas, horario ${normal ? "normal (8 h abierto al día, tiempos de reloj)" : "continuo"}${active ? ", jugando activo" : ""}`);
  for (let i = 0; i < books; i++) {
    console.log(`Libro ${i + 1}`);
    line("Primera compra", (b) => b.first, i);
    RUNGS.forEach((rung, r) => line(`${rung.name} (${costs[r]})`, (b) => b.rungs[r] ?? Infinity, i));
    line("Se puede publicar", (b) => b.ready, i);
    line("Conviene publicar", (b) => b.end, i);
    line("Palabras", (b) => b.words, i, String);
    line("Fama", (b) => b.fame, i, (n) => `+${n}`);
    line("Letras por segundo", (b) => b.lettersPerSecond, i, (n) => n.toFixed(0));
  }
}

if (!isMainThread) {
  const { table, costs } = workerData as { table: Table; costs: number[] };
  RUNGS.forEach((rung, i) => (rung.cost = costs[i]!));
  const shared = assets();
  parentPort!.on("message", (options: Options) =>
    parentPort!.postMessage(play(new FastGame(table, shared), shared.rates, options)),
  );
} else if (process.argv.includes("--comprobar")) check();
else await report();
