import { CREATURE_ART, RELIC_ART, WONDER_ART, GOODS_ART } from "./art.ts";
import { TRIP_KINDS, TRIPS, type TripKind } from "./balance.ts";
import { formatNumber } from "@testgames/core";
import { art, gains, h, listText, priceTag, timeText } from "./dom.ts";
import { cellAt, type Point } from "./grid.ts";
import { LURES } from "./luck.ts";
import { hash } from "./random.ts";
import type { Game, Plan, Report } from "./sim.ts";
import type { View } from "./view.ts";
import { CREATURES, RELICS, WONDERS } from "./wonders.ts";
import type { Island } from "./world.ts";

const KIND_ART = { cartografia: RELIC_ART.mapa!, carga: GOODS_ART.madera!, leyenda: CREATURE_ART.serpiente! };
const GOOD_TEXT = { madera: "Da madera", piedra: "Da piedra", especias: "Da especias" };

/** Lo que el papel abierto está enseñando. */
export type Open =
  | { type: "course"; plan: Plan; island: Island | null; at: Point }
  | { type: "ask"; ship: number; at: Point }
  | { type: "report"; at: Point; route: readonly Point[] }
  | { type: "found"; at: Point };

export interface SheetActions {
  launch: (plan: Plan, kind: TripKind) => void;
  /** El tipo de viaje sobre el que está el ratón, para dibujar cuánto aclararía. */
  consider: (kind: TripKind | null) => void;
  foundPort: (island: Island) => void;
  raiseLight: (island: Island) => void;
  link: (island: Island) => void;
  decide: (ship: number, choice: 0 | 1) => void;
  /** Dar un paso más tentando a la suerte. */
  dare: (ship: number) => void;
  /** Mirar con el catalejo mientras no hay barcos. */
  peek: () => void;
  visit: (ship: number) => void;
  close: () => void;
}

/** El papel que sale junto a lo que tocas: rumbo, decisión o cuaderno de a bordo. */
export class Sheet {
  open: Open | null = null;
  private element: HTMLElement;
  private view: View;
  private game: Game;
  private actions: SheetActions;
  private redraw: (() => void) | null = null;

  constructor(element: HTMLElement, game: Game, view: View, actions: SheetActions) {
    this.element = element;
    this.game = game;
    this.view = view;
    this.actions = actions;
  }

  close(): void {
    // Cerrar el papel es volver a bordo con lo ganado.
    if (this.open?.type === "ask") this.game.stopDaring(this.open.ship);
    this.open = null;
    this.redraw = null;
    this.element.hidden = true;
    this.actions.consider(null);
  }
  /** Vuelve a pintar lo que cambia solo: precios, tiempos y barcos libres. */
  refresh(): void {
    this.redraw?.();
  }

  private show(open: Open, className: string, ...content: (Node | string | false | null)[]): void {
    this.open = open;
    const { element } = this;
    element.className = `paper ${className}`;
    element.replaceChildren(h("button", { class: "cross", type: "button", "aria-label": "Cerrar", click: () => this.actions.close() }, "×"), ...content.filter((c): c is Node | string => c !== false && c !== null));
    element.hidden = false;
    this.place();
  }

  /** Junto al punto, sin taparlo y sin salirse de la ventana. */
  place(): void {
    const { element, open, view } = this;
    if (!open || element.hidden) return;
    const { at } = open;
    const [x, y] = [view.screenX(at.x), view.screenY(at.y)];
    const [w, tall] = [element.offsetWidth, element.offsetHeight];
    const clampX = (value: number) => Math.max(8, Math.min(view.width - w - 8, value));
    let left = clampX(x - w / 2), top = y - tall - (open.type === "ask" ? 52 : 34);
    // Si arriba no cabe, a un lado: el destino tiene que seguir a la vista.
    if (top < 6 || open.type === "report") {
      const shown = (open.type === "report" ? open.route : [at]).map((p) => view.screenX(p.x));
      const [west, east] = [Math.min(...shown) - 46, Math.max(...shown) + 46];
      const right = east + w < view.width - 8;
      left = clampX(right && (x >= view.width / 2 || west - w < 8) ? east : west - w >= 8 ? west - w : x < view.width / 2 ? view.width : 0);
      top = Math.max(6, Math.min(view.height - tall - 14, y - tall / 2));
    }
    element.style.left = `${Math.round(left)}px`;
    element.style.top = `${Math.round(top)}px`;
  }

