// Junta los tres aspectos en una sola página: node montar.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const read = (f) => (existsSync(new URL(f, import.meta.url)) ? readFileSync(new URL(f, import.meta.url), "utf8") : "");
const font = readFileSync(new URL("../../../../games/caldero/public/fuentes/Grandstander.ttf", import.meta.url)).toString("base64");
const names = ["animado", "color"];
writeFileSync(new URL("../2026-12-26-caldero-aspectos.html", import.meta.url), read("pagina.html").replace(/url\("[^"]+ttf"\)/, () => `url(data:font/ttf;base64,${font})`).replace("/*CSS*/", () => names.map((n) => read(`${n}.css`)).join("\n")).replace("/*JS*/", () => names.map((n) => read(`${n}.js`)).join("\n")));
