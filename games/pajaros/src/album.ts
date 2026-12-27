import { $, formatNumber, setText } from "@testgames/core";
import { PAGE_COLORS } from "./art-scene.ts";
import { DECOR, DECOR_IDS, FOODS, PAGE_BONUS, RARITY } from "./balance.ts";
import { paintStamp } from "./scene.ts";
import { foodOffers, upgradeOffers } from "./shop.ts";
import { isNocturnal, type Env, type Game } from "./sim.ts";
import { PAGES, PER_PAGE, SPECIES, type Species } from "./species.ts";

const TABS = ["album", "puesto", "partida"] as const;
type Tab = (typeof TABS)[number];

interface Hooks {
  env: () => Env;
  exportText: () => string;
  prepareImport: (text: string) => () => Promise<void>;
  bought: () => void;
  filled: () => void;
  migrated: () => void;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element, className = ""): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  parent.append(element);
  return element;
};
const button = (parent: Element, className: string, onClick: () => void): HTMLButtonElement => {
  const element = make("button", parent, className);
  element.type = "button";
  element.addEventListener("click", onClick);
  return element;
};

/** «Solo de noche», «fin de semana»: lo que hay que saber para esperarla. */
function when(s: Species): string {
  const parts: string[] = [];
  if (s.storm) parts.push("con tormenta");
  if (s.weekend) parts.push("en fin de semana");
  if (s.onTheHour) parts.push("a la hora en punto");
  if (s.hours) parts.push(isNocturnal(s) ? "de noche" : `de ${s.hours[0]} a ${s.hours[1]} h`);
  return parts.length ? `Viene ${parts.join(", ")}` : "Viene a cualquier hora";
}

