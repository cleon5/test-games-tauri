/** La mano: coger, arrastrar, soltar y lanzar por la barra. También vale con dos clics. */
import { CHAT, INGREDIENTS, type Item } from "./data.ts";
import { CUP } from "./art/store.ts";
import { articlePic, itemPic } from "./art/things.ts";
import { orderOf } from "./rules.ts";
import { deliver, say, serveTea } from "./guests.ts";
import { matPut, mortarAdd, potAdd, productHTML, putBack, stillAdd } from "./kitchen.ts";
import { refresh } from "./orders.ts";
import { SFX } from "./sound.ts";
import { $, burst, MAT_AT, MORTAR_AT, POT_AT, STILL_AT, tip } from "./stage.ts";
import { G, waiting, type Guest, type Held, type Product } from "./state.ts";

export const cursor = { x: 700, y: 100 };
let trail: { x: number; t: number }[] = [];
const TRAIL_MS = 90;
/** Más rápido que esto, al soltar, es un lanzamiento. En píxeles de escena por segundo. */
const THROW = 420;
const SLIDE_DRAG = 2.4;
const [LEFT, RIGHT] = [50, 812];

export function track(x: number, y: number, fresh = false): void {
  Object.assign(cursor, { x, y });
  const t = performance.now();
  trail = fresh ? [{ x, t }] : [...trail.filter((q) => t - q.t < TRAIL_MS), { x, t }];
  if (G.held) moveHeld();
}
export function hold(what: Held, html: string): void {
  G.held = { ...what, fromX: cursor.x, fromY: cursor.y, stuck: false };
  $("held").innerHTML = `<div>${html}</div>`;
  moveHeld();
  refresh();
}
export const holdItem = (item: Item, size = 56): void => {
  SFX.pick();
  hold({ kind: "item", item }, itemPic(item, size));
};
export const holdTea = (): void => {
  SFX.pick();
  hold({ kind: "tea" }, CUP);
};
export const holdBlank = (id: Parameters<typeof articlePic>[0]): void => {
  SFX.pick();
  hold({ kind: "blank", id }, articlePic(id, false));
};
export function holdProduct(product: Product): void {
  const i = G.products.indexOf(product);
  if (i < 0) return;
  G.products.splice(i, 1);
  product.el.style.display = "none";
  SFX.pick();
  hold({ kind: "product", product }, productHTML(product));
}
function moveHeld(): void {
  const d = $("held").firstElementChild as HTMLElement | null;
  if (d) Object.assign(d.style, { left: `${cursor.x}px`, top: `${cursor.y}px` });
}
function letGo(): void {
  G.held = null;
  $("held").innerHTML = "";
}
const near = (x: number, y: number, to: { x: number; y: number }, rx: number, ry: number): boolean => Math.abs(x - to.x) < rx && Math.abs(y - to.y) < ry;
function guestAt(x: number, y: number): Guest | null {
  if (y < 60 || y > 455 || x > 846) return null;
  return waiting().filter((c) => Math.abs(c.x - x) < 76).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null;
}
function place(product: Product): void {
  product.el.style.display = "";
  product.el.style.left = `${product.x}px`;
  G.products.push(product);
}
function setDown(product: Product, x: number, thrown: number): void {
  product.x = Math.max(LEFT, Math.min(RIGHT, x));
  product.v = thrown;
  product.sent = true;
  if (thrown) {
    // Un empujón cerca de quien lo pidió llega justo.
    const stop = product.x + thrown / SLIDE_DRAG;
    const c = waiting().find((o) => orderOf(o.visit).want === product.id && Math.abs(o.x - stop) < 150);
    if (c) product.v = (c.x - product.x) * SLIDE_DRAG;
    SFX.slide();
  }
  place(product);
  refresh();
}

/** Suelta lo que llevas. Devuelve si había sitio. */
export function dropHeld(thrown = 0): boolean {
  const h = G.held;
  if (!h) return true;
  const { x, y } = cursor;
  let no: string | null = null;
  let done = false;
  const c = guestAt(x, y);
  if (h.kind === "item") {
    const { item } = h;
    const put = near(x, y, POT_AT, 118, 105) ? potAdd : item.form !== "polvo" && near(x, y, MORTAR_AT, 56, 80) ? mortarAdd : !$("still").hidden && near(x, y, STILL_AT, 76, 64) ? stillAdd : null;
    if (put) {
      no = put(item);
      done = !no;
    } else if (c && y < 330) {
      say(c, CHAT[c.visit.id].eat, 2.6);
      c.el.classList.add("poke");
      done = c.visit.id === "bru";
      if (done) SFX.glug();
    }
  } else if (h.kind === "blank") {
    if (near(x, y, MAT_AT, 74, 110)) {
      no = matPut(h.id);
      done = !no;
    } else if (c) no = "Así, sin encantar, no hace nada. Al tapete.";
  } else if (h.kind === "tea") {
    done = c !== null && serveTea(c);
  } else {
    const { product } = h;
    if (c && !thrown) {
      letGo();
      product.x = x;
      place(product);
      void deliver(product, c);
      return true;
    }
    if (y > 150) {
      letGo();
      setDown(product, x, thrown);
      return true;
    }
  }
  if (done) {
    letGo();
    refresh();
    return true;
  }
  if (no) {
    tip(x, y - 70, no);
    SFX.no();
  }
  return false;
}
/** Lo que no encaja vuelve a su sitio. */
export function giveBack(): void {
  const h = G.held;
  if (!h) return;
  letGo();
  if (h.kind === "product") {
    Object.assign(h.product, { v: 0, sent: false, x: 800 });
    place(h.product);
  } else if (h.kind === "item") {
    putBack(h.item);
    if (h.item.form === "entero") burst(cursor.x, cursor.y, 6, [INGREDIENTS[h.item.id].color], 30, 7);
  }
  refresh();
}
export function release(): void {
  const h = G.held;
  if (!h) return;
  const now = performance.now();
  trail = trail.filter((q) => now - q.t < TRAIL_MS);
  const [a, b] = [trail[0], trail[trail.length - 1]];
  const seconds = a && b ? (b.t - a.t) / 1000 : 0;
  const speed = seconds > 0.02 ? (b!.x - a!.x) / seconds : 0;
  const thrown = h.kind === "product" && Math.abs(speed) > THROW ? Math.max(-1500, Math.min(1500, speed)) : 0;
  const far = Math.hypot(cursor.x - h.fromX, cursor.y - h.fromY);
  // Un clic sin arrastrar: se queda en la mano hasta el siguiente clic.
  if (!h.stuck && !thrown && far < 14) {
    h.stuck = true;
    return;
  }
  if (dropHeld(thrown)) return;
  // La mandrágora sale de golpe, a veces con el botón aún pulsado.
  if (!h.stuck && h.kind === "item" && h.item.id === "mandragora" && far < 110) {
    h.stuck = true;
    return;
  }
  giveBack();
}
export function stepProducts(dt: number): void {
  for (const q of [...G.products]) {
    if (!q.sent) continue;
    q.v *= Math.exp(-SLIDE_DRAG * dt);
    q.x += q.v * dt;
    if (q.x < LEFT || q.x > RIGHT) {
      q.x = Math.max(LEFT, Math.min(RIGHT, q.x));
      q.v *= -0.45;
      SFX.pound();
    }
    q.el.style.left = `${q.x.toFixed(1)}px`;
    if (Math.abs(q.v) >= 26) continue;
    Object.assign(q, { sent: false, v: 0 });
    const c = waiting().filter((o) => Math.abs(o.x - q.x) < 78).sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
    if (c) void deliver(q, c);
  }
}
