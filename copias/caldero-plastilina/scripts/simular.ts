// Juega partidas y mide el ritmo.
// Uso: pnpm --filter caldero simular [--jugador=normal|activo|nada] [--partidas=1] [--semilla=0] [--horas=5] [--caldo=pozo] [--noches=1]
//      pnpm --filter caldero simular --solas --caldo=pozo   mide la tabla SOLO de balance.ts
//      pnpm --filter caldero simular --recetas              a los cuántos segundos vale cada poción
// Los ratos en que no miras se calculan de golpe; con --exacto se simulan paso a paso, que tarda minutos.
// «normal» juega un minuto cada cinco; «activo» no para; «nada» solo compra, cambia de luna y celebra aquelarres cada 5 minutos.
import { BOSS, CREW, KIND_PAYS, MOON_PAYS, RETAMA_HASTE, UPGRADE_IDS } from "../src/balance.ts";
import { INKS, MIDDLE, N, type Ink } from "../src/brew.ts";
import { BROTH_IDS, BROTHS, type BrothId } from "../src/broths.ts";
import { seededRandom } from "../src/random.ts";
import { isStill, RECIPES, type Kind, type WitchId } from "../src/recipes.ts";
import { Game } from "../src/sim.ts";
import { GUEST_IDS } from "../src/drinkers.ts";
import { cook } from "./cocinar.ts";

