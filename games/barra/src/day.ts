/** Abrir, esperar y cerrar. */
import { ODDS, PLACE_IDS, PLACES, UPGRADES, type PlaceId, type UpgradeId } from "./data.ts";
import { customerHTML, LOOKS } from "./art/people.ts";
import { PADLOCK, STAR, WARES } from "./art/goods.ts";
import { INK, el, ln, ot, p, pic, resize } from "./art/pen.ts";
import { CAT, COIN } from "./art/store.ts";
import { landscape, SCENERY } from "./art/places.ts";
import { ALL_STORIES, newsOf } from "./rules.ts";
import { fillMoths, resetMouse, showPet } from "./critters.ts";
import { showCoins } from "./guests.ts";
import { giveBack } from "./hand.ts";
import { drawPot, stopPump } from "./kitchen.ts";
import { hint, refresh } from "./orders.ts";
import { restSound, SFX, sound } from "./sound.ts";
import { $, hush, tip } from "./stage.ts";
import { G, people, shop } from "./state.ts";

/** Lo que hace falta de fuera: recolocar la tienda y guardar. */
export const outside = { arrange: () => {}, save: () => {}, openBook: () => {} };

export function word(): void {
  const [big, small] = shop.closed ? ["Cerrado por hoy", "Pulsa y te cuento qué fue de cada uno"]
    : !G.started ? ["Sube la persiana", shop.log.length ? "Los clientes siguen donde estaban" : "Ya hay cola en la barra"]
      : people().length ? ["Vuelvo en un rato", "Esperan sin enfadarse. Pulsa y sigues donde estabas."]
        : ["Abrimos ahora", "Pulsa para subir la persiana"];
  const odd = !shop.closed && !shop.log.length && !people().length && shop.odd ? ODDS[shop.odd] : null;
  $("word").innerHTML = odd ? `${odd.name}<small>${odd.says} Pulsa para abrir.</small>` : `${big}<small>${small}</small>`;
  $("cordword").textContent = G.running ? "Esperar" : "Abrir";
  $("cordicon").setAttribute("d", G.running ? "M15 46h5v18h-5ZM24 46h5v18h-5Z" : "M18 45L32 55L18 65Z");
}
/** Lo comprado se ve en la tienda. */
export function showUpgrades(): void {
  const has = (id: Parameters<typeof shop.up.has>[0]) => shop.up.has(id);
  $("still").hidden = !has("alambique");
  $("jars").hidden = has("alambique");
  $("teapot").hidden = !has("tetera");
  $("bulbs").hidden = !has("cartel");
  $("spouts").hidden = !has("doble");
  $("sad").toggleAttribute("hidden", !has("tarro"));
  $("pestle").classList.toggle("iron", has("mano"));
  drawPot();
}
export function dress(): void {
  const { sun } = SCENERY[shop.place];
  $("land").innerHTML = pic(814, 250, landscape(shop.place), false);
  $("sun").innerHTML = pic(190, 190, p(el(95, 95, 46), sun[1], 'opacity=".55"') + p(el(95, 95, 32), sun[0]), false);
  $("where").textContent = `Día ${shop.day}. ${shop.odd ? ODDS[shop.odd].name : PLACES[shop.place].name}`;
  $("dark").hidden = shop.odd !== "apagon";
  $("scene").classList.toggle("moon", shop.odd === "luna");
  G.gap = 0.4;
  G.chat = 12;
  resetMouse();
  fillMoths();
  showPet();
  showUpgrades();
  showCoins();
  drawSun();
  word();
}
/** El sol baja con cada cliente y en la tablilla se apaga una bombilla: es el reloj del día. */
export function drawSun(): void {
  $("sun").style.transform = `translate(207px,${(-46 + (116 * shop.seen) / shop.total).toFixed(0)}px)`;
  $("pips").innerHTML = Array.from({ length: shop.total }, (_, i) => `<i class="${i < shop.seen ? "gone" : ""}"></i>`).join("");
  $("pips").title = shop.queue.length ? `Faltan ${shop.queue.length} por llegar` : "Hoy ya no llega nadie más";
}

export function open(): void {
  if (G.running || shop.closed) return;
  G.running = true;
  G.started = true;
  G.idle = 0;
  hush();
  $("scene").classList.remove("down");
  SFX.blind();
  word();
  refresh();
  window.setTimeout(() => {
    if (G.running) $("shadows").replaceChildren();
  }, 500);
  outside.arrange();
}
export function pause(): void {
  if (!G.running) return;
  giveBack();
  stopPump(true);
  G.running = false;
  const copy = $("crowd").cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  $("shadows").replaceChildren(copy);
  $("scene").classList.add("down");
  SFX.blind();
  restSound();
  word();
  hint(true);
  outside.arrange();
  outside.save();
}

