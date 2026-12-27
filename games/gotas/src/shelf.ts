import { $, setText } from "@testgames/core";
import { POT_ART, THING_ART } from "./art.ts";
import { UPGRADE_IDS, UPGRADES, type UpgradeId } from "./balance.ts";
import { MOUTHS, type Pot, type PotKind } from "./pots.ts";
import type { Fall, Game } from "./sim.ts";

/** Dónde empieza el cristal en la ventana abierta. */
const GLASS_LEFT = 135;
const GLASS_BOTTOM = 390;
const MOUTH_TOP = 442;
const SILL_TOP = 494;
const FALL_MS = 230;
const EMPTY_MS = 320;
const FULL_MS = 450;

export const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Las siete mejoras, cada una en su objeto. */
export function createThings(onBuy: (id: UpgradeId) => boolean, onHover: (id: UpgradeId | null) => void) {
  const things = UPGRADE_IDS.map((id) => {
    const { x, y, hangs, art } = THING_ART[id];
    const el = document.createElement("button");
    el.type = "button";
    el.id = id;
    el.className = hangs ? "thing hangs" : "thing";
    el.style.cssText = `left:${x}px;top:${y}px`;
    el.innerHTML = `${art}<span class="tape">${UPGRADES[id].name}<b></b></span>`;
    el.addEventListener("click", () => {
      if (!onBuy(id)) return;
      el.classList.remove("bought");
      void el.offsetWidth;
      el.classList.add("bought");
    });
    for (const type of ["pointerenter", "focus"]) el.addEventListener(type, () => onHover(id));
    for (const type of ["pointerleave", "blur"]) el.addEventListener(type, () => onHover(null));
    $("things").append(el);
    return { id, el, price: el.querySelector("b")! };
  });
  return (tag: (id: UpgradeId) => { text: string; enough: boolean }): void => {
    for (const { id, el, price } of things) {
      const { text, enough } = tag(id);
      setText(price, text);
      if (el.classList.contains("cant") === enough) el.classList.toggle("cant", !enough);
    }
  };
}

/** Los cuatro cacharros y lo que cae en ellos. El dibujo va un poco por detrás: espera a que llegue la gota. */
export function createPots(game: Game) {
  const slots: { kind: PotKind; el: HTMLElement }[] = [];

  function put(i: number, pot: Pot, jump: boolean): void {
    const el = document.createElement("div");
    el.className = jump ? "pot in" : "pot";
    el.style.left = `${GLASS_LEFT + MOUTHS[i]!.from - 4}px`;
    // El nivel se lee en una regla de cristal pegada al cacharro.
    el.innerHTML = `<svg width="110" height="104">${POT_ART[pot.kind]}<rect x="1" y="44" width="7" height="48" rx="3.500" fill="#eef4f3" stroke="#8a989b"/><rect class="level" x="2.500" y="45.500" width="4" height="45" fill="#2d8fa8"/></svg>`;
    $("pots").append(el);
    slots[i] = { kind: pot.kind, el };
    level(i, pot.has / pot.cap);
    if (!jump) return;
    void el.offsetWidth;
    el.classList.remove("in");
  }

  function level(i: number, full: number): void {
    const { el } = slots[i]!;
    el.style.setProperty("--full", full.toFixed(3));
    el.classList.toggle("lively", full > 0.6);
  }

  function land(fall: Fall, has: number): void {
    if (fall.pot < 0) return;
    const slot = slots[fall.pot]!;
    if (!fall.filled) return level(fall.pot, has);
    level(fall.pot, 1);
    const i = fall.pot;
    setTimeout(() => {
      if (slots[i] !== slot) return;
      slot.el.classList.add("out");
      setTimeout(() => slot.el.remove(), EMPTY_MS);
      put(i, game.pots[i]!, true);
    }, calm.matches ? 0 : FULL_MS);
  }

  function reset(): void {
    $("pots").replaceChildren();
    $("fall").replaceChildren();
    game.pots.forEach((pot, i) => put(i, pot, false));
  }
  reset();

  return {
    /** Pone todo como está de verdad, por ejemplo al abrir la ventana. */
    reset,
    drop(fall: Fall): void {
      const pot = game.pots[fall.pot];
      const has = pot ? pot.has / pot.cap : 0;
      if (calm.matches) return land(fall, has);
      const size = Math.max(6, Math.min(26, (fall.radius / game.scale) * 0.8));
      const el = document.createElement("i");
      el.className = fall.golden ? "fall golden" : "fall";
      el.style.cssText = `left:${GLASS_LEFT + fall.x - size / 2}px;width:${size}px;height:${size * 1.35}px`;
      $("fall").append(el);
      const reach = (pot ? MOUTH_TOP : SILL_TOP) - GLASS_BOTTOM;
      el.animate([{ transform: "none" }, { transform: `translateY(${reach}px)` }], { duration: FALL_MS, easing: "ease-in" }).onfinish = () => {
        if (!el.isConnected) return; // Se recogió la ventana mientras caía.
        el.remove();
        land(fall, has);
      };
    },
  };
}
