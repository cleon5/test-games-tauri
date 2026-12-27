/** Los clientes: llegan, piden, se impacientan, beben, pagan y se van. */
import { ARTICLES, CHAT, isArticle, POTIONS, type ProductId, type WhoId } from "./data.ts";
import { customerHTML, FROG, LOOKS, SCALE, SON } from "./art/people.ts";
import { el, INK, ln, p, pic, resize, vol } from "./art/pen.ts";
import { COIN } from "./art/store.ts";
import { articlePic, BAT, BONES, EGG, FLAME, FLOWERS, SOCK, SPRAY, TOOTH } from "./art/things.ts";
import { Haggle, orderOf, type Visit } from "./rules.ts";
import { SFX } from "./sound.ts";
import { $, BAR_Y, burst, later, make, move, one, replay, rnd, SLOTS, wait } from "./stage.ts";
import { G, learn, people, shop, waiting, type Coin, type Guest, type Mood, type Product } from "./state.ts";
import { refresh } from "./orders.ts";
import { showPet } from "./critters.ts";
import { reveal } from "./day.ts";

/** A qué altura de la escena queda un punto del dibujo de un cliente sentado. */
const seatY = (id: WhoId, y: number): number => 321 - (240 - y) * SCALE[id];
export const mood = (c: Guest, m: Mood): void => void (c.el.dataset.mood = m);
const calmMood = (c: Guest): Mood => (c.candle > 0.55 ? "ok" : c.candle > 0.25 ? "bored" : "angry");

export function say(c: Guest, text: string, seconds = 4.5, buttons = ""): void {
  // Los de al lado se callan para que se lea uno cada vez.
  for (const o of people()) {
    if (o !== c && (!o.bub || o.asking || Math.abs(o.x - c.x) >= 235)) continue;
    o.bub?.remove();
    o.bub = null;
  }
  c.asking = buttons !== "";
  // Ni se sale por la izquierda ni tapa el cartel de «Esperar».
  const mid = Math.max(118, Math.min(664, c.x));
  const spot = c.tall
    ? `left:${c.x + (c.x > 560 ? -178 : 178)}px;bottom:-190px;--tail:900px`
    : `left:${mid}px;bottom:${4 - seatY(c.visit.id, LOOKS[c.visit.id].top[1])}px;--tail:${c.x - mid}px`;
  c.bub = make($("talk"), "bub", text + (buttons ? `<br>${buttons}` : ""), spot);
  c.bubUntil = G.clock + seconds;
}

