/** Caldero, mortero, alambique, tapete y maceta. */
import { ARTICLES, GRIND, INGREDIENTS, isArticle, POTIONS, STILL, type ArtId, type Item } from "./data.ts";
import { INK, ln, ot, poly } from "./art/pen.ts";
import { articlePic, articleSize, bottle, itemPic, SEED, SIGNS } from "./art/things.ts";
import { bandOf, foamAfter, POT_MIN, potionFrom, potRefuses, poundsFor, turnsFor } from "./rules.ts";
import { SFX } from "./sound.ts";
import { $, at, BAR_Y, burst, FOAM_RISE, later, make, MAT_AT, MORTAR_AT, move, POT_AT, POT_MOUTH, replay, rnd, shake, STILL_AT, tip, wait, wobble } from "./stage.ts";
import { G, learn, people, shop, type Product } from "./state.ts";
import { mood } from "./guests.ts";
import { refresh } from "./orders.ts";
import { hold } from "./hand.ts";

const WATER = "#7fc7cf";
const colorOf = (item: Item): string => INGREDIENTS[item.id].color;
function blend(colors: readonly string[]): string {
  const sum = [1, 3, 5].map((i) => colors.reduce((s, c) => s + parseInt(c.slice(i, i + 2), 16), 0) / colors.length);
  return `rgb(${sum.map(Math.round).join()})`;
}

// --- Caldero ---
const brew = () => potionFrom(G.pot.items);
const band = () => bandOf(brew(), shop.up.has("vara"));
export function drawPot(): void {
  const { items } = G.pot;
  const id = brew();
  $("liquid").setAttribute("fill", id ? POTIONS[id].color : items.length ? blend([...items.map(colorOf), WATER]) : WATER);
  $("inpot").innerHTML = items.map((item, k) => `<div class="abs float" data-k="out:${k}" title="Sacar" style="left:${[84, 48, 122][k]}px;top:${[106, 100, 100][k]}px">${itemPic(item, 40)}</div>`).join("");
  const [low, high] = band().map((f) => POT_MOUTH - f * FOAM_RISE) as [number, number];
  const ready = items.length >= POT_MIN;
  const half = (high - low) / 2;
  $("stick").innerHTML = ln("M190 146L200 26", INK, 13) + ln("M190 146L200 26", "#fff6d8", 7)
    + [0.2, 0.4, 0.6, 0.8, 1].map((f) => ln(`M${190 + f * 9} ${POT_MOUTH - f * FOAM_RISE}h-6`, INK, 3)).join("")
    + (ready ? ot(`M200 ${low}l-24 0l-10 ${half}l10 ${half}l26 0Z`, id ? POTIONS[id].color : "#c9c3d8", 3.4) : "");
  $("mark").setAttribute("d", ready ? `M20 ${low}H168M20 ${high}H168` : "");
}
let foamy = true;
export function drawFoam(): void {
  const { foam, pouring } = G.pot;
  const [big, inner] = [$("foam"), $("foam2")];
  if (foam < 0.02) {
    if (foamy) for (const node of [big, inner]) node.setAttribute("d", "");
    foamy = false;
    return;
  }
  foamy = true;
  const [t, w] = [POT_MOUTH - foam * FOAM_RISE, G.clock * 7];
  const [a, b, c] = [4 * Math.sin(w), 4 * Math.sin(w * 1.3 + 1), 4 * Math.sin(w * 0.8 + 2)];
  const shape = (o: number) => `M${24 + o} 134C${16 + o} ${t + 34 + o} ${30 + o} ${t + 10 + a + o} ${52 + o} ${t + 8 + b + o}C${58 + o} ${t - 8 + b + o} 90 ${t - 8 - a + o} 102 ${t + 3 + c + o}C116 ${t - 9 + a + o} ${150 - o} ${t - 6 + c + o} ${156 - o} ${t + 9 + b + o}C${180 - o} ${t + 12 - a + o} ${194 - o} ${t + 36 + o} ${186 - o} 134C180 150 30 150 ${24 + o} 134Z`;
  const id = brew();
  big.setAttribute("d", shape(0));
  big.setAttribute("fill", id ? POTIONS[id].color : "#a89a72");
  inner.setAttribute("d", shape(12));
  inner.setAttribute("fill", pouring ? "#ffffffa0" : "#ffffff55");
}
export const WHOLE = "Eso entero no se deshace. Pásalo por el mortero.";
/** Devuelve por qué no, o `null` si entró. */
export function potAdd(item: Item): string | null {
  if (G.pot.pouring) return "Espera, que está saliendo.";
  const no = potRefuses(G.pot.items, item);
  if (no) return no === "whole" ? WHOLE : no === "twice" ? "De eso ya hay dentro." : "No cabe más. Aviva el fuego o saca algo.";
  G.pot.items.push(item);
  G.pot.foam = 0;
  learn("pot");
  SFX.plop();
  burst(POT_AT.x, 250, 9, [colorOf(item), "#ffffff"], 50, 9);
  drawPot();
  refresh();
  if (brew()) {
    SFX.ding();
    void wobble($("pot"), "scale", ["1", "1.05 .95", "1"], 300);
  }
  return null;
}
export function potTake(k: number): Item | null {
  if (G.pot.pouring) return null;
  const item = G.pot.items.splice(k, 1)[0] ?? null;
  G.pot.foam = 0;
  drawPot();
  return item;
}
async function pour(spilled: boolean): Promise<void> {
  const id = brew() ?? "mejunje";
  const over = spilled || shop.odd === "luna";
  G.pot.pouring = true;
  G.pumping = false;
  learn("bellows");
  if (over) {
    if (spilled) G.pot.foam = 1;
    SFX.boil();
    burst(POT_AT.x, 230, 30, [POTIONS[id].color, "#ffffff"], 130, 15);
    shake();
    tip(POT_AT.x, 130, spilled ? "¡Se te ha ido la mano! Saldrá fuerte." : "Hay luna llena: saldrá fuerte.");
  } else {
    SFX.ding();
    burst(POT_AT.x, 180, 16, ["#ffd257", "#fffaf0"], 90, 8);
  }
  await wait(0.55);
  Object.assign(G.pot, { items: [], pouring: false, foam: 0 });
  drawPot();
  drawFoam();
  const quality = over ? "over" : "good";
  if (shop.up.has("doble") && G.products.length < 4) {
    newProduct({ id, quality }, POT_AT.x - 70, 200);
    newProduct({ id, quality }, POT_AT.x + 70, 200);
  } else newProduct({ id, quality }, POT_AT.x, 200);
}
export function startPump(): void {
  if (G.pot.pouring) return;
  if (G.pot.items.length < POT_MIN) {
    SFX.blow();
    return tip(1150, 230, "Con el caldero así no hay nada que hervir.");
  }
  G.pumping = true;
  G.pot.held = 0;
  $("bellows").classList.add("on");
}
export function stopPump(quiet = false): void {
  $("bellows").classList.remove("on");
  if (!G.pumping) return;
  G.pumping = false;
  if (quiet || G.pot.pouring) return;
  if (G.pot.foam >= band()[0]) void pour(false);
  else tip(POT_AT.x, 150, "Un poco más. Hasta la marca.");
}
export function stepPot(dt: number): void {
  const { pot } = G;
  if (G.pumping) {
    pot.held += dt;
    pot.foam = foamAfter(pot.foam, pot.held, dt, true);
    if (Math.random() < dt * 4) SFX.blow();
    if (pot.foam >= 1) void pour(true);
  } else if (!pot.pouring && pot.foam > 0) pot.foam = foamAfter(pot.foam, 0, dt, false);
  drawFoam();
  $("blaze").style.scale = G.pumping ? "1.7" : "1";
}

