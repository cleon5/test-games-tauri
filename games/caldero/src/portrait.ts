import type { BrothId } from "./broths.ts";
import type { DrinkerId } from "./drinkers.ts";
import { BROTH_FILLS } from "./liquid.ts";
import { COL, dim, INK, LIGHTS } from "./palette.ts";
import { actor, CAST, drawActor } from "./people.ts";
import type { Recipe, WitchId } from "./recipes.ts";
import { litBy, put } from "./sprites.ts";

const [W, H] = [212, 132];
/** Lo que cada foto sigue por arriba y por abajo en la tira: sin eso, al encogerla asoma la de al lado. */
const SPARE = 4;
/** El color que más manda en una receta. */
export const mainHue = (recipe: Recipe): number => recipe.shares.indexOf(Math.max(...recipe.shares)) + 1;

/** Una foto de noche sin revelar, con el color que alumbra. */
export interface Shot { hue: number; paint: (c: CanvasRenderingContext2D) => void }
/**
 * Las revela en una tira, y cada una enseña su trozo: copiarlas de la gráfica una a una tardaba 390 ms.
 * Son imágenes y no lienzos porque a cada lienzo el navegador le da una capa, y al recorrer el libro eran unos 30 MB más.
 */
export function develop(shots: readonly Shot[]): HTMLImageElement[] {
  // Se ven a menos de 212 px de ancho: con más detalle solo gastan.
  const detail = Math.min(1.5, devicePixelRatio);
  const [step, whole] = [H + 2 * SPARE, (H + 2 * SPARE) * shots.length];
  const strip = Object.assign(document.createElement("canvas"), { width: W * detail, height: whole * detail });
  const c = strip.getContext("2d")!;
  c.scale(detail, detail);
  shots.forEach(({ hue, paint }, i) => {
    const [far, near, edge] = LIGHTS[hue]!;
    c.save();
    c.translate(0, step * i + SPARE);
    c.beginPath();
    c.rect(0, -SPARE, W, step);
    c.clip();
    c.fillStyle = "#1b2170";
    c.fillRect(0, -SPARE, W, step);
    for (const [r, fill] of [[98, far], [66, near]] as const) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(W / 2, H - 46, r, 0, 7);
      c.fill();
    }
    c.fillStyle = dim(COL.grass);
    c.fillRect(0, H - 20, W, 20 + SPARE);
    c.fillStyle = INK;
    c.fillRect(0, H - 22, W, 3);
    litBy(edge, () => paint(c));
    c.restore();
  });
  const src = strip.toDataURL();
  // Quitarla de en medio espera al recolector; así suelta la memoria ya.
  strip.width = strip.height = 0;
  return shots.map((_, i) => {
    const photo = Object.assign(new Image(), { className: "vignette", alt: "", draggable: false, decoding: "sync", src });
    photo.style.setProperty("object-view-box", `inset(${(100 * (step * i + SPARE)) / whole}% 0 ${(100 * (whole - step * i - SPARE - H)) / whole}% 0)`);
    return photo;
  });
}
/** En qué momento de su efecto sale mejor en la foto. */
const MOMENT: Partial<Record<string, number>> = { cohete: 1.05, fuego: 0.3 };
/** Los que se salen de la foto, más de lejos. */
const FAR: Partial<Record<string, number>> = { estira: 0.74, volador: 0.78, cohete: 0.86, brote: 0.9, pez: 0.9 };
function pose(c: CanvasRenderingContext2D, kind: DrinkerId, fx: Recipe["effect"] | null, boss: boolean): void {
  const k = Math.min(0.52, 116 / (CAST[kind].tall * (CAST[kind].size ?? 1))) * (FAR[fx ?? ""] ?? 1);
  c.translate(W / 2, H - 10);
  c.scale(k, k);
  const a = { ...actor(kind, 0, 0), blink: 1 };
  if (fx) a.fx = { id: fx, t: MOMENT[fx] ?? 2.3, dur: Infinity, whiskers: false };
  if (fx === "cohete") a.lifted = -46;
  if (fx === "flota") a.lifted = -34;
  drawActor(c, a, { now: 1.31, look: null, calm: false, posed: true, boss: boss ? kind : null, brew: fx ? 0 : 6 });
}
/** Lo que le pasó a su bruja al probarla. */
export const vignette = (recipe: Recipe): Shot => ({ hue: mainHue(recipe), paint: (c) => pose(c, recipe.who, recipe.effect, false) });
/** Sin probar: solo la botella que pide. */
export const blank = (recipe: Recipe, open: boolean): Shot => ({ hue: open ? mainHue(recipe) : 6, paint: (c) => put(c, open ? `potion-${recipe.id}` : "bottle0", W / 2, H - 14, { k: 1.1, a: open ? 1 : 0.5 }) });
export const bossCard = (id: WitchId): Shot => ({ hue: { retama: 2, centella: 1, bruma: 3 }[id], paint: (c) => pose(c, id, null, true) });
export const brothCard = (id: BrothId): Shot => ({ hue: { pozo: 0, leche: 7, ortigas: 5, tormenta: 3 }[id], paint: (c) => {
  c.translate(W / 2, 50);
  c.scale(0.36, 0.36);
  c.fillStyle = BROTH_FILLS[id];
  c.beginPath();
  c.ellipse(0, 4, 184, 54, 0, 0, 7);
  c.fill();
  put(c, "pot", 0, 0);
  if (id === "ortigas") for (const [x, r] of [[-60, -0.3], [10, 0.1], [80, 0.4]] as const) put(c, "flower", x, 20, { r, k: 1.1 });
  if (id === "tormenta") put(c, "bolt", 30, 10, { k: 0.62 });
} });