export function enter(visit: Visit): void {
  const slot = [2, 1, 3, 0, 4].find((i) => !G.bar[i]);
  if (slot === undefined) return;
  const x = SLOTS[slot]!;
  const node = make($("crowd"), `cust ${visit.id}`, customerHTML(visit.id), `left:${x - 36}px;--k:${SCALE[visit.id]}`, `cust:${slot}`);
  const c: Guest = {
    visit, slot, x, state: "in", candle: 1, life: shop.patience, el: node, hands: null, cand: null, tick: null, extra: null, kind: null,
    bub: null, bubUntil: 0, asking: false, tall: false, warned: false, tea: false, wowUntil: 0, pokedAt: -9, onPuff: null, onBone: null,
  };
  G.bar[slot] = c;
  mood(c, "ok");
  const steps = 10;
  void move(node, Array.from({ length: steps + 1 }, (_, i) => ({ translate: `${(-x - 90) * (1 - i / steps)}px ${i % 2 ? -7 : 0}px` })), 650 + x * 1.6, { easing: "linear" }).then(() => arrive(c));
}
/** Mano de dibujos: tres dedos gordos agarrados al canto. */
const handPic = (dark: string, light: string): string => pic(44, 36, vol("M3 14C3 4 12 2 22 2C32 2 41 4 41 14V26A6 6 0 0 1 29 27A6.500 6.500 0 0 1 16 27A6 6 0 0 1 3 26Z", dark, light, -3, -4) + ln("M15.500 16V26M28.500 16V26", dark, 3));
function arrive(c: Guest): void {
  c.state = "wait";
  SFX.step();
  const { id } = c.visit;
  const k = `cust:${c.slot}`;
  const [dark, light] = LOOKS[id].hand;
  const hand = handPic(dark, light);
  c.hands = make($("hands"), "hands", hand + hand, `left:${c.x}px;--k:${(SCALE[id] / 0.86).toFixed(2)}`, k);
  if (id === "eva") c.hands.style.opacity = ".75";
  const { extra, say: story } = orderOf(c.visit);
  if (extra) addExtra(c, extra);
  c.cand = make($("things"), "cand", `<svg width="34" height="70"><path d="${el(17, 62, 15, 5.5)}" fill="#ffd34d" stroke="${INK}" stroke-width="3.2"/><path class="wax" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/><path class="drip" fill="none" stroke-width="4" stroke-linecap="round"/><path class="flame" stroke="${INK}" stroke-width="2.8"/></svg>`, `left:${c.x + 45}px;top:264px`);
  c.tick = make($("ticks"), "tick", "", `left:${c.x}px`, k);
  say(c, story, 7);
  if (G.sel?.state !== "wait") G.sel = c;
  refresh();
}
function addExtra(c: Guest, kind: "frog" | "son"): void {
  c.extra?.remove();
  c.kind = kind;
  const frog = kind === "frog";
  c.extra = make($("things"), "abs", frog ? FROG : SON, `left:${c.x - 86}px;top:${frog ? 260 : 220}px;width:84px;height:${frog ? 70 : 110}px;scale:.86;cursor:pointer`, `cust:${c.slot}`);
  c.extra.dataset.mood = frog ? "bored" : "glad";
}
/** Dónde va cada efecto: en quien se lo bebe. */
function drinkerOf(c: Guest) {
  if (!c.extra) return { node: c.el, ...LOOKS[c.visit.id], k: 1 };
  const frog = c.kind === "frog";
  return { node: c.extra, top: [42, frog ? 10 : 14] as const, mouth: [42, frog ? 42 : 66] as const, neck: [42, 80] as const, k: 0.55 };
}
function leave(c: Guest, happy = true): void {
  c.state = "out";
  c.bubUntil = Math.min(c.bubUntil, G.clock + 1.6);
  for (const node of [c.hands, c.cand, c.tick]) node?.remove();
  if (G.sel === c) G.sel = waiting()[0] ?? null;
  const gone = () => {
    for (const node of [c.el, c.extra, c.bub]) node?.remove();
    G.bar[c.slot] = null;
  };
  if (c.extra) void move(c.extra, [{ translate: "0 0" }, { translate: "10px -30px", offset: 0.3 }, { translate: "20px 60px", opacity: 0 }], 600);
  if (c.visit.id === "con" && happy) {
    burst(c.x, 190, 14, ["#4a3269", "#8874c4"], 70, 16);
    c.el.style.visibility = "hidden";
    const bat = make($("things"), "abs deaf", BAT, `left:${c.x - 40}px;top:170px`);
    void move(bat, [{ translate: "0 0" }, { translate: "80px -60px" }, { translate: "160px -30px" }, { translate: "330px -260px" }], 1700).then(() => {
      bat.remove();
      gone();
    });
  } else {
    void move(c.el, Array.from({ length: 13 }, (_, i) => ({ translate: `${((940 - c.x) * i) / 12}px ${i % 2 ? -7 : 0}px` })), 700 + (900 - c.x) * 1.6, { easing: "linear" }).then(gone);
  }
  refresh();
}
function giveUp(c: Guest): void {
  shop.finish(c.visit, null);
  mood(c, "angry");
  say(c, CHAT[c.visit.id].bye, 3);
  c.state = "busy";
  SFX.no();
  later(1.6, () => leave(c, false));
}

