import { formatNumber } from "@testgames/core";
import { CREATURE_ART, GOODS_ART, RELIC_ART, SHIP_ART, WONDER_ART } from "./art.ts";
import { ERA_SHARE, GOLD_PER_LEGEND, LEGACIES, LEGACY_IDS, UPGRADE_IDS, UPGRADES, type UpgradeId } from "./balance.ts";
import { art, h, percent, priceTag } from "./dom.ts";
import { copyWorld } from "./draw-map.ts";
import { H, W, type Point } from "./grid.ts";
import type { Sketch } from "./pen.ts";
import { printWorld } from "./print.ts";
import type { Game, PastEra, TreasureMap } from "./sim.ts";
import { CREATURES, RELICS, WONDERS } from "./wonders.ts";
import { KINDS } from "./world.ts";

/** El mapa pintado de este mundo, sin niebla, y la niebla aparte. */
export type MapArt = () => Promise<{ map: ImageBitmap; fog: OffscreenCanvas; scale: number }>;

export interface AtlasOptions {
  game: Game;
  map: MapArt;
  changed: () => void;
  /** Guarda este mapa y empieza otra era. */
  leave: () => void;
  exportText: () => string;
  prepareImport: (text: string) => () => Promise<void>;
  pin: (map: TreasureMap) => void;
  /** Lleva la vista a ese punto del mapa. */
  goTo: (at: Point) => void;
}

const UPGRADE_ART: Record<UpgradeId, Sketch> = { velas: ["~mM9 29V3", "bM10 4c9 2 16 8 17 18-6 2-12 2-17 1z", "~rM11 13q7 0 13 3"], cartografos: RELIC_ART.mapa!, bodega: GOODS_ART.madera!, barco: SHIP_ART, mercantes: GOODS_ART.especias! };

/** El trozo de costa de un mapa del tesoro, en sepia y con su X. */
export function treasureArt(map: TreasureMap, source: MapArt, zoom: number): HTMLCanvasElement {
  const [w, tall] = [132, 84], dpr = Math.max(1, devicePixelRatio);
  const canvas = h("canvas", { class: "treasure", width: w * zoom * dpr, height: tall * zoom * dpr, style: `width:${w * zoom}px;height:${tall * zoom}px`, role: "img", "aria-label": "Trozo de costa con una X" });
  const c = canvas.getContext("2d")!;
  c.scale(dpr, dpr);
  source().then(({ map: from, scale }) => {
    c.filter = "sepia(.85) contrast(.95) brightness(1.06)";
    copyWorld(c, from, scale, map.cx - w / 2, map.cy - tall / 2, w, tall, 0, 0, zoom);
    c.filter = "none";
    // La X, donde toca dentro del trozo
    let dx = map.x - map.cx;
    if (dx > W / 2) dx -= W;
    if (dx < -W / 2) dx += W;
    const [x, y, r] = [(dx + w / 2) * zoom, (map.y - map.cy + tall / 2) * zoom, 4.5 * zoom];
    c.lineCap = "round";
    for (const [width, color] of [[3.4 * zoom, "#1b1a33"], [1.8 * zoom, "#d23a22"]] as const) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x - r, y - r);
      c.lineTo(x + r, y + r);
      c.moveTo(x + r, y - r);
      c.lineTo(x - r, y + r);
      c.stroke();
    }
  }).catch(console.error);
  return canvas;
}

const head = (id: string | null, title: string, close: () => void) => h("header", {}, h("h2", id ? { id } : {}, title), h("button", { class: "cross", type: "button", "aria-label": "Cerrar", click: close }, "×"));

