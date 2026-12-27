import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import { DRYER_S, KICK_S, MARKETS, WORLD_COST } from "./balance.ts";
import { createBook, EVENT_NAMES } from "./book.ts";
import { bubbleRect, celebX, hitsOf, joins, tagRect, targetAt, type Hit, type Rect, type Target } from "./hits.ts";
import { browserStorage, inApp } from "./host.ts";
import { G, H, LINE, ROOF } from "./layout.ts";
import { headlineText, originText } from "./news.ts";
import { DOWN, INK, UP } from "./pen.ts";
import { createScene, times, type Show, type Tip } from "./scene.ts";
import { buy, nextGoal, type Goal } from "./shop.ts";
import { envAt, Game, type Env, type Event, type Item } from "./sim.ts";
import { createSound } from "./sound.ts";
import { o, upper } from "./worlds.ts";
import { colorName } from "./yarns.ts";
import { Yard } from "./yard.ts";

const SAVE_VERSION = 1;
const AWAY_NOTICE_S = 90;
const HITS_EVERY_MS = 100;
const NEWS_MS = 14_000;
const FPS = { rest: 14, near: 30, lively: 42 };
/** Tras un clic, el sitio sigue tapado un momento: el segundo clic de un doble clic no debe caer en la ventana de abajo. */
const COOLING_MS = 600;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

