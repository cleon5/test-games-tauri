import { LENS_ART } from "./art.ts";
import { ORDERS } from "./balance.ts";
import { art, h, priceTag, timeText } from "./dom.ts";
import type { Game, Order } from "./sim.ts";

export interface BoardOptions {
  game: Game;
  deliver: (order: Order) => void;
  changed: () => void;
}

/** El tablón de encargos: lo que piden las islas y con qué lo pagan. */
export function createBoard(dialog: HTMLDialogElement, { game, deliver, changed }: BoardOptions) {
  let shown = "", thanks = "";
  const pays = (order: Order) => order.pay === "mapa" ? "Pagan con un mapa del tesoro" : order.pay === "carta" ? "Pagan con una carta que aclara niebla por allí" : `Pagan ${game.orderGold} de oro`;

  function draw(): void {
    if (!dialog.open) return;
    const { s, world } = game;
    const wait = s.orders.length < ORDERS.max && s.timers.order > 0 ? timeText(Math.ceil(s.timers.order / 60) * 60) : null;
    const state = JSON.stringify([s.orders.map((o) => [o.id, game.can(o.wants)]), Object.values(s.goods).map(Math.floor), wait, game.orderGold, thanks]);
    if (state === shown) return;
    shown = state;
    const focused = (document.activeElement as HTMLElement | null)?.dataset.id;
    const done = s.stats.orders % ORDERS.perLegend;
    dialog.replaceChildren(
      h("header", {}, h("h2", { id: "board-title" }, "Encargos"), h("button", { class: "cross", type: "button", "aria-label": "Cerrar", click: () => dialog.close() }, "×")),
      s.orders.length
        ? h("ul", { class: "pleas" }, ...s.orders.map((order) => h("li", {},
            h("h3", {}, world.islands[order.island]!.name),
            h("p", {}, order.text),
            priceTag(order.wants, game),
            h("p", { class: "quiet" }, pays(order)),
            h("div", { class: "actions" },
              h("button", { type: "button", class: "gold", "data-id": `give-${order.id}`, disabled: !game.can(order.wants), click: () => deliver(order) }, "Entregar"),
              h("button", { type: "button", class: "link", "data-id": `skip-${order.id}`, click: () => {
                game.decline(order.id);
                changed();
                draw();
              } }, "Que lo haga otro")))))
        : h("p", {}, "Nadie pide nada por ahora."),
      h("p", { class: "thanks", role: "status" }, thanks),
      h("p", { class: "quiet" }, [
        `Cada ${ORDERS.perLegend} entregas ganas una leyenda. ${done === ORDERS.perLegend - 1 ? "Te falta una" : `Te faltan ${ORDERS.perLegend - done}`}.`,
        wait && s.found.length > 2 && `El próximo encargo llega en ${wait}.`,
      ].filter(Boolean).join(" ")));
    if (focused) dialog.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus();
  }
  return {
    open(): void {
      shown = thanks = "";
      if (!dialog.open) dialog.showModal();
      draw();
    },
    draw,
    /** Lo que se ha cobrado, dicho en el propio tablón. */
    thank(text: string): void {
      thanks = text;
      draw();
    },
    close: () => dialog.close(),
  };
}

/** El botón del catalejo, con una cuenta por mirada. */
export function lensButton(button: HTMLElement, max: number): (looks: number) => void {
  const pips = Array.from({ length: max }, () => h("i", {}));
  button.prepend(art(LENS_ART, 38));
  button.append(h("span", { class: "pips", "aria-hidden": "true" }, ...pips));
  return (looks) => {
    pips.forEach((pip, i) => pip.classList.toggle("full", looks >= i + 1));
    button.setAttribute("aria-label", `Catalejo: ${Math.floor(looks)} de ${max} miradas`);
    button.toggleAttribute("disabled", looks < 1);
  };
}
