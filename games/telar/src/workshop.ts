import { $, setText } from "@testgames/core";
import type { Cloth, Row } from "./cloth.ts";
import { DYES, type DyeId } from "./dyes.ts";
import { orderOf, type OrderId } from "./orders.ts";
import { paintCloth } from "./paint.ts";
import { make } from "./scene.ts";
import { closeOutside } from "./sheet.ts";
import { UPGRADES, type ItemId, type UpgradeId } from "./shop.ts";
import type { Game } from "./sim.ts";
import { DRAFTS, MOTIF, type DraftId } from "./weave.ts";
import { lackText, number, reales } from "./words.ts";

/** Un rato de muestra: sus pausas, su uso y su racha. */
const spun = (i: number): Row => (i < 16 ? { secs: 0, kind: "f", tone: 3 + (i % 12) } : i < 46 ? { secs: 45, kind: "c", tone: 5 + (i % 9) } : { secs: 55, kind: "a", tone: 8 });
const ROWS: Row[] = Array.from({ length: MOTIF * 2 }, (_, i) => spun(i % MOTIF));
const sampleOf = (draft: DraftId, dye: DyeId): Cloth => ({ id: 1, rows: ROWS, spans: [[0, 0]], threads: [[0, draft, dye]], orders: [], details: {}, warps: 48, dyed: null, trim: 0, sold: null });
const isUpgrade = (id: ItemId): id is UpgradeId => UPGRADES.some((u) => u.id === id);
const list = (names: string[]): string => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`);

/** El taller: en qué gastar los reales. Cada dibujo y cada paleta se enseñan tejidos con lo que llevas puesto. */
export function createWorkshop(game: Game, changed: () => void) {
  const dialog = $<HTMLDialogElement>("workshop");
  const say = (text: string) => setText($("workshop-say"), text);
  const short = (price: number) => `${lackText(price - game.cash)}.`;
  let drawn = "";
  /** Lo que se compraría con otro clic. El mismo sitio pone lo que ya es tuyo, y una compra no se devuelve. */
  let armed: ItemId | null = null;

  function pick(id: ItemId): void {
    const { day } = game;
    const item = [...DRAFTS, ...DYES, ...UPGRADES].find((one) => one.id === id)!;
    const { price } = item;
    const after = "after" in item ? item.after : undefined;
    const sure = armed === id;
    armed = null;
    draw();
    if (!sure && !game.own.has(id) && game.cash >= price && (!after || game.own.has(after))) {
      armed = id;
      say(`Cuesta ${reales(price)}. Pulsa otra vez para comprarlo.`);
      return draw();
    }
    if (isUpgrade(id)) {
      const result = game.improve(id);
      if (result === "poor") return say(short(price));
      if (result === "locked") return say(`Antes necesitas esto: ${UPGRADES.find((u) => u.id === after)!.name.toLowerCase()}.`);
      if (result === "owned") return say("Ya es tuyo.");
      say(day.resting ? "Comprado. Entra con la tela de mañana." : "Comprado. Entra con la próxima tela; la de hoy no cambia.");
    } else {
      const result = game.choose(id);
      if (result === "poor") return say(short(price));
      say(`${result === "bought" ? "Comprado y puesto" : "Puesto"}. ${day.resting ? "Entra en la tela de mañana." : "Entra en la próxima fila."}`);
    }
    draw();
    changed();
  }

  function card(id: DraftId | DyeId, name: string, price: number, draft: DraftId, dye: DyeId, rows: number): HTMLElement {
    const [own, on] = [game.own.has(id), id === game.draft || id === game.dye];
    const { cloth, resting } = game.day;
    const asked = resting ? [] : (Object.keys(cloth.details) as OrderId[]).filter((order) => cloth.details[order] === id).map((order) => orderOf(order).name.toLowerCase());
    const button = make(`<button type="button" class="good" data-id="${id}" aria-pressed="${on}"><canvas width="${rows * 2}" height="96"></canvas><b></b><span class="${own || game.cash >= price ? "can" : ""}"></span><i></i></button>`);
    paintCloth(button.querySelector("canvas")!.getContext("2d")!, sampleOf(draft, dye), 2, { rows: [0, rows] });
    button.querySelector("b")!.textContent = name;
    button.querySelector("span")!.textContent = on ? "Puesto" : own ? "Es tuyo" : priceText(id, price);
    button.querySelector("i")!.textContent = asked.length ? `Hoy: ${list(asked)}` : "";
    return button;
  }

  const priceText = (id: ItemId, price: number): string => (armed === id ? `¿Comprar? ${number(price)}` : reales(price));
  function draw(): void {
    const key = [armed, game.cash, game.draft, game.dye, game.day.cloth.id, game.day.resting, ...game.own].join();
    if (key === drawn) return;
    drawn = key;
    const focused = dialog.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.id : undefined;
    setText($("workshop-cash"), reales(game.cash));
    $("drafts").replaceChildren(...DRAFTS.map((d) => card(d.id, d.name, d.price, d.id, game.dye, MOTIF)));
    $("dyes").replaceChildren(...DYES.map((d) => card(d.id, d.name, d.price, game.draft, d.id, MOTIF + 30)));
    $("upgrades").replaceChildren(...UPGRADES.map(({ id, name, price, gives, after }) => {
      const [own, locked] = [game.own.has(id), after !== undefined && !game.own.has(after)];
      return make(`<button type="button" class="good wide" data-id="${id}" aria-pressed="${own}"><b>${name}</b><small>${gives}</small><span class="${own || (!locked && game.cash >= price) ? "can" : ""}">${own ? "Es tuyo" : priceText(id, price)}</span></button>`);
    }));
    for (const button of dialog.querySelectorAll<HTMLElement>(".good")) button.addEventListener("click", (e) => {
      // Un doble clic no confirma nada.
      if (e.detail < 2 || !armed) pick(button.dataset.id as ItemId);
    });
    if (focused) dialog.querySelector<HTMLElement>(`[data-id="${focused}"]`)?.focus({ preventScroll: true });
  }

  $("workshop-close").addEventListener("click", () => dialog.close());
  closeOutside(dialog);

  return {
    open(): void {
      if (dialog.open) return;
      say("Los dibujos y los hilos entran en la próxima fila. El telar y el tablón, con la próxima tela.");
      drawn = "";
      armed = null;
      draw();
      dialog.showModal();
    },
    close: () => dialog.close(),
    /** Pone al día el dinero y lo que se pide, si está abierto. */
    refresh: () => void (dialog.open && draw()),
    get active() {
      return dialog.open;
    },
  };
}
