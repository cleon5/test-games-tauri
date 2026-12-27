import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter, type Hits } from "@testgames/core";
import { AMULET_IDS, AMULETS, AWAY_CAP_S, CAT, MOONS, REST, UPGRADES } from "./balance.ts";
import { INKS } from "./brew.ts";
import { BROTHS } from "./broths.ts";
import { createChoice, NAMES } from "./choice.ts";
import { createHands } from "./hands.ts";
import { inApp, setFocusable, setHits, storage } from "./host.ts";
import { place, SCENE, skyline, type Point, type Pose } from "./layout.ts";
import { nextLesson } from "./lesson.ts";
import { MIGRATIONS } from "./migrations.ts";
import { createPliego, potionName } from "./pliego.ts";
import { seededRandom } from "./random.ts";
import { sayRecipe, WITCH_IDS, type Recipe } from "./recipes.ts";
import { createScene, OWNER } from "./scene.ts";
import { Game, type Happening } from "./sim.ts";
import { createVoice, type Line } from "./voice.ts";

const SAVE_VERSION = 2;
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
const WAKE_MS = 140;
const SLEEP_MS = 1500;
/** La primera vez se abre despierta, pero no se queda así si nadie la toca. */
const WELCOME_MS = 120_000;
const HITS_EVERY_MS = 100;
const CURSOR_LAG_MS = 300;
const FPS = { rest: 5, awake: 20, lively: 50 };
const PLACE_KEY = "sitio-caldero";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (!inApp) document.body.classList.add("web");

