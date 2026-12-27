import type { Currency } from "./balance.ts";
import type { ThingId } from "./layout.ts";

/** Tres tintas planas sobre papel: la azul oscura hace de negro. */
export const INK = "#182246";
export const RED = "#dc3425";
export const YELLOW = "#f7c52b";
export const PAPER = "#fffdf5";
export const FLOOR = "#2b58a6";

/** Un azar que siempre da lo mismo para la misma semilla: los rayos tiemblan a saltos, como un dibujo a mano. */
export const hash = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

interface Pen {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
}
/**
 * Las puntas de una estrella dibujada a mano, en el lienzo o en la etiqueta. Va trazando sin guardar los puntos:
 * son miles por segundo y llenaban la memoria de basura.
 */
export function traceRays(pen: Pen, x: number, y: number, r: number, count: number, long: number, seed: number, turn = 0): void {
  for (let i = 0; i < count * 2; i++) {
    const angle = turn + (i / (count * 2)) * Math.PI * 2;
    const reach = i % 2 ? r : r * (long + 0.28 * hash(seed + i) + (i % 4 ? 0.18 : 0));
    const px = x + reach * Math.cos(angle);
    const py = y + reach * Math.sin(angle);
    if (i) pen.lineTo(px, py);
    else pen.moveTo(px, py);
  }
}

/** El dibujo de cada recurso, en la etiqueta y en los precios. */
export const GLYPH: Record<Currency, string> = {
  mass: `<circle cx="-3.500" cy="2.500" r="2"/><circle cx="3" cy="3" r="2.400"/><circle cx="0" cy="-3" r="2.400"/>`,
  energy: `<path d="M0-7C5-2 6 1 4 4.500C2 7-2 7-4 4.500C-6 1-1-1 0-7Z"/>`,
  elements: `<path d="M0-6L6 4L-5 6Z"/>`,
};

const LETTERS: Record<string, string> = {
  U: "M4 0V29a6 7.500 0 0 0 12 0V0", N: "M4 40V2L16 38V0", I: "M10 0V40", V: "M3 0L10 37L17 0", E: "M18 4H4V36H18M4 20H15",
  R: "M4 40V4H10a6 8 0 0 1 0 16.500H4M10 20L17 40",
  S: "M16.500 11C16.500 1.500 4 1.500 4 11C4 20 16.500 19 16.500 29C16.500 38.500 3.500 38.500 3.500 29", O: "M10 4C18 4 18 36 10 36C2 36 2 4 10 4Z",
};

