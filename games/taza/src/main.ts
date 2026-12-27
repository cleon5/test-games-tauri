import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter, type Hits } from "@testgames/core";
import { candle, cloth, cookieAlone, cookies, flag, medals, moka, mug, paperSheet, sachet, sponge, strawAlone, straws, sugar, SUGAR_CUBES } from "./art.ts";
import {
  ACT_IDS, ACTS, AWAY_CAP_S, BLOW, COOKIE, CUP_IDS, CUPS, DROP, ERAS, PATH_INFO, PATHS, POSO, TECHS, UPGRADE_IDS, UPGRADES,
  type ActId, type Path, type Tech, type UpgradeId,
} from "./balance.ts";
import { eraName } from "./chronicles.ts";
import { CANVAS, CUP, place, rimFront, rimTop, SCENE, skyline, type Pose } from "./layout.ts";
import { seededRandom } from "./random.ts";
import { createScene, inCup, toGrid, toScene, type Point } from "./scene.ts";
import { Game, type Happening, type Stock } from "./sim.ts";

const SAVE_VERSION = 1;
/** Ausencias más cortas producen igual, pero no merecen un resumen. */
const AWAY_NOTICE_S = 60;
const WAKE_MS = 140;
const SLEEP_MS = 1500;
const HITS_EVERY_MS = 100;
const FPS = { rest: 12, awake: 30, lively: 50 };
const LONG_HEADLINE = 82;
const HOLD_MS = 420;
const REPEAT_MS = 90;
const CLICK_PX = 8;
const WASH_ROCKETS = 22;
const LESSON_KEY = "leccion";
const PLACE_KEY = "sitio";
/** Una cada vez, y solo hasta que lo haces. */
const LESSONS: { on: ActId | UpgradeId; title: string; text: string }[] = [
  { on: "gota", title: "Hay algo vivo ahí", text: "Coge la cafetera y suelta una gota junto a la mancha. Donde moja, crece antes." },
  { on: "azucar", title: "Tiene hambre", text: "Échale un terrón cuando te lleguen las esporas." },
  { on: "soplo", title: "Y no sabe viajar", text: "Coge una pajita y sopla sobre la mancha: fundará pueblos lejos." },
];

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const isAct = (id: string): id is ActId => id in ACTS;