const option = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const player = option("jugador") ?? "normal";
const broth = (option("caldo") ?? "pozo") as BrothId;
const quick = !process.argv.includes("--exacto");
const clock = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`;
if (!["normal", "activo", "nada"].includes(player)) throw new Error("--jugador es normal, activo o nada");
if (!BROTH_IDS.includes(broth)) throw new Error(`--caldo es ${BROTH_IDS.join(", ")}`);

/** Quién manda: las tres por turno, para que cuenten todas. */
const TURNS: readonly WitchId[] = ["centella", "bruma", "retama"];

/** Compra lo más barato. Devuelve lo que ha cambiado de la luna, si algo. */
function shop(game: Game): "luna" | "aquelarre" | null {
  if (game.goal.ready) {
    if (game.isFull) return game.coven(broth) ? "aquelarre" : null;
    return game.advance(TURNS[game.moon % 3]!) ? "luna" : null;
  }
  // Con la poción de la luna hecha y casi el precio, ahorra.
  while (!(game.goal.brewed && game.sparks > game.goal.cost * 0.5)) {
    const id = UPGRADE_IDS.reduce((a, b) => (game.price(b) < game.price(a) ? b : a));
    const { offer } = game;
    if (!(offer && offer.price <= game.price(id) * 2 ? game.hang() : game.buy(id))) break;
  }
  return null;
}

/** Lo que mantiene el fuego quien le da al fuelle sin que se salga. */
const WARM = 0.7;
/** A medio mezclar no se le da al fuelle: se pasaría. */
const COLD: readonly Kind[] = ["pura", "media"];
/** Segundos removiendo hasta conformarse con una estrella, o con un mejunje. */
const ENOUGH_S = [30, 60] as const;
/** Lo que se tarda en mojar una botella y llevársela a quien la pide. */
const SERVE_S = 4;
/** Cada cuántos segundos se toca cada juguete, mientras se está. */
const PLAYS = { bubble: 8, bat: 120, moon: 180 } as const;

/** Una mano normal: echa lo que falta, da al fuelle y remueve si toca, y embotella con dos estrellas. */
function createHand(game: Game) {
  let [turn, batch, since, was, serving] = [0, 0, 0, "", 0];
  const have = { 1: 0, 2: 0, 3: 0 } as Record<Ink, number>;
  const again = () => ([batch, since, have[1], have[2], have[3]] = [0, 0, 0, 0, 0]);
  return (t: number): boolean => {
    for (const id of ["bubble", "bat", "moon"] as const) if (t % (PLAYS[id] * 10) === 0) game.toy(id);
    if (serving > 0) {
      serving -= 0.1;
      game.touch();
      if (serving > 0) return false;
      const [bottle] = game.corked;
      if (bottle) game.drink(bottle, GUEST_IDS[t % GUEST_IDS.length], game.recipe);
      return bottle !== undefined;
    }
    if (game.recipe.id !== was) {
      was = game.recipe.id;
      again();
      // Lo que ya hubiera cuenta como primera tanda.
      if (game.brew.filled > 0.05) for (const ink of INKS) have[ink] = Math.round(game.inks[ink]);
    }
    const { recipe } = game;
    since += 0.1;
    const missing = INKS.find((ink) => have[ink] < recipe.steps[batch]![ink - 1]!);
    if (missing && game.hasRoom) {
      // Un clic cada medio segundo, como mucho.
      if (t % 5 || game.jars[missing] < 1) return false;
      const [angle, far] = isStill(recipe) ? [(missing / 3) * 2 * Math.PI, 17] : [t, 6];
      if (game.pour(missing, MIDDLE + far * Math.cos(angle), MIDDLE + far * Math.sin(angle))) [have[missing], since] = [have[missing] + 1, 0];
      return false;
    }
    if (game.pouring) return false;
    const [red, yellow, blue] = game.brew.shares();
    if (batch + 1 < recipe.steps.length) {
      if (red! + yellow! + blue! < 0.2 || since > 45) [batch, since, have[1], have[2], have[3]] = [batch + 1, 0, 0, 0, 0];
    } else if ((game.result?.recipe === recipe && game.result.stars >= 2) || (since > ENOUGH_S[0] && game.result) || since > ENOUGH_S[1]) {
      if (game.dip()) {
        serving = SERVE_S;
        again();
      }
      return false;
    }
    if (isStill(recipe)) return false;
    // Un golpe de fuelle no deja remover: se pierde un momento.
    if (!COLD.includes(recipe.kind) && game.heat < WARM && t % 5 === 0) {
      game.blow();
      return false;
    }
    turn += 0.28;
    const far = N * (0.18 + 0.16 * Math.sin(turn * 0.32));
    game.stir(MIDDLE + far * Math.cos(turn), MIDDLE + far * Math.sin(turn));
    return false;
  };
}

function play(seed: number, hours: number, nights: number): string {
  const game = new Game(seededRandom(seed * 7919));
  game.broth = broth;
  const marks: string[] = [];
  let hand = createHand(game);
  let [bottles, hands, cats, moonAt, spare] = [0, 0, 0, 0, 0];
  for (let t = 1; t <= hours * 36_000 && game.covens < nights; t++) {
    // Los ratos sin nadie, por la cuenta de SOLO: paso a paso, una noche tardaría minutos en salir.
    if (quick && player !== "activo" && t % 3000 === (player === "nada" ? 1 : 600)) {
      const gone = player === "nada" ? 2999 : 2400;
      const { bottles: more, rest } = game.away(gone / 10 + spare);
      [bottles, spare, t] = [bottles + more, rest, t + gone];
      // Lo que dejaste a medias lo han acabado ellas.
      game.brew.empty();
      hand = createHand(game);
      game.cat.step(gone / 10, 1);
    }
    const s = t / 10;
    for (const h of game.step(0.1)) if (h.type === "bottled") bottles++;
    const here = player === "activo" || s % 300 < 60;
    if (player === "nada") {
      // Solo pasa por la tienda.
    } else if (!here) hand = createHand(game);
    else if (hand(t)) [bottles, hands] = [bottles + 1, hands + 1];
    if (here && player !== "nada" && game.cat.peeking && t % 30 === 0 && game.shoo()) cats++;
    if (player === "nada" ? t % 3000 === 0 : here && t % 50 === 0) {
      const [{ lena, despensa }, held, { moon }] = [{ ...game.levels }, game.amulets.size, game];
      const news = shop(game);
      if (news) {
        marks.push(`luna ${moon} en ${Math.round((s - moonAt) / 60)} min (${clock(s)}; leña ${lena}, despensa ${despensa}, ${held} amuletos, ${bottles} botellas${hands ? `, ${hands} tuyas` : ""})`);
        [bottles, hands, moonAt] = [0, 0, s];
      }
    }
  }
  if (game.covens < nights) marks.push(`sin acabar: receta ${game.recipe.id}, hechas ${[...game.made.keys()].join(" ")}; luna ${game.moon}, ${game.sparks.toFixed(0)} de ${game.goal.cost.toFixed(0)}, ${game.goal.recipe.id} ${game.made.get(game.goal.recipe.id) ?? 0}★, leña ${game.levels.lena}, ${game.production().toFixed(1)}/s`);
  return `${marks.join("\n   ")}\n   gatos espantados: ${cats}`;
}

/** Mide una clase: lo que tardan solas y lo que paga, sin contar luna, leña ni primera vez. */
function measure(kind: Kind, boss: WitchId | null, bottlesEach: number) {
  const recipe = RECIPES.find((r) => r.kind === kind)!;
  let [seconds, earned, pays, count, three, two] = [0, 0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 4; seed++) {
    const game = new Game(seededRandom(seed * 101));
    game.broth = broth;
    game.moon = recipe.moon;
    game.bottles = 1;
    game.choose(recipe.id);
    for (const r of RECIPES) game.made.set(r.id, 1);
    // El gato no entra en la cuenta.
    game.cat.step = () => null;
    game.boss = boss;
    let [started, mine] = [false, 0];
    while (mine < bottlesEach) {
      const before = game.sparks;
      const done = game.step(0.1).find((h) => h.type === "bottled");
      const bottled = done?.type === "bottled" ? done.bottled : null;
      // La primera arranca con la espera; se cuenta desde que la embotellan.
      if (started) {
        seconds += 0.1;
        earned += game.sparks - before - (bottled?.pays ?? 0);
        pays += bottled?.pays ?? 0;
        if (bottled) [count, mine, three, two] = [count + 1, mine + 1, three + +(bottled.stars === 3), two + +(bottled.stars >= 2)];
      }
      if (bottled) started = true;
    }
  }
  const scale = BROTHS[broth].pays;
  const solo = KIND_PAYS[kind] * MOON_PAYS[recipe.moon - 1]! * CREW.pays * (boss === "retama" ? BOSS.retama.alone : 1);
  return { seconds: seconds / count, earned: earned / count / scale, pays: pays / count / scale / solo, three: three / count, two: two / count };
}

if (process.argv.includes("--recetas")) {
  for (const recipe of RECIPES) {
    const runs = [1, 2, 3].map((seed) => [cook(recipe, seed, 10, 150), cook(recipe, seed, 5, 240)] as const);
    console.log(`${recipe.id.padEnd(9)} a mano vale a los ${runs.map(([h]) => h.first.toFixed(0)).join("/")} s · sola a los ${runs.map(([, a]) => a.first.toFixed(0)).join("/")} s`);
  }
} else if (process.argv.includes("--solas")) {
  const kinds = [...new Set(RECIPES.map((r) => r.kind))].filter((k) => !option("clase") || option("clase")!.split(",").includes(k));
  for (const kind of kinds) {
    const own = measure(kind, null, Number(option("botellas") ?? 15));
    const { seconds, earned, pays, three, two } = own;
    console.log(`${broth} ${kind}: { seconds: ${seconds.toFixed(1)}, earned: ${earned.toFixed(1)}, pays: ${pays.toFixed(1)}, three: ${three.toFixed(2)}, two: ${two.toFixed(2)} },${process.argv.includes("--retama") ? ` // con Retama ${(measure(kind, "retama", 15).seconds / seconds).toFixed(2)} (${RETAMA_HASTE})` : ""}`);
  }
} else {
  const nights = Number(option("noches") ?? 1);
  for (let seed = 1; seed <= Number(option("partidas") ?? 1); seed++) console.log(`${player}, ${broth}, partida ${seed + Number(option("semilla") ?? 0)}:\n   ${play(seed + Number(option("semilla") ?? 0), Number(option("horas") ?? 5), nights)}`);
}