/** El astillero: lo que se compra y las rutas que hay. */
export function createYard(dialog: HTMLDialogElement, { game, changed }: Pick<AtlasOptions, "game" | "changed">) {
  let shown = "";
  const close = () => dialog.close();
  function draw(): void {
    if (!dialog.open) return;
    const { s } = game;
    const state = JSON.stringify([UPGRADE_IDS.map((id) => [s.levels[id], game.priceOf(id) && game.can(game.priceOf(id)!)]), s.routes.length, Math.floor(s.gold / Math.max(1, s.gold / 50)), Object.values(s.goods).map(Math.floor)]);
    if (state === shown) return;
    shown = state;
    const focused = (document.activeElement as HTMLElement | null)?.dataset.id;
    const upgrades = UPGRADE_IDS.map((id) => {
      const { name, effect, max } = UPGRADES[id], price = game.priceOf(id), level = s.levels[id];
      const button = h("button", { type: "button", class: "ware", "data-id": id, "aria-disabled": !price || !game.can(price) ? "true" : null, click: () => {
        if (game.buy(id)) changed();
        draw();
      } },
        art(UPGRADE_ART[id], 40), h("strong", {}, name), h("small", { class: "level" }, `${level} de ${max}`), h("span", {}, effect),
        price ? priceTag(price, game) : h("span", { class: "price done" }, "Completo"));
      return button;
    });
    const routes = s.routes.map((route) => {
      const [a, b] = [game.world.islands[route.a]!, game.world.islands[route.b]!];
      return h("li", {}, h("span", {}, `${a.name} – ${b.name}`), h("small", {}, a.good === b.good ? "mismos bienes" : `${a.good} por ${b.good}`), h("b", {}, `+${game.routeIncome(route).toFixed(1).replace(".", ",")}/min`),
        h("button", { type: "button", class: "link", click: () => {
          game.cut(route);
          changed();
          draw();
        } }, "Quitar"));
    });
    dialog.replaceChildren(
      head("yard-title", "Astillero", close),
      h("div", { class: "columns" },
        h("div", { class: "wares" }, ...upgrades),
        h("div", { class: "routes" },
          h("h3", {}, `Rutas comerciales: ${s.routes.length} de ${game.routeSlots}`),
          routes.length ? h("ul", {}, ...routes) : h("p", { class: "quiet" }, "Funda un segundo puerto en una isla y toca «Trazar ruta comercial». Dará oro aunque no estés."),
          h("p", { class: "quiet" }, "Pagan más cuanto más largas, y un 50 % extra si cada puerto da un bien distinto."))));
    if (focused) dialog.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus();
  }
  return {
    open(): void {
      shown = "";
      if (!dialog.open) dialog.showModal();
      draw();
    },
    draw,
  };
}

const THUMB = 0.25;
const TABS = [["mundo", "Este mundo"], ["maravillas", "Maravillas"], ["criaturas", "Criaturas"], ["tesoros", "Tesoros"], ["eras", "Eras"], ["partida", "Partida"]] as const;
type Tab = (typeof TABS)[number][0];