// --- Beber y sus consecuencias ---
const sized = (html: string, w: number, h: number, k: number): string => resize(html, w * k, h * k);
function applyEffect(c: Guest, id: ProductId, over: boolean): void {
  const { node, top, mouth, neck, k } = drinkerOf(c);
  const fx = node.querySelector(".fxo")!;
  const add = (x: number, y: number, html: string, cls = "grow") => fx.insertAdjacentHTML("beforeend", `<div class="abs" style="left:${x}px;top:${y}px"><div class="${cls}">${html}</div></div>`);
  if (over) node.classList.add("strong");
  const big = (over ? 1.6 : 1) * k;
  const face = (m: Mood) => void (node.dataset.mood = m);
  switch (id) {
    case "descroa":
      if (!c.extra) return node.classList.add("croa");
      burst(c.x - 44, 290, 16, ["#fffaf0", "#c9e58a", "#74bd4b"], 60, 15);
      addExtra(c, c.kind === "frog" ? "son" : "frog");
      if (c.kind === "son" && over) c.extra.classList.add("hipo");
      return SFX.pop();
    case "sopor":
      face("sleep");
      return add(mouth[0] + 8 * k, mouth[1] - 44 * big, `<svg width="${44 * big}" height="${44 * big}" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#cdeefab0" stroke="#fffaf0" stroke-width="3"/><path d="M13 14q4 -5 9 -5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`, "snore");
    case "fuego":
      face("wow");
      add(mouth[0] + 4, mouth[1] - 25 * big, sized(FLAME, 90, 50, big), "fire");
      add(top[0] - 45 * k, top[1] - 26 * k, `<svg width="${90 * k}" height="${40 * k}" viewBox="0 0 90 40"><g fill="#fffaf0b8"><circle cx="20" cy="24" r="9"/><circle cx="12" cy="10" r="6"/><circle cx="70" cy="22" r="10"/><circle cx="80" cy="8" r="6"/></g></svg>`, "snore");
      return SFX.boil();
    case "estiron":
      node.classList.add("estiron");
      c.tall = !c.extra;
      return;
    case "levedad":
      node.classList.add("leve");
      c.tall = !c.extra;
      if (!c.extra) add(88, 226, `<svg width="8" height="70"><path d="M4 0q8 30 -2 70" stroke="#d99a55" stroke-width="4" fill="none"/></svg>`);
      return;
    case "cuerpo":
      return node.classList.add("bulto");
    case "encoge":
      node.classList.add("mini-me");
      c.bub?.remove();
      c.bub = null;
      return SFX.squeak();
    case "invisible":
      return node.classList.add("nadie");
    case "voz":
      face("glad");
      for (let i = 0; i < 3; i++) add(mouth[0] + (26 + i * 24) * k, mouth[1] - (24 + i * 30) * k, `<svg width="${34 * big}" height="${38 * big}" viewBox="0 0 30 34"><path d="M12 26V6L26 3V22" fill="none" stroke="${INK}" stroke-width="7"/><circle cx="8" cy="27" r="6.500" fill="${INK}"/><circle cx="22" cy="23" r="6.500" fill="${INK}"/><path d="M12 26V6L26 3V22" fill="none" stroke="#ffd34d" stroke-width="3"/><circle cx="8" cy="27" r="4" fill="#ffd34d"/><circle cx="22" cy="23" r="4" fill="#ffd34d"/></svg>`, "note");
      return void [0, 3, 6, 3, 8].forEach((i, n) => window.setTimeout(() => SFX.spark(i), n * 170));
    case "brote":
      return add(top[0] - 60 * big, top[1] - 34 * big + (c.visit.id === "cic" ? 40 : 14) * k, sized(FLOWERS, 120, 66, big));
    case "mejunje":
      node.classList.add("hipo");
      return add(0, 0, `<svg width="180" height="240">${([["#e0353a", -30, -24], ["#33b3ab", 26, -34], ["#ffd257", -18, 20], ["#a65fc4", 32, 8], ["#86cf45", 0, -48], ["#f2622c", -40, 4]] as const).map(([f, dx, dy]) => `<circle cx="${mouth[0] + dx * k}" cy="${mouth[1] + dy * k}" r="${7 * k}" fill="${f}"/>`).join("")}</svg>`);
    case "vela":
      face("sleep");
      add(-24, 6, `<svg width="228" height="228" viewBox="0 0 228 228">${p(el(114, 114, 112), INK, 'opacity=".55"')}${p(el(114, 114, 92), "#1c1030", 'opacity=".86"')}</svg>`);
      return add(130, 150, articlePic("vela", true));
    case "amuleto":
      add(neck[0] - 27, neck[1] - 26, articlePic("amuleto", true));
      return face("wow");
    case "ovillo":
      add(0, 0, `<svg width="180" height="240">${ln("M20 200Q90 160 164 196T24 224Q92 176 168 220M34 120Q92 150 152 112M30 92Q90 60 156 96", INK, 14)}${ln("M20 200Q90 160 164 196T24 224Q92 176 168 220M34 120Q92 150 152 112M30 92Q90 60 156 96", "#ff86a6", 8)}</svg>`);
      return face("wow");
    case "escoba": {
      const broom = make($("things"), "abs deaf", articlePic("escoba", true), `left:${c.x - 20}px;top:236px`);
      void move(broom, Array.from({ length: 11 }, (_, i) => ({ translate: `${i < 4 ? -i * 0.25 * (c.x - 50) : -(c.x - 50) + ((i - 3) / 7) * 900}px 0`, rotate: `${i % 2 ? 16 : -16}deg` })), 4200, { easing: "linear" }).then(() => broom.remove());
      G.coins.slice().forEach((m, i) => later(0.5 + i * 0.12, () => collect(m)));
    }
  }
}

