import { $, formatNumber, setText } from "@testgames/core";
import { GAPS, GLYPH, marble, MATCH, PIN, sleeve, THINGS } from "./art.ts";
import { type Currency, PIN_BELOW, SUPERNOVA_MASS, type UpgradeId, UPGRADES } from "./balance.ts";
import { DRAWER, matchSpot, MOUTH, THING_SPOTS, type ThingId, TICKET, TICKET_SPOTS, UNIT } from "./layout.ts";
import type { Game } from "./sim.ts";

/** Lo que tiene precio, lo que además se agarra, y lo que solo explica una nota. */
export type ShopId = ThingId | "cajon";
export type ItemId = ShopId | "cerilla" | "funda";

export const UPGRADE_OF: Record<ShopId, UpgradeId> = {
  tiza: "polvo", color: "denso", iman: "gravedad", lupa: "nuclear", cajon: "oscura", canica: "planeta", chincheta: "estable",
};
const SHOP_IDS = Object.keys(UPGRADE_OF) as ShopId[];
const THING_IDS = Object.keys(THING_SPOTS) as ThingId[];
const NOTES: Record<ItemId, { name: string; does: string }> = {
  tiza: { name: "Tiza", does: "Raspa sobre la caja y suelta polvo. Desde entonces cae un grano más por segundo." },
  color: { name: "Tiza de color", does: "Tiñe el polvo: todo rinde un 10 % más." },
  iman: { name: "Imán", does: "Sobre la caja junta el polvo, y con cada nivel llega un 5 % más. En la mesa descansa." },
  lupa: { name: "Lupa", does: "Sobre la caja, cada nivel da un 12 % más de energía y las estrellas viven un 7 % menos. Justo debajo, el doble de energía." },
  cajon: { name: "Cajón", does: "Sale un poco más. Con más espacio llegan nubes que se encienden solas." },
  canica: { name: "Canica", does: "Suéltala en una estrella: dará vueltas y 3 elementos por minuto. Caben tres por estrella." },
  chincheta: { name: "Chincheta", does: `Clava una estrella de ${SUPERNOVA_MASS} a ${PIN_BELOW - 1} y no se gastará. Al quitarla, estalla.` },
  cerilla: { name: "Cerilla", does: `Ráspala en la lija de la funda. Prende una nube, o estalla una estrella de ${SUPERNOVA_MASS} o más. Vuelve una cada 2 minutos.` },
  funda: { name: "", does: "" },
};
const MONEY: Record<Currency, string> = { mass: "masa", energy: "energía", elements: "elementos" };
const CURRENCIES = Object.keys(MONEY) as Currency[];
const PINS = 3;

export const place = (el: HTMLElement, x: number, y: number): void => void (el.style.translate = `${x}px ${y}px`);

/** Repite la animación de una clase aunque ya la tuviera. */
export function replay(el: Element, className: string): void {
  el.classList.remove(className);
  void el.getBoundingClientRect();
  el.classList.add(className);
}

