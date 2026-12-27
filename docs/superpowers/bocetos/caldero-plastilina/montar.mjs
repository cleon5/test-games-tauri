// Junta el boceto en un solo archivo: node montar.mjs. El líquido es el de la app, sin copiarlo.
import fs from "node:fs"; import { stripTypeScriptTypes } from "node:module";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8"), app = "../../../../games/";
const brew = stripTypeScriptTypes(read(`${app}caldero/src/brew.ts`)).replace(/^export /gm, "");
const font = `data:font/ttf;base64,${fs.readFileSync(new URL(`${app}monos/public/fuentes/Grandstander.ttf`, import.meta.url)).toString("base64")}`;
const page = read("pagina.html").replace("__FUENTE__", () => font).replace("__CODIGO__", () => `(() => {\n${brew}\n${read("sprites.js")}\n${read("game.js")}\nif (location.hash === "#prueba") window.juego = { brew, items, guests, witches, cat, money, bubbles, ptr, guide, POT, rack, bowls, say, enchant, everyone, place, get bat() { return bat; }, set batIn(v) { batIn = v; }, set wants(k) { guests.length = 0; k.forEach((kind, i) => guests.push(actor(kind, W + 60 + i * 90, 416, { state: "in", wants: i + 4, since: now }))); }, get coins() { return coins; }, get heat() { return heat; }, get speech() { return speech?.text; }, get held() { return held; }, get size() { return size; } };\n})();`);
fs.writeFileSync(new URL("../2026-12-26-caldero-plastilina.html", import.meta.url), page); console.log(Math.round(page.length / 1024), "KB");
