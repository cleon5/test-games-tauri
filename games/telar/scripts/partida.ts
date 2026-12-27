// Escribe una partida de prueba. Nunca la tuya: hay que decir en qué carpeta.
//   --carpeta=<ruta>   dónde dejar partida.json
//   --telas=3          telas dobladas, de 0 a 7
//   --vendidas=0       telas ya vendidas, para el muestrario
//   --reales=0         dinero
//   --hoy=200          filas que lleva el telar
//   --taller=si        con todas las mejoras
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROWS } from "../src/balance.ts";
import { best, fits, type Mold } from "../src/cut.ts";
import { DYES } from "../src/dyes.ts";
import { inventDay } from "../src/invent.ts";
import { Game } from "../src/sim.ts";
import { UPGRADES } from "../src/shop.ts";
import { DRAFTS } from "../src/weave.ts";

const option = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=") ?? fallback;
const folder = option("carpeta", "");
if (!folder) throw new Error("Di dónde: --carpeta=<ruta>");
const [folded, sold, cash, today] = [option("telas", "3"), option("vendidas", "0"), option("reales", "0"), option("hoy", "200")].map(Number) as [number, number, number, number];

const now = Math.floor(Date.now() / 60_000);
const game = new Game();
const days = folded + sold;
if (option("taller", "") === "si") {
  game.cash = 100_000;
  for (const { id } of UPGRADES) game.improve(id);
}
for (let back = days; back > 0; back--) {
  const start = new Date();
  start.setDate(start.getDate() - back);
  start.setHours(9, 0, 0, 0);
  game.cash = 100_000;
  game.choose(DRAFTS[back % DRAFTS.length]!.id);
  game.choose(DYES[back % DYES.length]!.id);
  game.minutes(inventDay(back).map((secs, i) => [Math.floor(start.getTime() / 60_000) + i, secs]));
  // Mientras haya que vender, la más vieja sale con lo que cumpla.
  while (game.pile.length && game.sold.length < sold) {
    const cloth = game.pile[0]!;
    const molds: Mold[] = [];
    for (const order of cloth.orders) {
      const mold = { order, at: best(cloth, order)?.at ?? -1 };
      if (fits(cloth, molds, mold)) molds.push(mold);
    }
    game.sell(cloth, molds, now - back * 1440);
  }
}
// Los minutos de hoy acaban justo ahora, tras una noche entera.
const rows = Math.min(today, ROWS - 1);
if (rows) game.minutes(inventDay(99).slice(0, rows).map((secs, i) => [now - rows + i, i === rows - 1 ? 40 : secs]));
game.cash = cash;
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, "partida.json"), JSON.stringify({ version: 2, data: game.toSave() }));
console.log(`${game.pile.length} dobladas, ${game.sold.length} vendidas y ${game.day.cloth.rows.length} filas en el telar: ${join(folder, "partida.json")}`);