export function createAtlas(dialog: HTMLDialogElement, options: AtlasOptions) {
  const { game } = options;
  let tab: Tab = "mundo";
  let leaving = false;
  const thumbs = new Map<number, HTMLCanvasElement>();
  const close = () => dialog.close();

  /** Un mapa entero en miniatura, con su niebla. `paint` lo rellena cuando esté listo. */
  function thumb(name: string, paint: (c: CanvasRenderingContext2D, w: number, h: number) => Promise<void>): HTMLCanvasElement {
    const canvas = h("canvas", { class: "thumb", width: W * THUMB, height: H * THUMB, role: "img", "aria-label": `Mapa de ${name}` });
    const c = canvas.getContext("2d")!;
    c.imageSmoothingQuality = "high";
    paint(c, canvas.width, canvas.height).catch(console.error);
    return canvas;
  }
  /** Los mapas viejos, de uno en uno: pintarlos todos a la vez ocuparía todo el procesador. */
  let queue = Promise.resolve();
  function pastThumb({ era, name, seed, kind, fog }: PastEra): HTMLCanvasElement {
    let found = thumbs.get(era);
    if (!found) thumbs.set(era, (found = thumb(name, (c) => (queue = queue.catch(() => {}).then(async () => {
      const image = await printWorld({ seed, kind, scale: THUMB, fog });
      c.drawImage(image, 0, 0);
      image.close();
    })))));
    return found;
  }

  interface Item {
    id: string;
    name: string;
    note: string;
  }
  /** Lo encontrado, con su nota; de lo que falta, solo las siluetas. */
  function shelf(all: readonly Item[], arts: Record<string, Sketch>, got: (id: string) => boolean, noun: [one: string, many: string], extra: (id: string) => string = () => ""): (Node | string)[] {
    const [mine, missing] = [all.filter((i) => got(i.id)), all.filter((i) => !got(i.id))];
    return [
      h("h3", {}, `${mine.length} de ${all.length} ${noun[1]}`),
      ...(mine.length ? [h("ul", { class: "entries" }, ...mine.map(({ id, name, note }) => h("li", { class: "entry" }, art(arts[id]!, 58), h("strong", {}, name), h("span", {}, note), extra(id) && h("small", {}, extra(id)))))] : []),
      ...(missing.length ? [h("p", { class: "quiet" }, missing.length === 1 ? `Queda una ${noun[0]} por encontrar.` : `Quedan ${missing.length} por encontrar.`), h("div", { class: "shadows", "aria-hidden": "true" }, ...missing.map(({ id }) => art(arts[id]!, 58, true)))] : []),
    ];
  }

  const pages: Record<Tab, () => (Node | string)[]> = {
    mundo() {
      const { s, world, fog } = game;
      const need = Math.round(ERA_SHARE * 100);
      const ruins = s.found.map((id) => world.islands[id]!.ruin).filter((r) => r !== null);
      const row = (name: string, value: string) => h("div", {}, h("dt", {}, name), h("dd", {}, value));
      return [
        h("h3", {}, `${world.name}, era ${s.era}`),
        h("button", { type: "button", class: "chart", "aria-label": "Ir a ese punto del mapa", click: (e) => {
          const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
          // Con el teclado no hay punto: se va a casa.
          const at = e.detail ? { x: ((e.clientX - box.x) / box.width) * W, y: ((e.clientY - box.y) / box.height) * H } : world.home.port;
          dialog.close();
          options.goTo(at);
        } }, thumb(world.name, async (c, w, tall) => {
          const { map, fog: clouds } = await options.map();
          c.drawImage(map, 0, 0, w, tall);
          c.drawImage(clouds, 0, 0, w, tall);
        })),
        h("p", { class: "quiet" }, "Toca el mapa para ir allí."),
        h("dl", { class: "facts" },
          row("Mapa dibujado", percent(fog.share)), row("Islas con nombre", `${s.found.length} de ${world.islands.length}`),
          row("Maravillas de este mundo", `${game.wondersHere.length} de ${s.placed.wonders.length}`), row("Expediciones", formatNumber(s.trips))),
        leaving
          ? h("div", { class: "leave" },
              h("p", {}, `Este mapa pasa al atlas y ganas ${game.legendsNow} leyendas. Después viene otro mundo, ${game.nextKind.about}, con otro mar y otros nombres.`),
              h("p", {}, "Se quedan aquí: el oro, los bienes, los barcos, los puertos y las expediciones en marcha. Se vienen contigo: maravillas, criaturas, tesoros, leyendas y lo aprendido con ellas."),
              h("div", { class: "actions" },
                h("button", { type: "button", class: "gold", click: () => {
                  leaving = false;
                  dialog.close();
                  options.leave();
                } }, "Empezar otra era"),
                h("button", { type: "button", click: () => {
                  leaving = false;
                  draw();
                } }, "Seguir con este mapa")))
          : h("div", { class: "leave" },
              h("p", {}, game.canLeave
                ? `Ya puedes cerrar este mapa y empezar otro mundo. Hoy daría ${game.legendsNow} leyendas; cuanto más dibujes, más.`
                : `Con el ${need} % del mapa dibujado podrás guardarlo en el atlas y empezar otra era.`),
              h("div", { class: "actions" }, h("button", { type: "button", disabled: !game.canLeave, click: () => {
                leaving = true;
                draw();
              } }, "Cerrar este mapa"))),
        ...(ruins.length ? [h("h3", {}, "Ruinas visitadas"), h("ul", { class: "entries" }, ...ruins.map((r) => h("li", {}, h("strong", {}, r.name), h("br"), h("span", { class: "quiet" }, r.fact))))] : []),
      ];
    },
    maravillas() {
      const { s } = game;
      const era = (id: string) => s.wonders.find((w) => w.id === id)?.era;
      const [title, ...rest] = shelf(WONDERS, WONDER_ART, (id) => era(id) !== undefined, ["maravilla", "maravillas"], (id) => (s.era > 1 ? `Era ${era(id)}` : ""));
      if (s.wonders.length === WONDERS.length) return [title!, ...rest];
      const news = game.wondersHere.length === s.placed.wonders.length
        ? "Las de este mundo ya son tuyas. Las demás esperan en otra era."
        : s.rumors.some((r) => r.kind === "maravilla")
          ? "Se habla de una. En el mapa es el sol con una interrogación."
          : "En los puertos se habla de una nueva cada día. Te lo contará algún barco al volver.";
      return [title!, h("p", {}, news), ...rest];
    },
    criaturas() {
      const times = (id: string) => game.s.creatures[id] ?? 0;
      return shelf(CREATURES, CREATURE_ART, (id) => times(id) > 0, ["criatura", "criaturas"], (id) => (times(id) > 1 ? `Vista ${times(id)} veces` : ""));
    },
    tesoros() {
      const { maps, relics } = game.s;
      return [
        h("h3", {}, "Mapas por resolver"),
        maps.length
          ? h("ul", { class: "scraps" }, ...maps.map((map) => h("li", {}, h("button", { type: "button", "aria-label": "Tener este mapa a la vista", click: () => {
              dialog.close();
              options.pin(map);
            } }, treasureArt(map, options.map, 1.5)))))
          : h("p", { class: "quiet" }, "A veces pasa una botella flotando. Dentro va un trozo de costa con una X."),
        h("p", { class: "quiet" }, maps.length ? "Toca uno para tenerlo a la vista. Encuentra esa costa en tu mapa y manda un barco justo a la X." : ""),
        ...shelf(RELICS, RELIC_ART, (id) => relics.includes(id), ["reliquia", "tesoros"]),
      ];
    },
    eras() {
      const { s } = game;
      const bonus = Math.round(s.legendsEver * GOLD_PER_LEGEND * 100);
      return [
        h("h3", {}, `${s.legends} ${s.legends === 1 ? "leyenda" : "leyendas"} por gastar`),
        h("p", { class: "quiet" }, s.legendsEver ? `Has ganado ${s.legendsEver} en total: dan un ${bonus} % más de oro, las gastes o no.` : "Las leyendas se ganan al cerrar un mapa y duran para siempre."),
        h("div", { class: "legacies" }, ...LEGACY_IDS.map((id) => {
          const { name, effect, max } = LEGACIES[id], price = game.legacyPrice(id);
          return h("button", { type: "button", class: "ware legacy", "data-id": id, "aria-disabled": price === null || s.legends < price ? "true" : null, click: () => {
            if (game.learn(id)) options.changed();
            draw();
          } }, h("strong", {}, name), h("small", { class: "level" }, `${s.legacies[id]} de ${max}`), h("span", {}, effect),
            h("span", { class: "price" }, price === null ? "Completo" : `${price} ${price === 1 ? "leyenda" : "leyendas"}`));
        })),
        h("h3", {}, "Mapas guardados"),
        ...(s.atlas.length
          ? [...s.atlas].reverse().map((past) => h("figure", {}, pastThumb(past),
              h("figcaption", {}, `Era ${past.era}: ${past.name}. ${KINDS.find((k) => k.id === past.kind)?.name ?? ""}, ${percent(past.share)} dibujado, ${past.islands} islas y ${past.wonders.length} maravillas.`)))
          : [h("p", { class: "quiet" }, "Aquí quedarán los mapas de las eras que cierres.")]),
      ];
    },
    partida() {
      const area = h("textarea", { rows: 6, spellcheck: "false", "aria-label": "Partida como texto" });
      const message = h("p", { role: "status", class: "quiet" });
      return [
        h("h3", {}, "Tu partida"),
        h("p", { class: "quiet" }, "Se guarda sola cada 30 segundos y al salir. Copia este texto para llevarla a otro sitio, o pega aquí una que tengas."),
        area,
        h("div", { class: "actions" },
          h("button", { type: "button", click: () => {
            area.value = options.exportText();
            area.select();
            navigator.clipboard.writeText(area.value).then(() => (message.textContent = "Copiada."), () => (message.textContent = "Selecciona el texto y cópialo con Ctrl+C."));
          } }, "Copiar mi partida"),
          h("button", { type: "button", click: () => {
            try {
              const apply = options.prepareImport(area.value);
              apply().catch((error) => {
                console.error(error);
                message.textContent = "No se pudo guardar la partida importada. Sigues con la tuya.";
              });
            } catch (error) {
              console.error(error);
              message.textContent = "Ese texto no es una partida de este juego.";
            }
          } }, "Importar este texto")),
        message,
      ];
    },
  };

  function draw(): void {
    if (!dialog.open) return;
    const focused = (document.activeElement as HTMLElement | null)?.dataset.id;
    const tabs = TABS.map(([id, name]) => h("button", { type: "button", role: "tab", id: `tab-${id}`, "data-id": `tab-${id}`, "aria-selected": String(id === tab), "aria-controls": "page", tabindex: id === tab ? "0" : "-1", click: () => {
      tab = id;
      leaving = false;
      draw();
    } }, name));
    dialog.replaceChildren(
      h("header", {}, h("div", { role: "tablist", "aria-label": "Páginas del atlas" }, ...tabs), h("button", { class: "cross", type: "button", "aria-label": "Cerrar", click: close }, "×")),
      h("section", { id: "page", class: `page ${tab}`, role: "tabpanel", "aria-labelledby": `tab-${tab}` }, ...pages[tab]()));
    if (focused) dialog.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus();
  }
  dialog.addEventListener("keydown", (e) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step || (e.target as HTMLElement).getAttribute("role") !== "tab") return;
    const index = TABS.findIndex(([id]) => id === tab);
    tab = TABS[(index + step + TABS.length) % TABS.length]![0];
    leaving = false;
    draw();
    dialog.querySelector<HTMLElement>(`#tab-${tab}`)?.focus();
  });

  return {
    open(page?: Tab): void {
      if (page) tab = page;
      leaving = false;
      if (!dialog.open) dialog.showModal();
      draw();
    },
    draw,
  };
}

