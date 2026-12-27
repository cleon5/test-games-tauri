import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter, type Hits } from "@testgames/core";
import { AMULET_IDS, AMULETS, AWAY_CAP_S, MOONS, REST, UPGRADES, type UpgradeId } from "./balance.ts";
import { INKS } from "./brew.ts";
import { BROTHS } from "./broths.ts";
import { createChoice, NAMES } from "./choice.ts";
import { createHands, type Zone } from "./hands.ts";
import { inApp, setFocusable, setHits, storage } from "./host.ts";
import { clamp, place, SCENE, SPOTS, type Point, type Pose } from "./layout.ts";
import { nextLesson } from "./lesson.ts";
import { MIGRATIONS } from "./migrations.ts";
import { createPainter, createShop } from "./paint.ts";
import { actor } from "./people.ts";
import { createPliego, potionName } from "./pliego.ts";
import { seededRandom } from "./random.ts";
import { sayRecipe, WITCH_IDS, type Recipe } from "./recipes.ts";
import { Game } from "./sim.ts";
import { createSound } from "./sound.ts";
import { loadSprites } from "./sprites.ts";
import { createVoice, type Line } from "./voice.ts";
import { createWorld } from "./world.ts";

const SAVE_VERSION = 3;
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
const WAKE_MS = 140;
const SLEEP_MS = 1500;
/** La primera vez se abre despierta, pero no se queda así si nadie la toca. */
const WELCOME_MS = 120_000;
const HITS_EVERY_MS = 100;
const CURSOR_LAG_MS = 300;
const GROW_MS = 170;
/** Lo que se puede alejar el ratón de las cosas sin que la mesa se vuelva a encoger. */
const NEAR_PX = 40;
/** Lo que asoma por los lados: quien vuela. */
const BLEED = 90;
const FPS = { rest: 5, awake: 20, lively: 50 };
const PLACE_KEY = "sitio-caldero";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (!inApp) document.body.classList.add("web");

/** Una placa sobre el caldero que se queda hasta que la quitas. */
function note(id: "away" | "alert") {
  $(id).addEventListener("click", () => ($(id).hidden = true));
  return (text: string): void => {
    setText($(id), text);
    $(id).hidden = false;
  };
}
const alertNote = note("alert");
const awayNote = note("away");