/** La funda: una etiqueta de cerillas, un poco mal registrada, con la lija debajo. */
export function sleeve(): string {
  const word = [..."UNIVERSO"].map((letter, i) => {
    const t = (i - 3.5) / 3.5;
    // La I es estrecha: las siguientes se arriman.
    const shift = i > 2 ? -11 : i === 2 ? -5.5 : 0;
    return `<path d="${LETTERS[letter]}" transform="translate(${22 + i * 25.5 + shift} ${30 + 9 * t * t}) rotate(${t * 6} 10 20)"/>`;
  }).join("");
  const sun = (r: number) => {
    const points: string[] = [];
    const add = (x: number, y: number) => void points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    traceRays({ moveTo: add, lineTo: add }, 116, 127, r, 18, 1.35, 5);
    return `M${points.join("L")}Z`;
  };
  const stick = (turn: number) =>
    `<g transform="rotate(${turn} 116 127)"><path d="M113 74h6v112h-6z" fill="${PAPER}" stroke="${INK}" stroke-width="1.300"/><path d="M111 82c0-14 3-18 5-18s5 4 5 18z" fill="${RED}"/></g>`;
  const line = (id: Currency, name: string, y: number) =>
    `<g transform="translate(43 ${y - 5.5})" fill="${RED}">${GLYPH[id]}</g><text class="name" x="57" y="${y}">${name}</text><text class="num" id="n-${id}" x="197" y="${y + 1}">0</text>`;
  const grit = Array.from({ length: 58 }, (_, i) => `<circle cx="${4 + (i % 29) * 8 + (i > 28 ? 4 : 0)}" cy="${i > 28 ? 310.5 : 302.5}" r="1.700"/>`).join("");
  return `<svg class="cut" width="232" height="318" viewBox="0 0 232 318">
    <path d="M0 296h232v20H0z" fill="#6a2a24"/><g fill="#8d463c">${grit}</g>
    <path d="M0 0h232v297H0z" fill="${YELLOW}"/><path d="M8 8h216v281H8z" fill="none" stroke="${RED}" stroke-width="4"/><path d="M14.500 14.500h203v268h-203z" fill="none" stroke="${INK}" stroke-width="1.300"/>
    <g fill="none" stroke="${RED}" stroke-width="7.500" stroke-linejoin="round" transform="translate(2.500 2.500)">${word}</g><g fill="none" stroke="${INK}" stroke-width="7.500" stroke-linejoin="round">${word}</g>
    ${stick(52)}${stick(-52)}<path d="${sun(28)}" fill="${RED}" transform="translate(2.500 2.500)"/><path d="${sun(27)}" fill="#ffe27a"/><circle cx="116" cy="127" r="25" fill="${PAPER}"/>
    <g fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"><path d="M104 122q3-4 7 0M121 122q3-4 7 0M116 124l-2.500 8h4M107 137q9 8 18 0"/></g><g fill="#e8715c" opacity=".6"><circle cx="102" cy="133" r="4"/><circle cx="130" cy="133" r="4"/></g>
    <text x="24" y="133" style="font-size:17px">No</text><text x="208" y="133" text-anchor="end" style="font-size:17px">agitar</text>
    <path d="M30 188h172v78H30z" fill="${PAPER}" stroke="${INK}" stroke-width="1.300"/><path d="M30 214h172M30 240h172" stroke="${INK}" stroke-width=".8"/>
    ${line("mass", "Masa", 207)}${line("energy", "Energía", 233)}${line("elements", "Elementos", 259)}
    <text id="census" x="116" y="278.500" text-anchor="middle" style="font-size:12.500px"></text></svg>`;
}

const chalk = (body: string, shade: string, band: string, bandShade: string) =>
  `<svg class="cut" width="92" height="30" viewBox="0 0 92 30"><path d="M4 7l80-3c5 0 7 19 1 21L6 27C0 26 0 8 4 7z" fill="${body}"/><path d="M34 6l30-1.200c4 1 4 20 0 21L35 27c3-3 3-18-1-21z" fill="${band}"/><path d="M6 21l78-2.500" stroke="${shade}" stroke-width="3"/><path d="M36 21.500l29-1" stroke="${bandShade}" stroke-width="3"/></svg>`;

const MAGNET = "M5 2h18v35a10 10 0 0 0 20 0V2h18v35a28 28 0 0 1-56 0z";
const POLES = "M5 2h18v16H5zM43 2h18v16H43z";
const GLINT = "M11 20v17a22 22 0 0 0 9 17";
const LENS_SHAPE = "M48 1a47 47 0 0 1 40 72L96 60L140 70c5 2 3 15-3 14L85 78A47 47 0 1 1 48 1z";

export const PIN = `<svg class="cut" width="30" height="34" viewBox="0 0 30 34"><path d="M14 20l2.500 12" stroke="#5c6470" stroke-width="2.500" stroke-linecap="round"/><path d="M4 16c0-5 22-7 23-2 0 7-22 9-23 2z" fill="#b3261a"/><path d="M8 5c3-4 13-4 15 0l-1 9c-3 3-10 3-13 1z" fill="${RED}"/><path d="M11 6l1 7" stroke="#f0705f" stroke-width="2.500" stroke-linecap="round"/></svg>`;

