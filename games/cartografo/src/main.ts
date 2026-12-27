import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import { BOOK_ART, BOTTLE_ART, GHOST_ART, GOODS_ART, HAMMER_ART, ORDER_ART, RELIC_ART } from "./art.ts";
import { createAtlas, createYard, treasureArt } from "./atlas.ts";
import { LENS, TRIPS, UPGRADE_IDS } from "./balance.ts";
import { createBoard, lensButton } from "./board.ts";
import { art, h, listText, timeText } from "./dom.ts";
import { cellAt, distance, wrap, type Point } from "./grid.ts";
import { inApp, setFocusable, setHits, storage } from "./host.ts";
import { LOSSES, WINS } from "./luck.ts";
import { HAND } from "./pen.ts";
import { pick } from "./random.ts";
import { Scene, type Overlay, type Target } from "./scene.ts";
import { Sheet } from "./sheet.ts";
import { Game, type TreasureMap } from "./sim.ts";
import { ROLL, TALL, View, type Mode } from "./view.ts";
import { GOODS, type Island } from "./world.ts";

const SAVE_VERSION = 1;
const FPS = { rolled: 2, rest: 8, open: 24, lively: 60 };
const HITS_EVERY_MS = 100;
const AWAY_NOTICE_S = 60;
/** Lo que hay que mover la mano para que sea arrastrar y no un clic. */
const SLACK = 5;
/** Lo que hay que dejar quieto el ratón para que se calcule cuánto se tarda en ir. */
const GUESS_MS = 140;
/** Lo que dura un consejo que se ha pedido con un clic. */
const NUDGE_MS = 5000;
/** Lo que tarda el mapa en enrollarse del todo. */
const ROLL_UP_MS = 650;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (!inApp) document.body.classList.add("web");

/** Un papel de aviso. El resumen de la ausencia y los fallos al guardar no comparten sitio. */
function slip(id: "away" | "alert") {
  $(`${id}-close`).addEventListener("click", () => ($(id).hidden = true));
  return {
    show(text: string): void {
      setText($(`${id}-text`), text);
      $(id).hidden = false;
    },
    hide: () => ($(id).hidden = true),
  };
}
const away = slip("away"), alerts = slip("alert");

