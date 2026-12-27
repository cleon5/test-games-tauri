import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import Decimal from "break_infinity.js";
import { createActions } from "./actions.ts";
import { createAlbum } from "./album.ts";
import templates from "../frases/plantillas.txt?raw";
import { GOLDEN_LENGTH, PUBLISH, UPGRADE_IDS } from "./balance.ts";
import { CATEGORIES } from "./categories.gen.ts";
import { Dictionary } from "./dictionary.ts";
import { parseFrames } from "./frames.ts";
import { busyBoxes, outline, targetAt, type Action, type Stage } from "./hits.ts";
import { H, PLACES, SHELF_X, TOP, UNIT, View } from "./layout.ts";
import { Lesson } from "./lesson.ts";
import { say } from "./orders.ts";
import { Play } from "./play.ts";
import { createPointer } from "./pointer.ts";
import { createPublish } from "./publish.ts";
import { RATES } from "./rates.gen.ts";
import { createScene, type Show } from "./scene.ts";
import { Sheet } from "./sheet.ts";
import { spines, type Spine } from "./shelf.ts";
import { offer } from "./shop.ts";
import { Game, migrateFromPrototype, migrateToBooks, type Assets } from "./sim.ts";
import { thingsOf } from "./things.ts";
import { Ticker } from "./ticker.ts";
import { World } from "./world.ts";
import { ReadingModel } from "./writer.ts";

const SAVE_VERSION = 3;
const MIGRATIONS = { 1: migrateFromPrototype, 2: migrateToBooks };
const RATE_WINDOW_S = 60;
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
/** Letras por segundo en la cinta: despacio, que está en el borde de la pantalla. */
const TAPE_SPEED = 8;
/** Letras de la frase que caben en la tira de papel. */
const PHRASE_LETTERS = 34;
const FPS = { rest: 12, awake: 30, lively: 60 };
const HITS_EVERY_MS = 100;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Un papel sobre la franja. El resumen de la ausencia y los avisos de guardado no comparten sitio. */
function paper(id: "away" | "alert") {
  $(`${id}-close`).addEventListener("click", () => ($(id).hidden = true));
  return {
    show(text: string): void {
      setText($(`${id}-text`), text);
      $(id).hidden = false;
    },
    hide: () => ($(id).hidden = true),
  };
}
const away = paper("away");
const alerts = paper("alert");

async function loadAssets(): Promise<Assets> {
  const read = async (name: string) => {
    const response = await fetch(`/${name}`);
    if (!response.ok) throw new Error(`Falta ${name}`);
    return new Uint8Array(await response.arrayBuffer());
  };
  const [words, two, three] = await Promise.all([
    read("diccionario.bin"), read("lectura2.bin"), read("lectura3.bin"),
    ...['700 20px "Courier Prime"', "700 20px Grandstander"].map((font) => document.fonts.load(font)),
  ]) as [Uint8Array, Uint8Array, Uint8Array];
  return {
    dictionary: new Dictionary(words),
    models: { two: new ReadingModel(2, two), three: new ReadingModel(3, three) },
    categories: CATEGORIES,
    rates: RATES,
  };
}

