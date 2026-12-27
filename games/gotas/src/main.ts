import { $, autosave, awaySeconds, createFrame, formatNumber, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import type Decimal from "break_infinity.js";
import { BIG_CHAIN, chainBonus, channelsAllowed, UPGRADES, type UpgradeId } from "./balance.ts";
import { createHands } from "./hands.ts";
import { objectBoxes } from "./hits.ts";
import type { PotKind } from "./pots.ts";
import { seededRandom } from "./random.ts";
import { calm, createPots, createThings } from "./shelf.ts";
import { bugAt, type Fall, fromPanel, fromPrototype, Game } from "./sim.ts";
import { createGlassView, type Words } from "./view.ts";

const SAVE_VERSION = 3;
const SIZE = { width: 790, height: 590 };
const RATE_WINDOW_S = 60;
const FPS = { still: 30, busy: 60 };
const HITS_MS = 500;
const TALK_MS = 4500;
/** Solo se anuncian las cadenas que se acercan al récord. */
const NEAR_RECORD = 0.8;
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
const AWAY_CAP_S = 8 * 3600;
/** Una cada vez, escrita en el vaho hasta que lo haces. */
const LESSONS = ["arrastra una gota gorda", "dibuja un camino", "da un golpe al marco"];
const LEARNED = { drag: 0, path: 1, knock: 2 };
const FULL: Record<PotKind, string> = {
  olla: "Olla llena", lata: "Lata llena", taza: "Taza llena", bota: "Bota llena. ¿De quién era?", maceta: "La planta revive", regadera: "Regadera llena",
};

const seed = () => Math.floor(Math.random() * 2 ** 32);
/** En el vaho, «1,2M» va junto: cabe mejor. */
const written = (amount: string) => amount.replace(" ", "");
const times = (chain: number) => `×${chainBonus(chain).toFixed(1).replace(".", ",")}`;

/** Una nota pegada al marco: se queda hasta que la quitas. */
function notice(text: string): void {
  setText($("notice"), text);
  $("notice").hidden = false;
}

async function start(): Promise<void> {
  const { game, save } = await openSave({
    version: SAVE_VERSION,
    migrations: { 1: fromPrototype, 2: fromPanel },
    create: (data) => (data === undefined ? Game.fresh(seed()) : new Game(seededRandom(seed()), data)),
    dump: (current) => current.toSave(),
    notice,
  });
  const view = createGlassView($<HTMLCanvasElement>("glass"), game);
  const words: Words = { amount: "0", lesson: "", since: performance.now(), away: "" };
  let clock = 0;
  let recent: { at: number; water: number }[] = [];
  let absence: Decimal | null = null;
  let hover: string | null = null;
  let quietAt = 0;

  function say(text: string): void {
    setText($("says"), text);
    quietAt = performance.now() + TALK_MS;
  }

  function learned(what: keyof typeof LEARNED): void {
    if (LEARNED[what] < game.lesson) return;
    game.lesson = LEARNED[what] + 1;
    words.since = performance.now();
  }

  const hands = createHands({
    game,
    view,
    asleep: () => frame.isMini(),
    onReleased: () => learned("drag"),
    onDrawn: () => learned("path"),
    onSlipped: () => say("¡Se te escapó! Pesaba demasiado"),
  });
  const pots = createPots(game);
  const updateThings = createThings((id) => {
    const price = game.nextCost(id);
    if (price === null) say("No da más de sí");
    else if (game.water.lt(price)) say(`Te faltan ${formatNumber(game.water.sub(price).neg().ceil())} litros`);
    else if (game.buy(id)) {
      say(UPGRADES[id].effect);
      draw();
      return true;
    }
    return false;
  }, (id) => (hover = id && describe(id)));

  function describe(id: UpgradeId): string {
    const { effect, max } = UPGRADES[id];
    const level = game.levels[id];
    return max ? `${effect} (${level} de ${max})` : level ? `${effect} (van ${level})` : effect;
  }

  function knock(): void {
    if (game.knockLeft > 0) return say(`El cristal aún tiembla. Espera ${Math.ceil(game.knockLeft)} s`);
    const loose = game.knock();
    learned("knock");
    $("pane").classList.remove("knock");
    void $("pane").offsetWidth;
    $("pane").classList.add("knock");
    say(loose ? `${loose} ${loose === 1 ? "gota abajo" : "gotas abajo de golpe"}` : "Un chaparrón");
  }
  $("frame").addEventListener("click", knock);

  $("bug").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("bug").addEventListener("click", (e) => {
    e.stopPropagation();
    const prize = game.catchBug();
    if (prize) say(`Mariquita: +${formatNumber(prize)} litros`);
    draw();
  });
  $("notice").addEventListener("click", forgetAbsence);

  function announce(falls: Fall[], record: number): void {
    const filled = falls.find((fall) => fall.filled)?.filled;
    if (filled) return say(`${FULL[filled.kind]}: +${formatNumber(filled.prize)} litros`);
    const worth = falls.filter((fall) => fall.golden || fall.hand || fall.chain >= Math.max(BIG_CHAIN, NEAR_RECORD * record));
    const best = worth.reduce<Fall | null>((a, fall) => (a && a.total >= fall.total ? a : fall), null);
    if (!best) return;
    if (best.hand && best.pot < 0) return say(`Cayó fuera y vale la mitad: +${formatNumber(best.total)} litros`);
    const kind = best.golden ? "Gota dorada, cadena" : "Cadena";
    say(`${kind} de ${formatNumber(best.chain)}, ${times(best.chain)}: +${formatNumber(best.total)} litros`);
  }

  function forgetAbsence(): void {
    absence = null;
    words.away = "";
    $("notice").hidden = true;
  }

  /** Paga una ausencia. El resumen se queda hasta que el jugador lo cierra. */
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    hands.reset();
    const water = game.away(seconds);
    pots.reset();
    if (seconds < AWAY_NOTICE_S) return;
    absence = water.add(absence ?? 0);
    words.away = written(`+${formatNumber(absence)}`);
    notice(`Mientras no estabas cayeron ${formatNumber(absence)} litros.`);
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

  function draw(): void {
    // Quien ya tenía caminos no necesita que se lo cuenten.
    if (game.lesson === LEARNED.path && game.channels.length) game.lesson++;
    words.amount = written(formatNumber(game.water));
    words.lesson = LESSONS[game.lesson] ?? "";
    setText($("amount"), formatNumber(game.water));
    // La ausencia ya se lee en el vaho; lo demás, en la nota.
    const alert = !$("notice").hidden && !absence;
    if ($("app").classList.contains("alert") !== alert) $("app").classList.toggle("alert", alert);
    if (!frame.isMini()) {
      const perMinute = (recent.reduce((sum, r) => sum + r.water, 0) * 60) / Math.max(10, Math.min(clock, RATE_WINDOW_S));
      setText($("rate"), `${formatNumber(perMinute)} litros por minuto`);
      updateThings((id) => {
        const price = game.nextCost(id);
        return price === null ? { text: "al tope", enough: false } : { text: formatNumber(price), enough: game.water.gte(price) };
      });
      if (performance.now() > quietAt) setText($("says"), hover ?? "");
    }
    tellHits();
  }

  /** La mariquita y las piedras de granizo, por encima del cristal. */
  let stones = 0;
  function drawVisitors(): void {
    const { bug, scale } = game;
    if ($("bug").classList.contains("on") !== (bug !== null)) $("bug").classList.toggle("on", bug !== null);
    if (bug) {
      const { x, y } = bugAt(bug);
      // En la recogida se ve al triple: si no, no habría quien la atrapara.
      const size = frame.isMini() ? 3 : 1;
      $("bug").setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size * bug.way} ${size})`);
    }
    if (!stones && !game.stones.length) return;
    stones = game.stones.length;
    $("stones").innerHTML = game.stones
      .map(({ x, y, left, life }) => `<circle class="stone" cx="${(x / scale).toFixed(1)}" cy="${(y / scale).toFixed(1)}" r="${(4 + (7 * left) / life).toFixed(1)}"/>`)
      .join("");
  }

  /** En pantallas muy bajas la ventana abierta se encoge para caber. */
  function measure(): void {
    const fit = frame.isMini() ? 1 : Math.min(1, innerWidth / SIZE.width, innerHeight / SIZE.height);
    $("app").style.setProperty("--fit", String(fit));
    measured = -Infinity;
  }

  const frame = await createFrame((next) => {
    hands.reset();
    if (next === "mini") shell.setFocusable(false).catch(console.error);
    else pots.reset();
    // Ya lo vio en la abierta.
    if (next === "mini" && absence) forgetAbsence();
    measure();
    draw();
  });
  // Un clic en la ventana no quita el cursor de tu documento. Desde la bandeja, sí recibe el teclado.
  shell.onAlbum(() => {
    void frame.open().then(() => shell.setFocusable(true)).catch(console.error);
  });
  window.addEventListener("blur", () => void shell.setFocusable(false).catch(console.error));
  window.addEventListener("resize", () => {
    measure();
    draw();
  });

  catchUp(awaySeconds(game.savedAt, Date.now()));
  startLoop((dt) => {
    clock += dt;
    const record = game.bestChain;
    const falls = game.step();
    view.stepped(performance.now());
    if (game.slipped) {
      hands.slipped();
      say("¡Se te escapó! Pesaba demasiado");
    }
    for (const fall of falls) {
      recent.push({ at: clock, water: fall.water });
      if (!frame.isMini() && !document.hidden) pots.drop(fall);
    }
    if (recent.length && recent[0]!.at < clock - RATE_WINDOW_S) recent = recent.filter((r) => r.at >= clock - RATE_WINDOW_S);
    if (falls.length) announce(falls, record);
  }, draw, (ms) => catchUp(Math.min(ms / 1000, AWAY_CAP_S)));
  startPainter((now) => {
    const mini = frame.isMini();
    if (!mini) hands.draw(now);
    view.draw(now, { pen: hands.pen(), words, mini, full: game.channels.length >= channelsAllowed(game.levels.canal), calm: calm.matches });
    drawVisitors();
  }, () => (hands.busy() ? FPS.busy : FPS.still));
  autosave(save, notice);
  draw();
}

start().catch((error) => {
  console.error(error);
  notice("No se pudo iniciar el juego.");
  shell.onQuitRequested(() => void shell.quit());
});