/** Un papelito sobre la taza que se queda hasta que lo quitas. */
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
    create: (data) => new Game(seededRandom(Math.floor(Math.random() * 2 ** 32)), data),
    dump: (current) => current.toSave(Date.now()),
    notice: alertNote,
  });
  const saveNow = () => save().catch((error) => {
    console.error(error);
    alertNote("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  // --- La mesa puesta ---
  $("cloth").innerHTML = cloth();
  $("mug").innerHTML = mug();
  $("sheet").innerHTML = paperSheet();
  const ART: Record<ActId | UpgradeId, string> = { azucar: sugar(), vela: candle(), gota: moka(), soplo: straws(), galleta: cookies() };
  for (const id of [...UPGRADE_IDS, ...ACT_IDS]) {
    $(id).innerHTML = `${ART[id]}<span class="price"></span>`;
    $(id).setAttribute("aria-label", isAct(id) ? ACTS[id].name : UPGRADES[id].name);
  }
  $("wash").querySelector(".art")!.innerHTML = sponge();
  const app = $("app");
  const scene = createScene($<HTMLCanvasElement>("cup"), game, () => calm.matches);

  let awake = false;
  let ducked = false;
  let at = Number(localStorage.getItem(PLACE_KEY) ?? 0.5);
  if (!(at >= 0 && at <= 1)) at = 0.5;
  let lesson = Number(localStorage.getItem(LESSON_KEY)) || 0;
  let mouse: Point = { x: -999, y: -999 };
  let hover: string | null = null;
  let held: { id: ActId; sticky: boolean; from: Point } | null = null;

  const pose = (): Pose => (ducked ? "ducked" : awake ? "awake" : "rest");
  const dialogOpen = () => document.querySelector("dialog[open]") !== null;

  function settle(): void {
    const { k, x, y, anchor } = place(pose(), at, innerWidth);
    $("scene").style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    app.style.setProperty("--cup-x", `${anchor}px`);
    app.classList.toggle("awake", awake);
    app.classList.toggle("ducked", ducked);
    scene.setAwake(awake);
    sentAt = -Infinity;
  }
  function wake(on: boolean): void {
    if (on === awake) return;
    awake = on;
    if (!on) hover = null;
    settle();
    draw();
  }

  /** Del ratón al lienzo de la taza, esté como esté la mesa. */
  function local({ x, y }: Point): Point {
    const box = $("cup").getBoundingClientRect();
    const k = box.width / CANVAS.w;
    return { x: (x - box.left) / k - CANVAS.left, y: (y - box.top) / k - CANVAS.top };
  }

  // --- Torpezas ---
  const learned = (id: string) => {
    if (LESSONS[lesson]?.on !== id) return;
    lesson++;
    localStorage.setItem(LESSON_KEY, String(lesson));
  };
  const gainText = (gains: Stock) => {
    const main = ERAS[game.era - 1]!.resource;
    const what = gains[main] >= 1 ? main : "esporas";
    return `+${formatNumber(gains[what])} ${what}`;
  };
  function act(id: ActId, cell: Point): boolean {
    let gains: Stock | null = null;
    if (id === "gota") {
      gains = game.drop(cell.x, cell.y);
      if (gains) scene.drip(cell);
    } else if (id === "soplo") {
      const blown = game.blow(cell.x, cell.y);
      gains = blown?.gains ?? null;
      if (blown) scene.gust(cell, blown.towns);
    } else {
      gains = game.dunk(cell.x, cell.y);
      if (gains) scene.splash(cell);
    }
    if (!gains) return false;
    const spot = toScene(cell);
    // La cafetera tapa la derecha.
    scene.gain({ x: spot.x - (id === "gota" ? 62 : 0), y: spot.y }, gainText(gains));
    scene.refresh();
    learned(id);
    draw();
    return true;
  }

  const RADIUS: Record<ActId, number> = { gota: DROP.radius, soplo: BLOW.reach, galleta: COOKIE.radius };
  /** Qué punto del dibujo va en el ratón: la gota cae desde más arriba. */
  const GRIP: Record<ActId, Point> = { gota: { x: 8, y: 176 }, soplo: { x: 8, y: 8 }, galleta: { x: 62, y: 44 } };
  function hold(id: ActId, from: Point): void {
    held = { id, sticky: false, from };
    $("held").innerHTML = id === "gota" ? moka() : id === "soplo" ? strawAlone() : cookieAlone();
    $("held").hidden = false;
    $(id).classList.add("away");
    app.classList.add("holding");
    carry();
  }
  function letGo(): void {
    if (!held) return;
    $(held.id).classList.remove("away");
    held = null;
    $("held").hidden = true;
    app.classList.remove("holding");
    scene.aimAt(null);
    draw();
  }
  function carry(): void {
    if (!held) return;
    const { k } = place("awake", at, innerWidth);
    const spot = local(mouse);
    const over = inCup(spot);
    const grip = GRIP[held.id];
    const tilt = held.id === "gota" && over ? " rotate(-24deg)" : "";
    $("held").style.transform = `translate(${mouse.x}px, ${mouse.y}px) scale(${k}) translate(${-grip.x}px, ${-grip.y}px)${tilt}`;
    scene.aimAt(over ? spot : null, RADIUS[held.id]);
  }
  /** Suelta lo que llevas donde está el ratón. */
  function release(): void {
    if (!held) return;
    const { id, sticky } = held;
    const spot = local(mouse);
    if (!inCup(spot)) return letGo();
    const done = act(id, toGrid(spot));
    // Con más cargas y en la mano, se puede seguir.
    if (!sticky || !done || game.charges[id] < 1) letGo();
  }

  for (const id of ACT_IDS) {
    $(id).addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || held || game.charges[id] < 1) return;
      e.stopPropagation();
      mouse = { x: e.clientX, y: e.clientY };
      hold(id, mouse);
    });
    // Con el teclado, cae en algún sitio de la mancha.
    $(id).addEventListener("click", (e) => {
      const cell = e.detail === 0 && game.mold.pick(1, Math.random);
      if (cell) act(id, cell);
    });
  }
  window.addEventListener("pointerdown", (e) => {
    if (ducked) {
      ducked = false;
      wake(true);
      settle();
      e.stopPropagation();
      return;
    }
    if (!held?.sticky) return;
    e.stopPropagation();
    e.preventDefault();
    mouse = { x: e.clientX, y: e.clientY };
    if (e.button === 0) release();
    else letGo();
  }, true);
  window.addEventListener("pointerup", (e) => {
    if (!held || held.sticky) return;
    mouse = { x: e.clientX, y: e.clientY };
    // Un clic corto se lo queda en la mano; arrastrar lo suelta donde caiga.
    if (Math.hypot(mouse.x - held.from.x, mouse.y - held.from.y) < CLICK_PX) held.sticky = true;
    else release();
  });
  window.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") letGo();
  });

  const shoo = () => {
    const gains = game.shoo();
    if (!gains) return;
    scene.gain({ x: 60, y: 60 }, gainText(gains));
    draw();
  };
  $("shoo").addEventListener("click", shoo);
  $("target").addEventListener("click", () => {
    if (game.spoon) shoo();
  });

  // --- Compras: un clic, una; manteniendo, seguidas ---
  for (const id of UPGRADE_IDS) {
    let timer = 0;
    const buy = () => {
      if (!game.buy(id)) return false;
      learned(id);
      draw();
      return true;
    };
    const stop = () => clearTimeout(timer);
    $(id).addEventListener("click", buy);
    $(id).addEventListener("pointerdown", () => {
      const again = () => {
        if (buy()) timer = window.setTimeout(again, REPEAT_MS);
      };
      timer = window.setTimeout(again, HOLD_MS);
    });
    for (const type of ["pointerup", "pointerleave", "pointercancel"]) $(id).addEventListener(type, stop);
  }

  // --- Técnicas ---
  let hung = "";
  function hangTags(): void {
    const key = game.branch.map((t) => t.id).join();
    if (key === hung) return;
    hung = key;
    const { branch } = game;
    $("tags").replaceChildren(...branch.flatMap((tech, i) => {
      const dx = (i - (branch.length - 1) / 2) * 126;
      const top = Math.round(rimFront(dx) + 9);
      const string = document.createElement("div");
      string.className = "string";
      Object.assign(string.style, { left: `${CUP.x + dx}px`, top: `${top - 9}px` });
      const tag = document.createElement("button");
      tag.type = "button";
      tag.id = `tag-${tech.id}`;
      tag.innerHTML = "<span></span><b></b>";
      tag.firstElementChild!.textContent = tech.name;
      Object.assign(tag.style, { left: `${CUP.x + dx - 58}px`, top: `${top}px` });
      tag.addEventListener("click", () => {
        if (game.learn(tech)) draw();
      });
      return [tag, string];
    }));
  }

  // --- Caminos ---
  PATHS.forEach((path, i) => {
    const dx = (i - 1) * 158;
    const button = document.createElement("button");
    button.type = "button";
    button.id = `flag-${path}`;
    button.className = `flag ${path}`;
    button.innerHTML = `${flag(path)}<span>${PATH_INFO[path].name}</span>`;
    Object.assign(button.style, { left: `${CUP.x + dx - 66}px`, top: `${rimTop(dx - 58) - 92}px` });
    button.addEventListener("click", () => {
      if (!game.advance(path)) return;
      hover = null;
      scene.refresh();
      draw();
      void saveNow();
    });
    $("flags").append(button);
  });

  // --- Cuadernos: el periódico y la carta de tazas ---
  const [paper, menu] = [$<HTMLDialogElement>("paper"), $<HTMLDialogElement>("menu")];
  function openDialog(dialog: HTMLDialogElement): void {
    if (dialogOpen()) return;
    letGo();
    ducked = false;
    wake(true);
    settle();
    dialog.showModal();
    // Con un papel abierto la franja acepta el teclado; al cerrarlo, vuelve a quien lo tenía.
    shell.setFocusable(true).catch(console.error);
  }
  for (const dialog of [paper, menu]) {
    dialog.addEventListener("close", () => {
      shell.setFocusable(false).catch(console.error);
      sentAt = -Infinity;
    });
    $(`${dialog.id}-close`).addEventListener("click", () => dialog.close());
  }

  function item(tag: string, ...parts: [tag: string, text: string][]): HTMLElement {
    const element = document.createElement(tag);
    for (const [name, text] of parts) element.append(Object.assign(document.createElement(name), { textContent: text }));
    return element;
  }
  function openPaper(): void {
    setText($("paper-date"), `${dateline()}. Taza número ${game.legends.length + 1}`);
    $("stories").replaceChildren(...[...game.news].reverse().map((s) => item("li", ["span", `Año ${s.year}`], ["p", s.text])));
    const bonus = Math.round(game.posos * POSO.produce * 100);
    setText($("posos"), game.legends.length
      ? `Quedan ${game.posos} posos de otras tazas: todo rinde un ${bonus} % más.`
      : "Todavía no se ha ido nadie al espacio. Cuando laves la taza, quien viva en ella quedará aquí.");
    $("legends").replaceChildren(...[...game.legends].reverse().map((l) =>
      item("li", ["b", l.name], ["p", `${l.fate} Vivió ${formatNumber(l.years)} años y dejó ${l.posos} posos.`])));
    $<HTMLTextAreaElement>("save-text").value = "";
    setText($("save-message"), "");
    openDialog(paper);
  }
  $("news").addEventListener("click", openPaper);
  shell.onAlbum(openPaper);
  $("export").addEventListener("click", () => {
    const area = $<HTMLTextAreaElement>("save-text");
    area.value = exportText();
    area.select();
    navigator.clipboard.writeText(area.value)
      .then(() => setText($("save-message"), "Copiada."))
      .catch(() => setText($("save-message"), "Selecciónala y cópiala con Ctrl+C."));
  });
  let pending: { text: string; apply: () => Promise<void> } | null = null;
  $("import").addEventListener("click", () => {
    const { value } = $<HTMLTextAreaElement>("save-text");
    if (pending?.text === value) {
      pending.apply().catch((error) => {
        console.error(error);
        setText($("save-message"), "No se pudo guardar. Tu partida sigue como estaba.");
      });
      return;
    }
    try {
      pending = { text: value, apply: prepareImport(value) };
      setText($("save-message"), "Sustituye a la taza de ahora, que se aparta en la carpeta de datos. Pulsa otra vez para confirmar.");
    } catch {
      pending = null;
      setText($("save-message"), "Ese texto no es una partida.");
    }
  });

  for (const cup of CUP_IDS) {
    const button = item("button", ["b", CUPS[cup].name], ["span", CUPS[cup].rule]) as HTMLButtonElement;
    button.type = "button";
    button.insertAdjacentHTML("afterbegin", sachet(cup));
    button.addEventListener("click", () => {
      const from = Array.from({ length: WASH_ROCKETS }, () => game.mold.pick(4, Math.random)).filter((p) => p !== null);
      const legend = game.wash(cup);
      if (!legend) return;
      menu.close();
      scene.wash(from, cup);
      scene.refresh();
      draw();
      void saveNow();
    });
    $("sachets").append(button);
  }
  $("wash").addEventListener("click", () => {
    const gain = game.worthPosos;
    setText($("menu-text"), `Esta civilización deja ${gain} posos en el fondo: todo rendirá un ${Math.round(gain * POSO.produce * 100)} % más, para siempre. Lo demás se va por el desagüe. Elige la siguiente taza:`);
    openDialog(menu);
  });

  $("duck").addEventListener("click", () => {
    ducked = true;
    awake = false;
    hover = null;
    letGo();
    settle();
  });

  // --- El asa mueve la mesa a lo ancho ---
  $("handle").addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const [from, was] = [e.clientX, place("awake", at, innerWidth).anchor / innerWidth];
    $("handle").setPointerCapture(e.pointerId);
    app.classList.add("dragging");
    const move = (m: PointerEvent) => {
      at = Math.max(0, Math.min(1, was + (m.clientX - from) / innerWidth));
      settle();
    };
    const stop = () => {
      app.classList.remove("dragging");
      $("handle").removeEventListener("pointermove", move);
      localStorage.setItem(PLACE_KEY, String(at));
    };
    $("handle").addEventListener("pointermove", move);
    $("handle").addEventListener("lostpointercapture", stop, { once: true });
  });

  // --- La ficha de lo que hay bajo el ratón ---
  type Card = { title: string; joke?: string; text: string; foot?: string };
  function cardFor(id: string): Card | null {
    if (id === "azucar" || id === "vela") {
      const price = game.price(id);
      return {
        title: `${UPGRADES[id].name}${game.levels[id] ? ` ${game.levels[id]}` : ""}`,
        text: UPGRADES[id].effect,
        foot: game.stock.esporas >= price ? "Mantén pulsado para echar más" : `Faltan ${formatNumber(price - game.stock.esporas)} esporas`,
      };
    }
    if (isAct(id)) {
      const left = game.charges[id] < 1 ? Math.ceil((1 - game.charges[id]) * game.recharge(id)) : 0;
      const wait = left > 90 ? `${Math.ceil(left / 60)} minutos` : `${left} s`;
      return { title: ACTS[id].name, text: ACTS[id].effect, foot: left ? `Vuelve en ${wait}` : "Cógela y suéltala en la taza" };
    }
    if (id.startsWith("tag-")) {
      const tech = TECHS.find((t) => `tag-${t.id}` === id)!;
      return { title: tech.name, joke: tech.joke, text: tech.effect, foot: tagFoot(tech) };
    }
    if (id.startsWith("flag-")) {
      const path = id.slice(5) as Path;
      const tech = TECHS.find((t) => t.era === game.era + 1 && t.path === path)!;
      return { title: `Camino ${PATH_INFO[path].name.toLowerCase()}`, text: PATH_INFO[path].effect, foot: `Abre «${tech.name}»: ${tech.effect.charAt(0).toLowerCase()}${tech.effect.slice(1)}` };
    }
    if (id === "handle") return { title: "El asa", text: "Arrástrala para llevar la mesa a otro lado de la pantalla." };
    return null;
  }
  function tagFoot(tech: Tech): string {
    if (game.techs.has(tech.id)) return "Ya la conocen";
    const { resource } = ERAS[tech.era - 1]!;
    const missing = game.techPrice(tech) - game.stock[resource];
    if (!game.isOpen(tech)) return `Antes tienen que descubrir «${game.branch[0]!.name}»`;
    return missing > 0 ? `Faltan ${formatNumber(missing)} de ${resource}` : "Clic para descubrirla";
  }
  for (const element of document.querySelectorAll<HTMLElement>(".thing, #handle, #tags, #flags")) {
    element.addEventListener("pointerover", (e) => (hover = (e.target as Element).closest<HTMLElement>("[id^=tag-], [id^=flag-], .thing, #handle")?.id ?? null));
    element.addEventListener("pointerout", () => (hover = null));
    element.addEventListener("focusin", (e) => (hover = (e.target as HTMLElement).id));
    element.addEventListener("focusout", () => (hover = null));
  }

  let cardKey = "";
  function drawCard(): void {
    const quiet = held || game.spoon || scene.washing || dialogOpen();
    const tip = !hover && !quiet ? LESSONS[lesson] : undefined;
    const id = quiet ? null : (hover ?? tip?.on ?? null);
    const card = id && (hover ? cardFor(id) : tip!);
    const key = card ? id + JSON.stringify(card) : "";
    if (key === cardKey) return;
    cardKey = key;
    $("card").replaceChildren();
    if (!id || !card) return;
    const lines = item("div", ["b", card.title], ...("joke" in card && card.joke ? [["i", card.joke] as [string, string]] : []), ["p", card.text], ...("foot" in card && card.foot ? [["u", card.foot] as [string, string]] : []));
    $("card").append(...lines.childNodes);
    const { offsetLeft, offsetTop, offsetWidth } = $(id);
    const left = Math.max(292, Math.min(SCENE.w - 256, offsetLeft + offsetWidth / 2 - 126));
    Object.assign($("card").style, { left: `${left}px`, bottom: `${SCENE.h - offsetTop + 12}px` });
  }

  // --- El periódico de la mesa ---
  const dateline = () => `Año ${game.year} después ${CUPS[game.cup].after}. Era ${game.era === 5 ? "de los" : game.era === 4 ? "de la" : "de las"} ${eraName(game.era)}`;
  const rate = (n: number) => (n < 100 ? n.toFixed(1).replace(".", ",") : formatNumber(n));
  let headline = "";
  let quoted = "";
  function drawNews(): void {
    const story = game.news.at(-1);
    if (story && story.text !== headline) {
      const first = headline === "";
      headline = story.text;
      setText($("headline"), headline);
      $("headline").classList.toggle("long", headline.length > LONG_HEADLINE);
      if (!first) {
        $("news").classList.remove("extra");
        void $("news").offsetWidth;
        $("news").classList.add("extra");
      }
    }
    setText($("dateline"), dateline());
    const { known, goal } = game;
    if (known.join() !== quoted) {
      quoted = known.join();
      $("quotes").replaceChildren(...known.map((r) => {
        const quote = item("span", ["span", r.charAt(0).toUpperCase() + r.slice(1)], ["b", ""], ["em", ""]);
        quote.id = `quote-${r}`;
        return quote;
      }));
    }
    const rates = game.rates();
    for (const r of known) {
      const quote = $(`quote-${r}`);
      quote.className = `quote${r === goal.resource ? " main" : ""}`;
      setText(quote.children[1] as HTMLElement, formatNumber(game.stock[r]));
      setText(quote.children[2] as HTMLElement, `+${rate(rates[r] * (game.party > 0 ? 2 : 1))}/s`);
    }
    const percent = (n: number) => Math.floor(n * 100 + 1e-9);
    const what = goal.last ? "Para despegar" : `Para llegar a ${eraName(game.era + 1)}`;
    setText($("forecast"), goal.ready
      ? goal.last ? "Los cohetes esperan. Falta que alguien lave la taza." : "La era siguiente está lista: clava una bandera en la taza."
      : `${what}: ${Math.min(percent(goal.share), percent(goal.need))} de ${percent(goal.need)} % de taza y ${formatNumber(Math.min(game.stock[goal.resource], goal.cost))} de ${formatNumber(goal.cost)} de ${goal.resource}`);
  }

  let shownMedals = -1;
  function draw(): void {
    drawNews();
    const { goal } = game;
    document.getElementById("gild")!.setAttribute("stroke-dasharray", `${(goal.progress * 100).toFixed(1)} 100`);
    if (game.legends.length !== shownMedals) {
      shownMedals = game.legends.length;
      document.getElementById("medals")!.innerHTML = medals(shownMedals);
    }
    const busy = scene.washing;
    $("flags").hidden = busy || !goal.ready || goal.last;
    $("wash").hidden = busy || !goal.ready || !goal.last;
    $("shoo").hidden = game.spoon?.phase !== "comes";
    hangTags();
    for (const tech of game.branch) {
      const tag = $(`tag-${tech.id}`);
      const own = game.techs.has(tech.id);
      const open = game.isOpen(tech);
      const can = open && !own && game.stock[ERAS[tech.era - 1]!.resource] >= game.techPrice(tech);
      tag.className = `tag${own ? " own" : can ? " can" : open ? "" : " shut"}`;
      setText(tag.lastElementChild as HTMLElement, own ? "Hecho" : formatNumber(game.techPrice(tech)));
    }
    for (const id of UPGRADE_IDS) {
      const price = game.price(id);
      $(id).classList.toggle("can", game.stock.esporas >= price);
      setText($(id).lastElementChild as HTMLElement, formatNumber(price));
    }
    const cubes = Math.min(SUGAR_CUBES, 1 + Math.floor(Math.sqrt(game.levels.azucar) * 1.2));
    [...$("azucar").querySelectorAll(".cube")].forEach((c, i) => c.classList.toggle("on", i < cubes));
    $("vela").style.setProperty("--heat", String(0.6 + Math.min(0.9, game.levels.vela * 0.05)));
    for (const id of ACT_IDS) {
      const pips = $(id).lastElementChild!;
      if (pips.childElementCount !== ACTS[id].max) pips.innerHTML = '<i class="pip"></i>'.repeat(ACTS[id].max);
      [...pips.children].forEach((pip, i) => pip.classList.toggle("on", game.charges[id] >= i + 1));
      $(id).classList.toggle("empty", game.charges[id] < 1);
    }
    drawCard();
  }

  // --- Dónde se puede hacer clic ---
  let hits: Hits = { skyline: [], step: 1, rects: [] };
  let sent = "";
  let sentAt = -Infinity;
  function sendHits(now: number): void {
    if (now - sentAt < HITS_EVERY_MS) return;
    sentAt = now;
    const rects: Hits["rects"] = [];
    const solid = ducked ? ".note" : awake ? "#news, .thing, #handle, #duck, .flag, #wash, #shoo, .note, dialog[open]" : "#news, .thing, #handle, .flag, #wash, #shoo, .note";
    for (const element of document.querySelectorAll<HTMLElement>(solid)) {
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width) rects.push([Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]);
    }
    hits = { ...skyline(pose(), at, innerWidth, innerHeight), rects };
    const text = JSON.stringify(hits);
    if (text === sent) return;
    sent = text;
    shell.setHits(hits).catch(console.error);
  }
  const over = ({ x, y }: Point): boolean =>
    x >= 0 && x < innerWidth && y < innerHeight &&
    (y >= (hits.skyline[Math.floor(x / hits.step)] ?? Infinity) || hits.rects.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h));

  let overSince = 0;
  let awayUntil = 0;
  function watch(now: number): void {
    if (ducked) return;
    const { k, x, y } = place("awake", at, innerWidth);
    const near = awake && mouse.x > x - 30 && mouse.x < x + SCENE.w * k + 30 && mouse.y > innerHeight + y + 20;
    if (held || dialogOpen() || app.classList.contains("dragging") || near || over(mouse)) {
      overSince ||= now;
      awayUntil = now + SLEEP_MS;
      if (now - overSince >= WAKE_MS) wake(true);
    } else {
      overSince = 0;
      if (now >= awayUntil) {
        if (held) letGo();
        wake(false);
      }
    }
  }
  const point = (x: number, y: number) => {
    mouse = { x, y };
    carry();
  };
  shell.onCursor(point);
  window.addEventListener("pointermove", (e) => point(e.clientX, e.clientY));
  window.addEventListener("resize", () => {
    settle();
    scene.resize();
  });

  // --- Ausencias ---
  let absence = { stories: 0, esporas: 0, other: 0, resource: "cultura" };
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const { gains, stories } = game.away(seconds);
    scene.refresh();
    if (seconds < AWAY_NOTICE_S) return;
    if ($("away").hidden) absence = { stories: 0, esporas: 0, other: 0, resource: "cultura" };
    const { resource } = game.goal;
    const same = absence.resource === resource;
    absence = {
      stories: absence.stories + stories,
      esporas: absence.esporas + gains.esporas,
      other: (same ? absence.other : 0) + (resource === "esporas" ? 0 : gains[resource]),
      resource,
    };
    const { other } = absence;
    const got = [`+${formatNumber(absence.esporas)} esporas`, ...(other >= 1 ? [`+${formatNumber(other)} de ${resource}`] : [])].join(" y ");
    const news = absence.stories ? ` El periódico trae ${absence.stories === 1 ? "una crónica" : `${absence.stories} crónicas`}.` : "";
    awayNote(`Mientras no estabas: ${got}.${news}`);
  }

  function react(happened: Happening[]): void {
    for (const h of happened) {
      if (h.type === "pulse" || h.type === "crumbled") scene.refresh();
      else if (h.type === "war") scene.war(h);
      else if (h.type === "bloom") scene.bloom(h);
      else if (h.type === "sip") {
        scene.sip();
        scene.refresh();
      } else if (h.type === "spoon") {
        scene.spoon(h.phase);
        scene.refresh();
      }
    }
  }

  settle();
  catchUp(awaySeconds(game.savedAt, Date.now(), AWAY_CAP_S / 3600));
  startLoop((dt) => {
    const happened = game.step(dt);
    if (!isHidden()) react(happened);
    else if (happened.length) scene.refresh();
  }, draw, (ms) => catchUp(Math.min(ms / 1000, AWAY_CAP_S)));
  startPainter((now) => {
    watch(now);
    carry();
    sendHits(now);
    scene.draw(now);
  }, () => (scene.lively || held ? FPS.lively : awake ? FPS.awake : FPS.rest));
  autosave(save, alertNote);
  if (import.meta.env.DEV) Object.assign(window, { taza: { game, scene, react, draw } });
}

start().catch((error) => {
  console.error(error);
  alertNote("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