/** Los objetos de la mesa, sus precios, sus notas y la etiqueta de la funda. */
export function createTable(game: Game, onBuy: (id: ShopId) => void) {
  const stage = $("stage");
  const dpr = () => Math.max(1, devicePixelRatio);
  $("sleeve").innerHTML = sleeve();

  function add(tag: "button" | "div", className: string, html: string, id = ""): HTMLElement {
    const el = document.createElement(tag);
    if (el instanceof HTMLButtonElement) el.type = "button";
    el.className = className;
    el.innerHTML = html;
    if (id) el.dataset.id = id;
    stage.insertBefore(el, $("flag"));
    return el;
  }

  for (const id of ["iman", "lupa"] as const) {
    const [x, y, w, h] = THING_SPOTS[id];
    place(add("div", `gap ${id}`, `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${GAPS[id]}"/></svg>`), x, y);
  }
  const things = Object.fromEntries(THING_IDS.map((id) => {
    const el = add("button", "thing", THINGS[id] ?? "", id);
    const [x, y, w, h] = THING_SPOTS[id];
    Object.assign(el.style, { width: `${w}px`, height: `${h}px` });
    place(el, x, y);
    el.ariaLabel = NOTES[id].name;
    return [id, el];
  })) as Record<ThingId, HTMLElement>;
  things.chincheta.innerHTML = Array.from({ length: PINS }, () => PIN).join("");

  const matches = add("button", "thing cut", Array.from({ length: 4 }, () => MATCH).join(""), "cerilla");
  place(matches, matchSpot(0).x, matchSpot(0).y);

  const tickets = Object.fromEntries(SHOP_IDS.map((id) => {
    const [w, h] = TICKET;
    const el = add("button", "ticket", `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path class="bg" d="M1 1h${w - 2}v7a4.500 4.500 0 0 0 0 9v7H1v-7a4.500 4.500 0 0 0 0-9z"/><g class="glyph" transform="translate(16 13)">${GLYPH[UPGRADES[UPGRADE_OF[id]].currency]}</g><text x="50" y="18"></text></svg>`, id);
    if (id !== "cajon") place(el, ...TICKET_SPOTS[id]);
    el.addEventListener("click", () => onBuy(id));
    return [id, el];
  })) as Record<ShopId, HTMLElement>;

  /** Un montón de canicas: la de arriba es la que compras. */
  let heaped = -1;
  function heap(): void {
    if (heaped === game.levels.planeta) return;
    heaped = game.levels.planeta;
    const [, , w, h] = THING_SPOTS.canica;
    const pile = document.createElement("canvas");
    [pile.width, pile.height] = [w * dpr(), h * dpr()];
    Object.assign(pile.style, { width: `${w}px`, height: `${h}px` });
    const g = pile.getContext("2d")!;
    g.scale(dpr(), dpr());
    const left = UPGRADES.planeta.max - heaped;
    for (const [x, y, i] of [[16, 30, 2], [46, 31, 1], [31, 15, 0]] as const) {
      if (i >= left) continue;
      g.fillStyle = "#0003";
      g.beginPath();
      g.arc(x + 3, y + 3, 12, 0, 7);
      g.fill();
      marble(g, x, y, 12, heaped + i);
    }
    things.canica.replaceChildren(pile);
  }

  /** Las chinchetas que tienes sin usar; si no te queda ninguna, una pálida: la que puedes comprar. */
  function pile(): void {
    const free = game.freeStabilizers;
    const ghost = free <= 0 && game.nextCost("estable") !== null;
    [...things.chincheta.children].forEach((pin, i) => {
      pin.classList.toggle("gone", i >= Math.max(free, ghost ? 1 : 0));
      pin.classList.toggle("ghost", ghost);
    });
  }

  const seen = new Set<string>();
  let started = false;
  function show(el: HTMLElement, id: string, on: boolean): void {
    el.classList.toggle("away", !on);
    if (!on || seen.has(id)) return;
    seen.add(id);
    // Lo que ya tenías al abrir está en su sitio; lo nuevo, llega.
    if (started) replay(el, "arrive");
  }

  const bump = (currency: Currency) => replay($(`n-${currency}`), "bump");

  let noted: ItemId | null = null;
  function note(id: ItemId | null): void {
    noted = id;
    const el = $("note");
    el.classList.toggle("on", id !== null);
    if (!id) return;
    writeNote(id);
    const width = game.width * UNIT;
    const [x, y] = id === "cerilla" ? [matchSpot(0).x - 60, matchSpot(0).y] : id === "funda" ? [MOUTH - 268, 40]
      : id === "cajon" ? [MOUTH - width - 14, 0] : [THING_SPOTS[id][0] - 20, THING_SPOTS[id][1]];
    const top = id === "cajon" ? 34 : id === "funda" ? 40 : y - el.offsetHeight - 3;
    place(el, Math.min(566, Math.max(0, x)), top);
  }
  function writeNote(id: ItemId): void {
    const { average } = game;
    const rates = CURRENCIES.filter((c) => average[c] * 60 >= 1).map((c) => `${formatNumber(average[c] * 60)} de ${MONEY[c]}`);
    const { name, does } = NOTES[id];
    const upgrade = id in UPGRADE_OF ? UPGRADE_OF[id as ShopId] : null;
    const level = upgrade && game.levels[upgrade];
    const { max } = upgrade ? UPGRADES[upgrade] : { max: 0 };
    setText($("note-name"), name && `${name}. `);
    setText($("note-text"), id === "funda" ? `Por minuto: ${rates.join(", ") || "casi nada"}. Un clic guarda la caja; arrástrala para moverla.` : does);
    setText($("note-level"), level ? ` ${max === Infinity ? `Nivel ${level}.` : `Nivel ${level} de ${max}.`}` : "");
  }

  return {
    things,
    matches,
    tickets,
    bump,
    note,
    noted: () => noted,
    /** No te alcanza: el precio y lo que falta se mueven. */
    nudge(id: ShopId): void {
      bump(UPGRADES[UPGRADE_OF[id]].currency);
      replay(tickets[id], "shake");
    },
    bought(id: ShopId): void {
      bump(UPGRADES[UPGRADE_OF[id]].currency);
      replay(tickets[id], "bought");
    },
    /** `inHand`: cerillas sin encender que están en la mano. */
    update(inHand: number): void {
      for (const c of CURRENCIES) setText($(`n-${c}`), formatNumber(game[c]));
      const count = game.stars.length;
      setText($("census"), count ? `Contenido medio: ${count} ${count === 1 ? "estrella" : "estrellas"}` : "Contenido medio: polvo");
      for (const id of SHOP_IDS) {
        const upgrade = UPGRADE_OF[id];
        const price = game.nextCost(upgrade);
        const text = price === null ? "Tope" : formatNumber(price);
        const el = tickets[id];
        setText(el.querySelector("text") as unknown as HTMLElement, text);
        el.classList.toggle("can", game.canBuy(upgrade));
        el.classList.toggle("top", price === null);
        const label = price === null ? `${NOTES[id].name}, al tope` : `Comprar ${NOTES[id].name.toLowerCase()}: ${text} de ${MONEY[UPGRADES[upgrade].currency]}`;
        if (el.ariaLabel !== label) el.ariaLabel = label;
        show(el, `precio ${id}`, game.isOpen(upgrade));
        if (id !== "cajon") show(things[id], id, game.isOpen(upgrade));
      }
      heap();
      pile();
      const left = game.matches - inHand;
      [...matches.children].forEach((match, i) => match.classList.toggle("gone", i >= left));
      const label = `Cerillas: ${left}`;
      if (matches.ariaLabel !== label) matches.ariaLabel = label;
      document.querySelector(".gap.iman")!.classList.toggle("on", game.magnet !== null);
      document.querySelector(".gap.lupa")!.classList.toggle("on", game.lens !== null);
      if (noted) writeNote(noted);
      started = true;
    },
    /** El cajón, su tirador y su precio, al ancho que se ve. */
    slide(width: number, share: number): void {
      const w = width * UNIT;
      $("drawer").style.width = `${w + DRAWER.border + 4}px`;
      $("stage").style.setProperty("--tuck", `${w - 81}px`);
      place($("pull"), MOUTH - w - DRAWER.border - 26, 132);
      place(tickets.cajon, MOUTH - w - 14, 4);
      $("pull").ariaValueNow = String(Math.round(share * 100));
    },
  };
}

/** Lo que llevas en la mano, dibujado aparte. */
export function carried(kind: "canica" | "chincheta" | "cerilla", index: number): HTMLElement {
  const el = document.createElement("div");
  el.className = "carried cut";
  if (kind === "canica") {
    const dpr = Math.max(1, devicePixelRatio);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 28 * dpr;
    Object.assign(canvas.style, { width: "28px", height: "28px" });
    const g = canvas.getContext("2d")!;
    g.scale(dpr, dpr);
    marble(g, 14, 14, 12, index);
    el.append(canvas);
  } else el.innerHTML = kind === "chincheta" ? PIN : MATCH;
  $("stage").insertBefore(el, $("flag"));
  return el;
}

/** Colores de una cerilla gastada. */
export function char(match: HTMLElement): void {
  for (const [part, color] of [["head", "#2a2020"], ["stick", "#8c7b5a"], ["side", "#5e4f39"]] as const) {
    match.querySelector(`.${part}`)?.setAttribute("fill", color);
  }
}
