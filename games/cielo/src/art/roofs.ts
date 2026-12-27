import { SLOTS } from "../balance.ts";
import { rng } from "../random.ts";
import { H } from "../view.ts";
import { box, dot, ink, INK, layer, line, outline, oval, poly, type Ctx, type Tone } from "./pen.ts";

const TOP = 440;
const TILES: Tone[] = [["#e2604a", "#b83e33"], ["#2fa394", "#1f7a73"], ["#e98a3c", "#bd6325"], ["#5d76c9", "#41559f"]];
const WALLS: Tone[] = [["#ffe6bd", "#efc58d"], ["#ffc9b0", "#ec9c82"], ["#d5efe2", "#a5d3c0"], ["#fff3dc", "#e6d0a6"]];
type Extra = "chimney" | "antenna" | "tank" | "pot";
/** Lo que ocupa cada adorno a cada lado de su sitio. */
const WIDE: Record<Extra, [left: number, right: number]> = { chimney: [3, 23], antenna: [13, 13], tank: [3, 39], pot: [14, 14] };

interface House {
  kind: "tiled" | "flat";
  x: number;
  w: number;
  y: number;
  tone: Tone;
  walls: Tone;
  extras: [Extra, number][];
}

/** Las casas de un lado, del centro hacia fuera. Son las mismas sea cual sea la pantalla. */
function row(dir: -1 | 1, until: number): House[] {
  const random = rng(dir < 0 ? 11 : 23);
  const out: House[] = [];
  let edge = dir < 0 ? -372 : 392;
  while (Math.abs(edge) < until) {
    const w = 150 + random() * 90;
    const x = dir < 0 ? edge - w : edge;
    const y = 497 + random() * 30;
    const pick = Math.floor(random() * 4);
    const flat = (out.length + (dir > 0 ? 1 : 0)) % 2 === 1;
    const extras: [Extra, number][] = flat
      ? random() < 0.5 ? [["tank", x + w * 0.4]] : [["antenna", x + w * 0.2], ["pot", x + w * 0.55]]
      : random() < 0.7 ? [["chimney", x + w * 0.68]] : [];
    out.push({ kind: flat ? "flat" : "tiled", x, w, y: flat ? y + 6 : y, tone: TILES[pick]!, walls: WALLS[(pick + (flat ? 1 : 2)) % 4]!, extras });
    edge += dir * (w - 6);
  }
  return out;
}
const CENTER: House[] = [
  { kind: "tiled", x: -372, w: 226, y: 505, tone: TILES[1]!, walls: WALLS[0]!, extras: [["chimney", -300]] },
  { kind: "tiled", x: 166, w: 232, y: 508, tone: TILES[0]!, walls: WALLS[2]!, extras: [] },
];
const inset = (h: House) => (h.kind === "tiled" ? Math.min(46, h.w * 0.24) : 10);

/** Dónde se posan las estrellas caídas, respecto al telescopio. Los más cercanos, primero. */
export const PERCHES: readonly { x: number; y: number }[] = (() => {
  const spots: { x: number; y: number }[] = [];
  for (const h of [...CENTER, ...row(-1, 700), ...row(1, 700)]) {
    for (let x = h.x + inset(h) + 14; x <= h.x + h.w - inset(h) - 14; x += 34) {
      const cat = h === CENTER[1] && Math.abs(x - 288) < 56;
      if (!cat && h.extras.every(([kind, at]) => x < at - WIDE[kind][0] - 14 || x > at + WIDE[kind][1] + 14)) spots.push({ x, y: h.y - (h.kind === "tiled" ? 4 : 0) });
    }
  }
  return spots.sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, SLOTS);
})();