export const MATCH = `<svg width="14" height="92" viewBox="0 0 14 92"><path class="stick" d="M4.500 12h5v78h-5z" fill="#efdfae"/><path class="side" d="M8 12h1.500v78H8z" fill="#cdb87a"/><path class="head" d="M7 1c4 0 5 5 5 9s-2 7-5 7-5-3-5-7 1-9 5-9z" fill="${RED}"/><path class="flame" d="M7-24c9 11 12 18 9 27-3 8-15 8-18 0C-5-6 4-10 7-24z" fill="${YELLOW}" stroke="${RED}" stroke-width="2.500"/></svg>`;

/** Lo que hay sobre la mesa. Las canicas y las chinchetas se dibujan aparte. */
export const THINGS: Partial<Record<ThingId, string>> = {
  tiza: chalk("#fbfaf3", "#d9d6c9", RED, "#b3261a"),
  color: chalk("#ffa7b8", "#e3798e", FLOOR, "#1f4482"),
  iman: `<svg class="cut" width="66" height="72" viewBox="0 0 66 72"><path d="${MAGNET}" fill="${RED}"/><path d="${POLES}" fill="#dfe4e8"/><path d="${GLINT}" fill="none" stroke="#f0705f" stroke-width="3.500" stroke-linecap="round"/></svg>`,
  lupa: `<svg class="cut" width="146" height="98" viewBox="0 0 146 98"><path d="M88 58l52 12c5 2 3 15-3 14L85 70z" fill="${INK}"/><path d="M84 56l10 3-4 13-10-5z" fill="#c79a45"/><path fill-rule="evenodd" d="M48 1a47 47 0 1 0 .1 0zM48 8a40 40 0 1 1-.1 0z" fill="#c79a45"/></svg><canvas id="lens" width="164" height="164"></canvas><svg class="shine" width="96" height="96" viewBox="0 0 96 96"><path d="M20 34a32 32 0 0 1 17-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></svg>`,
};
/** El imán puesto en la caja se dibuja con ella, para que las estrellas pasen por encima. */
export function magnet(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.save();
  g.translate(x + 3, y + 4);
  g.fillStyle = "#0003";
  g.fill(new Path2D(MAGNET));
  g.translate(-3, -4);
  g.fillStyle = RED;
  g.fill(new Path2D(MAGNET));
  g.fillStyle = "#dfe4e8";
  g.fill(new Path2D(POLES));
  g.strokeStyle = "#f0705f";
  g.lineWidth = 3.5;
  g.lineCap = "round";
  g.stroke(new Path2D(GLINT));
  g.restore();
}
/** La silueta que dejan en la mesa mientras están sobre la caja: así se sabe de quién es el precio. */
export const GAPS = { iman: MAGNET, lupa: LENS_SHAPE };

const GLASS = [["#e8f1ee", "#3fa27c"], ["#fbe3b2", "#d9502f"], ["#dfe9fb", "#5a3f9e"], ["#fbf3dc", "#d99a1c"], ["#e5f4f7", "#2184a3"]] as const;
/**
 * Un planeta es una canica; `index` elige su vidrio. La veta llega al borde siguiéndolo, sin recortar:
 * cada recorte obliga a guardar el estado del lienzo, y con veinte canicas eso llenaba la memoria.
 */
export function marble(g: CanvasRenderingContext2D, x: number, y: number, r: number, index: number): void {
  const [light, swirl] = GLASS[index % GLASS.length]!;
  g.fillStyle = light;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
  g.fillStyle = swirl;
  g.beginPath();
  g.arc(x, y, r, 2.33, 3.03);
  g.bezierCurveTo(x - r * 0.1, y - r * 0.95, x + r * 0.42, y + r * 0.6, x + r * Math.cos(0.81), y - r * Math.sin(0.81));
  g.arc(x, y, r, -0.81, -0.11);
  g.bezierCurveTo(x + r * 0.1, y + r * 0.95, x - r * 0.42, y - r * 0.6, x + r * Math.cos(2.33), y + r * Math.sin(2.33));
  g.fill();
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(x - r * 0.35, y - r * 0.4, r * 0.2, 0, 7);
  g.fill();
}