export async function deliver(product: Product, c: Guest): Promise<void> {
  const i = G.products.indexOf(product);
  if (i >= 0) G.products.splice(i, 1);
  c.state = "busy";
  learn("give");
  c.cand?.remove();
  c.tick?.remove();
  c.hands?.classList.remove("drum");
  G.idle = 0;
  const { visit } = c;
  const { id, quality, el: node } = product;
  const order = orderOf(visit);
  const right = id === order.want;
  if (G.sel === c) G.sel = waiting()[0] ?? null;
  refresh();
  if (isArticle(id)) {
    await move(node, [{ translate: "0 0" }, { translate: `${c.x - product.x}px -70px`, scale: 0.8 }], 420);
    node.remove();
    SFX.ding();
  } else {
    mood(c, "glad");
    const to = c.extra ? [c.x - 44, 290] as const : [c.x, seatY(c.visit.id, drinkerOf(c).mouth[1])] as const;
    const lift = `${to[0] - product.x + 18}px ${to[1] - BAR_Y}px`;
    await move(node, [{ translate: "0 0" }, { translate: lift, rotate: "-70deg", offset: 0.4 }, { translate: lift, rotate: "-115deg" }], 900);
    if (visit.id === "eva" && !c.extra) {
      await move(node, [{ translate: lift, rotate: "-115deg" }, { translate: `${to[0] - product.x}px 0`, rotate: "0deg" }], 420, { easing: "cubic-bezier(.4,0,1,.6)" });
      node.remove();
      await spray(c, POTIONS[id].color);
    } else SFX.glug();
    node.remove();
  }
  await wait(0.35);
  const over = quality === "over";
  mood(c, right ? "glad" : "wow");
  applyEffect(c, id, over);
  const loved = !right && Math.random() < 0.35;
  // La paga se calcula ya: luego puede cambiar el día.
  const owed = shop.owes(visit, id, c.candle, loved);
  const { fresh } = shop.finish(visit, id, quality);
  say(c, right ? (over && !isArticle(id) ? POTIONS[id].over : order.good) : isArticle(id) ? ARTICLES[id].wrong : POTIONS[id].wrong, 3.4);
  if (right && !over) burst(c.x, 150, 12, ["#ffd257", "#fffaf0", "#f0708c"], 80, 8);
  if (fresh) reveal();
  await wait(2.6);
  if (visit.id === "fal" && id === "fuego") await collapse(c);
  if (loved) {
    say(c, "No es lo que pedí. Ponme otro para llevar.", 2.6);
    await wait(1.8);
  }
  if (right && visit.id === "bru") await barter(c, owed);
  else if (right && (visit.id === "cic" || shop.odd === "regateo")) await haggle(c, owed);
  else drop(c.x, owed);
  await wait(1.1);
  leave(c);
}
/** A don Evaristo se le cae todo: hay que echárselo a presión. */
async function spray(c: Guest, color: string): Promise<void> {
  SFX.pound();
  mood(c, "bored");
  say(c, "Se me cae todo. Échamelo tú, a presión.", 30);
  const node = make($("things"), "abs tool hint", SPRAY, `left:${c.x - 33}px;top:276px;z-index:5`, `spray:${c.slot}`);
  await new Promise<void>((ok) => {
    let puffs = 0;
    c.onPuff = () => {
      puffs++;
      SFX.blow();
      burst(c.x, 220 - puffs * 25, 16, [color, "#fffaf0"], 80, 18);
      mood(c, "wow");
      if (puffs >= 3) ok();
    };
    later(14, ok);
  });
  c.onPuff = null;
  node.remove();
}
/** Falange se afloja: hay que montarlo a golpecitos. */
async function collapse(c: Guest): Promise<void> {
  SFX.pound();
  burst(c.x, 200, 14, ["#f7ebca", "#c7ae7a"], 70, 10);
  const parts = [c.el, c.hands].filter((n) => n !== null);
  for (const n of parts) n.style.visibility = "hidden";
  say(c, "¿Me echas una mano? Las mías están por ahí.", 9);
  const heap = make($("things"), "abs tool hint", BONES, `left:${c.x - 65}px;top:264px`, `bones:${c.slot}`);
  await new Promise<void>((ok) => {
    let hits = 0;
    c.onBone = () => {
      hits++;
      SFX.pop();
      burst(c.x, 280, 5, ["#f7ebca"], 40);
      heap.style.scale = String(1 - hits * 0.12);
      if (hits >= 3) ok();
    };
    later(9, ok);
  });
  c.onBone = null;
  heap.remove();
  for (const n of parts) n.style.visibility = "";
  replay(c.el, "poke");
  mood(c, "glad");
  say(c, "Creo que este brazo no era mío.", 2.4);
  await wait(1.6);
}
/** Bruno no lleva suelto. */
async function barter(c: Guest, owed: number): Promise<void> {
  say(c, "Bruno no lleva suelto. Elige.", 14);
  const goods = [["tooth", TOOTH, "Muela de oro"], ["egg", EGG, "Un huevo. Se mueve"], ["sock", SOCK, "Calcetín casi limpio"]] as const;
  const nodes = goods.map(([id, art, name], i) => {
    const n = make($("things"), "abs tool", art, `left:${c.x - 74 + i * 52}px;top:280px;z-index:5`, `barter:${id}`);
    n.title = name;
    void move(n, [{ scale: 0 }, { scale: 1.15 }, { scale: 1 }], 300, { delay: i * 90 });
    return n;
  });
  const got = await new Promise<string>((ok) => {
    G.onBarter = ok;
    later(12, () => ok("tooth"));
  });
  G.onBarter = null;
  for (const n of nodes) n.remove();
  SFX.ding();
  if (got === "tooth") {
    say(c, "Era de mi hermano.", 2.5);
    drop(c.x, owed + 3);
  } else if (got === "egg") {
    say(c, "Dale calor. Y no le des la espalda.", 3);
    if (shop.pet) drop(c.x, 4);
    else shop.pet = "egg";
    showPet();
  } else {
    say(c, "Es el bueno. El otro tiene dueño.", 3);
    drop(c.x, 1);
  }
}
const OFFERS = ["Te doy", "Uf. Venga,", "¡Me arruinas!", "¡Bandido!", "¡Se acabó el crédito!"];
async function haggle(c: Guest, owed: number): Promise<void> {
  const deal = new Haggle(owed, Math.random);
  for (;;) {
    say(c, `${OFFERS[Math.min(deal.asked, 4)]} ${deal.offer}.`, 20, '<button type="button" data-k="hag:yes">Trato</button><button type="button" data-k="hag:no">Más</button>');
    mood(c, deal.asked < 2 ? "bored" : "angry");
    const more = await new Promise<boolean>((ok) => {
      G.onHaggle = ok;
      later(10, () => ok(false));
    });
    G.onHaggle = null;
    if (!more) {
      say(c, deal.asked ? "Menudo negocio. Hasta mañana." : "¡Ja! Valía el doble.", 2.4);
      break;
    }
    if (!deal.more()) {
      say(c, `¡Se acabó! ${deal.offer} y me voy.`, 2.6);
      SFX.no();
      replay(c.el, "startle");
      break;
    }
    SFX.pop();
  }
  drop(c.x, deal.offer);
}