/** El cuaderno: timbres, puesto y partida. Todo lo del puesto se puede hacer también desde aquí, con teclado. */
export function createAlbum(game: Game, hooks: Hooks) {
  const dialog = $<HTMLDialogElement>("album");
  let tab: Tab = "album";
  let page = game.season;
  let chosen: Species | null = null;

  // --- Timbres ---
  const pageButtons = PAGES.map((_, i) => {
    const element = button($("pages"), "", () => {
      page = i + 1;
      chosen = null;
      draw();
    });
    element.style.setProperty("--page", PAGE_COLORS[i]!);
    return element;
  });
  const stamps = Array.from({ length: PER_PAGE }, (_, i) => {
    const root = button($("stamps"), "stamp", () => pick(speciesAt(i)));
    root.addEventListener("pointerenter", () => pick(speciesAt(i)));
    root.addEventListener("focus", () => pick(speciesAt(i)));
    const sheet = make("span", root);
    return { root, canvas: make("canvas", sheet), name: make("b", sheet), stars: make("em", sheet), hint: make("i", sheet), key: "" };
  });
  const speciesAt = (i: number): Species => SPECIES.filter((s) => s.page === page)[i]!;

  function pick(species: Species): void {
    if (chosen === species) return;
    chosen = species;
    drawDetail();
  }

  function drawDetail(): void {
    const env = hooks.env();
    const species = chosen ?? game.today(env);
    const known = game.album.get(species.id);
    paintStamp($<HTMLCanvasElement>("detail-bird"), species, known !== undefined, 208, 112, known ? 0.8 : 0);
    setText($("detail-name"), known ? species.name : "Todavía no la conoces");
    setText($("detail-sci"), known ? species.sci : `${RARITY[species.rarity].name}. Come ${species.food.map((f) => FOODS[f].name.toLowerCase()).join(" o ")}`);
    setText($("detail-note"), known ? species.note : species.hint);
    const today = species === game.today(env) ? "Hoy anda cerca. " : "";
    setText($("detail-facts"), known
      ? `${today}${RARITY[species.rarity].name}. La has visto ${known.seen === 1 ? "una vez" : `${formatNumber(known.seen)} veces`}. ${when(species)}.`
      : `${today}${when(species)}.`);
    stamps.forEach(({ root }, i) => root.setAttribute("aria-pressed", String(speciesAt(i) === species)));
  }

  function drawStamps(): void {
    const today = game.today(hooks.env()).id;
    pageButtons.forEach((element, i) => {
      const locked = i + 1 > game.season;
      const found = SPECIES.filter((s) => s.page === i + 1 && game.album.has(s.id)).length;
      setText(element, locked ? `${i + 1}. ···` : `${i + 1}. ${PAGES[i]!.name} ${found}/${PER_PAGE}`);
      element.disabled = locked;
      element.title = locked ? "Se abre al completar la página anterior" : "";
      element.setAttribute("aria-pressed", String(page === i + 1));
    });
    stamps.forEach((stamp, i) => {
      const species = speciesAt(i);
      const entry = game.album.get(species.id);
      stamp.root.classList.toggle("today", species.id === today);
      setText(stamp.name, entry ? species.name : "¿?");
      setText(stamp.stars, entry ? "★".repeat(entry.stars) + "☆".repeat(3 - entry.stars) : "");
      stamp.stars.hidden = !entry;
      setText(stamp.hint, entry ? RARITY[species.rarity].name : species.hint);
      stamp.root.setAttribute("aria-label", entry ? `${species.name}, ${entry.stars} de 3 estrellas` : `Desconocida. ${species.hint}`);
      const width = stamp.canvas.clientWidth;
      const key = `${species.id}-${!!entry}-${width}`;
      if (!width || key === stamp.key) return;
      stamp.key = key;
      paintStamp(stamp.canvas, species, !!entry, width, 78);
    });
    const migrate = $("migrate");
    migrate.hidden = !game.canMigrate;
    setText(migrate, game.season === PAGES.length ? "Cerrar el álbum: +50 % de plumas" : `Cambiar de temporada: +${PAGE_BONUS * 100} % de plumas`);
    drawDetail();
  }
  $("migrate").addEventListener("click", () => {
    if (!game.migrate()) return;
    page = game.season;
    chosen = null;
    dialog.close();
    hooks.migrated();
  });

  // --- Puesto ---
  const row = (parent: Element, onClick: () => void) => {
    const root = button(parent, "row", onClick);
    return { root, name: make("strong", root), price: make("span", root, "price"), effect: make("small", root) };
  };
  const upgradeRows = upgradeOffers(game).map(({ id }) => row($("shop-upgrades"), () => {
    if (!game.buy(id)) return;
    hooks.bought();
    draw();
  }));
  const decorRows = DECOR_IDS.map((id) => row($("shop-decor"), () => {
    if (!game.decorate(id)) return;
    hooks.bought();
    draw();
  }));
  const dishes = [0, 1, 2, 3].map((index) => {
    const root = make("div", $("shop-feeders"), "dish");
    const title = make("strong", root);
    const list = make("div", root);
    const foods = foodOffers(game, 0).map(({ food }) => button(list, "", () => {
      if (!game.feeders[index] || !game.fill(index, food)) return;
      hooks.filled();
      draw();
    }));
    return { root, title, foods };
  });

  function drawShop(): void {
    upgradeOffers(game).forEach((offer, i) => {
      const r = upgradeRows[i]!;
      setText(r.name, `${offer.name} (${offer.level})`);
      setText(r.price, offer.price ?? "listo");
      setText(r.effect, offer.effect);
      r.root.setAttribute("aria-disabled", String(!offer.can));
      r.root.classList.toggle("done", offer.price === null);
    });
    DECOR_IDS.forEach((id, i) => {
      const r = decorRows[i]!;
      const owned = game.decor.has(id);
      const { name, season, price, effect } = DECOR[id];
      const locked = !owned && !game.sells(id);
      // De lo que falta solo se insinúa la temporada siguiente, y sin decir qué es.
      r.root.hidden = locked && (season > game.season + 1 || DECOR[DECOR_IDS[i - 1]!].season === season);
      setText(r.name, locked ? "Más adornos" : name);
      setText(r.price, owned || locked ? "" : formatNumber(price));
      setText(r.effect, locked ? "Llegan con la próxima temporada" : effect);
      r.root.setAttribute("aria-disabled", String(owned || locked || game.feathers < price));
      r.root.classList.toggle("done", owned);
    });
    dishes.forEach((dish, index) => {
      const feeder = game.feeders[index];
      dish.root.hidden = !feeder;
      if (!feeder) return;
      setText(dish.title, `${index + 1}. ${FOODS[feeder.food].name}: ${feeder.left} de ${game.capacity}`);
      foodOffers(game, index).forEach((offer, i) => {
        const element = dish.foods[i]!;
        setText(element, `${offer.name} ${offer.price}`);
        element.setAttribute("aria-pressed", String(offer.current));
        element.setAttribute("aria-disabled", String(!offer.can));
      });
    });
  }

  // --- Partida ---
  const message = (text: string) => setText($("save-message"), text);
  const sound = $<HTMLInputElement>("sound");
  sound.checked = game.sound;
  sound.addEventListener("change", () => (game.sound = sound.checked));
  $("export").addEventListener("click", async () => {
    const area = $<HTMLTextAreaElement>("save-text");
    area.value = hooks.exportText();
    area.select();
    try {
      await navigator.clipboard.writeText(area.value);
      message("Copiada. Guárdala donde quieras.");
    } catch {
      message("Está seleccionada: cópiala con Ctrl+C.");
    }
  });
  let pending: { text: string; apply: () => Promise<void> } | null = null;
  const importButton = $("import");
  const forget = () => {
    pending = null;
    setText(importButton, "Importar este texto");
  };
  $("save-text").addEventListener("input", forget);
  importButton.addEventListener("click", async () => {
    const { value } = $<HTMLTextAreaElement>("save-text");
    if (pending?.text !== value) {
      try {
        pending = { text: value, apply: hooks.prepareImport(value) };
        setText(importButton, "Sí, cambiar mi partida");
        message("Sustituye a la partida actual, que queda apartada en la carpeta de datos.");
      } catch {
        forget();
        message("Ese texto no es una partida de este juego.");
      }
      return;
    }
    try {
      await pending.apply();
    } catch (error) {
      console.error(error);
      forget();
      message("No se pudo importar. Tu partida sigue igual.");
    }
  });

  // --- Pestañas ---
  function show(next: Tab): void {
    tab = next;
    for (const id of TABS) {
      const on = id === tab;
      $(`panel-${id}`).hidden = !on;
      $(`tab-${id}`).setAttribute("aria-selected", String(on));
      $(`tab-${id}`).tabIndex = on ? 0 : -1;
    }
    draw();
  }
  TABS.forEach((id, i) => {
    $(`tab-${id}`).addEventListener("click", () => show(id));
    $(`tab-${id}`).addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const next = TABS[(i + step + TABS.length) % TABS.length]!;
      show(next);
      $(`tab-${next}`).focus();
    });
  });
  $("album-close").addEventListener("click", () => dialog.close());

  function draw(): void {
    if (!dialog.open) return;
    setText($("purse"), `${formatNumber(game.feathers)} plumas`);
    if (tab === "album") drawStamps();
    else if (tab === "puesto") drawShop();
  }

  let ticks = 0;
  return {
    draw,
    /** Diez veces por segundo; con que se ponga al día dos veces basta. */
    tick(): void {
      if (dialog.open && ++ticks % 5 === 0) draw();
    },
    open(next: Tab): void {
      if (!dialog.open) {
        page = game.season;
        chosen = null;
        message("");
        dialog.showModal();
      }
      show(next);
      $(`tab-${next}`).focus();
    },
  };
}