// --- Lo que ya está hecho ---
const isTall = (id: Product["id"]): boolean => isArticle(id) && articleSize(id).h > 80;
export function productHTML({ id }: Pick<Product, "id">): string {
  if (!isArticle(id)) return bottle(id);
  const tall = isTall(id);
  return `<div style="display:grid;place-items:end center;width:52px;height:${tall ? 96 : 66}px">${articlePic(id, true, tall ? 94 : Math.min(66, articleSize(id).h))}</div>`;
}
function newProduct(what: Pick<Product, "id" | "quality">, fromX: number, fromY: number): void {
  const x = [800, 762, 724, 686].find((s) => !G.products.some((q) => Math.abs(q.x - s) < 26)) ?? 648;
  const el = make($("things"), `prod${isTall(what.id) ? " tall" : ""}`, productHTML(what), `left:${x}px;z-index:4`, "prod");
  const product: Product = { ...what, x, v: 0, sent: false, el };
  void move(el, [{ translate: `${fromX - x}px ${fromY - BAR_Y}px`, scale: 0.3 }, { translate: `${(fromX - x) / 2}px -190px`, scale: 1.1 }, { translate: "0 0", scale: 1 }], 620).then(() => el.getAnimations().forEach((a) => a.cancel()));
  SFX.pop();
  G.products.push(product);
  refresh();
}

