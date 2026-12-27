import { $, formatNumber, setText } from "@testgames/core";
import { HOLE, machine, portrait, vortex, ware } from "./art-scene.ts";
import { DAY_BOOST, EVENTS } from "./balance.ts";
import { headlineText } from "./news.ts";
import { patch } from "./pen.ts";
import { buy, offers, type Goal, type Offer } from "./shop.ts";
import type { Game } from "./sim.ts";
import { upper, WORLDS } from "./worlds.ts";

export type Tab = "compras" | "mundos" | "noticias" | "partida";
const TABS: Tab[] = ["compras", "mundos", "noticias", "partida"];
export const EVENT_NAMES = { moda: "Moda pasajera", navidad: "Temporada navideña", redada: "Redada", famoso: "Cliente famoso" } as const;

interface Options {
  exportText: () => string;
  prepareImport: (text: string) => () => Promise<void>;
  bought: (goal: Goal) => void;
  poor: () => void;
  travel: (index: number) => void;
}

function icon(size: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const ratio = (devicePixelRatio || 1) * 1.5;
  canvas.width = canvas.height = size * ratio;
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.ariaHidden = "true";
  const c = canvas.getContext("2d")!;
  c.scale(ratio, ratio);
  c.translate(size / 2, size / 2);
  paint(c);
  return canvas;
}
const add = (parent: HTMLElement, tag: string, className = ""): HTMLElement => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  parent.append(element);
  return element;
};