// --- Monedas ---
/** Caen en la barra y ya son tuyas; recogerlas las lleva al tarro. */
export function drop(x: number, n: number): void {
  shop.earn(n);
  for (let i = 0; i < n; i++) {
    const [cx, cy] = [Math.max(26, x + rnd(-58, 58)), rnd(304, 326)];
    const m: Coin = { x: cx, y: cy, el: make($("things"), "coin", COIN, `left:${cx - 13}px;top:${cy - 13}px`, "coin") };
    void move(m.el, [{ translate: `${x - cx}px -90px`, opacity: 0 }, { translate: "0 -24px", opacity: 1, offset: 0.4 }, { translate: "0 0", offset: 0.7 }, { translate: "0 -8px", offset: 0.85 }, { translate: "0 0" }], 520, { delay: i * 45 });
    G.coins.push(m);
    later(5.5 + i * 0.06, () => collect(m));
  }
}
export function collect(m: Coin): void {
  const i = G.coins.indexOf(m);
  if (i < 0) return;
  G.coins.splice(i, 1);
  SFX.coin();
  void move(m.el, [{ translate: "0 0" }, { translate: `${(847 - m.x) / 2}px -90px` }, { translate: `${847 - m.x}px ${BAR_Y - m.y}px`, scale: 0.6 }], 420).then(() => {
    m.el.remove();
    showCoins();
  });
}
/** En el tarro, lo que ya no está sobre la barra. */
export const showCoins = (): void => void ($("coins").textContent = String(Math.max(0, shop.coins - G.coins.length)));

