// Junta el boceto en un solo archivo: node montar.mjs
import fs from "node:fs"; import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
const here = (p) => new URL(p, import.meta.url), app = here("../../../../games/monos/");
const { build } = await import(pathToFileURL(createRequire(new URL("package.json", app)).resolve("vite")).href);
const out = await build({ configFile: false, logLevel: "warn", root: fileURLToPath(here(".")), build: { write: false, minify: true, lib: { entry: fileURLToPath(here("main.ts")), formats: ["iife"], name: "monos" } } });
const code = [out].flat()[0].output[0].code.replaceAll("</script", "<\\/script"), font = (f) => `data:font/ttf;base64,${fs.readFileSync(new URL(`public/fuentes/${f}`, app)).toString("base64")}`;
const page = fs.readFileSync(here("pagina.html"), "utf8").replace("__GRANDSTANDER__", () => font("Grandstander.ttf")).replace("__COURIER__", () => font("CourierPrime-Bold.ttf")).replace("__SCRIPT__", () => code);
fs.writeFileSync(here("../2026-12-24-monos-completo.html"), page); console.log(Math.round(page.length / 1024), "KB");