/** La lata abierta: compras, mundos, noticias y la partida. */
export function createBook(game: Game, options: Options) {
  const dialog = $<HTMLDialogElement>("book");
  let tab: Tab = "compras";
  let news: string[] = [];

  function show(next: Tab): void {
    tab = next;
    for (const id of TABS) {
      $(`tab-${id}`).setAttribute("aria-selected", String(id === tab));
      $(`tab-${id}`).tabIndex = id === tab ? 0 : -1;
      $(`panel-${id}`).hidden = id !== tab;
    }
    draw();
  }
  TABS.forEach((id, i) => {
    $(`tab-${id}`).addEventListener("click", () => show(id));
    $(`tab-${id}`).addEventListener("keydown", (e) => {
      const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!move) return;
      const next = TABS[(i + move + TABS.length) % TABS.length]!;
      show(next);
      $(`tab-${next}`).focus();
    });
  });
  $("book-close").addEventListener("click", () => dialog.close());

  // --- Compras ---
  let rows: { key: string; row: HTMLButtonElement; price: HTMLElement; level: HTMLElement; effect: HTMLElement }[] = [];
  let rowsKey = "";
  function drawShop(): void {
    const list = offers(game);
    const key = `${game.here.def.id}|${list.map((it) => it.name).join()}`;
    if (key !== rowsKey) {
      rowsKey = key;
      const shelf = $("shelf");
      shelf.replaceChildren();
      rows = list.map((offer) => {
        const row = add(shelf, "button", "tag") as HTMLButtonElement;
        row.type = "button";
        row.append(icon(54, (c) => { c.scale(1.12, 1.12); paintGoal(c, offer); }));
        const text = add(row, "span", "text");
        add(text, "strong").textContent = offer.name;
        const effect = add(text, "small");
        const foot = add(row, "span", "foot");
        const price = add(foot, "b");
        const level = add(foot, "span", "pips");
        row.addEventListener("click", () => {
          if (row.getAttribute("aria-disabled") === "true") return options.poor();
          if (buy(game, offer.goal, Math.random)) options.bought(offer.goal);
          draw();
        });
        return { key: offer.name, row, price, level, effect };
      });
    }
    list.forEach((offer, i) => {
      const { row, price, level, effect } = rows[i]!;
      setText(price, offer.price === null ? "Listo" : formatNumber(offer.price));
      const steps = offer.steps?.join() ?? offer.level;
      if (level.dataset.steps !== steps) {
        level.dataset.steps = steps;
        level.setAttribute("aria-label", offer.level);
        level.replaceChildren();
        if (offer.steps) for (let n = 0; n < offer.steps[1]; n++) add(level, "i", n < offer.steps[0] ? "on" : "");
        else add(level, "span").textContent = offer.level;
      }
      setText(effect, offer.effect);
      row.setAttribute("aria-disabled", String(!offer.can));
      row.classList.toggle("done", offer.price === null);
      row.style.setProperty("--done", offer.price === null ? "0" : Math.min(1, game.here.money / offer.price).toFixed(3));
    });
  }
  function paintGoal(c: CanvasRenderingContext2D, { goal }: Offer): void {
    const world = game.here.def.id;
    if (goal.type === "upgrade") ware(c, goal.id, world);
    else if (goal.type === "contact") portrait(c, game.here.contacts);
    else {
      c.scale(1.25, 1.25);
      vortex(c, game.nextWorld?.id ?? world);
    }
  }

  // --- Mundos ---
  let worldsKey = "";
  function drawWorlds(): void {
    const key = `${game.current}|${game.worlds.length}|${game.canOpen}`;
    if (key !== worldsKey) {
      worldsKey = key;
      const list = $("worlds");
      list.replaceChildren();
      WORLDS.forEach((def, i) => {
        const open = i < game.worlds.length;
        const next = i === game.worlds.length;
        const card = add(list, "article", open ? "world" : "world closed");
        card.append(icon(74, (c) => {
          c.translate(0, 31);
          if (!open && !next) c.filter = "grayscale(1) opacity(.45)";
          patch(c, (p) => machine(p, def.id, false));
          c.translate(0, HOLE.y);
          vortex(c, def.id);
        }));
        const text = add(card, "div");
        add(text, "h2").textContent = open || next ? def.name : "¿?";
        add(text, "p").textContent = open || next ? `${def.rule.text}. Se paga con ${def.coin.many}` : "Primero hay que abrir el anterior";
        const status = add(card, "p", "status");
        status.dataset.world = String(i);
        if (i === game.current) add(card, "span", "here").textContent = "Estás aquí";
        else if (open || next) {
          const go = add(card, "button", "primary") as HTMLButtonElement;
          go.type = "button";
          go.textContent = open ? "Ir" : "Abrir";
          if (next) go.setAttribute("aria-disabled", String(!game.canOpen));
          go.addEventListener("click", () => {
            if (open) options.travel(i);
            else if (!game.canOpen) return options.poor();
            else if (game.open()) options.bought({ type: "world" });
            draw();
          });
        }
      });
    }
    for (const status of $("worlds").querySelectorAll<HTMLElement>(".status")) {
      const i = Number(status.dataset.world);
      const world = game.worlds[i];
      if (world) {
        const rate = i === game.current ? "" : ` · tu encargado saca ${formatNumber(world.deputyRate(game.fame) * 3600)} por hora`;
        setText(status, `${formatNumber(world.money)} ${world.def.coin.many}${rate}`);
      } else if (i === game.worlds.length) {
        const last = game.worlds.at(-1)!;
        setText(status, `${formatNumber(Math.min(last.money, game.worldPrice))} de ${formatNumber(game.worldPrice)} ${last.def.coin.many}`);
      } else setText(status, "");
    }
  }

  // --- Noticias ---
  function drawNews(): void {
    const { here } = game;
    const { def } = here;
    const now = game.news ? headlineText(def, game.news) : "Todo tranquilo. Demasiado.";
    const event = game.happening;
    const minutes = (s: number) => `${Math.max(1, Math.ceil(s / 60))} min`;
    const many = event ? def.kinds[event.kind]!.many : "";
    const lines: [string, string][] = [
      ["La moda de hoy", `${upper(def.kinds[game.dayKind(game.env)]!.many)}: ×${String(DAY_BOOST).replace(".", ",")} todo el día`],
      ["Ahora mismo", event
        ? `${EVENT_NAMES[event.id]}, quedan ${minutes(event.left)}. ${event.id === "moda" ? `${upper(many)} pagan ×${EVENTS.moda.boost}` : event.id === "navidad" ? `${upper(many)} pagan ×${EVENTS.navidad.boost}` : event.id === "redada" ? "Más inspecciones, y precios más altos" : "Mira quién asoma por el tendedero"}`
        : here.levels.informantes >= 3 ? `Dicen que viene: ${EVENT_NAMES[game.nextEvent].toLowerCase()}, en ${minutes(game.eventIn)}` : "Nada fuera de lo común"],
    ];
    if (here.levels.informantes >= 3) lines.push(["La hora que viene", headlineText(def, game.nextNews)]);
    lines.push(["Tu olfato", game.nose ? `${game.nose} ${game.nose === 1 ? "venta buena seguida" : "ventas buenas seguidas"}: todo se paga ${Math.round((game.noseBonus - 1) * 100)}\u00a0% mejor. Vender por debajo de ×1 lo pierde` : "Vende por encima de ×1,4 varias veces seguidas y todo se pagará mejor"]);
    lines.push(["Tu carrera", `${formatNumber(game.sales)} ${game.sales === 1 ? "envío" : "envíos"}. El mejor, ${formatNumber(game.best)}. Legendarios: ${here.legends}`]);
    const next = [now, ...lines.flat()];
    if (next.join() === news.join()) return;
    news = next;
    setText($("headline"), now);
    const notes = $("notes");
    notes.replaceChildren();
    for (const [title, text] of lines) {
      const item = add(notes, "div");
      add(item, "dt").textContent = title;
      add(item, "dd").textContent = text;
    }
  }

  // --- Partida ---
  $<HTMLInputElement>("sound").addEventListener("change", (e) => (game.sound = (e.target as HTMLInputElement).checked));
  const message = (text: string) => setText($("save-message"), text);
  const area = $<HTMLTextAreaElement>("save-text");
  let pending: (() => Promise<void>) | null = null;
  const unarm = () => {
    pending = null;
    $("import").textContent = "Importar este texto";
  };
  area.addEventListener("input", unarm);
  $("export").addEventListener("click", () => {
    unarm();
    area.value = options.exportText();
    area.select();
    navigator.clipboard.writeText(area.value).then(() => message("Copiada."), () => message("Selecciona el texto y cópialo con Ctrl+C."));
  });
  $("import").addEventListener("click", () => {
    if (pending) {
      pending().catch((error) => {
        console.error(error);
        unarm();
        message("No se pudo importar. Tu partida sigue igual.");
      });
      return;
    }
    try {
      pending = options.prepareImport(area.value);
      $("import").textContent = "Sí, reemplazar mi partida";
      message("Tu partida actual quedará apartada en la carpeta de datos. Pulsa otra vez para confirmar.");
    } catch (error) {
      console.error(error);
      message("Ese texto no es una partida de este juego.");
    }
  });

  function draw(): void {
    if (!dialog.open) return;
    setText($("purse"), `${formatNumber(game.here.money)} ${game.here.def.coin.many}`);
    if (tab === "compras") drawShop();
    else if (tab === "mundos") drawWorlds();
    else if (tab === "noticias") drawNews();
    else $<HTMLInputElement>("sound").checked = game.sound;
  }
  return {
    open(next: Tab = tab): void {
      if (!dialog.open) dialog.showModal();
      message("");
      unarm();
      show(next);
    },
    draw,
  };
}