export function serveTea(c: Guest): boolean {
  if (c.tea) {
    say(c, "Con una taza me vale.", 2.4);
    return false;
  }
  c.tea = true;
  c.candle = 1;
  c.warned = false;
  c.wowUntil = G.clock + 1.4;
  mood(c, "glad");
  learn("tea");
  SFX.glug();
  burst(c.x, 220, 12, ["#ffffff", "#d9f2ff"], 60, 12);
  say(c, CHAT[c.visit.id].tea, 3.2);
  return true;
}
export function poke(c: Guest): void {
  if (c.state === "in" || c.state === "out") return;
  const again = G.clock - c.pokedAt < 2.4;
  c.pokedAt = G.clock;
  if (c.state === "wait") {
    G.sel = c;
    say(c, again ? CHAT[c.visit.id].poke : orderOf(c.visit).say, again ? 2.4 : 6);
    refresh();
    SFX.pop();
  }
  c.el.classList.remove("poke", "spin");
  replay(c.el, again && c.visit.id === "fal" ? "spin" : "poke");
}

/** La cera cambia de color con la paciencia: se ve de lejos quién va mal. */
const WAX = [["#ffffff", "#e2d9ee"], ["#ffc24a", "#e0932a"], ["#ff6b5e", "#c93a4a"]] as const;
function drawCandle(c: Guest): void {
  if (!c.cand) return;
  const level = c.candle > 0.55 ? 0 : c.candle > 0.25 ? 1 : 2;
  const w = shop.up.has("velas") ? 11 : 7.5;
  const y = 62 - Math.round(5 + 34 * c.candle);
  // Se gasta un píxel cada varios segundos: entre medias no hay nada que pintar.
  const key = `${y}.${level}`;
  if (c.cand.dataset.y === key) return;
  c.cand.dataset.y = key;
  const [wax, drip, flame] = ["wax", "drip", "flame"].map((name) => c.cand!.querySelector(`.${name}`)!) as [Element, Element, Element];
  const [light, dark] = WAX[level];
  wax.setAttribute("d", `M${17 - w} 62V${y + 3}Q${17 - w} ${y - 1} 17 ${y - 1}T${17 + w} ${y + 3}V62Q17 66 ${17 - w} 62Z`);
  wax.setAttribute("fill", light);
  drip.setAttribute("d", y < 52 ? `M${17 + w - 4} ${y + 6}V${Math.min(58, y + 16)}` : "");
  drip.setAttribute("stroke", dark);
  flame.setAttribute("d", `M17 ${y - 23}q11 13 0 21q-11 -8 0 -21Z`);
  flame.setAttribute("fill", level === 2 ? "#6fb7ff" : "#ffb12c");
}
export function stepGuests(dt: number): void {
  G.gap -= dt;
  if (!people().length) G.gap = Math.min(G.gap, 1.2);
  if (G.gap <= 0 && people().length < SLOTS.length) {
    const visit = shop.next(people().map((c) => c.visit.id));
    if (visit) enter(visit);
    G.gap = visit ? shop.gap : 2;
  }
  for (const c of people()) {
    if (c.bub && G.clock > c.bubUntil) {
      c.bub.remove();
      c.bub = null;
    }
    if (c.state !== "wait") continue;
    c.candle = Math.max(0, c.candle - dt / c.life);
    drawCandle(c);
    if (G.clock > c.wowUntil) mood(c, calmMood(c));
    c.hands?.classList.toggle("drum", c.candle < 0.5);
    if (c.candle < 0.25 && !c.warned) {
      c.warned = true;
      say(c, CHAT[c.visit.id].late, 4);
    }
    if (c.candle <= 0) giveUp(c);
  }
  G.chat -= dt;
  if (G.chat < 0) {
    G.chat = rnd(9, 15);
    const quiet = waiting().filter((o) => !o.bub);
    if (quiet.length) {
      const c = one(quiet);
      say(c, one(CHAT[c.visit.id].idle), 3.6);
    }
  }
}
/** Alguien parpadea. */
export function blink(): void {
  const all = people();
  if (!all.length) return;
  const { el: node } = one(all);
  node.classList.add("blink");
  later(0.13, () => node.classList.remove("blink"));
}
export function lookAt(x: number, y: number): void {
  for (const c of people()) {
    const [dx, dy] = [x - c.x, y - 180];
    const d = Math.hypot(dx, dy) || 1;
    c.el.style.setProperty("--px", (dx / d).toFixed(1));
    c.el.style.setProperty("--py", (dy / d).toFixed(1));
  }
}
