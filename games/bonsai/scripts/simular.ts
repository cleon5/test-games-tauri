// Juega partidas y mide cuándo llega cada cosa, con el equipo encendido unas horas al día.
// Uso: pnpm --filter bonsai simular [--dias=7] [--cada=60] [--encendido=10] [--partidas=3]
// `cada` son los minutos entre visita y visita. Con --comparar, prueba varias formas de visitarlo.
import { CONTEST, FERTILIZER, POTS, SPECIES, SPECIES_IDS } from "../src/balance.ts";
import { seededRandom } from "../src/random.ts";
import { Garden, type Tree } from "../src/sim.ts";

const option = (name: string, fallback: number) => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback);
const days = option("dias", 7);
const every = option("cada", 60);
const on = option("encendido", 10);
const games = option("partidas", 3);

const START = new Date(2026, 0, 5, 9).getTime();
const HOUR = 3600;

/** Poda lo que más mejora la forma, si mejora algo. */
function pruneFor(garden: Garden, tree: Tree): void {
  const now = garden.judge(tree).form;
  const best = garden.branches(tree)
    .map((b) => ({ id: b.id, ...garden.afterCut(tree, b.id) }))
    .filter((c) => c.cuttings > 0 && c.branches <= 3)
    .sort((a, b) => b.verdict.form - a.verdict.form)[0];
  if (best && (best.verdict.form > now + 0.3 || garden.cuttings === 0)) garden.prune(tree, best.id);
}

function play(seed: number, minutes: number) {
  const garden = new Garden(seededRandom(seed));
  const marks = new Map<string, number>();
  const contests: string[] = [];
  let now = START;
  const mark = (name: string) => {
    if (!marks.has(name)) marks.set(name, (now - START) / HOUR / 1000);
  };
  const bowls: string[] = [];
  const visit = () => {
    const hour = (now - START) / HOUR / 1000;
    const got = garden.touch();
    if ([1, 2, 3, 5, 8].includes(hour) || (hour % 24 === 2 && hour > 24)) bowls.push(`${hour} h: ${Math.round(got).toLocaleString("es")}`);
    for (let again = true; again;) {
      again = false;
      for (const id of SPECIES_IDS) if (garden.unlock(id)) mark(SPECIES[id].name);
      if (garden.buy("estaciones", garden.trees[0]!)) mark("Estaciones");
      if (garden.buy("riego", garden.trees[0]!)) mark(`Riego ${garden.water}`);
      if (garden.cuttings && garden.plantPrice !== null && garden.savia >= garden.plantPrice) {
        garden.plant(garden.species[garden.trees.length % garden.species.length]!);
        mark(`${garden.trees.length} árboles`);
        again = true;
      }
      for (const tree of garden.trees) {
        if (garden.branches(tree).length >= garden.roomIn(tree) - 1 && garden.buy("maceta", tree)) {
          mark(POTS[tree.pot]!.name);
          again = true;
        }
      }
      // Abono solo si no retrasa mucho lo grande.
      if (garden.price("abono", garden.trees[0]!)! < garden.savia * 0.5 && garden.buy("abono", garden.trees[0]!)) again = true;
    }
    // Podar cada hora basta; probar cada corte es lo caro de simular.
    if (now - prunedAt >= HOUR * 1000) {
      prunedAt = now;
      for (const tree of garden.trees) if (garden.branches(tree).length >= 5) pruneFor(garden, tree);
    }
    // Presenta el mejor si hay esqueje para reponerlo.
    const best = garden.trees.filter((t) => garden.canShow(t, now)).sort((a, b) => garden.pointsFor(b) - garden.pointsFor(a))[0];
    if (best && garden.cuttings > 0) {
      const branches = garden.branches(best).length;
      const shown = garden.show(best, now)!;
      mark("Primer concurso");
      contests.push(`${shown.points} (forma ${shown.form.toFixed(1)}, ${branches} ramas, ${garden.years(shown).toFixed(1)} años)`);
    }
    garden.leave();
  };
  let prunedAt = -Infinity;
  const wait = (seconds: number, cap = Infinity) => {
    garden.advance(Math.min(seconds, cap), now);
    now += seconds * 1000;
  };
  for (let day = 0; day < days; day++) {
    for (let m = 0; m < on * 60; m += minutes) {
      visit();
      wait(minutes * 60);
    }
    wait((24 - on) * HOUR, garden.awayHours * HOUR);
  }
  return { garden, marks, contests, bowls, now };
}

if (process.argv.includes("--comparar")) {
  for (const minutes of [2, 10, 30, 60, 120, 300]) {
    const rates = Array.from({ length: games }, (_, i) => {
      const { garden, now } = play(i + 1, minutes);
      return garden.baseRate(now) * 60;
    });
    console.log(`cada ${String(minutes).padStart(3)} min → ${Math.round(rates.reduce((a, b) => a + b, 0) / games).toLocaleString("es")} de savia por minuto, sin paciencia`);
  }
} else {
  for (let seed = 1; seed <= games; seed++) {
    const { garden, marks, contests, bowls, now } = play(seed, every);
    console.log(`\nPartida ${seed}: ${days} días, ${on} h al día, una visita cada ${every} min`);
    for (const [name, at] of [...marks].sort((a, b) => a[1] - b[1])) console.log(`  ${at.toFixed(1).padStart(6)} h  ${name}`);
    console.log(`  Abono ${garden.fertilizer} (×${(FERTILIZER.step ** garden.fertilizer).toFixed(0)}), ${garden.points} puntos (+${Math.round(garden.points * CONTEST.bonus * 100)} %), ${garden.cuttings} esquejes`);
    console.log(`  Concursos: ${contests.join(" · ") || "ninguno"}`);
    console.log(`  Cuenco por visita: ${bowls.join(" · ")}`);
    console.log(`  Savia por minuto, sin paciencia: ${Math.round(garden.baseRate(now) * 60).toLocaleString("es")}`);
  }
}