async function start(): Promise<void> {
  const assets = await loadAssets();
  const opened = await openSave({
    version: SAVE_VERSION,
    migrations: MIGRATIONS,
    create: (data) => new Game(assets, data),
    dump: (current) => current.toSave(Date.now()),
    notice: alerts.show,
  });
  const { game, exportText, prepareImport } = opened;
  const save = async () => {
    await opened.save();
    // Lo que falló ya está guardado: el aviso sobra.
    if (saveFailed) alerts.hide();
    saveFailed = false;
  };
  let saveFailed = false;
  const saveAlert = (text: string) => {
    saveFailed = true;
    alerts.show(text);
  };

  const view = new View();
  const world = new World(game.monkeys, Math.random);
  const play = new Play(game, CATEGORIES, parseFrames(templates), Math.random);
  const lesson = new Lesson(world, play.line, !game.found.size && !game.books.length);
  const sheet = new Sheet();
  const ticker = new Ticker(TAPE_SPEED);
  const scene = createScene($<HTMLCanvasElement>("strip"), () => calm.matches);
  const dialogOpen = () => document.querySelector<HTMLDialogElement>("dialog[open]");

  let clock = 0;
  let recent: { at: number; ink: number }[] = [];
  let absence: { ink: Decimal; words: number } | null = null;
  let shelved: { count: number; spines: Spine[] } = { count: -1, spines: [] };

  const rateText = (): string => {
    const rate = recent.reduce((sum, r) => sum + r.ink, 0) / Math.max(1, Math.min(clock, RATE_WINDOW_S));
    return `+${rate < 1000 ? rate.toFixed(1).replace(".", ",") : formatNumber(rate)} por segundo`;
  };
  const cut = (text: string) => (text.length > PHRASE_LETTERS ? `${text.slice(0, PHRASE_LETTERS).trimEnd()}…` : text);

  function stage(): Stage {
    const fame = game.fameOnPublish;
    return {
      view, world,
      measure: scene.measure,
      ink: formatNumber(game.ink),
      rate: rateText(),
      bananas: play.bananas,
      offers: UPGRADE_IDS.map((id) => {
        const { name, effect, level, price } = offer(game, id);
        return { id, name, effect, level, price: price === null ? null : formatNumber(price), ready: game.canBuy(id) };
      }),
      press: fame
        ? { text: `Publicar +${fame}`, ready: true }
        : { text: `${formatNumber(game.bookWords.size)} de ${formatNumber(PUBLISH.minWords)}`, ready: false },
      phrase: game.phrase ? { text: `«${cut(game.phrase.text)}»`, pays: `+${formatNumber(game.phraseInk)}` } : null,
      line: play.line,
      hand: pointer.hand(),
      order: play.order && { say: say(play.order.order), got: play.order.got, left: play.order.left },
      cashed: pointer.cashed(),
    };
  }

  /** La ficha de lo que hay bajo el ratón. */
  function cardFor(action: Action, current: Stage): Show["card"] {
    const { offers, ink, rate, bananas, line, hand } = current;
    if (hand) return null;
    const { tip, bell } = thingsOf(current);
    const branch = { x: tip + 6, side: "left" as const };
    if (action === "ink") return { title: `${ink} de tinta`, text: rate, x: PLACES.tinta.x + 18 - view.cam };
    if (action === "album") return { title: "Álbum", text: "Compras, frases y colección", ...branch };
    if (action === "duck") return { title: "Tira", text: "La franja se esconde", ...branch };
    if (action === "bananas") return bananas ? { title: "Plátanos", text: "Arrastra uno y lánzalo", ...branch } : { title: "Sin plátanos", text: "Crece uno cada poco", ...branch };
    if (action === "pull" && line.phase === "open") return { title: "Campanilla", text: line.ready ? "Toca y un mono la lee" : "Cuando la frase esté completa", x: bell.x - 15, side: "right" };
    const ware = offers.find((o) => o.id === action);
    if (ware) {
      const place = PLACES[ware.id];
      const onDesk = view.mouse.x + view.cam > SHELF_X;
      return { title: `${ware.name} ${ware.level}`, text: ware.effect, x: onDesk ? view.mouse.x : place.x + place.w / 2 - view.cam };
    }
    if (action === "press") {
      const words = `${formatNumber(game.bookWords.size)} de ${formatNumber(PUBLISH.minWords)} palabras distintas`;
      return { title: `Imprenta: libro ${game.books.length + 1}`, text: words, x: PLACES.press.x + 28 - view.cam };
    }
    if (action === "books") {
      const count = game.books.length;
      const text = count ? `${count === 1 ? "1 publicado" : `${count} publicados`}, ${game.fame} de fama` : "Aquí irán los que publiques";
      return { title: "Tus libros", text, x: SHELF_X + 56 - view.cam };
    }
    return null;
  }

  // --- Cuadernos: álbum e imprenta ---
  const album = createAlbum(game, assets, {
    exportText, prepareImport,
    market: {
      buy: (id) => void actions.buy(id),
      clip: () => actions.clip(),
      press: () => {
        album.close();
        press.open();
      },
    },
  });
  const press = createPublish(game, () => {
    // El ritmo de la vuelta anterior no vale para esta.
    recent = [];
    clock = 0;
    absence = null;
    away.hide();
    play.reset();
    ticker.clear();
    album.close();
    album.fillGap();
    // Primero se guarda: la despedida es solo eso.
    save().catch((error) => {
      console.error(error);
      saveAlert("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
    });
    pointer.drop();
    view.goal = 0;
    if (calm.matches) world.reset();
    else world.farewell();
  });
  const actions = createActions({ game, play, world, view, heard: () => lesson.heard(), changed: () => album.draw(), noRoom: album.waitForRoom });
  const use = (action: Action): void => {
    const page = view.width / 2;
    if (action === "album") album.open();
    else if (action === "books") album.open("libros");
    else if (action === "press" || action === "toPress") press.open();
    else if (action === "clip") actions.clip();
    else if (action === "pull") actions.pull();
    else if (action === "keep") actions.keep();
    else if (action === "ink") actions.buy("tinta");
    else if (action === "home") view.scroll(-1e9, world.monkeys.length);
    else if (action === "left") view.scroll(-page, world.monkeys.length);
    else if (action === "right") view.scroll(page, world.monkeys.length);
    else if (action === "duck") {
      view.duck(true);
      world.sendAway();
    } else if (action !== "bananas") actions.buy(action);
  };
  const pointer = createPointer({ stage, world, view, actions, use });

  // Con un cuaderno abierto la franja acepta el teclado; al cerrarlo, vuelve a quien lo tenía.
  let focusable = false;
  // Tras importar, la página empieza de cero, pero la ventana seguía aceptando el teclado.
  shell.setFocusable(false).catch(console.error);
  const watchDialogs = () => {
    const open = dialogOpen() !== null;
    view.covered = open;
    if (open) pointer.drop();
    if (open === focusable) return;
    focusable = open;
    shell.setFocusable(open).catch(console.error);
  };
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.addEventListener("close", watchDialogs);
    new MutationObserver(watchDialogs).observe(dialog, { attributeFilter: ["open"] });
  }
  shell.onAlbum(() => {
    view.duck(false);
    album.open("compras");
  });
  shell.onCursor((x, y) => {
    const at = pointer.place(x, y);
    view.point(at.x, at.y);
  });

  // --- Ausencias ---
  /** Paga una ausencia. El resumen se queda hasta que el jugador lo cierra. */
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const { ink, words } = game.away(seconds, Math.random);
    if (seconds < AWAY_NOTICE_S) return;
    if ($("away").hidden) absence = null;
    absence = { ink: ink.add(absence?.ink ?? 0), words: words + (absence?.words ?? 0) };
    const found = absence.words === 1 ? "1 palabra nueva" : `${formatNumber(absence.words)} palabras nuevas`;
    away.show(`Mientras no estabas: +${formatNumber(absence.ink)} de tinta y ${found}.`);
  }
  catchUp(awaySeconds(game.savedAt, Date.now()));

  // --- Dónde se puede hacer clic ---
  let sent = "";
  let sentAt = 0;
  function sendHits(now: number, current: Stage): void {
    if (now - sentAt < HITS_EVERY_MS) return;
    const hits = outline(current, innerHeight - H * UNIT);
    for (const element of document.querySelectorAll<HTMLElement>("dialog[open], .paper:not([hidden])")) {
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width) hits.rects.push([Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]);
    }
    const text = JSON.stringify(hits);
    if (text === sent) return;
    sent = text;
    sentAt = now;
    shell.setHits(hits).catch(console.error);
  }

  // --- El juego ---
  startLoop((dt) => {
    const result = game.step(dt, Math.random);
    const now = performance.now();
    clock += dt;
    ticker.write(result.start, result.codes, result.matches);
    const shown = ticker.advance(dt);
    sheet.write(shown.codes, shown.matches, now);
    if (result.matches.length) recent.push({ at: clock, ink: result.earned.toNumber() });
    if (recent.length && recent[0]!.at < clock - RATE_WINDOW_S) recent = recent.filter((r) => r.at >= clock - RATE_WINDOW_S);
    if (isHidden()) {
      play.calm();
      world.calm();
      return;
    }
    if (world.closing > 0) return;
    for (const m of shown.matches) world.type(m.length >= GOLDEN_LENGTH, view);
    for (const event of play.step(dt, result.matches.map((m) => m.display), view.awake)) {
      if (event.type === "gaveUp") world.dismissParrot("Otra vez será.");
      else if (event.type === "read") actions.applaud(event.ink, event.letters);
      else if (view.ducked) continue;
      else if (event.type === "bubble") world.spawnBubble(event.text, event.copied, view, busyBoxes(stage()));
      else if (event.type === "thief") world.spawnThief(view);
      else if (event.type === "nap") world.nap(view);
    }
    lesson.step(dt, view, play.order !== null);
    // Si se fue al agacharse la franja, vuelve al levantarla.
    if (play.order && !world.parrot && !view.ducked) world.callParrot(view);
  }, () => {
    album.draw();
    press.draw();
  }, (ms) => {
    // Con el equipo suspendido nadie miraba: el reloj del encargo no corre.
    view.awake = false;
    catchUp(Math.min(ms / 1000, 8 * 3600));
  });

  // --- El dibujo ---
  const resize = () => (view.width = scene.resize());
  addEventListener("resize", resize);
  resize();
  let last = performance.now();
  function paint(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    world.still = calm.matches;
    world.setCrew(game.monkeys, view);
    view.reading = play.line.phase === "read";
    view.step(dt, world.monkeys.length);
    if (!view.awake) world.bubbles = [];
    pointer.step();
    for (const event of world.step(dt, view)) {
      if (event.type === "hit") actions.catchBubble(event.bubble, true);
      else if (event.type === "hitThief") actions.catchThief(true);
      else if (event.type === "ate") {
        play.eat();
        lesson.ate();
        world.note("¡A teclear!", world.monkeys[event.index]!.x, TOP - 8);
      } else {
        const book = game.books.at(-1);
        if (book) world.note(`Libro ${game.books.length}: +${book.fame} de fama`, SHELF_X + 56, TOP - 14, "#ffd166", true);
      }
    }
    if (shelved.count !== game.books.length) shelved = { count: game.books.length, spines: spines(game.books) };
    const current = stage();
    const { x, y } = view.mouse;
    const hover = view.covered ? null : targetAt(current, x, y);
    const card = hover?.type === "action" ? cardFor(hover.action, current) : null;
    document.documentElement.style.cursor = pointer.cursor(hover);
    document.documentElement.classList.toggle("awake", view.awake);
    document.documentElement.classList.toggle("ducked", view.ducked);
    const full = game.bookWords.size / PUBLISH.minWords;
    scene.draw(now, { ...current, hover, card, full, sheet, rung: game.levels.escritura, books: shelved.spines, streak: play.streak });
    sendHits(now, current);
  }
  startPainter(paint, () => (world.lively ? FPS.lively : view.awake || world.busy || view.sliding ? FPS.awake : FPS.rest));
  autosave(save, saveAlert);
}

start().catch((error) => {
  console.error(error);
  alerts.show("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
