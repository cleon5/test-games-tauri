// Hornea las piezas de la caricatura: scripts/piezas.ts → public/piezas/*.webp y src/piezas.json.
// Uso: pnpm --filter caldero hornear        Necesita Edge, que ya viene con Windows.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const root = join(import.meta.dirname, "..");
const [WEB, DEBUG] = [1495, 9495];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const profile = mkdtempSync(join(tmpdir(), "horno-"));
const server = await createServer({ root, configFile: false, logLevel: "error", server: { port: WEB, strictPort: true } });
await server.listen();
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, "--no-first-run", `http://localhost:${WEB}/scripts/horno.html`], { stdio: "ignore" });
try {
  let page;
  for (let i = 0; i < 80 && !page; i++) {
    await wait(250);
    page = await fetch(`http://127.0.0.1:${DEBUG}/json`).then((r) => r.json()).then((tabs) => tabs.find((t) => t.type === "page" && t.url.includes("horno")), () => undefined);
  }
  if (!page) throw new Error("Edge no se ha abierto");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  let id = 0;
  const ask = (expression) => new Promise((resolve) => {
    const mine = ++id;
    const hear = ({ data }) => {
      const answer = JSON.parse(data);
      if (answer.id !== mine) return;
      socket.removeEventListener("message", hear);
      resolve(answer.result?.result?.value);
    };
    socket.addEventListener("message", hear);
    socket.send(JSON.stringify({ id: mine, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
  });
  let pan;
  for (let i = 0; i < 240 && !pan; i++) {
    await wait(250);
    pan = await ask("window.pan");
  }
  if (!pan) throw new Error("El horno no ha acabado: abre scripts/horno.html y mira su consola");
  // La huella avisa en las pruebas si alguien cambia las piezas o los colores y no hornea.
  const seal = createHash("sha256").update(["scripts/piezas.ts", "src/palette.ts"].map((f) => readFileSync(join(root, f), "utf8")).join("").replaceAll("\r", "")).digest("hex").slice(0, 16);
  writeFileSync(join(root, "src/piezas.json"), JSON.stringify({ seal, ...pan.map }));
  const out = join(root, "public/piezas");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out);
  const sizes = Object.entries(pan.images).map(([detail, text]) => {
    const image = Buffer.from(text, "base64");
    writeFileSync(join(out, `${detail}.webp`), image);
    return `${detail}: ${Math.round(image.length / 1024)} KB`;
  });
  console.log(`${Object.keys(pan.map.sprites).length} piezas · ${sizes.join(" · ")}`);
} finally {
  edge.kill();
  await server.close();
  await wait(500);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    // Edge aún lo tiene cogido: es una carpeta temporal, y Windows la limpia.
  }
}
process.exit(0);
