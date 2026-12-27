// Junta el boceto en una sola página: node montar.mjs (con --lamina, la hoja de dibujos en `lamina.salida.html`)
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const font = `data:font/ttf;base64,${readFileSync(new URL("../../../../games/caldero/public/fuentes/Grandstander.ttf", import.meta.url)).toString("base64")}`;
const sheet = process.argv.includes("--lamina");
const js = ["reglas.js", "pincel.js", "cosas.js", "gatos.js", ...(sheet ? [] : ["escena.js", "vuelo.js", "juguetes.js", "juego.js"])].map(read).join("\n");
writeFileSync(new URL(sheet ? "lamina.salida.html" : "../2026-12-26-gato.html", import.meta.url), read(sheet ? "lamina.html" : "pagina.html").replace("FUENTE", () => font).replace("/*JS*/", () => js));
