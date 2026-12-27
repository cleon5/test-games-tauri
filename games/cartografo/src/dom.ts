import { formatNumber } from "@testgames/core";
import { GOODS_ART } from "./art.ts";
import type { Price } from "./balance.ts";
import { sketch, type Sketch } from "./pen.ts";
import type { Game, Goods } from "./sim.ts";
import { GOODS, type Good } from "./world.ts";

type Child = Node | string | false | null | undefined;
type Props = { class?: string; click?: (event: MouseEvent) => void; [name: string]: unknown };

/** Crea un elemento con sus hijos. Los atributos con `false` o `null` no se ponen. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === "click") element.addEventListener("click", value as (event: Event) => void);
    else if (name === "class") element.className = value as string;
    else if (value === true) element.setAttribute(name, "");
    else if (value !== false && value !== null && value !== undefined) element.setAttribute(name, String(value));
  }
  element.append(...children.filter((c): c is Node | string => c !== false && c !== null && c !== undefined));
  return element;
}

/** Un dibujo en su propio lienzo. Con `shadow`, solo la silueta: algo que aún no se ha encontrado. */
export function art(pieces: Sketch, size: number, shadow = false): HTMLCanvasElement {
  const scale = Math.max(1, devicePixelRatio) * (size / 34);
  const canvas = h("canvas", { class: "art", "aria-hidden": "true", width: Math.ceil(34 * scale), height: Math.ceil(34 * scale), style: `width:${size}px;height:${size}px` });
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  c.translate(17, 17);
  sketch(c, pieces);
  if (shadow) {
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#14234a";
    c.fillRect(-20, -20, 40, 40);
  }
  return canvas;
}

export const GOOD_NAMES: Record<Good | "oro", string> = { oro: "oro", madera: "madera", piedra: "piedra", especias: "especias" };

/** «[moneda] 120 [tronco] 8». Lo que falta va marcado. */
export function priceTag(price: Price, game: Game): HTMLElement {
  const parts = (Object.entries(price) as [Good | "oro", number][]).map(([key, value]) => {
    const short = (key === "oro" ? game.s.gold : game.s.goods[key]) + 1e-9 < value;
    return h("span", { class: short ? "amount short" : "amount", title: `${formatNumber(value)} de ${GOOD_NAMES[key]}` }, art(GOODS_ART[key]!, 17), formatNumber(value), h("span", { class: "sr" }, ` de ${GOOD_NAMES[key]}`));
  });
  return h("span", { class: "price" }, ...parts);
}

export function gains(gold: number, goods: Goods): HTMLElement {
  const list = [["oro", gold] as const, ...GOODS.map((g) => [g, goods[g]] as const)].filter(([, value]) => value > 0);
  return h("p", { class: "gains" }, ...list.map(([key, value]) => h("span", { class: "amount" }, art(GOODS_ART[key]!, 22), `+${formatNumber(value)}`, h("span", { class: "sr" }, ` de ${GOOD_NAMES[key]}`))));
}

/** «40 s», «12 min», «1 h 5 min». Siempre hacia arriba: nunca promete de más. */
export function timeText(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))} s`;
  const minutes = Math.ceil(seconds / 60 - 1e-6);
  if (minutes < 60) return `${minutes} min`;
  return minutes % 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes / 60} h`;
}

export const listText = (items: string[]): string => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`);
export const percent = (share: number): string => `${Math.floor(share * 100)} %`;
