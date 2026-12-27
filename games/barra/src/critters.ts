/** Polillas, el ratón que roba y lo que salga del huevo. */
import { PLACES } from "./data.ts";
import { COIN } from "./art/store.ts";
import { itemPic, MOUSE } from "./art/things.ts";
import { drop, showCoins } from "./guests.ts";
import { SFX } from "./sound.ts";
import { $, at, burst, LAMP_AT, make, petArt, rnd, wobble } from "./stage.ts";
import { G, shop, type Moth } from "./state.ts";

export function addMoth(): void {
  const el = make($("moths"), "moth", itemPic({ id: "polilla", form: "entero" }, 40), "", "moth");
  G.moths.push({ a: rnd(0, 6.28), r: rnd(38, 62), s: rnd(1.1, 2.1) * (Math.random() < 0.5 ? -1 : 1), w: rnd(0, 6), el });
}
export function fillMoths(): void {
  $("moths").replaceChildren();
  G.moths = [];
  for (let i = 0; i < PLACES[shop.place].moths; i++) addMoth();
  flyMoths();
}
const flight = (m: Moth): string => {
  const a = m.a + G.clock * m.s;
  return `translate(${(LAMP_AT.x + Math.cos(a) * m.r * 1.05 + 5 * Math.sin(G.clock * 7 + m.w)).toFixed(1)}px,${(LAMP_AT.y + Math.sin(a) * m.r * 0.62 + 5 * Math.cos(G.clock * 6 + m.w)).toFixed(1)}px)`;
};
export function flyMoths(): void {
  for (const m of G.moths) m.el.style.transform = flight(m);
}

const nextMouse = (): number => (shop.odd === "ratones" ? rnd(13, 20) : rnd(40, 70));
export const resetMouse = (): void => void (G.mouseIn = nextMouse() + (shop.day === 1 ? 10 : 0));
export function sendMouse(): void {
  if (shop.coins < 3 || G.mouse) return;
  const el = make($("things"), "abs tool", `<div style="scale:-1 1">${MOUSE}</div>`, "left:0;top:304px;padding:10px;margin:-10px;z-index:3", "mouse");
  G.mouse = { el, x: -40, dir: 1, loot: 0, scared: false };
  SFX.squeak();
}
const turnBack = (el: HTMLElement): void => void ((el.firstElementChild as HTMLElement).style.scale = "1 1");
export function stepMouse(dt: number): void {
  G.mouseIn -= dt;
  if (G.mouseIn < 0) {
    G.mouseIn = nextMouse();
    sendMouse();
  }
  const m = G.mouse;
  if (!m) return;
  m.x += m.dir * (m.scared ? 560 : m.dir > 0 ? 170 : 230) * dt;
  if (m.dir > 0 && m.x > 780) {
    m.dir = -1;
    m.loot = shop.steal();
    showCoins();
    turnBack(m.el);
    m.el.insertAdjacentHTML("beforeend", at(4, -6, COIN));
    SFX.coin();
  }
  if (shop.pet === "dragon" && m.dir > 0 && m.x > 420) {
    sneeze();
    shoo();
  }
  m.el.style.transform = `translate(${m.x.toFixed(1)}px,${(Math.abs(Math.sin(m.x / 14)) * -6).toFixed(1)}px)`;
  if (m.x < -80) {
    m.el.remove();
    G.mouse = null;
  }
}
/** Suelta lo que llevaba, y una moneda por el susto. */
export function shoo(): void {
  const m = G.mouse;
  if (!m || m.scared) return;
  m.scared = true;
  m.dir = -1;
  turnBack(m.el);
  SFX.squeak();
  burst(m.x + 40, 315, 8, ["#fffaf0", "#aaa0b8"], 50);
  if (m.loot) m.el.lastElementChild?.remove();
  drop(m.x + 60, m.loot + 1);
  m.loot = 0;
}

export function showPet(): void {
  const node = $("pet");
  node.hidden = !shop.pet;
  node.innerHTML = shop.pet ? petArt(shop.pet) : "";
  node.title = shop.pet === "egg" ? "Un huevo. Se mueve" : "Espanta ratones";
}
export function sneeze(): void {
  if (shop.pet === "egg") {
    SFX.pop();
    void wobble($("pet"), "rotate", ["0deg", "10deg", "-9deg", "0deg"], 400);
    return;
  }
  SFX.blow();
  burst(1228, 236, 16, ["#ffb12c", "#ee5a24", "#fff1a8"], 90, 12);
  void wobble($("pet"), "scale", ["1", "1.2 .8", "1"], 300);
}
