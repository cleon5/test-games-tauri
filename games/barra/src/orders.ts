/** Las comandas, y señalar lo que toca hacer a quien aún no lo sabe. */
import { ARTICLES, isArticle, POTIONS, type Item } from "./data.ts";
import { resize } from "./art/pen.ts";
import { BOWL, PEG, STILL_ART, TICKET, TICKET_ON } from "./art/store.ts";
import { articlePic, bottle, itemPic, signPic } from "./art/things.ts";
import { hasItem, orderOf } from "./rules.ts";
import { $ } from "./stage.ts";
import { G, people, shop, waiting, type Guest } from "./state.ts";
import { essenceReady, groundReady } from "./kitchen.ts";

export interface Step {
  /** Qué gesto es. En cuanto lo haces una vez, ya no se señala. */
  step: string;
  sel: string;
  node?: HTMLElement;
  item?: Item;
}
const raw = (item: Item): Item => ({ id: item.id, form: "entero" });
/** Dónde se coge cada cosa. */
const source = ({ id }: Item): Step =>
  id === "polilla" ? { step: "moth", sel: '[data-k="moth"]' } : id === "mandragora" ? { step: "planter", sel: "#planter" } : { step: "ing", sel: `[data-k="ing:${id}"]` };

export function nextStep(c: Guest | null): Step | null {
  if (!c) return null;
  const { want } = orderOf(c.visit);
  const h = G.held;
  const give: Step = { step: "give", sel: `.cust[data-k="cust:${c.slot}"]` };
  if (h?.kind === "product" && h.product.id === want) return give;
  const made = G.products.find((q) => q.id === want);
  if (made) return { step: "give", sel: "", node: made.el };
  if (isArticle(want)) {
    if (G.mat) return G.mat.id === want ? { step: "mat", sel: "#mat" } : null;
    return h?.kind === "blank" ? { step: "mat0", sel: "#mat" } : { step: "art", sel: `[data-k="art:${want}"]` };
  }
  const { need } = POTIONS[want];
  if (G.pot.items.some((i) => !hasItem(need, i))) return { step: "out", sel: "#inpot" };
  const miss = need.filter((n) => !hasItem(G.pot.items, n));
  if (!miss.length) return { step: "bellows", sel: "#bellows" };
  if (h?.kind === "item") {
    if (hasItem(miss, h.item)) return { step: "pot", sel: "#pot", item: h.item };
    const part = miss.find((n) => n.id === h.item.id);
    if (part) return { step: part.form === "polvo" ? "mortar" : "still", sel: part.form === "polvo" ? "#mortar" : "#still", item: part };
  }
  for (const n of miss) {
    if (n.form === "polvo" && G.mortar?.id === n.id) {
      if (G.mortar.loose && G.mortar.hits >= G.mortar.need) return { step: "seed", sel: '[data-k="seed"]', item: n };
      return { step: groundReady() ? "dust" : "mortar", sel: "#mortar", item: n };
    }
    if (n.form === "esencia" && G.still?.id === n.id) return { step: essenceReady() ? "essence" : "crank", sel: "#still", item: n };
  }
  const first = miss[0]!;
  return { ...source(first), item: first };
}

const cell = (html: string, done: boolean, now: boolean): string => `<div class="ic${done ? " done" : ""}${now ? " now" : ""}">${html}</div>`;
const small = (html: string, w: number, h: number): string => `<div class="bad">${resize(html, w, h)}</div>`;
const how = ({ form }: Item, k: number): string => (form === "polvo" ? small(BOWL, 24 * k, 18 * k) : form === "esencia" ? small(STILL_ART, 28 * k, 22 * k) : "");
/** Sobre un color oscuro, letra clara. */
const inkOn = (color: string): string => ([1, 3, 5].reduce((s, i, k) => s + parseInt(color.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k]!, 0) < 120 ? "#ffffff" : "var(--ink)");
/** Lo que lleva a la izquierda, lo que sale a la derecha y el nombre sobre su color. */
const paper = (on: boolean, name: string, color: string, parts: string, result: string): string =>
  `<div class="abs" style="left:${on ? -10 : 0}px;top:${on ? -10 : 0}px">${on ? TICKET_ON : TICKET}</div><div class="abs peg">${PEG}</div><div class="parts">${parts}</div><div class="result">${result}</div><p style="background:${color};color:${inkOn(color)}">${name}</p>`;
export function refresh(): void {
  const next = nextStep(G.sel);
  for (const c of people()) {
    if (!c.tick?.isConnected) continue;
    const mine = c === G.sel;
    c.tick.classList.toggle("sel", mine);
    const { want } = orderOf(c.visit);
    if (isArticle(want)) {
      const { sign, name } = ARTICLES[want];
      c.tick.innerHTML = paper(mine, name, "#d9a8ee", cell(articlePic(want, false, 42), G.mat?.id === want, mine && next?.step === "art"), cell(signPic(sign, 34), false, mine && next?.step === "mat"));
      continue;
    }
    const { need, name, color } = POTIONS[want];
    // Si el caldero lleva algo de otro pedido, lo que haya dentro no cuenta para este.
    const sure = G.pot.items.every((i) => hasItem(need, i));
    const k = need.length > 2 ? 0.8 : 1;
    const parts = need.map((n) => cell(itemPic(raw(n), 38 * k) + how(n, k), sure && hasItem(G.pot.items, n), mine && next?.item !== undefined && hasItem([n], next.item))).join("");
    c.tick.innerHTML = paper(mine, name, color, parts, cell(bottle(want, [33, 43]), false, mine && next?.step === "bellows"));
  }
  hint(true);
}

let hinted: HTMLElement | null = null;
/** Con la tetera sin estrenar, el primero que se impaciente la señala. */
function teaStep(): Step | null {
  if (!shop.up.has("tetera") || shop.known.has("tea")) return null;
  const late = waiting().find((c) => c.candle < 0.4 && !c.tea);
  if (!late) return null;
  return { step: "tea", sel: G.held?.kind === "tea" ? `.cust[data-k="cust:${late.slot}"]` : "#teapot" };
}
export function hint(reset = false): void {
  const next = G.running ? teaStep() ?? nextStep(G.sel) : null;
  const show = next && (!shop.known.has(next.step) || G.idle > 8) && !(next.step === "planter" && !G.grown);
  const node = show ? next.node ?? $("scene").querySelector<HTMLElement>(next.sel) : null;
  if (node === hinted && !reset) return;
  hinted?.classList.remove("hint");
  hinted = node;
  hinted?.classList.add("hint");
}