function paper(id: "away" | "alert" | "news") {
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
const press = paper("news");
let newsTimer = 0;
function headline(title: string, text: string, rumor = false): void {
  setText($("news-title"), title);
  $("news").classList.toggle("rumor", rumor);
  press.show(text);
  clearTimeout(newsTimer);
  newsTimer = window.setTimeout(press.hide, NEWS_MS);
}

async function start(): Promise<void> {
  const opened = await openSave({
    version: SAVE_VERSION,
    create: (data) => new Game(Math.random, data),
    dump: (current) => current.toSave(Date.now()),
    notice: alerts.show,
    ...(inApp ? {} : { storage: browserStorage }),
  });
  const { game } = opened;
  let saveFailed = false;
  const save = async () => {
    await opened.save();
    if (saveFailed) alerts.hide();
    saveFailed = false;
  };
  const saveAlert = (text: string) => {
    saveFailed = true;
    alerts.show(text);
  };
  const saveNow = () => save().catch((error) => {
    console.error(error);
    saveAlert("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  const scene = createScene($<HTMLCanvasElement>("strip"));
  let env: Env = envAt(new Date());

  const yard = new Yard(game, scene.resize());
  const sound = createSound(() => game.sound);
  let hits: Hit[] = [];
  let hover: Hit | null = null;
  let cooling: { rect: Rect; until: number }[] = [];
  let mouse = { x: -999, y: -999 };
  /** Con el botón pulsado, pasar por encima carga (o descarga) varios. */
  let sweep: { into: boolean; seen: Set<number> } | null = null;
  const known = { joined: 0, kicked: 0 };

  const dialogOpen = () => document.querySelector("dialog[open]") !== null;
  const kindOf = (item: Item) => game.here.def.kinds[item.kind]!.name;

  // --- Lo que cuenta la escena ---
  function cardFor(): Show["card"] {
    if (!hover || sweep) return null;
    const { target, rect: [x, y, w] } = hover;
    const { here } = game;
    const { def } = here;
    const top = { x: x + w / 2, y: y - 6 };
    switch (target.type) {
      case "portal": {
        const p = here.portals[target.index]!;
        return { title: `Suelta un${def.thing.fem ? "a" : ""} ${def.thing.one} en ${Math.ceil(p.left)} s`, text: p.kicks < 4 ? `Clic: una patada adelanta ${KICK_S} s` : "Ya no aguanta más patadas esta vuelta", ...top };
      }
      case "dryer": return { title: def.upgrades.secadora, text: `Cada ${DRYER_S[here.levels.secadora]} s devuelve el gemelo de algo que cuelga`, ...top };
      case "tin": return { title: "La lata", text: "Compras, mundos, noticias y tu partida", x: top.x, y: tagRect(yard)[1] - 6 };
      case "goal": {
        const goal = nextGoal(game)!;
        return { title: goal.name, text: `${goal.effect}. ${goal.can ? "Clic para comprar" : `Faltan ${formatNumber(Math.ceil(goal.price! - here.money))}`}`, ...top };
      }
      case "route": return here.route === "calle"
        ? { title: "Por la calle", text: "Rápido, pero ahí patrulla la Policía de los Pares. Clic: ir por el ducto", ...top }
        : { title: "Por el ducto", text: "Casi sin riesgo, pero tarda el triple y el precio puede cambiar. Clic: ir por la calle", ...top };
      case "bag": return { title: "Vaciar el bulto", text: "Todo vuelve al tendedero", x: top.x, y: top.y - 24 };
      case "duck": return { title: "Bajar", text: "Deja a la vista solo la cuerda", ...top };
      case "raise": return { title: "Subir", text: `${here.items.length} de ${here.slots} ${here.def.thing.many} en el tendedero`, ...top };
      case "join": return { title: `Hacer ${def.set.name}`, text: `Vale por ${def.set.pay} sueltos, y la policía lo deja pasar`, ...top };
      case "stall": {
        if (target.market < here.contacts) return null;
        const market = MARKETS[target.market]!;
        const next = target.market === here.contacts;
        return { title: market.name, text: next ? `${market.about}. ${here.money >= here.contactPrice! ? "Clic: conocer a" : "Aún no te alcanza para conocer a"} ${market.keeper}` : `Antes tienes que conocer a ${MARKETS[here.contacts]!.keeper}`, ...top };
      }
      default: return null;
    }
  }
  const describe = (item: Item) => ({ colors: upper(colorName(game.here.def.id, item.kind, item.seed)), origin: originText(game.here.def, item.seed) });

  /** Una pista a la vez, y solo mientras hace falta. */
  function tips(): Tip[] {
    const { here } = game;
    if (yard.ducked || dialogOpen() || sweep) return [];
    if (game.stopped.length || game.worlds.length > 1 || here.dropped > 60) return [];
    const ready = joins(game, yard)[0];
    if (ready && !known.joined && hover?.target.type !== "join") return [{ text: "Son gemelos: júntalos", x: ready.x, y: ready.y - 14 }];
    if (game.sales < 2 && here.idle > 0) {
      if (here.bag.length) return hover?.target.type === "stall" ? [] : [{ text: "Clic en el puesto: se lo mandas", x: yard.layout.stalls[0]!, y: G - ROOF - 6 }];
      const best = here.items.find((it) => it.set) ?? (game.sales ? undefined : here.items[0]);
      const h = best && yard.hung.get(best.id);
      if (h && !h.fly && hover?.target.type !== "item") return [{ text: "Clic: échalo al bulto", x: h.x, y: LINE - 12 }];
    }
    const goal = nextGoal(game);
    if (goal?.can && here.dropped < 40 && here.levels.portal === 0 && hover?.target.type !== "goal") {
      const [x, y, w] = tagRect(yard);
      return [{ text: "Ya te alcanza", x: x + w / 2, y: y - 2 }];
    }
    if (game.sales >= 1 && !known.kicked && here.dropped >= 5 && here.dropped < 25 && hover?.target.type !== "portal") return [{ text: "Dale una patada: sale antes", x: Math.max(100, yard.layout.portals[0]!.x), y: yard.layout.portals.at(-1)!.y - 66 }];
    return [];
  }

  // --- Lo que haces ---
  const lack = (missing: number, x: number, y: number) => {
    sound.no();
    yard.note(`Faltan ${formatNumber(Math.ceil(missing))}`, x, y, DOWN);
  };
  function bought(goal: Goal): void {
    if (goal.type === "world") {
      sound.rich();
      yard.reset(game);
      const { def } = game.here;
      headline("Mundo nuevo:", `${def.name}. ${def.rule.text}. Aquí se paga con ${def.coin.many}, y el negocio anterior queda con un encargado.`);
      book.open("mundos");
    } else sound.buy();
    void saveNow();
  }
  function pack(id: number, quiet = false): boolean | null {
    const item = game.here.find(id);
    const h = yard.hung.get(id);
    if (!item || !h) return null;
    const into = game.here.pack(id);
    if (into === null) {
      if (!quiet) {
        sound.no();
        yard.note("El bulto está lleno", h.x, LINE - 8, DOWN);
      }
    } else sound.pack(into);
    return into;
  }
  function send(market: number, x: number): void {
    const { here } = game;
    if (market >= here.contacts) {
      if (market > here.contacts) return sound.no();
      const price = here.contactPrice!;
      if (!here.meet()) return lack(price - here.money, x, G - 140);
      yard.cheer[market] = 1;
      yard.note(`${MARKETS[market]!.keeper} ya te compra`, x, G - ROOF - 16, UP, 17);
      return bought({ type: "contact" });
    }
    if (!here.bag.length) {
      sound.no();
      const all = here.items.length;
      return yard.note(all ? `Primero carga ${o(here.def) === "a" ? "alguna" : "alguno"} del tendedero` : "Aún no hay nada que vender", x, G - ROOF - 16, INK);
    }
    if (here.idle <= 0) {
      sound.no();
      return yard.note("Todas las pelusas andan fuera", x, G - ROOF - 16, DOWN);
    }
    game.send(market);
    sound.send();
  }
  function use(target: Target, [x, y, w]: Rect): void {
    const cx = x + w / 2;
    const { here } = game;
    switch (target.type) {
      case "join": {
        const event = here.join(target.id);
        if (!event) return;
        known.joined++;
        yard.on(event, game);
        sound.join();
        return yard.note(`¡Hacen ${here.def.set.name}!`, cx, y - 4, UP);
      }
      case "bag": {
        here.bag = [];
        return sound.pack(false);
      }
      case "route": {
        here.route = here.route === "calle" ? "ducto" : "calle";
        return sound.sign();
      }
      case "stall": return send(target.market, cx);
      case "portal": {
        yard.shake[target.index] = 1;
        known.kicked++;
        if (here.kick(target.index)) {
          sound.kick();
          yard.note(["¡Pum!", "¡Toma!", "¡Zas!", "¡Pof!"][Math.floor(Math.random() * 4)]!, cx + (Math.random() - 0.5) * 24, y - 2, INK);
        } else sound.no();
        return;
      }
      case "dryer": {
        yard.shake[yard.layout.portals.length] = 1;
        return sound.kick();
      }
      case "tin": {
        sound.tin();
        return book.open();
      }
      case "goal": {
        const goal = nextGoal(game)!;
        if (!buy(game, goal.goal, Math.random)) return lack(goal.price! - here.money, cx, y - 4);
        yard.note(goal.name, cx, y - 4, UP, 16);
        return bought(goal.goal);
      }
      case "celeb": {
        const celeb = game.happening?.celeb;
        if (!celeb || celeb.wants <= 0) return;
        const gift = game.gift();
        if (!gift) {
          sound.no();
          return yard.note("No tienes lo que pide", celebX(yard), LINE - 96, DOWN);
        }
        yard.give(gift.item, celebX(yard));
        yard.note(`+${formatNumber(gift.pay)}`, celebX(yard), LINE - 100, UP, 22);
        sound.rich();
        return void saveNow();
      }
      case "escape": {
        const event = game.escape(target.courier, target.how);
        if (!event || event.type !== "free") return sound.no();
        yard.on(event, game);
        return sound.escape(event.ok);
      }
      case "duck": yard.ducked = true; return sound.sign();
      case "raise": yard.ducked = false; return sound.sign();
      case "item": return;
    }
  }

  const book = createBook(game, {
    exportText: opened.exportText,
    prepareImport: opened.prepareImport,
    bought,
    poor: () => sound.no(),
    travel: (index) => {
      game.go(index);
      yard.reset(game);
      sound.tin();
    },
  });
  let focusable = false;
  const watchDialogs = () => {
    const open = dialogOpen();
    if (open === focusable) return;
    focusable = open;
    if (inApp) shell.setFocusable(open).catch(console.error);
  };
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.addEventListener("close", watchDialogs);
    new MutationObserver(watchDialogs).observe(dialog, { attributeFilter: ["open"] });
  }
  shell.onAlbum(() => {
    yard.ducked = false;
    book.open();
  });

  // --- El ratón ---
  function point(clientX: number, clientY: number): void {
    mouse = { x: clientX, y: clientY - (innerHeight - H) };
    yard.point(mouse.x, mouse.y - yard.drop, performance.now());
    if (!sweep) return;
    const hit = targetAt(hitsOf(game, yard).filter((h) => h.target.type === "item"), mouse.x, mouse.y);
    if (hit?.target.type !== "item" || sweep.seen.has(hit.target.id)) return;
    sweep.seen.add(hit.target.id);
    if (game.here.bag.includes(hit.target.id) !== sweep.into) pack(hit.target.id, true);
  }
  shell.onCursor(point);
  addEventListener("pointermove", (e) => point(e.clientX, e.clientY));
  const letGo = () => (sweep = null);
  addEventListener("pointerup", letGo);
  addEventListener("pointercancel", letGo);
  addEventListener("blur", letGo);
  addEventListener("pointerdown", (e) => {
    if (e.button) return;
    // Con la lata abierta, un clic fuera la cierra: lo recibe el propio diálogo, que tapa la página.
    const tin = $<HTMLDialogElement>("book");
    if (e.target === tin) {
      const { left, right, top, bottom } = tin.getBoundingClientRect();
      if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) tin.close();
    }
    if ((e.target as Element).closest("dialog, .paper")) return;
    point(e.clientX, e.clientY);
    const now = performance.now();
    if (cooling.some(({ rect: [x, y, w, h], until }) => until > now && mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h)) return;
    const hit = targetAt(hitsOf(game, yard), mouse.x, mouse.y);
    if (!hit) return;
    if (hit.target.type === "item") {
      const into = pack(hit.target.id);
      if (into !== null) sweep = { into, seen: new Set([hit.target.id]) };
      return;
    }
    // Lo que desaparece al pulsarlo deja su hueco tapado un momento.
    if (["join", "escape", "raise", "duck", "celeb"].includes(hit.target.type)) cooling.push({ rect: hit.rect, until: now + COOLING_MS });
    use(hit.target, hit.rect);
  });
  addEventListener("contextmenu", (e) => {
    if (!(e.target as Element).closest("textarea")) e.preventDefault();
  });

  // --- Dónde se puede hacer clic ---
  let sent = "";
  let sentAt = 0;
  function sendHits(now: number): void {
    if (!inApp || now - sentAt < HITS_EVERY_MS) return;
    const drop = innerHeight - H;
    cooling = cooling.filter((c) => c.until > now);
    const bubbles = yard.ducked ? [] : game.stopped.map((c) => bubbleRect(yard, yard.courierX(c)));
    const rects: Rect[] = [...hits.map((h) => h.rect), ...bubbles, ...cooling.map((c) => c.rect)].map(([x, y, w, h]) => [Math.round(x), Math.round(y + drop), Math.round(w), Math.round(h)]);
    for (const element of document.querySelectorAll<HTMLElement>("dialog[open], .paper:not([hidden])")) {
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width) rects.push([Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]);
    }
    const text = JSON.stringify(rects);
    if (text === sent) return;
    sent = text;
    sentAt = now;
    // No hay suelo: todo lo que se puede tocar son recuadros sueltos.
    shell.setHits({ skyline: [], step: 16, rects }).catch(console.error);
  }

  // --- Ausencias ---
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const { hung, pay } = game.away(seconds);
    yard.reset(game);
    if (seconds < AWAY_NOTICE_S || (!hung && pay < 1)) return;
    const { def } = game.here;
    const fell = hung ? `Mientras no estabas ${hung === 1 ? "cayó" : "cayeron"} ${hung} ${hung === 1 ? def.thing.one : def.thing.many}. ` : "";
    away.show(`${fell}${pay >= 1 ? `El ropavejero se llevó lo que no cabía y dejó ${formatNumber(pay)}.` : ""}`);
  }
  catchUp(awaySeconds(game.savedAt, Date.now()));

  // --- El juego ---
  function tell(event: Event): void {
    const { here } = game;
    const { def } = here;
    const { stalls } = yard.layout;
    yard.on(event, game);
    if (event.type === "ragman") yard.note(`+${formatNumber(event.pay)}`, 60 + Math.random() * 40, G - 150, INK, 13);
    else if (event.type === "drop" && event.item.kind === 5) {
      const { x } = yard.layout.portals[0]!;
      yard.note(`¡Legendario! ${kindOf(event.item)}`, Math.max(x, 130), G - 160, "#b07a00", 20);
      void saveNow();
    } else if (event.type === "sold") {
      const x = stalls[event.market]!;
      const peak = event.times >= 2;
      yard.note(`+${formatNumber(event.pay)}`, x, G - ROOF - 14, event.times >= 1 ? UP : INK, 22);
      yard.note(peak ? `¡En el pico! ${times(event.times)}` : times(event.times), x, G - ROOF - 14, event.times >= 1.05 ? UP : event.times < 0.95 ? DOWN : INK, 14);
      if (event.nose > 1 && event.times >= 1.4) yard.note(`Olfato: ${event.nose} seguidas`, x, G - ROOF - 14, "#7b4fd6", 13);
    } else if (event.type === "news" && game.news) headline("El Hilo Suelto:", headlineText(def, game.news));
    else if (event.type === "peak" && here.levels.informantes >= 2) headline("Soplo:", `${def.kinds[event.kind]!.many} llegan a su pico en dos minutos. ${MARKETS[event.market]!.name}.`, true);
    else if (event.type === "happening" && event.on) {
      const { id, kind } = game.happening!;
      const many = def.kinds[kind]!.many;
      const texts = {
        moda: `${upper(many)} están de moda 15 minutos: pagan el triple.`,
        navidad: `${upper(many)} pagan ×10 durante 8 minutos, y caen más.`,
        redada: "La Policía de los Pares ronda la calle 5 minutos. Más inspecciones, y precios más altos.",
        famoso: "Alguien asoma por el tendedero. Paga ocho veces, en mano.",
      };
      headline(`${EVENT_NAMES[id]}:`, texts[id]);
    }
  }
  let unseen = false;
  function advance(dt: number): void {
    const hidden = isHidden();
    const events = game.step(dt, env, hidden);
    if (hidden) {
      // Nadie mira: el negocio sigue, pero sin vuelos ni avisos que se acumulen.
      unseen = true;
      return;
    }
    if (unseen) {
      unseen = false;
      yard.reset(game);
    }
    for (const event of events) tell(event);
  }
  let slow = 0;
  startLoop((dt) => {
    if ((slow += dt) >= 1) {
      slow = 0;
      env = envAt(new Date());
    }
    advance(dt);
  }, () => book.draw(), (ms) => catchUp(Math.min(ms / 1000, 8 * 3600)));

  // --- El dibujo ---
  addEventListener("resize", () => yard.resize(scene.resize(), game));
  let last = performance.now();
  function paint(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    yard.still = calm.matches;
    yard.step(dt, game);
    hits = hitsOf(game, yard);
    hover = dialogOpen() ? null : targetAt(hits, mouse.x, mouse.y);
    document.documentElement.style.cursor = hover ? "pointer" : "default";
    document.documentElement.classList.toggle("ducked", yard.ducked);
    document.documentElement.classList.toggle("reading", hover?.target.type === "item" || !!game.happening?.celeb);
    scene.draw({ game, yard, hover, card: cardFor(), tips: tips() }, describe);
    sendHits(now);
  }
  const near = () => mouse.y > 90 && mouse.y < H + 40 && performance.now() - yard.mouse.at < 2500;
  startPainter(paint, () => (yard.lively || sweep ? FPS.lively : near() || game.here.couriers.length || yard.cops.show ? FPS.near : FPS.rest));
  autosave(save, saveAlert);
  if (import.meta.env.DEV) Object.assign(window, { calcetines: { game, yard, book, tell, advance, paint, run: (s: number) => { for (let i = 0; i < s * 20; i++) { advance(0.05); yard.step(0.05, game); } }, rich: (n = WORLD_COST) => game.here.earn(n), hits: () => hitsOf(game, yard) } });
}

start().catch((error) => {
  console.error(error);
  alerts.show("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