  course(plan: Plan, island: Island | null, at: Point): void {
    const { game, actions } = this;
    const { rumor } = plan;
    let shown = "";
    const paint = () => {
      const { islands } = game.world;
      const free = game.idleShip >= 0;
      const isPort = island !== null && game.s.ports.includes(island.id);
      const light = island !== null && game.s.lights.some((l) => l.island === island.id);
      const state = JSON.stringify([free, isPort, light, game.s.routes.length, island && game.can(game.portPrice), island && game.can(game.lightPrice), !free && [Math.ceil(this.nextBack() / 60), game.s.looks >= 1]]);
      if (state === shown) return;
      shown = state;

      const title = rumor ? "Un rumor" : island ? island.name : plan.short ? "Más allá de lo que alcanzas" : game.fog.seen[cellAt(at.x, at.y)] ? game.world.name : "Aguas por dibujar";
      const about = rumor ? rumor.text : island ? `${GOOD_TEXT[island.good]}.${island.ruin ? ` ${island.ruin.name}: ${island.ruin.fact.charAt(0).toLowerCase()}${island.ruin.fact.slice(1)}` : ""}` : null;
      const trip = plan.short
        ? `Queda lejos. Saldrá de ${islands[plan.port]!.name} y llegará hasta la cruz, a una hora de ida y vuelta. Un puerto más cerca ayudaría.`
        : `Sale de ${islands[plan.port]!.name} y vuelve en ${timeText(plan.seconds)}.`;
      const kinds = TRIP_KINDS.map((kind) => {
        const watch = (on: boolean) => () => actions.consider(on ? kind : null);
        const button = h("button", { class: `kind ${kind}`, type: "button", disabled: !free, click: () => actions.launch(plan, kind) },
          art(KIND_ART[kind], 34), h("strong", {}, TRIPS[kind].name), h("span", {}, TRIPS[kind].does));
        button.addEventListener("pointerenter", watch(true));
        button.addEventListener("pointerleave", watch(false));
        return button;
      });
      const build = island && h("div", { class: "build" },
        isPort
          ? h("button", { type: "button", class: "plain", disabled: game.s.ports.length < 2 || game.s.routes.length >= game.routeSlots, click: () => actions.link(island) },
              h("span", {}, "Trazar ruta comercial"),
              h("small", {}, game.s.ports.length < 2 ? "Falta otro puerto con el que comerciar" : game.s.routes.length >= game.routeSlots ? "Necesitas otro mercante, del astillero" : "Elige después el otro puerto"))
          : h("button", { type: "button", class: "plain", disabled: !game.can(game.portPrice), click: () => actions.foundPort(island) }, h("span", {}, "Fundar puerto"), priceTag(game.portPrice, game)),
        !light && h("button", { type: "button", class: "plain", disabled: !game.can(game.lightPrice), click: () => actions.raiseLight(island) }, h("span", {}, "Levantar faro"), priceTag(game.lightPrice, game)));
      this.show({ type: "course", plan, island, at }, "course",
        h("h2", {}, title),
        about && h("p", { class: "about" }, about),
        build,
        h("p", {}, free ? trip : `Todos los barcos están fuera. El primero vuelve en ${timeText(this.nextBack())}.`),
        // Sin barcos no hay viaje que elegir: tres botones apagados solo estorban.
        free ? h("div", { class: "kinds" }, ...kinds)
          : game.s.looks >= 1 && h("div", { class: "actions" }, h("button", { type: "button", click: () => actions.peek() }, "Mirar con el catalejo")));
    };
    paint();
    this.redraw = paint;
  }

  private nextBack(): number {
    return Math.min(...this.game.s.ships.filter((s) => s.trip).map((s) => this.game.secondsLeft(s)));
  }

  ask(ship: number): void {
    const asked = this.game.asking(this.game.s.ships[ship]!);
    if (!asked) return this.close();
    const { crossing } = asked;
    this.show({ type: "ask", ship, at: this.game.positionOf(this.game.s.ships[ship]!) }, "ask",
      h("h2", {}, this.game.s.ships[ship]!.name),
      h("p", {}, crossing.ask),
      h("div", { class: "actions" }, ...crossing.options.map((option, i) => h("button", { type: "button", class: i ? "" : "gold", click: () => this.actions.decide(ship, i as 0 | 1) }, option.label))),
      h("p", { class: "quiet" }, "Lo primero es lo arriesgado. Si no contestas, el capitán hará lo segundo."));
    this.redraw = () => {
      if (!this.game.asking(this.game.s.ships[ship]!)) this.actions.close();
    };
  }

