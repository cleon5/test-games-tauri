import { $, autosave, awaySeconds, createFrame, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import type Decimal from "break_infinity.js";
import type { Currency } from "./balance.ts";
import { createHands } from "./hands.ts";
import { objectBoxes } from "./hits.ts";
import { toStage, TUCKED, UNIT, WINDOW } from "./layout.ts";
import { seededRandom } from "./random.ts";
import { fromPanel, fromPrototype } from "./save.ts";
import { Game, type Star } from "./sim.ts";
import { createSpace } from "./space.ts";
import { createSparks } from "./sparks.ts";
import { createTable, type ShopId, UPGRADE_OF } from "./table.ts";

const SAVE_VERSION = 3;
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
const AWAY_CAP_S = 8 * 3600;
const FPS = { mini: 12, still: 24, busy: 60 };
/** Mientras aprietas o se mueve el cajón, el polvo se calcula así de a menudo. */
const STIR_MS = 33;
const HITS_MS = 500;
/** Mientras se dibuja, el navegador casi no recoge memoria: abierta pasaba de 160 a 215 MB. Se le pide cada tanto. */
const TIDY_MS = 15_000;
/** Si el reloj salta más que esto, el equipo durmió: lo que tenías en la mano se suelta. */
const ASLEEP_MS = 1500;
/** Cuánto se nota en el polvo cada cambio de velocidad de la caja, y su tope en unidades por segundo. */
const SHAKE = { share: 0.22, most: 40 };
const UNITS: Record<Currency, string> = { mass: "masa", energy: "energía", elements: "elementos" };
const CURRENCIES = Object.keys(UNITS) as Currency[];

/** «7,2 K de masa», sin que la K salte de línea. */
const amount = (n: Decimal, c: Currency) => `${formatNumber(n).replace(" ", "\u00a0")} de ${UNITS[c]}`;

/** El papel sobre la caja: se queda hasta que lo quitas. */
function notice(text: string): void {
  setText($("notice"), text);
  $("notice").hidden = false;
}

async function start(): Promise<void> {
  const { game, save } = await openSave({
    version: SAVE_VERSION,
    migrations: { 1: fromPrototype, 2: fromPanel },
    create: (data) => new Game(seededRandom(Math.floor(Math.random() * 2 ** 32)), data),
    dump: (current) => current.toSave(),
    notice,
  });
  let absence: Record<Currency, Decimal> | null = null;
  let fit = 1;

  const space = createSpace($<HTMLCanvasElement>("space"), game);
  const table = createTable(game, (id) => buy(id));
  const sparks = createSparks($<HTMLCanvasElement>("over"), () => table.bump("elements"));
  const hands = createHands({ game, space, table, wake, buy, changed: () => draw(true) });

  function buy(id: ShopId, star?: Star): boolean {
    const done = game.buy(UPGRADE_OF[id], star);
    if (done) table.bought(id);
    else table.nudge(id);
    if (done) wake();
    draw(true);
    return done;
  }

  // ---------- El polvo, más fino mientras algo lo mueve ----------
  let stirring = 0;
  let stirred = 0;
  function wake(): void {
    if (stirring) return;
    stirred = performance.now() - STIR_MS;
    stir();
  }
  function stir(): void {
    const now = performance.now();
    const seconds = Math.min(0.05, Math.max(0.001, (now - stirred) / 1000));
    stirred = now;
    hands.stir(seconds);
    const on = !isHidden() && (hands.pressing() || game.lively);
    if (on && game.stir(seconds)) space.moved(now, seconds);
    stirring = on ? window.setTimeout(stir, STIR_MS) : 0;
  }

  // ---------- Agitar ----------
  let dragging = false;
  let last = { x: 0, y: 0, vx: 0, vy: 0, at: 0 };
  /** Mientras Windows mueve la ventana, la página no ve el ratón: se mira dónde está la ventana. */
  function feelMove(now: number): void {
    const seconds = Math.max(0.008, (now - last.at) / 1000);
    const { screenX: x, screenY: y } = window;
    const [vx, vy] = dragging ? [(x - last.x) / seconds / UNIT, (y - last.y) / seconds / UNIT] : [0, 0];
    const push = (to: number, from: number) => Math.min(SHAKE.most, Math.max(-SHAKE.most, (to - from) * SHAKE.share));
    const [px, py] = [push(vx, last.vx), push(vy, last.vy)];
    if (Math.abs(px) + Math.abs(py) > 0.5) game.shake(px, py);
    last = { x, y, vx, vy, at: now };
  }
  for (const id of ["close", "open"]) {
    let pressed: { x: number; y: number } | null = null;
    $(id).addEventListener("pointerdown", (e) => {
      dragging = false;
      pressed = e.button === 0 ? { x: e.screenX, y: e.screenY } : null;
    });
    window.addEventListener("pointermove", (e) => {
      if (!e.buttons) dragging = false;
      else if (pressed && Math.hypot(e.screenX - pressed.x, e.screenY - pressed.y) >= 4) {
        dragging = true;
        pressed = null;
      }
    }, true);
    window.addEventListener("pointerup", () => {
      pressed = null;
    }, true);
    // Mover la caja no la abre ni la guarda.
    $(id).addEventListener("click", (e) => {
      if (dragging && e.detail !== 0) e.stopImmediatePropagation();
      dragging = false;
    });
  }
  $("close").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    $("close").click();
  });

  // ---------- Ausencias ----------
  $("notice").addEventListener("click", (e) => {
    e.stopPropagation();
    absence = null;
    $("notice").hidden = true;
  });
  /** Paga una ausencia. El resumen se queda hasta que el jugador lo quita. */
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const gained = game.away(seconds);
    if (seconds < AWAY_NOTICE_S) return;
    const total = absence;
    absence = total ? (Object.fromEntries(CURRENCIES.map((c) => [c, gained[c].add(total[c])])) as Record<Currency, Decimal>) : gained;
  }
  function tellAbsence(mini: boolean): void {
    if (!absence) return;
    const gained = absence;
    if (mini) {
      const best: Currency = gained.energy.gte(1) ? "energy" : "mass";
      if (gained[best].gte(1)) notice(`+${amount(gained[best], best)}`);
      return;
    }
    const parts = CURRENCIES.filter((c) => gained[c].gte(1)).map((c) => amount(gained[c], c));
    if (parts.length) notice(`Mientras no estabas, la caja dio ${new Intl.ListFormat("es").format(parts)}.`);
  }

  // ---------- La ventana ----------
  let told = "";
  let measured = -Infinity;
  /** Avisa a la ventana de dónde hay objetos, solo si cambió algo. */
  function tellHits(now: boolean): void {
    if (!now && performance.now() - measured < HITS_MS) return;
    measured = performance.now();
    const rects = objectBoxes(frame.isMini());
    const key = rects.map((r) => r.map(Math.round).join()).join(";");
    if (key === told) return;
    told = key;
    shell.setHits({ skyline: [], step: 1, rects }).catch(console.error);
  }

  function draw(now = false): void {
    const mini = frame.isMini();
    tellAbsence(mini);
    table.update(hands.unlit());
    tellHits(now);
  }

  /** En pantallas muy bajas la mesa se encoge para caber. */
  function measure(): void {
    if (!frame.isMini()) fit = Math.min(1, innerWidth / WINDOW.open[0], innerHeight / WINDOW.open[1]);
    $("app").style.setProperty("--fit", String(fit));
  }

  // Puede dibujarse antes de que la ventana conteste.
  let frame: Awaited<ReturnType<typeof createFrame>> = { isMini: () => true, open: async () => {} };
  frame = await createFrame((view) => {
    if (view === "mini") {
      hands.letGo();
      sparks.clear();
      shell.setFocusable(false).catch(console.error);
    }
    measure();
    draw(true);
  });
  // Un clic en la caja no quita el cursor de tu documento. Desde la bandeja, sí recibe el teclado.
  shell.onAlbum(() => {
    void frame.open().then(() => shell.setFocusable(true)).catch(console.error);
  });
  window.addEventListener("blur", () => {
    hands.letGo();
    shell.setFocusable(false).catch(console.error);
  });
  window.addEventListener("resize", () => {
    measure();
    draw(true);
  });

  const lens = $<HTMLCanvasElement>("lens").getContext("2d", { willReadFrequently: true })!;
  let stepped = performance.now();
  catchUp(awaySeconds(game.savedAt, Date.now()));
  startLoop(() => {
    const now = performance.now();
    if (now - stepped > ASLEEP_MS) hands.letGo();
    stepped = now;
    const { burst, born, merged, prizes, moved } = game.step();
    if (moved) space.moved(now, moved);
    if (game.lively) wake();
    if (frame.isMini() || isHidden()) return;
    const at = (spot: { x: number; y: number }) => toStage(spot.x, spot.y, game.width);
    for (const star of [...born, ...merged]) sparks.flash(at(star), now);
    for (const star of burst) sparks.burst(at(star), star.mass, star.mass / 100, now);
    for (const { x, y, gained } of prizes) {
      const best = (["energy", "mass"] as const).find((c) => gained[c].gte(1));
      if (best) sparks.say(at({ x, y }), `+${amount(gained[best], best)}`, now);
    }
  }, () => draw(), (ms) => catchUp(Math.min(ms / 1000, AWAY_CAP_S)));

  startPainter((now) => {
    const mini = frame.isMini();
    const zoom = Math.max(1, devicePixelRatio) * (mini ? TUCKED.scale : fit);
    feelMove(now);
    space.draw(now, { mini, zoom, finger: mini ? null : hands.finger(), magnet: hands.magnet() });
    hands.draw(now);
    if (mini) return;
    sparks.draw(now, zoom);
    if (game.isOpen("nuclear")) space.glass(lens, game.lens);
  }, () => (frame.isMini() && !dragging ? FPS.mini : hands.busy() || dragging ? FPS.busy : FPS.still));
  // Tarda unos 4 ms. La función existe porque `main.rs` la pide al abrir; en un navegador normal no está.
  const { gc } = globalThis as { gc?: () => void };
  if (gc) window.setInterval(() => !isHidden() && !hands.busy() && gc(), TIDY_MS);
  autosave(save, notice);
  measure();
  draw(true);
}

start().catch((error) => {
  console.error(error);
  notice("No se pudo iniciar el juego.");
  shell.onQuitRequested(() => void shell.quit());
});