async function start(): Promise<void> {
  const [{ game, save, exportText, prepareImport }] = await Promise.all([
    openSave({
      version: SAVE_VERSION,
      migrations: MIGRATIONS,
      create: (data) => new Game(seededRandom(Math.floor(Math.random() * 2 ** 32)), data),
      dump: (current) => current.toSave(Date.now()),
      notice: alertNote,
      storage,
    }),
    loadSprites(),
    document.fonts.load("800 20px Rotulo"),
  ]);
  const saveNow = () => void save().catch((error) => {
    console.error(error);
    alertNote("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  const app = $("app");
  const stage = $<HTMLCanvasElement>("stage");
  const canvas = stage.getContext("2d")!;
  const still = () => calm.matches;
  const witches = {
    retama: actor("retama", 406, 438),
    centella: actor("centella", 800, 216),
    bruma: actor("bruma", 1048, 430),
  };
  const sound = createSound();
  const voice = createVoice((id) => witches[id]);
  const world = createWorld(game, voice, witches, { calm: still, noise: sound.play, changed: saveNow });
  const shop = createShop(game);

  // --- La mesa: despierta, en reposo o agachada ---
  let ducked = false;
  let welcomed = false;
  let at = Number(localStorage.getItem(PLACE_KEY) ?? 0.5);
  if (!(at >= 0 && at <= 1)) at = 0.5;
  let mouse: Point = { x: -999, y: -999 };
  /** De dónde viene el tamaño, mientras cambia. */
  let grown = { from: place("rest", at, innerWidth), since: -Infinity };
  let shown = grown.from;
  const pose = (): Pose => (ducked ? "ducked" : world.awake ? "awake" : "rest");
  const spot = () => place(pose(), at, innerWidth);
  /** Del ratón a la mesa, tal como queda al acabar de moverse. */
  function local({ x, y }: Point): Point {
    const { k, x: left, y: top } = spot();
    return { x: (x - left) / k, y: (y - innerHeight - top) / k };
  }
  function settle(): void {
    const { k, x } = spot();
    app.style.setProperty("--hut", `${x + SPOTS.hut.x * k}px`);
    app.style.setProperty("--fit", String(k));
    app.classList.toggle("awake", world.awake);
    sentAt = -Infinity;
  }
  /** Cambia de postura creciendo o encogiendo, no de golpe. */
  function strike(change: () => void): void {
    change();
    grown = { from: shown, since: still() ? -Infinity : performance.now() };
    settle();
  }
  function wake(on: boolean): void {
    if (on === world.awake) return;
    if (!on) hover = null;
    // Una vez por ausencia: tu primera botella vale más.
    if (game.treat < REST.pays) welcomed = false;
    else if (on && !welcomed) {
      welcomed = true;
      voice.say(game.boss ?? "retama", "¡Ya era hora! Tu próxima botella paga el triple.", 5);
    }
    strike(() => (world.awake = on));
  }

  // --- Comprar y elegir ---
  function buy(id: UpgradeId): void {
    if (!game.buy(id)) return void voice.say(id === "lena" ? "centella" : "retama", costs(game.price(id)), 2.5);
    sound.play("ding");
    const [who, spotAt] = [id === "lena" ? witches.centella : witches.retama, SPOTS[id]];
    world.poke(who, 9);
    world.look(who, "laugh", 1.2);
    for (let i = 0; i < 6; i++) world.smoke("puff", spotAt.x, spotAt.y - 10);
    world.label(id === "lena" ? "¡Más leña!" : "¡Más despensa!", spotAt.x, spotAt.y - 30);
    saveNow();
  }
  function hang(): void {
    const id = game.hang();
    if (!id) return void (game.offer && voice.say("bruma", costs(game.offer.price), 2.5));
    sound.play("ding");
    world.charms.v += 9;
    voice.say("bruma", `${AMULETS[id].name}: ${AMULETS[id].says}.`, 5);
    saveNow();
  }
  /** Que la pidan todos. La que ya pedían todos se suelta. */
  function pick(recipe: Recipe): void {
    if (!game.choose(recipe.id)) return;
    voice.say("bruma", game.pinned ? "Vale: a partir de ahora todos piden esa." : "Vale: que pida cada uno lo suyo.", 4);
  }

  // --- La luna y el aquelarre ---
  const choice = createChoice({
    game,
    boss: (id) => {
      if (!game.advance(id)) return;
      for (const who of WITCH_IDS) world.poke(witches[who], 9);
      voice.say(id, `Mando yo. ${MOONS[game.moon - 1]!.how}`, 9);
      saveNow();
    },
    broth: (id) => {
      if (!game.goal.ready) return;
      hands.up(true);
      if (!game.coven(id)) return;
      saveNow();
      shop.forget();
      world.fiesta();
      voice.say("bruma", `Una estrella más. Y esta noche, ${BROTHS[id].name.toLowerCase()}.`, 12);
    },
  });
  function moon(): void {
    if (!game.goal.ready && !game.leaderless) return voice.say("bruma", moonText(), 6);
    hands.up(true);
    hover = null;
    choice.open();
    setFocusable(true);
  }

  // --- El libro ---
  const pliego = createPliego({ game, exportText, prepareImport, pick, sound });
  for (const { dialog } of [pliego, choice]) {
    dialog.addEventListener("close", () => {
      setFocusable(false);
      sentAt = -Infinity;
    });
  }
  const reading = () => pliego.dialog.open || choice.dialog.open;
  function openPliego(): void {
    if (reading()) return;
    hands.up(true);
    strike(() => ([ducked, world.awake] = [false, true]));
    pliego.open();
    // Con el libro abierto la franja acepta el teclado; al cerrarlo, vuelve a quien lo tenía.
    setFocusable(true);
  }
  shell.onAlbum(openPliego);

  const hands = createHands({
    game, world, voice, shop, sound, calm: still,
    act: (id) => {
      if (id === "lena" || id === "despensa") buy(id);
      else if (id === "amulet") hang();
      else if (id === "moon") moon();
      else if (id === "book") openPliego();
      else {
        hands.up(true);
        hover = null;
        strike(() => ([ducked, world.awake] = [true, false]));
      }
    },
  });
  const paint = createPainter(game, world, voice, shop, { calm: still, hovered: () => hover, lesson: () => (hands.busy || !world.awake ? null : nextLesson(game)) });

  // --- El ratón ---
  let moving: { from: number; was: number } | null = null;
  const point = (x: number, y: number) => {
    mouse = { x, y };
    if (moving) {
      at = clamp(moving.was + (x - moving.from) / innerWidth, 0, 1);
      grown.since = -Infinity;
      return settle();
    }
    const p = local(mouse);
    hands.move(p);
    if (!hands.busy) hover = world.awake ? (hands.at(p)?.id ?? null) : null;
    stage.style.cursor = hands.busy ? "grabbing" : cursorFor(hover);
  };
  const cursorFor = (id: string | null): string => (id === null ? "default" : /^(bowl|rack|item|cat|hat|spoon|moon)/.test(id) ? "grab" : /^(lena|despensa|amulet|book|duck|bellows|bat|actor|lamp|hut|shroom)/.test(id) ? "pointer" : id === "ground" ? "ew-resize" : "default");
  // El cursor nativo llega con retraso: mientras la página lo ve, manda ella, o la cuchara temblaría.
  let seenAt = -Infinity;
  shell.onCursor((x, y) => {
    if (performance.now() - seenAt > CURSOR_LAG_MS) point(x, y);
  });
  window.addEventListener("pointermove", (e) => {
    seenAt = performance.now();
    // Con varios avisos por cuadro, el camino entero: si no, un giro rápido se queda en línea recta.
    const steps = e.getCoalescedEvents?.() ?? [];
    for (const step of steps.length ? steps.filter((_, i) => i % 3 === 2 || i === steps.length - 1) : [e]) point(step.clientX, step.clientY);
  });
  // Se escucha en toda la ventana: un clic justo después de mover el ratón también cuenta.
  window.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || reading() || (e.target as Element).closest(".note")) return;
    e.preventDefault();
    seenAt = performance.now();
    mouse = { x: e.clientX, y: e.clientY };
    const p = local(mouse);
    if (!world.awake) {
      const zone = hands.at(p);
      if (!zone) return;
      strike(() => ([ducked, world.awake] = [false, true]));
      awayUntil = performance.now() + SLEEP_MS;
      if (zone.id === "cat") hands.use("cat");
      return;
    }
    const zone = hands.down(p);
    if (!zone) return;
    stage.setPointerCapture(e.pointerId);
    if (zone.id === "ground") moving = { from: e.clientX, was: place("awake", at, innerWidth).anchor / innerWidth };
    stage.style.cursor = "grabbing";
  });
  function release(quiet: boolean): void {
    if (moving) localStorage.setItem(PLACE_KEY, String(at));
    moving = null;
    if (hands.busy) hands.up(quiet);
    stage.style.cursor = cursorFor(hover);
  }
  window.addEventListener("pointerup", () => release(false));
  window.addEventListener("pointercancel", () => release(true));
  window.addEventListener("blur", () => release(true));

  // --- Lo que cuentan de lo que hay bajo el ratón ---
  let hover: string | null = null;
  function costs(price: number): string {
    const missing = Math.ceil(price - game.sparks);
    return missing > 0 ? `Te faltan ${formatNumber(missing)} destellos.` : `Cuesta ${formatNumber(Math.ceil(price))}.`;
  }
  function tipFor(id: string): Line | null {
    if (id === "lena") return { who: "centella", text: `Más leña: todo rinde un ${Math.round((UPGRADES.lena.produce - 1) * 100)} % más. ${costs(game.price(id))}` };
    if (id === "despensa") return { who: "retama", text: `Más despensa: la comida vuelve un ${Math.round((1 - UPGRADES.despensa.recharge) * 100)} % antes. ${costs(game.price(id))}` };
    if (id === "moon") return { who: "bruma", text: moonText() };
    if (id === "cat") return game.cat.peeking ? { who: "centella", text: "Espántalo antes de que meta la pata." } : null;
    if (id === "rack") return game.treat > 1.05 ? { who: "centella", text: `Tu próxima botella paga ×${game.treat.toFixed(1).replace(".", ",")}, por el rato que has estado fuera.` } : null;
    if (id === "amulet" && game.offer) return { who: "bruma", text: `${AMULETS[game.offer.id].name}: ${AMULETS[game.offer.id].says}. ${costs(game.offer.price)}` };
    const charm = AMULET_IDS.find((a) => id === `charm-${a}`);
    if (charm) return { who: "bruma", text: `${AMULETS[charm].name}: ${AMULETS[charm].says}.` };
    return null;
  }
  function moonText(): string {
    const { goal } = game;
    if (game.leaderless) return "Falta elegir quién manda. Tócala.";
    if (goal.ready) return game.isFull ? "Todo listo para el aquelarre. Tócala." : "La luna puede crecer. Tócala.";
    const missing = goal.cost - game.sparks;
    const needs = [
      ...(goal.brewed ? [] : [`${potionName(game, goal.recipe)} con dos estrellas`]),
      ...(missing > 0 ? [`${formatNumber(Math.ceil(missing))} destellos más`] : []),
    ];
    return `${MOONS[game.moon - 1]!.name}${game.boss ? `, y manda ${NAMES[game.boss]}` : ""}. Para ${game.isFull ? "el aquelarre" : "que crezca"}: ${needs.join(" y ")}.`;
  }

  // --- Lo mismo, con el teclado ---
  const keys = [...document.querySelectorAll<HTMLButtonElement>("#keys button")].map((button) => ({ button, id: button.id.slice(4) }));
  for (const { button, id } of keys) {
    button.addEventListener("click", () => hands.use(id));
    button.addEventListener("focus", () => (hover = id));
    button.addEventListener("blur", () => (hover = null));
  }
  const FOODS = ["un tomate", "un limón", "un arándano"];
  function nameOf(id: string): string | null {
    const ink = INKS.find((i) => id === `bowl-${i}`);
    if (ink) return `Echar ${FOODS[ink - 1]}, quedan ${Math.floor(game.jars[ink] + 1e-9)}`;
    if (id === "lena" || id === "despensa") return `Comprar ${id === "lena" ? "leña" : "despensa"} por ${formatNumber(Math.ceil(game.price(id)))}`;
    if (id === "amulet" && game.offer) return `Comprar ${AMULETS[game.offer.id].name} por ${formatNumber(Math.ceil(game.offer.price))}`;
    return null;
  }
  function draw(): void {
    const zones = new Map<string, Zone>();
    for (const zone of hands.zones()) if (!zones.has(zone.id)) zones.set(zone.id, zone);
    const { k, x, y } = spot();
    for (const { button, id } of keys) {
      const zone = zones.get(id);
      button.hidden = !zone || !world.awake;
      if (!zone || !world.awake) continue;
      const name = nameOf(id);
      if (name) setText(button, name);
      Object.assign(button.style, { left: `${x + zone.x * k}px`, top: `${innerHeight + y + zone.y * k}px`, width: `${zone.w * k}px`, height: `${zone.h * k}px` });
    }
    const [first] = world.waiting();
    const stars = game.result?.stars ?? 0;
    setText($("tally"), `${formatNumber(game.sparks)} destellos. ${first?.wish ? `Piden: ${sayRecipe(first.wish)}` : ""} Ahora mismo saldría ${game.result ? `${stars === 1 ? "una estrella" : `${stars} estrellas`}` : "un mejunje"}.`);
    voice.guide = world.coven !== null || world.flights.length ? null : nextLesson(game);
    voice.tip = hover && !hands.busy ? tipFor(hover) : null;
  }

  // --- Dónde se puede hacer clic ---
  let hits: Hits = { skyline: [], step: 1, rects: [] };
  let sent = "";
  let sentAt = -Infinity;
  function sendHits(now: number): void {
    if (now - sentAt < HITS_EVERY_MS) return;
    sentAt = now;
    const { k, x, y } = spot();
    const rects: Hits["rects"] = [];
    for (const zone of hands.zones()) {
      const [left, top] = [Math.floor(x + zone.x * k), Math.floor(innerHeight + y + zone.y * k)];
      if (top < innerHeight) rects.push([left, top, Math.ceil(zone.w * k), Math.ceil(zone.h * k)]);
    }
    for (const element of document.querySelectorAll<HTMLElement>(".note, dialog[open]")) {
      const box = element.getBoundingClientRect();
      if (box.width) rects.push([Math.floor(box.x), Math.floor(box.y), Math.ceil(box.width) + 1, Math.ceil(box.height) + 1]);
    }
    hits = { skyline: Array<number>(Math.ceil(innerWidth / 64) + 1).fill(1e6), step: 64, rects };
    const text = JSON.stringify(hits);
    if (text === sent) return;
    sent = text;
    setHits(hits);
  }
  /** ¿Está el ratón sobre algo, o a menos de `near`? */
  const over = ({ x, y }: Point, near: number): boolean => x >= 0 && x < innerWidth && y < innerHeight && hits.rects.some(([l, t, w, h]) => x >= l - near && x < l + w + near && y >= t - near && y < t + h + near);

  let overSince = 0;
  let awayUntil = game.bottles ? 0 : performance.now() + WELCOME_MS;
  function watch(now: number): void {
    if (ducked) return;
    if (hands.busy || moving || reading() || over(mouse, world.awake ? NEAR_PX : 0)) {
      overSince ||= now;
      awayUntil = Math.max(awayUntil, now + SLEEP_MS);
      if (now - overSince >= WAKE_MS) wake(true);
      return;
    }
    overSince = 0;
    if (now >= awayUntil) wake(false);
    // Hecha la primera poción, ya no hay bienvenida.
    else if (game.bottles) awayUntil = Math.min(awayUntil, now + SLEEP_MS);
  }
  // Si otro juego pide el turno, se queda en reposo y con las manos vacías: escondida, nada debe moverse.
  window.addEventListener("corner:visibility", () => {
    if (!isHidden()) return;
    release(true);
    [overSince, awayUntil] = [0, 0];
    wake(false);
  });
  window.addEventListener("resize", () => strike(() => {}));

  // --- Pintar ---
  let paintedAt = performance.now();
  function frame(now: number): void {
    const seconds = Math.max(0, now - paintedAt) / 1000;
    paintedAt = now;
    watch(now);
    sendHits(now);
    world.step(seconds);
    const to = spot();
    const q = Math.min(1, (performance.now() - grown.since) / GROW_MS);
    const s = 1 - (1 - q) ** 3;
    const { from } = grown;
    shown = { ...to, k: from.k + (to.k - from.k) * s, x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s };
    // En reposo, un lienzo pequeño: pintar menos es gastar menos.
    const { k, x, y } = q < 1 ? { k: Math.max(from.k, to.k), x: Math.min(from.x, to.x), y: Math.min(from.y, to.y) } : to;
    const left = Math.max(0, Math.floor(x - BLEED * k));
    const [w, h, dpr] = [Math.min(innerWidth, Math.ceil(x + (SCENE.w + BLEED) * k)) - left, Math.ceil(Math.max(1, -y)), devicePixelRatio];
    const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
    if (stage.width !== pw || stage.height !== ph) {
      [stage.width, stage.height] = [pw, ph];
      stage.style.width = `${w}px`;
      stage.style.height = `${h}px`;
    }
    stage.style.left = `${left}px`;
    canvas.setTransform(1, 0, 0, 1, 0, 0);
    canvas.clearRect(0, 0, pw, ph);
    canvas.setTransform(shown.k * dpr, 0, 0, shown.k * dpr, (shown.x - left) * dpr, (shown.y + h) * dpr);
    paint(canvas, seconds);
  }

  // --- Ausencias ---
  let absence = { sparks: 0, bottles: 0, fresh: 0 };
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const gains = game.away(seconds);
    if (seconds < AWAY_NOTICE_S || !gains.bottles) return;
    if ($("away").hidden) absence = { sparks: 0, bottles: 0, fresh: 0 };
    absence = { sparks: absence.sparks + gains.sparks, bottles: absence.bottles + gains.bottles, fresh: absence.fresh + gains.fresh };
    const { sparks, bottles, fresh } = absence;
    const news = fresh ? ` ${bottles === 1 ? "Es nueva" : fresh === 1 ? "Una es nueva" : `${fresh} son nuevas`} en el libro.` : "";
    awayNote(`Mientras no estabas han llenado ${bottles === 1 ? "una botella" : `${formatNumber(bottles)} botellas`}: +${formatNumber(sparks)} destellos.${news}`);
  }

  catchUp(awaySeconds(game.savedAt, Date.now(), AWAY_CAP_S / 3600));
  world.awake = !game.bottles;
  settle();
  startLoop((dt) => {
    // Con algo en la mano, ellas esperan.
    if (hands.busy || reading()) game.touch();
    const happened = game.step(dt);
    if (!happened.length) return;
    world.react(happened);
    if (happened.some((h) => h.type === "bottled")) saveNow();
  }, draw, (ms) => catchUp(Math.min(ms / 1000, AWAY_CAP_S)));
  startPainter(frame, () => (performance.now() - grown.since < GROW_MS + 60 || hands.busy || moving ? FPS.lively : !world.awake ? FPS.rest : world.lively() ? FPS.lively : FPS.awake));
  autosave(save, alertNote);
  if (import.meta.env.DEV) Object.assign(window, { caldero: { game, world, hands, voice, shop, spot, choice, pliego, hits: () => hits, wake } });
}

start().catch((error) => {
  console.error(error);
  alertNote("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