async function start(): Promise<void> {
  await document.fonts.load(`20px ${HAND}`).catch(console.error);
  let saveFailed = false;
  const saveAlert = (text: string) => {
    saveFailed = true;
    alerts.show(text);
  };
  const opened = await openSave({
    version: SAVE_VERSION,
    create: (data) => new Game(data),
    dump: (g) => g.toSave(Date.now()),
    notice: saveAlert,
    storage,
  });
  const { game } = opened;
  const save = async () => {
    await opened.save();
    // Lo que falló ya está guardado: el aviso sobra.
    if (saveFailed) alerts.hide();
    saveFailed = false;
  };
  const saveSoon = () => void save().catch((error) => {
    console.error(error);
    saveAlert("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  const app = $("app");
  const view = new View();
  const scene = new Scene($<HTMLCanvasElement>("strip"));
  const over: Overlay = { plan: null, sight: 0, linking: null, drifter: null, hover: null, lens: null };
  const homePort = () => game.world.islands[game.s.ports[0]!]!.port;

  /** Desenrolla el mapa cuando ya tiene islas, salvo que mientras tanto lo haya abierto el jugador. */
  function unroll(mode: Mode): void {
    const show = () => {
      if (view.mode === "rolled") view.set(mode);
    };
    scene.painted.then(show, show);
  }

  // --- Papeles ---
  const sheet = new Sheet($("sheet"), game, view, {
    launch(plan, kind) {
      const ship = game.launch(plan, kind);
      if (ship < 0) return;
      sheet.close();
      scene.note(`Zarpa ${game.s.ships[ship]!.name}`, game.positionOf(game.s.ships[ship]!));
      saveSoon();
    },
    consider: (kind) => (over.sight = kind ? game.sight * TRIPS[kind].sight : 0),
    foundPort(island) {
      if (!game.foundPort(island.id)) return;
      scene.note("Puerto fundado", island.port);
      sheet.refresh();
      saveSoon();
    },
    raiseLight(island) {
      if (!game.raiseLight(island.id)) return;
      scene.note("Faro encendido", island);
      sheet.refresh();
      saveSoon();
    },
    link(island) {
      sheet.close();
      over.linking = island;
    },
    decide(ship, choice) {
      const said = game.decide(ship, choice);
      if (said === null) return sheet.close();
      const at = game.positionOf(game.s.ships[ship]!);
      if (game.daring(game.s.ships[ship]!)) sheet.dare(ship, said);
      else sheet.found(RELIC_ART.mapa!, game.s.ships[ship]!.name, said, at);
      saveSoon();
    },
    dare(ship) {
      const before = game.daring(game.s.ships[ship]!);
      const went = game.dare(ship);
      if (!before || !went) return sheet.close();
      const at = game.positionOf(game.s.ships[ship]!), { name } = game.s.ships[ship]!;
      if (went === "win") sheet.dare(ship, pick(WINS, Math.random));
      else if (went === "last") sheet.found(GOODS_ART.oro!, name, `${pick(WINS, Math.random)} No queda nada más: volvéis con ${formatNumber(before.next)} de oro.`, at);
      else sheet.found(RELIC_ART.mapa!, name, pick(LOSSES, Math.random), at);
      saveSoon();
    },
    peek: () => openLens(),
    visit: (ship) => visit(ship),
    close: () => sheet.close(),
  });
  const yard = createYard($<HTMLDialogElement>("yard"), { game, changed: () => {
    drawHud();
    saveSoon();
  } });
  const board = createBoard($<HTMLDialogElement>("board"), {
    game, changed: saveSoon,
    deliver(order) {
      const got = game.deliver(order.id);
      if (!got) return;
      const island = game.world.islands[order.island]!;
      const legend = got.legend ? " Y ya son cinco encargos: ganas una leyenda." : "";
      view.set("open");
      if (got.map) {
        pin(got.map);
        board.close();
        sheet.found(RELIC_ART.mapa!, `Gracias de ${island.name}`, `Os dan un mapa del tesoro.${legend}`, island);
      } else if (got.cells) {
        board.close();
        view.lookAt(got.at!);
        scene.fogArt.open(got.cells, 1.4);
        const found = got.islands!.length ? ` Sale ${listText(got.islands!.map((i) => i.name))}.` : "";
        sheet.found(RELIC_ART.mapa!, `Gracias de ${island.name}`, `Su carta aclara un trozo de niebla.${found}${legend}`, got.at!);
      } else {
        board.thank(`${island.name} da las gracias: +${formatNumber(got.gold!)} de oro.${legend}`);
      }
      drawHud();
      saveSoon();
    },
  });
  const mapArt = async () => ({ map: await scene.painted, fog: scene.fogArt.canvas, scale: scene.scale });
  const atlas = createAtlas($<HTMLDialogElement>("atlas"), {
    game, map: mapArt, exportText: opened.exportText, prepareImport: opened.prepareImport,
    changed: saveSoon,
    pin,
    goTo(at) {
      view.set("open");
      view.jumpTo(at);
    },
    leave() {
      sheet.close();
      unpin();
      over.linking = over.drifter = over.lens = null;
      // El mapa viejo se enrolla y el nuevo se desenrolla ya pintado. Crear el mundo para el juego un momento: así no se ve.
      view.set("rolled");
      window.setTimeout(() => {
        if (game.newEra()) {
          scene.prepare(game);
          view.jumpTo(homePort());
          saveSoon();
        }
        unroll("open");
      }, ROLL_UP_MS);
    },
  });

  function pin(map: TreasureMap): void {
    view.set("open");
    $("scrap").replaceChildren(
      h("button", { class: "cross", type: "button", "aria-label": "Quitar de la vista", click: unpin }, "×"),
      treasureArt(map, mapArt, 1.7),
      h("p", {}, "Busca esta costa y manda un barco a la X."));
    $("scrap").dataset.map = String(map.id);
    $("scrap").hidden = false;
  }
  function unpin(): void {
    $("scrap").hidden = true;
  }

  $("open-atlas").prepend(art(BOOK_ART, 38));
  $("open-yard").prepend(art(HAMMER_ART, 38));
  $("open-atlas").addEventListener("click", () => atlas.open());
  $("open-yard").addEventListener("click", () => yard.open());
  $("open-board").prepend(art(ORDER_ART, 38));
  $("open-board").addEventListener("click", () => board.open());
  const drawLooks = lensButton($("open-lens"), LENS.max);
  $("open-lens").addEventListener("click", () => openLens());
  $("fold").addEventListener("click", () => {
    sheet.close();
    over.linking = over.lens = null;
    view.set(view.mode === "open" ? "rest" : "rolled");
  });

  const dialogOpen = () => document.querySelector("dialog[open]") !== null;
  let focusable = false;
  const watchDialogs = () => {
    const open = dialogOpen();
    if (open === focusable) return;
    focusable = open;
    setFocusable(open);
  };
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.addEventListener("close", watchDialogs);
    new MutationObserver(watchDialogs).observe(dialog, { attributeFilter: ["open"] });
  }
  shell.onAlbum(() => {
    if (view.mode === "rolled") view.set("rest");
    atlas.open();
  });

  // --- Lo que se hace con cada cosa ---
  function goTo(point: Point, island: Island | null, rumor = game.s.rumors.find((r) => distance(r, point) < 16) ?? null): void {
    const plan = game.plan(rumor ?? point, rumor);
    over.plan = plan;
    sheet.course(plan, island, rumor ?? point);
  }
  /** Mira tras la niebla unos segundos. */
  function openLens(): void {
    if (over.lens || !game.look()) return;
    sheet.close();
    over.linking = null;
    view.set("open");
    over.lens = { left: LENS.seconds, jotted: false, finds: game.flotsam(view.mid, view.width * 0.8) };
    drawHud();
    saveSoon();
  }
  function useLens(at: Point): void {
    const lens = over.lens!;
    const find = lens.finds.find((f) => distance(f, at) < 24);
    if (find) {
      lens.finds = lens.finds.filter((f) => f !== find);
      scene.note(`+${formatNumber(game.grab())} de oro`, find);
      return saveSoon();
    }
    const hidden = game.fog.seen[cellAt(at.x, at.y)] ? null : game.hiddenAt(at);
    if (!hidden) {
      const told = game.s.placed.lairs.some((l) => distance(l, at) < 24 && game.s.rumors.some((r) => r.ref === l.id));
      return told ? scene.note("Ya estaba apuntada", at) : undefined;
    }
    if (lens.jotted) return scene.note("Solo cabe un apunte por mirada", at);
    lens.jotted = true;
    game.jot(hidden);
    scene.note(hidden.kind === "isla" ? "Isla apuntada" : "Criatura apuntada", hidden.at);
    saveSoon();
  }

  /** El consejo que sale al tocar un barco parado. */
  let nudgeUntil = 0;
  function visit(index: number): void {
    const ship = game.s.ships[index]!;
    view.set("open");
    over.lens = null;
    view.lookAt(game.positionOf(ship), true);
    if (game.isBack(ship)) {
      const { aim, path } = ship.trip!;
      const report = game.open(index)!;
      over.plan = null;
      scene.fogArt.open(report.fresh, Math.min(3.2, 0.8 + report.fresh.length / 500));
      sheet.report(report, aim, path, game.s.ships.findIndex((other) => game.isBack(other)));
      if (!$("scrap").hidden && !game.s.maps.some((m) => String(m.id) === $("scrap").dataset.map)) unpin();
      saveSoon();
    } else if (game.asking(ship)) sheet.ask(index);
    else {
      sheet.close();
      if (!ship.trip) nudgeUntil = performance.now() + NUDGE_MS;
    }
  }
  function catchDrifter(): void {
    const drifter = over.drifter!;
    over.drifter = null;
    const at = { x: drifter.x, y: drifter.y };
    if (drifter.kind === "bottle") {
      const got = game.catchBottle();
      if ("gold" in got) sheet.found(BOTTLE_ART, "Una botella", `Dentro solo había monedas: +${formatNumber(got.gold)} de oro.`, at);
      else {
        pin(got);
        sheet.found(BOTTLE_ART, "Un mapa en una botella", "Es un trozo de costa que ya has dibujado, con una X. También queda en el atlas.", at);
      }
    } else {
      const got = game.followGhost();
      const text = "gold" in got ? `Se deshizo en la bruma y dejó caer un cofre: +${formatNumber(got.gold)} de oro.` : `Su capitán susurró algo antes de borrarse. ${got.text}`;
      sheet.found(GHOST_ART, "El barco fantasma", text, at);
      if (!("gold" in got)) view.lookAt(got, true);
    }
    saveSoon();
  }
  function use(target: Target): void {
    if (over.linking && target.type !== "drifter") {
      const from = over.linking;
      over.linking = null;
      if (target.type !== "port") return scene.note("Ruta sin trazar", view.world(view.mouse.x, view.mouse.y));
      const made = game.connect(from.id, target.island.id);
      scene.note(typeof made === "string" ? made : `Ruta abierta: +${game.routeIncome(made).toFixed(1).replace(".", ",")} de oro por minuto`, target.island.port);
      saveSoon();
      return;
    }
    if (target.type === "drifter") catchDrifter();
    else if (target.type === "lens") useLens(target.at);
    else if (target.type === "order") board.open();
    else if (target.type === "far") view.lookAt(target.rumor);
    else if (target.type === "ship") {
      const ship = game.s.ships[target.index]!;
      if (game.isBack(ship) || game.asking(ship)) visit(target.index);
      else if (!ship.trip) {
        const island = game.world.islands[game.s.ports[0]!]!;
        goTo(island.port, island);
      }
    } else if (target.type === "rumor") goTo(target.rumor, null, target.rumor);
    else if ("island" in target) goTo(target.type === "port" ? target.island.port : view.world(view.mouse.x, view.mouse.y), target.island);
    else if ("at" in target) goTo(target.at, null);
    else goTo(target, null);
  }

  // --- Ratón ---
  let drag: { x: number; mid: number; moved: boolean } | null = null;
  const canvas = $("strip");
  const point = (x: number, y: number) => (view.mouse = { x, y });
  shell.onCursor(point);
  addEventListener("pointermove", (e) => {
    point(e.clientX, e.clientY);
    if (!drag) return;
    if (!(e.buttons & 1)) return void (drag = null);
    if (Math.abs(e.clientX - drag.x) > SLACK) drag.moved = true;
    if (drag.moved && view.mode === "open") view.mid = view.goal = drag.mid - (e.clientX - drag.x);
  });
  canvas.addEventListener("pointerdown", (e) => {
    point(e.clientX, e.clientY);
    if (e.button || !view.overMap(e.clientX, e.clientY)) return;
    drag = { x: e.clientX, mid: view.mid, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", (e) => {
    const was = drag;
    drag = null;
    if (!was || was.moved) return;
    if (view.mode === "rolled") return view.set("rest");
    const target = scene.pick(game, view, over, e.clientX, e.clientY);
    if (view.mode === "rest") {
      view.set("open");
      // Lo que ya se veía responde al primer toque; un rumbo se elige con el mapa abierto.
      if (target?.type === "drifter" || target?.type === "ship") use(target);
      return;
    }
    if (over.lens) return void (target && use(target));
    if (sheet.open && !over.linking && target?.type !== "drifter" && sheet.open.type !== "course") return sheet.close();
    if (target) use(target);
    else sheet.close();
  });
  addEventListener("wheel", (e) => {
    if ((e.target as Element).closest("dialog, #sheet") || view.mode !== "open") return;
    view.pan((e.deltaY || e.deltaX) * 1.1);
  }, { passive: true });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || dialogOpen()) return;
    over.linking = over.lens = null;
    sheet.close();
  });
  addEventListener("contextmenu", (e) => {
    if (!(e.target as Element).closest("textarea")) e.preventDefault();
  });

  // --- Bolsa, flota y pistas ---
  const purse = $("purse");
  const amount = (key: string) => {
    const text = document.createTextNode("");
    const element = h("span", { class: key === "oro" ? "amount" : "amount more", title: key }, art(GOODS_ART[key]!, 23), text);
    purse.append(element);
    return text;
  };
  const gold = amount("oro");
  const rate = h("span", { class: "rate more" });
  purse.append(rate);
  const goods = GOODS.map((good) => [good, amount(good)] as const);
  const put = (node: Text, text: string) => {
    if (node.data !== text) node.data = text;
  };

  /** Los botones se quedan y solo cambia su texto: rehacerlos cada segundo se tragaba algún clic. */
  const berths: { index: number; button: HTMLButtonElement; name: HTMLElement; state: HTMLElement }[] = [];
  function drawFleet(): void {
    const rows = game.s.ships.map((ship, index) => {
      const calls = game.isBack(ship) || game.asking(ship) !== null, idle = !ship.trip, left = game.secondsLeft(ship);
      return {
        index, name: ship.name, look: calls ? "calls" : idle ? "idle" : "",
        // En reposo, una sola línea: lo más urgente. Quien espera a que lo mandes va antes que quien navega.
        rank: calls ? -2 : idle ? -1 : left,
        state: idle ? "Sin rumbo" : game.isBack(ship) ? "Ha vuelto" : calls ? "Pregunta" : timeText(left),
      };
    });
    const list = view.mode === "open" ? rows : rows.sort((a, b) => a.rank - b.rank).slice(0, 1);
    while (berths.length > list.length) berths.pop()!.button.remove();
    while (berths.length < list.length) {
      const name = h("span"), state = h("span", { class: "state" });
      const berth = { index: 0, name, state, button: h("button", { type: "button", click: () => visit(berth.index) }, name, state) };
      berths.push(berth);
      $("fleet").append(berth.button);
    }
    list.forEach((row, i) => {
      const berth = berths[i]!;
      berth.index = row.index;
      if (berth.button.className !== row.look) berth.button.className = row.look;
      setText(berth.name, row.name);
      setText(berth.state, row.state);
    });
  }

  function hint(): string | null {
    const { s } = game;
    if (dialogOpen() || sheet.open) return null;
    if (over.linking) return "Toca otro puerto para abrir la ruta.";
    if (over.lens) return s.stats.looks < 3 ? "Busca tras la niebla. Toca lo que flote, y apunta una isla o una criatura." : null;
    if (performance.now() < nudgeUntil && game.idleShip >= 0) return "Toca la niebla o un rumor para darle rumbo.";
    if (s.stats.trips === 0) return view.mode === "open" ? "Toca la niebla: ahí irá tu primera expedición." : "Toca el mapa para desenrollarlo.";
    if (view.mode !== "open") return null;
    if (s.stats.trips > 1) {
      if (!s.stats.looks && s.looks >= 1 && game.idleShip < 0) return "Mientras navegan, mira tras la niebla con el catalejo.";
      if (!s.stats.orders && s.orders.some((o) => game.can(o.wants))) return "Una isla pide ayuda y tienes lo que quiere. Mira los encargos.";
      return null;
    }
    const ship = s.ships.find((b) => b.trip);
    if (!ship) return s.rumors.length ? "Ese signo es un rumor. Ir a mirarlo vale mucho más." : null;
    if (game.isBack(ship)) return "Tu barco ha vuelto. Tócalo para abrir su cuaderno.";
    return game.asking(ship) ? "La tripulación pregunta algo. Toca el barco." : "El mapa se abrirá cuando el barco vuelva a puerto.";
  }

  function drawHud(): void {
    put(gold, formatNumber(game.s.gold));
    setText(rate, game.income ? `+${game.income.toFixed(1).replace(".", ",")} por minuto` : "");
    rate.hidden = !game.income;
    for (const [good, node] of goods) put(node, formatNumber(game.s.goods[good]));
    drawFleet();
    const text = hint();
    if (text) setText($("hint"), text);
    $("hint").hidden = !text;
    const ready = UPGRADE_IDS.some((id) => {
      const price = game.priceOf(id);
      return price && game.can(price);
    });
    $("open-yard").classList.toggle("ready", ready);
    $("open-board").classList.toggle("ready", game.s.orders.some((o) => game.can(o.wants)));
    drawLooks(game.s.looks);
    setText($("fold"), view.mode === "open" ? "Recoger" : "Esconder");
    yard.draw();
    board.draw();
    sheet.refresh();
  }

  /** Cuánto se tarda en ir a donde está el ratón. Buscar el camino cuesta: solo con el ratón quieto. */
  let guess = { key: "", since: 0, text: "" };
  function tripText(now: number): string {
    const { hover } = over, { mouse } = view;
    const goal = hover?.type === "rumor" ? hover.rumor : hover?.type === "mist" ? hover.at : null;
    if (!goal || game.idleShip < 0) return "";
    const key = `${Math.round(mouse.x / 6)}/${Math.round(mouse.y / 6)}/${Math.round(view.mid)}/${game.s.trips}`;
    if (key !== guess.key) guess = { key, since: now, text: "" };
    else if (!guess.text && now - guess.since > GUESS_MS) {
      const plan = game.plan(goal);
      guess.text = plan.short ? "Queda más lejos de lo que alcanzas" : `Ida y vuelta: ${timeText(plan.seconds)}`;
    }
    return guess.text;
  }
  function drawCard(now: number): void {
    const card = $("card"), { hover } = over;
    const shown = hover && view.mode === "open" && !sheet.open && !drag?.moved && !over.lens && !over.linking;
    const about = shown ? Scene.describe(hover, game, tripText(now)) : null;
    card.hidden = !about;
    if (!about) return;
    setText($("card-title"), about.title);
    setText($("card-text"), about.text);
    const { x, y } = view.mouse;
    card.style.left = `${Math.max(8, Math.min(view.width - card.offsetWidth - 8, x + 16))}px`;
    card.style.top = `${Math.max(6, Math.min(view.height - card.offsetHeight - 14, y - card.offsetHeight - 14))}px`;
  }

  // --- Ausencias ---
  let absence = { gold: 0, islands: 0 };
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const got = game.away(seconds);
    if (scene.fogArt) scene.fogArt.open();
    if (seconds < AWAY_NOTICE_S) return;
    if ($("away").hidden) absence = { gold: 0, islands: 0 };
    absence.gold += got.gold;
    absence.islands += got.islands;
    const news = [
      absence.gold >= 1 && `+${formatNumber(absence.gold)} de oro`,
      got.back && (got.back === 1 ? "un barco ha vuelto con su cuaderno" : `${got.back} barcos han vuelto con su cuaderno`),
      absence.islands && (absence.islands === 1 ? "un faro ha descubierto una isla" : `los faros han descubierto ${absence.islands} islas`),
    ].filter((text) => typeof text === "string");
    if (news.length) away.show(`Mientras no estabas: ${listText(news)}.`);
  }
  catchUp(awaySeconds(game.savedAt, Date.now(), 24 * 365));

  // --- Dónde se puede hacer clic ---
  let sent = "", sentAt = 0;
  function sendHits(now: number): void {
    if (now - sentAt < HITS_EVERY_MS) return;
    const rects = [...document.querySelectorAll<HTMLElement>("dialog[open], .paper:not([hidden]), #things button")]
      .filter((e) => getComputedStyle(e).visibility !== "hidden")
      .map((e) => e.getBoundingClientRect()).filter((r) => r.width)
      .map((r): [number, number, number, number] => [Math.floor(r.x), Math.floor(r.y), Math.ceil(r.width) + 1, Math.ceil(r.height) + 1]);
    const hits = { skyline: [Math.floor(view.top - ROLL + 2)], step: 1e5, rects };
    const text = JSON.stringify(hits);
    if (text === sent) return;
    sent = text;
    sentAt = now;
    setHits(hits);
  }

  // --- El juego ---
  const speed = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("prisa") ?? 1) : 1;
  startLoop((dt) => {
    const watched = !isHidden() && view.mode !== "rolled";
    for (const event of game.step(dt * speed, watched)) {
      if (event.type === "light") {
        scene.fogArt.open(event.cells, 1);
        for (const island of event.islands) scene.note(island.name, island);
      } else if (event.type === "back" || event.type === "crossing" || event.type === "storm") {
        const at = game.positionOf(game.s.ships[event.ship]!);
        // En reposo la vista busca sola al que llama; abierta, la lleva el jugador.
        if (view.mode !== "open") view.lookAt(at);
        if (event.type === "storm") scene.note("¡Tormenta!", at);
      } else if (!over.drifter) {
        const east = Math.random() < 0.5;
        const from = view.mid + (east ? -0.42 : 0.42) * view.width;
        const speed = event.type === "ghost" ? 26 : 9;
        over.drifter = { kind: event.type, x: wrap(from), y: view.skip + 50 + Math.random() * Math.max(20, Math.min(view.tall, 260) - 80), speed: east ? speed : -speed, left: event.type === "ghost" ? 50 : 100 };
      }
    }
  }, drawHud, (ms) => catchUp(ms / 1000));

  // --- El dibujo ---
  const resize = () => {
    scene.resize(view);
    sheet.place();
  };
  addEventListener("resize", resize);
  resize();
  scene.prepare(game);
  view.jumpTo(homePort());
  view.set("rolled");
  view.tall = TALL.rolled;
  unroll("rest");
  let last = performance.now(), wanderAt = 0;

  function paint(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const still = calm.matches;
    if (view.step(dt, sheet.open !== null || dialogOpen() || over.linking !== null || drag !== null, still)) {
      sheet.close();
      over.lens = null;
    }
    // El tiempo del catalejo solo corre con el ratón sobre el mapa.
    if (over.lens && view.overMap(view.mouse.x, view.mouse.y) && (over.lens.left -= dt) <= 0) {
      over.lens = null;
      scene.note("Se empañó el cristal", view.world(view.mouse.x, Math.min(view.mouse.y, view.height - 30)));
    }
    if (over.drifter) {
      over.drifter.x = wrap(over.drifter.x + over.drifter.speed * dt);
      if ((over.drifter.left -= dt) <= 0) over.drifter = null;
    }
    // En reposo sigue al barco que antes vuelve.
    if (view.mode === "rest" && now > wanderAt) {
      wanderAt = now + 4000;
      const out = game.s.ships.filter((s) => s.trip).sort((a, b) => game.secondsLeft(a) - game.secondsLeft(b))[0];
      if (out) view.lookAt(game.positionOf(out), true);
    }
    if (sheet.open?.type !== "course") over.plan = null;
    else if (!over.sight) over.sight = game.sight;
    scene.fogArt.follow(game.s.ships.filter((s) => s.trip && !game.isBack(s)).map((s) => game.positionOf(s)));
    scene.fogArt.step(dt, still);
    const { x, y } = view.mouse;
    const above = document.elementFromPoint(x, y);
    over.hover = above === canvas || above === null ? scene.pick(game, view, over, x, y) : null;
    canvas.style.cursor = over.lens ? "none" : drag?.moved ? "grabbing" : view.mode !== "open" ? "pointer" : over.hover?.type === "mist" || over.hover?.type === "sea" ? "crosshair" : "pointer";
    for (const mode of ["rolled", "rest", "open"] as const) app.classList.toggle(mode, view.mode === mode);
    const near = view.overMap(x, y) || (above !== null && above !== canvas && above.closest("#things, #purse, #fleet") !== null);
    app.classList.toggle("near", near);
    app.style.setProperty("--tall", `${Math.round(view.tall)}px`);
    scene.draw(now, game, view, over, still);
    drawCard(now);
    if (view.moving) sheet.place();
    sendHits(now);
  }
  startPainter(paint, () => (scene.lively || view.moving || drag?.moved || over.lens ? FPS.lively : over.drifter ? FPS.open : FPS[view.mode]));
  autosave(save, saveAlert);
  if (import.meta.env.DEV) Object.assign(window, { juego: { game, view, scene, over, sheet, atlas, yard, board, visit, openLens } });
}

start().catch((error) => {
  console.error(error);
  alerts.show("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