/** Un papelito sobre el caldero que se queda hasta que lo quitas. */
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
  const { game, save, exportText, prepareImport } = await openSave({
    version: SAVE_VERSION,
    migrations: MIGRATIONS,
    create: (data) => new Game(seededRandom(Math.floor(Math.random() * 2 ** 32)), data),
    dump: (current) => current.toSave(Date.now()),
    notice: alertNote,
    storage,
  });
  const saveNow = () => save().catch((error) => {
    console.error(error);
    alertNote("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  const app = $("app");
  const voice = createVoice();
  const scene = createScene(game, voice, () => calm.matches);

  // --- La mesa: despierta, en reposo o agachada ---
  let awake = false;
  let ducked = false;
  let welcomed = false;
  let at = Number(localStorage.getItem(PLACE_KEY) ?? 0.5);
  if (!(at >= 0 && at <= 1)) at = 0.5;
  let mouse: Point = { x: -999, y: -999 };
  const pose = (): Pose => (ducked ? "ducked" : awake ? "awake" : "rest");
  /** Del ratón a la mesa, tal como queda al acabar de moverse. */
  function local({ x, y }: Point): Point {
    const spot = place(pose(), at, innerWidth);
    return { x: (x - spot.x) / spot.k, y: (y - innerHeight - spot.y) / spot.k };
  }
  function settle(): void {
    const { k, x, y, anchor } = place(pose(), at, innerWidth);
    $("scene").style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    app.style.setProperty("--pot-x", `${anchor}px`);
    app.classList.toggle("awake", awake);
    app.classList.toggle("ducked", ducked);
    scene.setAwake(awake);
    sentAt = -Infinity;
  }
  function wake(on: boolean): void {
    if (on === awake) return;
    awake = on;
    if (!on) hover = null;
    // Una vez por ausencia: tu primera botella vale más.
    if (game.treat < REST.pays) welcomed = false;
    else if (on && !welcomed) {
      welcomed = true;
      voice.say(game.boss ?? "retama", "¡Ya era hora! Tu próxima botella paga el triple.", 5);
    }
    settle();
    draw();
  }

  const hands = createHands({
    game, scene, local,
    calm: () => calm.matches,
    refuse: (why, ink) => (why === "full" ? voice.say("retama", "No cabe ni una gota. Embotéllalo.", 4) : voice.say(OWNER[ink], "Espera, que se me llena el frasco.", 3)),
    changed: () => draw(),
  });

  // --- Embotellar, comprar, elegir ---
  $("flask").addEventListener("click", () => {
    if (scene.busy()) return;
    hands.letGo();
    const bottled = game.bottle();
    if (!bottled) return voice.say("centella", game.brew.filled < 0.02 ? "¿Embotellar qué? Está vacío." : "Con eso no llena ni un dedal. Echa más.", 3.5);
    scene.drink(bottled);
    draw();
    void saveNow();
  });
  for (const id of ["lena", "despensa"] as const) {
    $(id).addEventListener("click", () => {
      if (game.buy(id)) scene.hop(id === "lena" ? "centella" : "retama");
      draw();
    });
  }
  function pick(recipe: Recipe): void {
    if (!game.choose(recipe.id)) return;
    if (game.found.has(recipe.id)) scene.show(recipe);
    draw();
  }
  scene.onPick = pick;
  $("amulet").addEventListener("click", () => {
    const id = game.hang();
    if (id) voice.say("bruma", `${AMULETS[id].name}: ${AMULETS[id].says}.`, 5);
    draw();
  });
  $("cat").addEventListener("click", () => {
    const pays = game.shoo();
    if (!pays) return;
    scene.gain("retama", `+${formatNumber(Math.max(1, pays))}`);
    voice.say("centella", "¡Zape! Y ha soltado esto del susto.", 4);
    hover = null;
    draw();
  });

  // --- La luna y el aquelarre ---
  const choice = createChoice({
    game,
    boss: (id) => {
      if (!game.advance(id)) return;
      for (const who of WITCH_IDS) scene.hop(who);
      voice.say(id, `Mando yo. ${MOONS[game.moon - 1]!.how}`, 9);
      draw();
      void saveNow();
    },
    broth: (id) => {
      if (!game.goal.ready) return;
      hands.letGo();
      if (!game.coven(id)) return;
      void saveNow();
      scene.coven(() => {
        voice.say("bruma", `Una estrella más. Y esta noche, ${BROTHS[id].name.toLowerCase()}.`, 8);
        draw();
      });
    },
  });
  $("moon").addEventListener("click", () => {
    if (!game.goal.ready && !game.leaderless) return;
    hands.letGo();
    hover = null;
    choice.open();
    setFocusable(true);
  });

  // --- El pliego ---
  const pliego = createPliego({
    game, exportText, prepareImport,
    // En el pliego se elige para ponerla: la que ya estaba fijada no se suelta.
    pick: (recipe) => {
      if (!(game.pinned && recipe === game.recipe)) pick(recipe);
    },
  });
  for (const { dialog } of [pliego, choice]) {
    dialog.addEventListener("close", () => {
      setFocusable(false);
      sentAt = -Infinity;
    });
  }
  const reading = () => pliego.dialog.open || choice.dialog.open;
  function openPliego(): void {
    if (reading()) return;
    hands.letGo();
    ducked = false;
    awake = true;
    settle();
    pliego.open();
    // Con el pliego abierto la franja acepta el teclado; al cerrarlo, vuelve a quien lo tenía.
    setFocusable(true);
  }
  $("print").addEventListener("click", openPliego);
  shell.onAlbum(openPliego);

  // --- Bajarla y moverla ---
  $("duck").addEventListener("click", () => {
    hands.letGo();
    ducked = true;
    awake = false;
    hover = null;
    settle();
  });
  window.addEventListener("pointerdown", (e) => {
    if (!ducked) return;
    ducked = false;
    awake = true;
    awayUntil = performance.now() + SLEEP_MS;
    settle();
    e.stopPropagation();
  }, true);
  $("handle").addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || hands.busy) return;
    const [from, was] = [e.clientX, place("awake", at, innerWidth).anchor / innerWidth];
    $("handle").setPointerCapture(e.pointerId);
    app.classList.add("dragging");
    const move = (m: PointerEvent) => {
      at = Math.max(0, Math.min(1, was + (m.clientX - from) / innerWidth));
      settle();
    };
    $("handle").addEventListener("pointermove", move);
    $("handle").addEventListener("lostpointercapture", () => {
      app.classList.remove("dragging");
      $("handle").removeEventListener("pointermove", move);
      localStorage.setItem(PLACE_KEY, String(at));
    }, { once: true });
  });

  // --- Lo que cuentan de lo que hay bajo el ratón ---
  let hover: string | null = null;
  const costs = (price: number): string => {
    const missing = Math.ceil(price - game.sparks);
    return missing > 0 ? `Te faltan ${formatNumber(missing)} destellos.` : `Cuesta ${formatNumber(Math.ceil(price))}.`;
  };
  function tipFor(id: string): Line | null {
    if (id === "lena") return { who: "centella", text: `Más leña: todo rinde un ${Math.round((UPGRADES.lena.produce - 1) * 100)} % más. ${costs(game.price(id))}` };
    if (id === "despensa") return { who: "retama", text: `Más despensa: los frascos se llenan un ${Math.round((1 - UPGRADES.despensa.recharge) * 100)} % antes. ${costs(game.price(id))}` };
    if (id === "moon") return { who: "bruma", text: moonText() };
    if (id === "cat") return { who: "centella", text: "Espántalo antes de que meta la pata." };
    if (id === "recipe") return { who: "bruma", text: sayRecipe(game.recipe) };
    if (id === "flask") return game.treat > 1.05 ? { who: "centella", text: `Tu próxima botella paga ×${game.treat.toFixed(1).replace(".", ",")}, por el rato que has estado fuera.` } : null;
    if (id === "amulet" && game.offer) return { who: "bruma", text: `${AMULETS[game.offer.id].name}: ${AMULETS[game.offer.id].says}. ${costs(game.offer.price)}` };
    const charm = AMULET_IDS.find((a) => id === `charm-${a}`);
    if (charm) return { who: "bruma", text: `${AMULETS[charm].name}: ${AMULETS[charm].says}.` };
    const ink = INKS.find((i) => id === `jar-${i}`);
    if (ink) return game.jars[ink] < 1 ? { who: OWNER[ink], text: `Vuelve a tener en ${Math.ceil((1 - game.jars[ink]) * game.recharge)} s.` } : null;
    const recipe = game.open.find((r) => id === `pick-${r.id}`);
    if (!recipe) return null;
    if (recipe === game.recipe && game.pinned) return { who: "bruma", text: "Esta la has elegido tú. Otro clic, y volvemos a turnarlas." };
    if (recipe === game.recipe) return { who: "bruma", text: "Está en el atril. Un clic, y ahí se queda." };
    return { who: "bruma", text: `${game.found.has(recipe.id) ? `«${recipe.name}».` : "Sin probar."} Un clic, y la pongo en el atril.` };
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
  $("scene").addEventListener("pointerover", (e) => (hover = (e.target as Element).closest<HTMLElement>("button, .charm, #recipe")?.id ?? null));
  $("scene").addEventListener("pointerleave", () => (hover = null));
  $("scene").addEventListener("focusin", (e) => (hover = (e.target as HTMLElement).matches(":focus-visible") ? (e.target as HTMLElement).id : null));
  $("scene").addEventListener("focusout", () => (hover = null));

  function draw(): void {
    scene.draw();
    const lesson = scene.serving || app.classList.contains("coven") ? null : nextLesson(game);
    scene.nudge(lesson && !hands.busy ? lesson.on : null);
    voice.guide = lesson;
    voice.tip = hover && !hands.busy ? tipFor(hover) : null;
    voice.draw(performance.now());
  }

  // --- Dónde se puede hacer clic ---
  let hits: Hits = { skyline: [], step: 1, rects: [] };
  let sent = "";
  let sentAt = -Infinity;
  function sendHits(now: number): void {
    if (now - sentAt < HITS_EVERY_MS) return;
    sentAt = now;
    const rects: Hits["rects"] = [];
    for (const element of document.querySelectorAll<HTMLElement>(ducked ? ".note" : awake ? ".jar, #duck, .ware, #moon, #cat, #amulet, .note, dialog[open]" : ".jar, #cat, .note")) {
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width) rects.push([Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]);
    }
    if (hands.sticky) {
      const { k, x, y } = place("awake", at, innerWidth);
      rects.push([Math.floor(x), Math.floor(innerHeight + y), Math.ceil(SCENE.w * k), Math.ceil(SCENE.h * k)]);
    }
    hits = { ...skyline(pose(), at, innerWidth, innerHeight), rects };
    const text = JSON.stringify(hits);
    if (text === sent) return;
    sent = text;
    setHits(hits);
  }
  const over = ({ x, y }: Point): boolean =>
    x >= 0 && x < innerWidth && y < innerHeight &&
    (y >= (hits.skyline[Math.floor(x / hits.step)] ?? Infinity) || hits.rects.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h));

  let overSince = 0;
  let awayUntil = game.bottles ? 0 : performance.now() + WELCOME_MS;
  function watch(now: number): void {
    if (ducked) return;
    const { k, x, y } = place("awake", at, innerWidth);
    const near = awake && mouse.x > x - 20 && mouse.x < x + SCENE.w * k + 20 && mouse.y > innerHeight + y + 10;
    // Lo pegado a la mano se suelta solo si te vas: si no, la mesa seguiría recogiendo tus clics.
    const holding = hands.busy && (near || !hands.sticky);
    if (holding || reading() || app.classList.contains("dragging") || near || over(mouse)) {
      overSince ||= now;
      awayUntil = Math.max(awayUntil, now + SLEEP_MS);
      if (now - overSince >= WAKE_MS) wake(true);
    } else {
      overSince = 0;
      if (now >= awayUntil) {
        hands.letGo();
        wake(false);
      } else if (game.bottles) {
        // Hecha la primera poción, ya no hay bienvenida.
        awayUntil = Math.min(awayUntil, now + SLEEP_MS);
      }
    }
  }
  // Si otro juego pide el turno, se queda en reposo y con las manos vacías: escondida, nada debe moverse.
  window.addEventListener("corner:visibility", () => {
    if (!isHidden()) return;
    hands.letGo();
    [overSince, awayUntil] = [0, 0];
    wake(false);
  });
  const point = (x: number, y: number) => {
    mouse = { x, y };
    hands.move(mouse);
  };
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
  window.addEventListener("resize", settle);

  // --- Ausencias ---
  let absence = { sparks: 0, bottles: 0, fresh: 0 };
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const gains = game.away(seconds);
    if (gains.fresh) scene.refresh();
    if (seconds < AWAY_NOTICE_S || !gains.bottles) return;
    if ($("away").hidden) absence = { sparks: 0, bottles: 0, fresh: 0 };
    absence = { sparks: absence.sparks + gains.sparks, bottles: absence.bottles + gains.bottles, fresh: absence.fresh + gains.fresh };
    const { sparks, bottles, fresh } = absence;
    const news = fresh ? ` ${bottles === 1 ? "Es nueva" : fresh === 1 ? "Una es nueva" : `${fresh} son nuevas`} en el pliego.` : "";
    awayNote(`Mientras no estabas han llenado ${bottles === 1 ? "una botella" : `${formatNumber(bottles)} botellas`}: +${formatNumber(sparks)} destellos.${news}`);
  }

  function react(happened: Happening[]): void {
    for (const h of happened) {
      if (h.type === "bottled") {
        scene.drink(h.bottled);
        // En reposo también se ve quién ha bebido, pero sin despertar la mesa.
        void saveNow();
      } else if (h.type === "pour") scene.hop(OWNER[h.ink]);
      else if (h.type === "bolt") scene.strike(h);
      else voice.say("centella", h.does === "comes" ? "¡El gato! Espántalo o meterá la pata." : "Ha metido la pata. A ver quién bebe ahora.", h.does === "comes" ? CAT.warns : 5);
    }
  }

  catchUp(awaySeconds(game.savedAt, Date.now(), AWAY_CAP_S / 3600));
  awake = !game.bottles;
  settle();
  draw();
  startLoop((dt) => {
    // Con algo en la mano, ellas esperan.
    if (hands.busy || reading()) game.touch();
    react(game.step(dt));
  }, draw, (ms) => catchUp(Math.min(ms / 1000, AWAY_CAP_S)));
  startPainter((now) => {
    watch(now);
    sendHits(now);
    const lesson = awake && !game.bottles ? nextLesson(game) : null;
    scene.paint(now, hands.at, hands.stirring, lesson?.on === "jar-1" || lesson?.on === "jar-2");
    if (awake) scene.look(hands.at ?? (game.stirring ? { x: 700, y: 176 } : null));
  }, () => (!awake ? FPS.rest : scene.lively || hands.busy ? FPS.lively : FPS.awake));
  autosave(save, alertNote);
  if (import.meta.env.DEV) Object.assign(window, { caldero: { game, scene, draw, react } });
}

start().catch((error) => {
  console.error(error);
  alertNote("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