function paintWall(c: Ctx, x: number, w: number, y: number, tone: Tone, random: (() => number) | null): void {
  ink(c, box(x, y, w, H - y + 20, 2), ...tone, { dx: -8, dy: 0 });
  if (random) for (let wx = x + 24; wx < x + w - 34; wx += 52) {
    const lit = random() < 0.6;
    ink(c, box(wx, y + 18, 24, 30, 5), lit ? "#ffd95e" : "#4a4f8c", lit ? "#ffc02e" : "#383c70", { w: 3, dx: -4 });
    line(c, INK, 2.6, wx + 12, y + 18, wx + 12, y + 48);
    line(c, INK, 2.6, wx, y + 32, wx + 24, y + 32);
  }
}
const EXTRAS: Record<Extra, (c: Ctx, x: number, y: number) => void> = {
  chimney(c, x, y) {
    ink(c, box(x, y - 26, 20, 40, 2), "#d98a6a", "#b0634a");
    ink(c, box(x - 3, y - 31, 26, 9, 3), "#f0b08e", "#c97f5f", { dy: -2 });
  },
  antenna(c, x, y) {
    line(c, INK, 3.4, x, y, x, y - 30);
    line(c, INK, 3.4, x - 13, y - 28, x + 13, y - 32);
    line(c, INK, 3.4, x - 9, y - 20, x + 9, y - 23);
  },
  tank(c, x, y) {
    ink(c, box(x, y - 26, 36, 27, 7), "#4a5fae", "#36488c");
    ink(c, box(x - 3, y - 31, 42, 8, 4), "#6a80d0", "#4a5fae", { dy: -3 });
  },
  pot(c, x, y) {
    for (const a of [-0.7, 0, 0.7]) ink(c, oval(x + Math.sin(a) * 11, y - 23 - Math.cos(a) * 5, 4.6, 11, a), "#46c46a", "#2c9a52", { w: 2.8 });
    ink(c, poly([x - 10, y - 14], [x + 10, y - 14], [x + 7, y], [x - 7, y]), "#f08a4b", "#c8622c", { w: 3 });
  },
};
function paintHouse(c: Ctx, h: House, cx: number, random: () => number): void {
  const { w, y, tone } = h;
  const x = cx + h.x;
  if (h.kind === "flat") {
    paintWall(c, x + 5, w - 10, y + 8, h.walls, random);
    ink(c, box(x, y, w, 13, 4), ...h.walls, { dx: 0, dy: -4 });
    for (const [kind, at] of h.extras) EXTRAS[kind](c, cx + at, y);
    return;
  }
  for (const [kind, at] of h.extras) EXTRAS[kind](c, cx + at, y + 6);
  const eave = y + 50;
  const d = inset(h);
  paintWall(c, x + 12, w - 24, eave, h.walls, random);
  const roof = poly([x + d, y], [x + w - d, y], [x + w, eave], [x, eave]);
  c.save();
  c.clip(roof);
  c.fillStyle = tone[0];
  c.fill(roof);
  c.strokeStyle = tone[1];
  c.lineWidth = 3.2;
  for (let i = 0, ty = y + 7; ty < eave; ty += 12, i++) {
    c.beginPath();
    for (let tx = x - (i % 2 ? 9 : 0); tx < x + w + 18; tx += 18) c.arc(tx + 9, ty, 9, 0, Math.PI);
    c.stroke();
  }
  c.fillStyle = tone[1];
  c.fillRect(x, eave - 5, w, 6);
  c.restore();
  outline(c, roof);
  ink(c, box(x + d - 8, y - 5, w - 2 * d + 16, 10, 5), ...tone, { dx: 0, dy: -4 });
}

/** Los tejados de lado a lado, pintados una vez. `top` es dónde empiezan en la escena. */
export function paintRoofs(width: number, cx: number, scale: number): { image: HTMLCanvasElement; top: number } {
  const [image, c] = layer(width * scale, (H - TOP) * scale);
  c.setTransform(scale, 0, 0, scale, 0, -TOP * scale);
  for (const dir of [-1, 1] as const) {
    const random = rng(dir < 0 ? 5 : 6);
    for (const h of row(dir, cx + 30)) paintHouse(c, h, cx, random);
  }
  const random = rng(7);
  for (const h of CENTER) paintHouse(c, h, cx, random);
  // La buhardilla: la ventana de los programas.
  ink(c, poly([cx - 300, 558], [cx - 258, 520], [cx - 216, 558]), ...TILES[1]!);
  ink(c, box(cx - 290, 556, 64, 50, 3), ...WALLS[3]!);
  ink(c, box(cx - 279, 563, 42, 34, 14), "#ffd95e", "#ffb92e");
  dot(c, cx - 258, 583, 8, INK);
  c.beginPath();
  c.ellipse(cx - 258, 599, 14, 9, 0, Math.PI, Math.PI * 2);
  c.fill();
  // La azotea del telescopio.
  paintWall(c, cx - 142, 306, 528, WALLS[3]!, null);
  for (const [bx, by] of [[-104, 560], [-88, 572], [96, 556], [112, 568], [-30, 604], [60, 598], [-120, 600], [130, 606]] as const) line(c, "#e6c795", 3, cx + bx, by, cx + bx + 18, by);
  ink(c, box(cx - 152, 520, 326, 14, 4), "#fff6e2", "#e2c08a", { dx: 0, dy: -5 });
  EXTRAS.pot(c, cx + 158, 520);
  return { image, top: TOP };
}