let told = 0;
/** Avisa de una historia nueva, sin estorbar. */
export function reveal(): void {
  if (told++ < 2) tip(1180, 66, "Historia nueva, al cuaderno.", 2.4);
  $("book").animate([{ scale: 1 }, { scale: 1.35, rotate: "-8deg" }, { scale: 1 }], 420);
}
/** Un cliente de medio cuerpo, de `size` píxeles de ancho. */
export const bust = (id: keyof typeof LOOKS, mood: string, size: number): string => `<div class="bust ${id}" style="width:${size}px;height:${size * 0.94}px" data-mood="${mood}"><div style="scale:${size / 180}">${customerHTML(id)}</div></div>`;

export function endDay(): void {
  shop.close();
  pause();
  showClose();
}
export function showClose(): void {
  $("scene").classList.add("over", "down");
  $("shadows").replaceChildren();
  word();
  const faces = { none: "angry", news: "glad", over: "wow", other: "wow" } as const;
  const n = shop.log.length;
  const size = n > 12 ? 36 : 48;
  $("close").innerHTML = `<div id="news"><h2>Lo que se cuenta de ti</h2><ul style="--cols:${n > 8 ? 3 : 2}" class="${n > 12 ? "packed" : ""}">${shop.log.map((e) => `<li>${bust(e.id, faces[e.how], size)}<span>${newsOf(e)}</span></li>`).join("")}</ul></div><div id="shop"></div>`;
  drawShop();
  $("close").hidden = false;
}
function drawShop(): void {
  // Con todo comprado, el gato baja del tejado a la balda.
  $("cat").hidden = shop.offers.length === 0;
  const ware = (id: UpgradeId): string => {
    const { name, says, cost } = UPGRADES[id];
    const poor = cost > shop.coins;
    return `<button type="button" class="ware" data-up="${id}" ${poor ? `disabled title="Te faltan ${cost - shop.coins}"` : ""}><span class="art">${WARES[id]}</span><span class="cost">${resize(COIN, 20, 20)}${cost}</span><b>${name}</b><small>${says}</small></button>`;
  };
  const card = (id: PlaceId): string => {
    const { to, says, opens } = PLACES[id];
    const open = shop.isOpen(id);
    return `<button type="button" class="go" data-go="${id}" ${open ? "" : "disabled"}><span class="view">${resize(pic(814, 250, landscape(id), false), 254, 78)}${open ? "" : PADLOCK}</span><b>${to}</b><small>${open ? says : `Con ${opens.fame} de fama`}</small></button>`;
  };
  $("shop").innerHTML = `<header><h2>Hoy, ${shop.earned} monedas</h2><p>${resize(STAR, 22, 22)}${shop.fame} de fama</p></header>
    <div id="wares">${shop.offers.map(ware).join("") || `<div id="all">${CAT}<b>Ya lo tienes todo</b><small>El gato sigue en venta. Nadie lo quiere.</small></div>`}</div>
    <div class="ask"><h2>¿Adónde vas mañana?</h2><button type="button" id="see-book">Cuaderno: ${shop.stories.size} de ${ALL_STORIES.length}</button></div><div id="places">${PLACE_IDS.map(card).join("")}</div>`;
  for (const b of document.querySelectorAll<HTMLButtonElement>("#shop .ware")) {
    b.addEventListener("click", () => {
      if (!shop.buy(b.dataset.up as UpgradeId)) return;
      SFX.ding();
      showCoins();
      showUpgrades();
      drawShop();
      outside.save();
    });
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>("#shop .go")) {
    b.addEventListener("click", () => {
      if (!shop.travel(b.dataset.go as PlaceId)) return;
      $("scene").classList.remove("over");
      $("close").hidden = true;
      $("cat").hidden = false;
      dress();
      outside.save();
      // Un día raro se anuncia en la persiana: hay que poder leerlo.
      if (!shop.odd) window.setTimeout(open, 450);
    });
  }
  $("see-book").addEventListener("click", () => outside.openBook());
}
export function drawHorn(): void {
  const waves = sound.on ? "M29 12q5 6 0 12M33 8q9 10 0 20" : "M29 13l8 10M37 13l-8 10";
  $("mute").innerHTML = pic(40, 36, ln(waves, INK, 8) + ot("M7 13h7l10 -8v26l-10 -8H7Z", "#ffffff", 3.4) + ln(waves, "#ffffff", 3.4), false);
  const label = sound.on ? "Quitar el sonido" : "Poner el sonido";
  $("mute").title = label;
  $("mute").setAttribute("aria-label", label);
}
