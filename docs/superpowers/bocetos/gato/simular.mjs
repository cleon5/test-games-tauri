// Juega solo y dice cuándo llega cada cosa: node simular.mjs
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("reglas.js", import.meta.url), "utf8");
const R = new Function(src + "\nreturn { ITEMS, UPGRADES, CATS, newGame, step, put, upgrade, houseOf, slotsOf, slotX, levelOf, ripe, pay, move, canMove, swap, petGuest, BOARDS, LIGHT, cost, settle, stackOf, canPile, pile, purchase, rescue, place };")();
const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/** `activo` apunta con el láser a lo dorado; `casual` solo repone; `nada` no toca. */
function play(kind, cat, seed, minutes) {
  const r = rng(seed), g = R.newGame(), log = {}, dt = 1 / 30; R.swap(g, cat);
  const first = (k) => (log[k] ??= g.time);
  let shop = 0, gaps = [], last = 0, sum = {};
  while (g.time < minutes * 60) {
    for (const e of R.step(g, dt, r)) { sum[e.type] = (sum[e.type] ?? 0) + 1; if (e.type === "fall") { R.settle(g, e); gaps.push(g.time - last); last = g.time; } }
    for (const n of ["x"]) if (Number.isNaN(g.cat[n]) || Number.isNaN(g.money)) throw new Error("NaN en " + g.cat.state);
    g.money += g.floor; g.floor = 0;
    if (kind === "nada") continue;
    if (g.parcel) { const s = g.shelf.findIndex((o, i) => !o && i < R.slotsOf(g)); if (s >= 0) { R.put(g, g.parcel.id, s, 2, true); g.parcel = null; first("paquete"); } }
    if ((shop -= dt) <= 0) {
      shop = kind === "activo" ? 1.5 : 6;
      for (const id of Object.keys(R.UPGRADES)) if (R.upgrade(g, id)) first(id);
      const next = Object.keys(R.UPGRADES).find((id) => !g.up[id]), s = g.shelf.findIndex((o, i) => !o && i < R.slotsOf(g));
      const id = [...R.houseOf(g).items].reverse().find((id) => R.cost(g, R.ITEMS[id].price) <= g.money * (next ? 0.6 : 0.9)) ?? R.houseOf(g).items[0];
      if (s >= 0 && R.put(g, id, s, 2)) first(`${g.moves + 1}.${id}`);
      if (g.guest?.state === "look" && kind === "activo") { R.petGuest(g); R.petGuest(g); if (R.petGuest(g)) first("adopta"); }
      if (R.canMove(g)) { first(`mudanza ${g.moves + 1}`); R.move(g, g.cat.id); }
    }
    if (kind === "activo") {
      const l = g.laser, t = g.shelf.findIndex((o) => o && R.ripe(o) >= 1);
      if (l.on) { if (t < 0) l.on = false; else { l.x = R.slotX(t); l.y = R.BOARDS[R.levelOf(t)].y - 30; } }
      else if (t >= 0 && l.power > 3.5) l.on = true;
    }
  }
  gaps.sort((a, b) => a - b);
  return { log, sum, med: gaps[gaps.length >> 1], p90: gaps[Math.floor(gaps.length * 0.9)], earned: g.stats.earned, moves: g.moves, stats: g.stats };
}
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
for (const kind of ["activo", "casual", "nada"]) for (const cat of ["tizon", "croqueta", "duquesa"]) {
  const runs = [7, 77, 777, 7777].map((s) => play(kind, cat, s, 30)), a = runs[0];
  const avg = (f) => runs.reduce((t, x) => t + f(x), 0) / runs.length;
  console.log(`\n${kind} · ${cat}: algo cae cada ${avg((x) => x.med).toFixed(0)} s (9 de 10 antes de ${avg((x) => x.p90).toFixed(0)} s), ganado ${Math.round(avg((x) => x.earned))}, mudanzas ${avg((x) => x.moves)}`);
  console.log("  " + Object.entries(a.log).map(([k, t]) => `${k} ${mm(t)}`).join(" · "));
  console.log("  " + JSON.stringify(a.sum), `doradas ${a.stats.golden}/${a.stats.falls}`, `seguidas ${a.stats.chains}`);
}
