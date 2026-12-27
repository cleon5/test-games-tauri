import { BROTHS, type BrothId } from "./broths.ts";
import { HUES, put } from "./clay.ts";
import type { DrinkerId } from "./drinkers.ts";
import { BROTH_FILLS } from "./liquid.ts";
import { actor, CAST, drawActor } from "./people.ts";
import type { Recipe, WitchId } from "./recipes.ts";

const [W, H, DETAIL] = [212, 132, 1.5];
/** El color que más manda en una receta. */
export const mainHue = (recipe: Recipe): number => recipe.shares.indexOf(Math.max(...recipe.shares)) + 1;

function card(fill: string, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement("canvas"), { width: W * DETAIL, height: H * DETAIL, className: "vignette" });
  canvas.setAttribute("aria-hidden", "true");
  const c = canvas.getContext("2d")!;
  c.scale(DETAIL, DETAIL);
  c.fillStyle = fill;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,.55)";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(60,30,40,.16)";
  c.fillRect(0, H - 22, W, 22);
  paint(c);
  return canvas;
}
/** En qué momento de su efecto sale mejor en la foto. */
const MOMENT: Partial<Record<string, number>> = { cohete: 1.05, fuego: 0.3 };
/** Los que se salen de la foto, más de lejos. */
const FAR: Partial<Record<string, number>> = { estira: 0.74, volador: 0.78, cohete: 0.86, brote: 0.9, pez: 0.9 };
function pose(c: CanvasRenderingContext2D, kind: DrinkerId, fx: Recipe["effect"] | null, boss: boolean): void {
  const k = (104 / CAST[kind].tall) * (FAR[fx ?? ""] ?? 1);
  c.translate(W / 2, H - 10);
  c.scale(k, k);
  const a = { ...actor(kind, 0, 0), blink: 1 };
  if (fx) a.fx = { id: fx, t: MOMENT[fx] ?? 2.3, dur: Infinity, whiskers: false };
  if (fx === "cohete") a.lifted = -46;
  if (fx === "flota") a.lifted = -34;
  drawActor(c, a, { now: 1.31, look: null, calm: false, posed: true, boss: boss ? kind : null });
}
/** Lo que le pasó a su bruja al probarla. */
export const vignette = (recipe: Recipe): HTMLCanvasElement => card(HUES[mainHue(recipe)]!, (c) => pose(c, recipe.who, recipe.effect, false));
/** Sin probar: solo la botella que pide. */
export const blank = (recipe: Recipe, open: boolean): HTMLCanvasElement => card("#b9b3b6", (c) => put(c, open ? `potion-${recipe.id}` : "bottle0", W / 2, H - 14, { k: 1.1, a: open ? 1 : 0.5 }));
export const bossCard = (id: WitchId): HTMLCanvasElement => card({ retama: HUES[2]!, centella: HUES[1]!, bruma: HUES[3]! }[id], (c) => pose(c, id, null, true));
export const brothCard = (id: BrothId): HTMLCanvasElement => card(BROTHS[id].bolt ? "#5a6b8c" : "#cbbfa6", (c) => {
  c.translate(W / 2, 48);
  c.scale(0.38, 0.38);
  c.fillStyle = BROTH_FILLS[id];
  c.beginPath();
  c.ellipse(0, 4, 184, 54, 0, 0, 7);
  c.fill();
  put(c, "pot", 0, 0);
  if (id === "ortigas") for (const [x, r] of [[-60, -0.3], [10, 0.1], [80, 0.4]] as const) put(c, "flower", x, 20, { r, k: 1.1 });
  if (id === "tormenta") put(c, "bolt", 30, 10, { k: 0.62 });
});
