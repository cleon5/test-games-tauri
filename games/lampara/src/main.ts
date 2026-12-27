import { $, autosave, awaySeconds, createFrame, formatNumber, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import type Decimal from "break_infinity.js";
import { BOOK, NEXT_ORDER_SECONDS, PIGMENT_NAMES, pourSpeed, UPGRADES, type UpgradeId } from "./balance.ts";
import { createHands } from "./hands.ts";
import { objectBoxes } from "./hits.ts";
import { REFUSALS, REPLIES } from "./orders.ts";
import { seededRandom } from "./random.ts";
import { createFan, createHooks, createJars, createKnob, createOrderSheet } from "./shelf.ts";
import { fromPanel, fromPrototype, Game } from "./sim.ts";
import { createLavaView } from "./view.ts";

const SAVE_VERSION = 3;
const SIZE = { width: 790, height: 600 };
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
const AWAY_CAP_S = 8 * 3600;
const FPS = { still: 30, busy: 60 };
const HITS_MS = 500;
const TALK_MS = 3600;
const NEWS_MS = 5000;
/** Una cada vez, y solo hasta que lo haces. */
const LESSONS = [
  { until: "unir", text: "Agarra una bola de cera y suéltala encima de otra" },
  { until: "teñir", text: "Lleva el gotero de un frasco hasta una bola. Suelta a tiempo" },
  { until: "partir", text: "Doble clic parte una bola en dos" },
  { until: "entregar", text: "Saca una bola y llévala al encargo" },
] as const;
const LESSON_KEY = "leccion";

const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** La nota pegada a la lámpara: se queda hasta que la quitas. */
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
  let absence: Decimal | null = null;
  let hover: string | null = null;
  let news: { text: string; until: number } | null = null;
  let quiet = 0;
  let lesson = Number(localStorage.getItem(LESSON_KEY)) || 0;

  const goal = () => BOOK.find((r) => r.name === game.order)?.color ?? null;
  const lava = createLavaView($<HTMLCanvasElement>("lava"), () => game.bubbles, () => ({
    warmth: game.temperature,
    glitter: game.levels.purpurina,
    zoom: frame.isMini() ? 0.5 : fit,
    ...(frame.isMini() ? { held: null, marked: null } : hands.scene()),
  }));

  function say(text: string): void {
    setText($("say"), text);
    $("say").classList.add("on");
    clearTimeout(quiet);
    quiet = window.setTimeout(() => $("say").classList.remove("on"), TALK_MS);
  }

  function learned(what: (typeof LESSONS)[number]["until"]): void {
    const next = LESSONS.findIndex(({ until }) => until === what) + 1;
    if (next <= lesson) return;
    lesson = next;
    localStorage.setItem(LESSON_KEY, String(lesson));
  }

  function celebrate(names: string[]): void {
    for (const name of names) fan.reveal(name);
    if (!names.length) return;
    news = { text: `¡${names.join(" y ")}! ${names.length > 1 ? "Ya están" : "Ya está"} en el abanico: 2 % más de calor para siempre`, until: performance.now() + NEWS_MS };
    draw();
  }

  const sheet = createOrderSheet();
  const hands = createHands({
    game,
    goal,
    lava: () => lava,
    onFound: celebrate,
    onDelivered(bubble, { tier, pay }) {
      sheet.paint(bubble.color.css);
      say(`${any(REPLIES[tier]!)} +${formatNumber(pay)}`);
      learned("entregar");
      sheet.show(null);
      sheet.leaveIn(NEXT_ORDER_SECONDS * 1000);
      draw();
    },
    onRefused: () => say(any(REFUSALS)),
    onDone: learned,
  });

  const price = (id: UpgradeId) => {
    const cost = game.nextCost(id);
    return cost === null ? null : { text: formatNumber(cost), enough: game.heat.gte(cost) };
  };
  const buy = (id: UpgradeId): boolean => {
    const done = game.buy(id);
    if (done) draw();
    return done;
  };

  const fan = createFan((name) => {
    const missing = game.missing(name).map((id) => PIGMENT_NAMES[id].toLowerCase());
    if (game.found.has(name)) return;
    if (missing.length) say(`Para ${name} hace falta ${missing.join(" y ")}.`);
    else if (game.ask(name)) draw();
  }, (name) => (hover = name && !game.found.has(name) && !game.missing(name).length && name !== game.order ? `${name}: clic para buscarlo` : null));

  const { jars, update: updateJars } = createJars();
  for (const { id, lock, el } of jars) {
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !game.hasPigment(id)) return;
      $("app").setPointerCapture(e.pointerId);
      hands.takeDropper(id, el, false);
    });
    el.addEventListener("click", (e) => {
      if (lock && !game.hasPigment(id)) buy(lock);
      else if (e.detail === 0) hands.takeDropper(id, el, true); // Con el teclado, el gotero se queda en la mano.
    });
    for (const type of ["pointerenter", "focus"]) {
      el.addEventListener(type, () => {
        const speed = pourSpeed(game.levels.fino > 0);
        hover = lock && !game.hasPigment(id) ? `${PIGMENT_NAMES[id]}: ${UPGRADES[lock].effect.toLowerCase()}`
          : `${PIGMENT_NAMES[id]}: gasta ${formatNumber(game.dosePrice(speed))} de calor por segundo`;
      });
    }
    for (const type of ["pointerleave", "blur"]) el.addEventListener(type, () => (hover = null));
  }

  const updateHooks = createHooks(buy, (id) => {
    if (!id) hover = null;
    else hover = `${UPGRADES[id].effect}${UPGRADES[id].max > 1 && game.levels[id] ? `. Ya van ${game.levels[id]}` : ""}`;
  });
  const updateKnob = createKnob((stop) => {
    game.setStop(stop);
    draw();
  });
  $("skip").addEventListener("click", () => {
    game.skipOrder();
    draw();
  });
  $("order").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target !== e.currentTarget) return;
    game.skipOrder();
    draw();
  });
  $("notice").addEventListener("click", forgetAbsence);

  function forgetAbsence(): void {
    absence = null;
    $("notice").hidden = true;
  }

  /** Paga una ausencia. El resumen se queda hasta que el jugador lo cierra. */
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const gained = game.away(seconds);
    if (seconds < AWAY_NOTICE_S) return;
    absence = gained.add(absence ?? 0);
  }

  /** Avisa a la ventana de dónde hay objetos, solo si cambió algo. */
  let told = "";
  let measured = -Infinity;
  function tellHits(): void {
    if (performance.now() - measured < HITS_MS) return;
    measured = performance.now();
    const rects = objectBoxes(frame.isMini());
    const key = rects.map((r) => r.map(Math.round).join()).join(";");
    if (key === told) return;
    told = key;
    shell.setHits({ skyline: [], step: 1, rects }).catch(console.error);
  }

  function drawTip(now: number): void {
    if (news && now > news.until) news = null;
    setText($("tip"), news?.text ?? hover ?? LESSONS[lesson]?.text ?? "");
  }

  function draw(): void {
    const mini = frame.isMini();
    if (absence) notice(mini ? `+${formatNumber(absence)}` : `Mientras no estabas, la lámpara dio ${formatNumber(absence)} de calor.`);
    sheet.show(game.order);
    if (mini) {
      setText($("mini-amount"), formatNumber(game.heat));
    } else {
      setText($("amount"), formatNumber(game.heat));
      setText($("rate"), `${formatNumber(game.rate * 60)} por minuto`);
      fan.update({ found: game.found, order: game.order, missing: (name) => game.missing(name) });
      updateJars((id) => game.hasPigment(id), (id) => price(id)!, game.levels.fino > 0);
      updateHooks((id) => game.levels[id], price);
      updateKnob(game.stop, game.stops.length, game.levels.termostato > 0);
      drawTip(performance.now());
    }
    tellHits();
  }

  /** En pantallas muy bajas la repisa abierta se encoge para caber. */
  let fit = 1;
  function measure(): void {
    if (!frame.isMini()) fit = Math.min(1, innerWidth / SIZE.width, innerHeight / SIZE.height);
    $("app").style.setProperty("--fit", String(fit));
    measured = -Infinity;
  }

  const frame = await createFrame((view) => {
    if (view === "mini") {
      hands.reset();
      shell.setFocusable(false).catch(console.error);
    }
    measure();
    draw();
  });
  // Un clic en la repisa no quita el cursor de tu documento. Desde la bandeja, sí recibe el teclado.
  shell.onAlbum(() => {
    void frame.open().then(() => shell.setFocusable(true)).catch(console.error);
  });
  window.addEventListener("blur", () => void shell.setFocusable(false).catch(console.error));
  window.addEventListener("resize", () => {
    measure();
    draw();
  });

  catchUp(awaySeconds(game.savedAt, Date.now()));
  startLoop(() => {
    hands.step();
    celebrate(game.step());
  }, draw, (ms) => catchUp(Math.min(ms / 1000, AWAY_CAP_S)));
  startPainter((now) => {
    lava.draw(now);
    if (!frame.isMini()) hands.draw(now);
  }, () => (hands.busy() ? FPS.busy : FPS.still));
  autosave(save, notice);
  draw();
}

start().catch((error) => {
  console.error(error);
  notice("No se pudo iniciar el juego.");
  shell.onQuitRequested(() => void shell.quit());
});