// --- Mortero ---
export function mortarAdd(item: Item): string | null {
  if (!GRIND[item.id]) return "Eso va entero al caldero.";
  if (G.mortar) return "El mortero está ocupado.";
  G.mortar = { id: item.id, hits: 0, need: poundsFor(item.id, shop.up.has("mano")), loose: 0 };
  SFX.plop();
  drawMortar();
  refresh();
  return null;
}
export const groundReady = (): boolean => !!G.mortar && G.mortar.hits >= G.mortar.need && !G.mortar.loose;
export function drawMortar(): void {
  const m = G.mortar;
  const t = m ? Math.min(1, m.hits / m.need) : 0;
  const ready = groundReady();
  $("inbowl").innerHTML = !m ? ""
    : ready ? `<div style="translate:0 -12px">${itemPic({ id: m.id, form: "polvo" })}</div>`
      : `<div style="scale:${1 - t * 0.45};opacity:${1 - t * 0.5}">${itemPic({ id: m.id, form: "entero" }, 46)}</div>${t ? `<div class="abs" style="top:2px;opacity:${t}">${itemPic({ id: m.id, form: "polvo" }, 46)}</div>` : ""}`;
  $("mortar").style.cursor = ready ? "grab" : "pointer";
  $("pestle").style.opacity = ready ? "0" : "1";
}
export function pound(): void {
  const m = G.mortar;
  if (!m) return tip(MORTAR_AT.x, 200, "Echa aquí el cuerno o las semillas.");
  if (m.hits >= m.need) return tip(MORTAR_AT.x, 200, "¡Se han escapado! Atrápalas.");
  m.hits++;
  learn("mortar");
  SFX.pound();
  replay($("mortar"), "hit");
  burst(MORTAR_AT.x, 270, 6, [INGREDIENTS[m.id].color, "#ffffff"], 44, 6);
  if (m.id === "semillas" && m.hits < m.need) {
    m.loose++;
    const to = rnd(-230, -90);
    const seed = make($("things"), "abs tool", SEED, "left:916px;top:304px;padding:7px;margin:-7px;z-index:6", "seed");
    void move(seed, [0, 1, 2, 3, 4].map((i) => ({ translate: `${(to * i) / 4}px ${i % 2 ? -46 + i * 6 : i === 0 ? -40 : 0}px` })), 900).then(() => seed.firstElementChild?.classList.add("hop"));
    SFX.squeak();
  }
  if (groundReady()) SFX.ding();
  drawMortar();
  refresh();
}
export function catchSeed(node: HTMLElement, x: number, y: number): void {
  node.remove();
  learn("seed");
  if (G.mortar) G.mortar.loose--;
  SFX.pick();
  burst(x, y, 5, ["#f09a35"], 30);
  if (groundReady()) SFX.ding();
  drawMortar();
  refresh();
}
export function takeDust(): Item | null {
  if (!G.mortar || !groundReady()) return null;
  const { id } = G.mortar;
  G.mortar = null;
  learn("dust");
  drawMortar();
  return { id, form: "polvo" };
}

// --- Alambique ---
export function stillAdd(item: Item): string | null {
  if (!STILL[item.id]) return "Aquí solo se destila guindilla o escarcha.";
  if (item.form !== "entero") return "Eso ya no da más de sí.";
  if (G.still) return "El alambique está ocupado.";
  G.still = { id: item.id, turned: 0, need: turnsFor(item.id) };
  learn("still");
  SFX.plop();
  drawStill();
  refresh();
  return null;
}
export const essenceReady = (): boolean => !!G.still && G.still.turned >= G.still.need;
export function drawStill(): void {
  const s = G.still;
  const t = s ? Math.min(1, s.turned / s.need) : 0;
  const ready = essenceReady();
  $("crank").style.rotate = `${((s?.turned ?? 0) * 360).toFixed(0)}deg`;
  const color = s ? INGREDIENTS[s.id].color : WATER;
  const top = 87 - t * 24;
  $("flask").setAttribute("d", t > 0.04 ? `M95 ${top}H117V84Q117 87 114 87H98Q95 87 95 84Z` : "");
  $("flask").setAttribute("fill", color);
  $("drip").setAttribute("d", t > 0 && !ready ? "M106 60q5 7 0 9q-5 -2 0 -9Z" : "");
  $("drip").setAttribute("fill", color);
  $("instill").innerHTML = !s ? "" : ready ? `<div class="float">${itemPic({ id: s.id, form: "esencia" }, 46)}</div>` : `<div style="translate:-50px 6px;scale:${1 - t * 0.6}">${itemPic({ id: s.id, form: "entero" }, 38)}</div>`;
  $("still").style.cursor = ready ? "grab" : "pointer";
}
/** Vueltas a la manivela: 1 es una entera. */
export function crank(turns: number): void {
  const s = G.still;
  if (!s || essenceReady()) return;
  const before = Math.floor(s.turned * 4);
  s.turned = Math.min(s.need, s.turned + turns);
  if (Math.floor(s.turned * 4) !== before) SFX.crank();
  if (essenceReady()) {
    learn("crank");
    G.cranking = null;
    SFX.ding();
    burst(STILL_AT.x + 38, 130, 14, [INGREDIENTS[s.id].color, "#ffffff"], 60, 8);
    refresh();
  }
  drawStill();
}
export function takeEssence(): Item | null {
  if (!G.still || !essenceReady()) return null;
  const { id } = G.still;
  G.still = null;
  learn("essence");
  drawStill();
  return { id, form: "esencia" };
}

