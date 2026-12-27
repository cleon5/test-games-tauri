// Deja en palabras.gen.ts lo que escriben los monos de verdad, para que el boceto no cargue el diccionario.
// node --experimental-strip-types palabras.mjs   (desde esta carpeta)
import fs from "node:fs";
const app = new URL("../../../../games/monos/", import.meta.url), from = (p) => import(new URL(p, app));
const { Game } = await from("src/sim.ts"), { CATEGORIES } = await from("src/categories.gen.ts"), { assets, generator } = await from("scripts/common.ts");
const bare = (w) => w.normalize("NFD").replace(/[\u0300-\u0302\u0304-\u036f]/g, "").normalize("NFC");
const spelled = new Map();
for (const w of fs.readFileSync(new URL("textos/quijote.txt", app), "utf8").toLowerCase().match(/[a-záéíóúüñ]+/g)) { const m = spelled.get(bare(w)) ?? new Map(); m.set(w, (m.get(w) ?? 0) + 1); spelled.set(bare(w), m); }
const seen = (p) => [...(spelled.get(p)?.values() ?? [])].reduce((a, b) => a + b, 0), nice = (p) => [...spelled.get(p)].sort((a, b) => b[1] - a[1])[0][0];
// Las que tienen la terminación, pero no son lo que parecen.
const NOT = new Set("ayer mujer lugar placer poder primer deber mayor mejor cuando estos esos ellos nosotros vosotros nuestros vuestros otros menos cuantos cuantas todos muchos tantos algunos unos pocos entrambos dellos aquellos destos desos fuimos somos vamos estamos lejos cual cada nada vida pasados suyos tuyos mios sanchos carlos marcos dios partido sentido marido cuidado estado criado soldado prado lado licenciado estada entrada salida comida herida espada venida partida jornada criada morada bebida acogida haber querer estados entiendo blando orlando manada puñada quijada grado grados turbado manos bajos quedo".split(" "));
const SHAPES = {
  inf: (p) => p.length > 3 && /[aei]r$/.test(p), ger: (p) => p.length > 5 && /(ando|iendo|yendo)$/.test(p),
  masc: (p) => p.length > 4 && /(ado|ido)$/.test(p), fem: (p) => p.length > 4 && /(ada|ida)$/.test(p), plural: (p) => p.length > 4 && /[^m]os$/.test(p),
};
const shared = assets(), rnd = generator(12);
function written(levels, seconds) { const g = new Game(shared); Object.assign(g.levels, levels); const codes = [], matches = []; for (let t = 0; t < seconds; t += 0.1) { const r = g.step(0.1, rnd); codes.push(...r.codes); matches.push(...r.matches); } return { codes, matches }; }
const far = written({ escritura: 5, mono: 120, cafe: 35, tinta: 0 }, 60), near = written({ escritura: 0, mono: 60, cafe: 8, tinta: 0 }, 60);
const known = [...new Set(far.matches.map((m) => bare(m.display)))].filter((p) => seen(p) >= 3 && !NOT.has(p)), out = {}, used = new Set();
for (const [shape, fits] of Object.entries(SHAPES)) { out[shape] = known.filter(fits).map(nice).slice(0, 110); out[shape].forEach((w) => used.add(bare(w))); }
out.otras = known.filter((p) => p.length >= 6 && !used.has(p) && seen(p) >= 6).map(nice).slice(0, 160);
out.cortas = [...new Set(near.matches.map((m) => bare(m.display)))].filter((p) => seen(p) >= 6).map(nice).slice(0, 60);
const tape = written({ escritura: 4, mono: 0, cafe: 0, tinta: 0 }, 2200), themes = Object.fromEntries([["animal", "Animales"], ["comida", "Comida"], ["color", "Colores"], ["cuerpo", "Cuerpo"], ["insulto", "Insultos de abuela"]].map(([k, n]) => [k, CATEGORIES.find((c) => c.name === n).words]));
const line = (name, v) => `export const ${name} = ${JSON.stringify(v)};\n`;
fs.writeFileSync(new URL("palabras.gen.ts", import.meta.url), "// Generado por palabras.mjs\n" + line("SHAPES", out) + line("THEMES", themes) + line("TAPE", { codes: tape.codes, matches: tape.matches.map((m) => [m.start, m.length, m.display]) }));
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(7), String(v.length).padStart(4), v.slice(0, 26).join(" ")); console.log(themes); console.log("cinta", tape.codes.length, tape.matches.length, fs.statSync(new URL("palabras.gen.ts", import.meta.url)).size, "bytes");