  /** Tras un cruce que salió bien: un paso más, con el bote en juego, o volver a bordo. */
  dare(ship: number, said: string): void {
    const { game, actions } = this;
    const boat = game.s.ships[ship]!, state = game.daring(boat);
    if (!state) return this.close();
    const lure = LURES[Math.floor(hash(game.s.stats.dares + ship * 7) * LURES.length)]!;
    // El barco sigue navegando, pero el papel no se mueve de sitio entre un paso y otro.
    const at = this.open?.type === "ask" ? this.open.at : game.positionOf(boat);
    this.show({ type: "ask", ship, at }, "ask",
      h("h2", {}, boat.name),
      h("p", {}, said),
      h("p", {}, lure),
      state.gold > 0 && h("p", { class: "pot" }, art(GOODS_ART.oro!, 26), `${formatNumber(state.gold)} de oro en la bolsa`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "gold", click: () => actions.dare(ship) }, "Un paso más"),
        h("button", { type: "button", click: () => actions.close() }, state.gold > 0 ? "Volver con la bolsa" : "Volver a bordo")),
      h("p", { class: "quiet" }, `Sale bien ${Math.round(state.odds * 100)} de cada 100 veces y la bolsa sube a ${formatNumber(state.next)} de oro.${state.gold > 0 ? " Si sale mal, se pierde." : ""}`));
    this.redraw = () => {
      if (!game.daring(boat)) actions.close();
    };
  }

  /** `next`: otro barco que también ha vuelto, para no tener que buscarlo. */
  report(report: Report, at: Point, route: readonly Point[], next: number): void {
    this.redraw = null;
    const find = (pieces: Parameters<typeof art>[0], name: string, note: string) => h("div", { class: "find" }, art(pieces, 58), h("strong", {}, name), h("span", {}, note));
    const finds = [
      ...report.wonders.map((id) => WONDERS.find((w) => w.id === id)!).map((w) => find(WONDER_ART[w.id]!, w.name, w.note)),
      ...report.relics.map((id) => RELICS.find((r) => r.id === id)!).map((r) => find(RELIC_ART[r.id]!, r.name, r.note)),
      ...report.creatures.map((id) => CREATURES.find((c) => c.id === id)!).map((c) => find(CREATURE_ART[c.id]!, c.name, c.note)),
    ];
    const { islands } = report;
    const ruins = islands.filter((i) => i.ruin);
    this.show({ type: "report", at, route }, "report",
      h("h2", {}, `Vuelve ${report.ship}`),
      h("div", { class: "log" },
        ...finds,
        ...report.notes.map((note) => h("p", {}, note)),
        islands.length > 0 && h("p", {}, `${islands.length === 1 ? "Isla nueva" : "Islas nuevas"}: ${listText(islands.map((i) => i.name))}.`),
        ...ruins.slice(0, 2).map((i) => h("p", {}, `${i.ruin!.name}. ${i.ruin!.fact}`)),
        !finds.length && !islands.length && !report.notes.length && h("p", {}, report.fresh.length ? "Mar y más mar, pero ya está en el mapa." : "Todo seguía donde lo dibujasteis."),
        ...report.rumors.map((r) => h("p", { class: r.kind === "maravilla" ? "rumor sun" : "rumor" }, r.text))),
      gains(report.gold, report.goods),
      h("div", { class: "actions" }, 
        next >= 0 && h("button", { type: "button", class: "gold", click: () => this.actions.visit(next) }, `Abrir el de ${this.game.s.ships[next]!.name}`),
        h("button", { type: "button", class: next >= 0 ? "" : "gold", click: () => this.actions.close() }, "Pasar al mapa")));
  }

  /** Un aviso corto con dibujo, para lo que se recoge del mar. */
  found(pieces: Parameters<typeof art>[0], title: string, text: string, at: Point): void {
    this.redraw = null;
    this.show({ type: "found", at }, "found", h("div", { class: "find" }, art(pieces, 58), h("strong", {}, title), h("span", {}, text)));
  }
}