// --- Tapete ---
export function matPut(id: ArtId): string | null {
  if (G.mat) return "Primero termina lo que hay en el tapete.";
  G.mat = { id, i: 0, done: false };
  learn("mat0");
  SFX.pop();
  drawMat();
  refresh();
  return null;
}
export function drawMat(): void {
  const m = G.mat;
  if (!m) {
    $("onmat").innerHTML = "";
    $("sign").innerHTML = "";
    return;
  }
  const { w, h } = articleSize(m.id);
  const points = SIGNS[ARTICLES[m.id].sign];
  const [x, y] = points[m.i]!;
  $("onmat").innerHTML = at(62 - w / 2, 142 - h, articlePic(m.id, false));
  $("sign").innerHTML = ln(poly(points), INK, 15) + ln(poly(points), "#fff1d2", 5, 'stroke-dasharray="1 11"') + (m.i ? ln(poly(points.slice(0, m.i + 1)), "#ffd34d", 9) : "")
    + `<circle class="spot" cx="${x}" cy="${y}" r="10" fill="#ffd257" stroke="${INK}" stroke-width="3.500"/>`;
}
export function trace(x: number, y: number): void {
  const m = G.mat;
  if (!m || m.done) return;
  const points = SIGNS[ARTICLES[m.id].sign];
  const [lx, ly] = [x - 1271, y - 204];
  for (let j = Math.min(points.length - 1, m.i + 2); j > m.i; j--) {
    const [px, py] = points[j]!;
    if (Math.hypot(px - lx, py - ly) >= 19) continue;
    m.i = j;
    SFX.spark(j);
    burst(x, y, 3, ["#ffd257", "#fffaf0"], 30, 6);
    drawMat();
    break;
  }
  if (m.i < points.length - 1) return;
  m.done = true;
  learn("mat");
  SFX.ding();
  burst(MAT_AT.x, 260, 24, ["#ffd257", "#fffaf0", "#24868f"], 100, 9);
  later(0.35, () => {
    G.mat = null;
    drawMat();
    newProduct({ id: m.id, quality: "good" }, MAT_AT.x, 260);
  });
}

// --- Maceta ---
const TUGS = 3;
const FREE_AT = 52;
/** Se agarra a su maceta: hay que tirar hacia arriba, o insistir con tres clics. */
export function pull(dy: number): void {
  const d = Math.max(0, Math.min(60, dy));
  const leaves = $("leaves");
  leaves.style.transform = `translateY(${-d * 0.35}px) scaleY(${1 + d / 90})`;
  if (d < FREE_AT && G.tugs < TUGS) return;
  Object.assign(G, { pulling: null, tugs: 0, grown: false });
  learn("planter");
  leaves.style.transform = "scale(0)";
  later(7, () => {
    G.grown = true;
    leaves.style.transform = "";
    void wobble(leaves, "scale", ["0", "1.15", "1"], 500);
    refresh();
  });
  SFX.scream();
  shake();
  for (const c of people()) {
    replay(c.el, "startle");
    if (c.state !== "wait") continue;
    mood(c, "wow");
    c.wowUntil = G.clock + 1;
  }
  hold({ kind: "item", item: { id: "mandragora", form: "entero" } }, itemPic({ id: "mandragora", form: "entero" }, 64));
}
export function tugPlanter(y: number): void {
  if (!G.grown) return tip(1290, 110, "Está rebrotando. Dale un momento.");
  G.tugs++;
  G.pulling = y;
  SFX.squeak();
  pull(12 * G.tugs);
  if (G.tugs === 1) tip(1270, 100, "Se agarra. ¡Tira hacia arriba!", 1.8);
}
export const relaxPlanter = (): void => {
  if (G.pulling === null) return;
  G.pulling = null;
  if (G.grown) $("leaves").style.transform = "";
};
/** Lo que vuelve al sitio de donde salió. */
export function putBack(item: Item): void {
  if (item.form === "polvo" && !G.mortar) {
    G.mortar = { id: item.id, hits: 9, need: 1, loose: 0 };
    drawMortar();
  } else if (item.form === "esencia" && !G.still) {
    G.still = { id: item.id, turned: 1, need: 1 };
    drawStill();
  }
}
