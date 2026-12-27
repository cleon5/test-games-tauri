import { carved, cuts, dot, INK, line, PAPER, put, shape, star, svg, type Cut } from "./pen.ts";
import type { AmuletId } from "./balance.ts";
import type { Shares } from "./brew.ts";
import { POT } from "./layout.ts";

export function pot(): string {
  const { x, y, rx, ry } = POT;
  const body = `M${x - rx + 4} ${y + 4}C${x - rx - 26} ${y + 70} ${x - 206} ${y + 138} ${x - 116} ${y + 147}H${x + 116}C${x + 206} ${y + 138} ${x + rx + 26} ${y + 70} ${x + rx - 4} ${y + 4}Z`;
  // Las tallas siguen la panza: largas donde da la luz, a la izquierda, y un filo a la derecha.
  const carve: Cut[] = [];
  const along = (a1: number, a2: number, t: number, w: number) => {
    const R = 236 - 6 * t - 92 * t ** 3, y0 = y + 34 + 88 * t, sag = 56 - 34 * t;
    const p = (a: number) => [x + R * Math.cos(a), y0 + sag * Math.sin(a) - 22] as const;
    const [p1, p2, m] = [p(a1), p(a2), p((a1 + a2) / 2)];
    const bend = Math.hypot(m[0] - (p1[0] + p2[0]) / 2, m[1] - (p1[1] + p2[1]) / 2);
    carve.push([...p1, ...p2, w, bend]);
  };
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    if (t > 0.36 && t < 0.62) continue;
    along(2.98 - 0.12 * (i % 2), 2.32 - 0.09 * ((i * 5) % 4), t, 3.1);
    along(2.2 - 0.05 * (i % 3), 1.98 - 0.08 * (i % 2), t, 1.8);
    if (i % 2) along(1.86, 1.76, t, 1.2);
    along(0.42 + 0.05 * (i % 3), 0.16, t, 1.9);
  }
  const band = (dy: number) => `M${x - 236} ${y + 38 + dy}C${x - 200} ${y + 98 + dy} ${x + 200} ${y + 98 + dy} ${x + 236} ${y + 38 + dy}`;
  const ear = (side: number) => `<circle cx="${x + side * (rx + 12)}" cy="${y + 40}" r="19" fill="none" stroke="${INK}" stroke-width="10"/><circle cx="${x + side * (rx + 12)}" cy="${y + 40}" r="19" fill="none" stroke="${PAPER}" stroke-width="1.8" stroke-dasharray="26 9"/>`;
  const well = Array.from({ length: 34 }, (_, i): Cut => {
    const a = Math.PI * (1.04 + (0.92 * i) / 33), len = 7 + 5 * ((i * 7) % 3);
    return [x + 206 * Math.cos(a), y + 3 + 57 * Math.sin(a), x + 202 * Math.cos(a), y + 3 + 57 * Math.sin(a) + len, 1.5];
  });
  const flames = [-150, -112, -70, -28, 18, 62, 104, 146].map((dx, i) => {
    const h = 17 + ((i * 11) % 11), px = x + dx, b = 321;
    const f = (s: number, c: string) => `<path d="M${px - 13 * s} ${b}C${px - 17 * s} ${b - h * 0.5 * s} ${px - 2 * s} ${b - h * 0.6 * s} ${px + 3 * s} ${b - h * 1.25 * s}C${px + 8 * s} ${b - h * 0.7 * s} ${px + 18 * s} ${b - h * 0.5 * s} ${px + 13 * s} ${b}Z" ${c}/>`;
    return `<g class="flame">${f(1, `fill="var(--red)" stroke="${INK}" stroke-width="3"`)}${f(0.52, `fill="var(--yellow)"`)}</g>`;
  }).join("");
  return svg(1400, 320, carved(`
    ${ear(-1)}${ear(1)}
    ${[-120, 0, 120].map((d) => `<path d="M${x + d - 13} ${y + 138}l-4 18h34l-4 -18z" fill="${INK}"/>`).join("")}
    <clipPath id="belly"><path d="${body}"/></clipPath>
    <path d="${body}" fill="${INK}"/>
    <g clip-path="url(#belly)">${cuts(carve)}
      <path d="${band(0)}M${x + 236} ${y + 68}" fill="none" stroke="${PAPER}" stroke-width="2.6"/><path d="${band(30)}" fill="none" stroke="${PAPER}" stroke-width="2.6"/>
    </g>
    <ellipse cx="${x}" cy="${y}" rx="${rx + 5}" ry="${ry + 4}" fill="${INK}"/>
    <ellipse cx="${x}" cy="${y - 1}" rx="${rx - 3}" ry="${ry - 3}" fill="none" stroke="${PAPER}" stroke-width="2.8" stroke-dasharray="90 7 34 5 130 9 18 5"/>
    <ellipse cx="${x}" cy="${y + 2}" rx="${rx - 15}" ry="${ry - 8}" fill="#080605"/>
    ${cuts(well, "#8d7c5c")}`))
    // Lo que cambia va aparte: así el caldero no se vuelve a grabar con cada llama.
    + svg(1400, 320, `<ellipse id="gild" cx="${x}" cy="${y - 1}" rx="${rx - 3}" ry="${ry - 3}" fill="none" stroke="var(--yellow)" stroke-width="6"/>`
    + [-74, 0, 74].map((d) => star(x + d, y + 114 - Math.abs(d) * 0.05, 11, 'class="stud"')).join("")
    + flames, 'style="position:absolute;left:0;top:0"');
}
export const FLASK = "M32 16H52V46C52 57 78 68 78 98V142Q78 156 64 156H20Q6 156 6 142V98C6 68 32 57 32 46Z";
/** Una botella a franjas. `level` es cuánto está llena. */
export function flask(shares: Shares, level: number, id: string): string {
  let y = 153;
  const tall = 100 * level;
  const bands = shares.map((s, i) => {
    if (s < 0.015) return "";
    const h = s * tall;
    y -= h;
    return `<rect x="4" y="${y.toFixed(1)}" width="76" height="${(h + 0.6).toFixed(1)}" fill="url(#h${i + 1})"/><path d="M4 ${y.toFixed(1)}H80" stroke="${INK}" stroke-width="2"/>`;
  }).join("");
  return `<clipPath id="${id}"><path d="${FLASK}"/></clipPath><path d="${FLASK}" fill="#fbf0d0"/><g clip-path="url(#${id})">${bands}</g>
    <path d="${FLASK}" class="ink" style="stroke-width:4"/>${cuts([[14, 96, 14, 136, 2.2], [21, 88, 20, 104, 1.5]], "#fffbe9")}
    <g class="cork"><rect x="30" y="5" width="24" height="16" fill="var(--paper-dark)" stroke="${INK}" stroke-width="3.4"/>${cuts([[35, 10, 42, 16, 1], [44, 9, 49, 14, 1]], INK)}</g>`;
}
export function jar(ink: number, level: number, id = `glass-${ink}`): string {
  const body = "M10 22C5 27 4 31 4 38V56Q4 63 11 63H39Q46 63 46 56V38C46 31 45 27 40 22V15H10Z";
  const top = 61 - 36 * level;
  return svg(50, 66, `<clipPath id="${id}"><path d="${body}"/></clipPath><path d="${body}" fill="${PAPER}" stroke="${PAPER}" stroke-width="8"/><path d="${body}" fill="#fbf0d0"/>
    <g clip-path="url(#${id})">${level ? `<rect y="${top}" width="50" height="44" fill="url(#h${ink})"/><path d="M0 ${top}H50" stroke="${INK}" stroke-width="2.2"/>` : ""}</g>
    <path d="${body}" class="ink" style="stroke-width:3.8"/>${cuts([[10, 34, 10, 54, 1.8]], "#fffbe9")}<rect x="12" y="4" width="26" height="14" fill="var(--paper-dark)" stroke="${INK}" stroke-width="3"/>`);
}
export const spoon = (): string => svg(1, 1, carved(shape("M-5 4L-60 -118C-66 -128 -54 -136 -47 -127L7 1Z", "#c89a5b", 3.2) + cuts([[-6, -10, -46, -102, 1.5], [-14, -34, -52, -118, 1.2]], INK) + `<circle cx="-54" cy="-122" r="3" fill="${INK}"/>`)
  + `<ellipse cx="1" cy="3" rx="19" ry="6" class="ink" style="stroke:var(--paper);stroke-width:2.4" stroke-dasharray="20 6 9 5"/>`);
/** El montón de leña crece con los niveles. */
export function wood(level: number): string {
  const logs: [number, number][] = [[24, 50], [58, 51], [92, 50], [41, 27], [75, 27], [58, 5]];
  const log = ([x, y]: [number, number], i: number) => shape(`M${x} ${y - 14}L${x + 22} ${y - 20}C${x + 34} ${y - 18} ${x + 36} ${y + 2} ${x + 25} ${y + 9}L${x} ${y + 14}Z`, "#7a4a26", 3)
    + cuts([[x + 13, y - 11, x + 27, y - 14, 1.4], [x + 14, y - 3, x + 30, y - 6, 1.3], [x + 13, y + 6, x + 27, y + 2, 1.2]], INK)
    + `<circle cx="${x}" cy="${y}" r="14" fill="#d9ab6c" stroke="${INK}" stroke-width="3.2"/><circle cx="${x}" cy="${y}" r="${7 + (i % 2)}" class="ink" style="stroke-width:1.8"/><circle cx="${x}" cy="${y}" r="2.6" fill="${INK}"/>`;
  const shown = Math.min(logs.length, 2 + level);
  return svg(130, 68, carved(logs.slice(0, shown).map(log).join("")));
}
/** La cesta de la despensa: raíces, setas y un manojo por nivel. */
export function basket(level: number): string {
  const greens = [
    line("M30 30C26 14 18 10 14 2M34 30C36 14 32 8 36 -4", 5) + line("M30 30C26 14 18 10 14 2M34 30C36 14 32 8 36 -4", 2.2, "var(--green)") + [[14, 0], [22, 12], [36, -4], [35, 10]].map(([x, y]) => put(x!, y!, shape("M0 0C-8 -6 -8 -16 0 -20C8 -16 8 -6 0 0Z", "url(#h5)", 2.2))).join(""),
    shape("M52 32C50 20 52 12 50 6H60C60 14 62 22 62 32Z", PAPER, 2.6) + shape("M36 8C40 -12 70 -12 74 8C62 12 48 12 36 8Z", "url(#h1)", 3),
    shape("M74 32C72 18 78 6 90 -8C92 8 90 22 86 32Z", "url(#h4)", 2.8) + line("M90 -8C92 -16 98 -18 102 -18M90 -8C88 -16 84 -20 82 -22", 2.4, "var(--green)"),
  ].slice(0, 1 + level).join("");
  return svg(108, 72, carved(greens + shape("M4 28C30 36 78 36 104 28C102 48 96 62 88 70H20C12 62 6 48 4 28Z", "#c08a45", 3.4)
    + line("M10 44C36 52 72 52 98 44M15 58C36 64 72 64 93 58", 2.2) + line("M24 34L28 69M42 37L43 70M62 37L61 70M82 34L78 69", 2)
    + shape("M2 25C30 33 78 33 106 25L105 33C78 41 30 41 3 33Z", "#a87134", 2.8)));
}

/** Los amuletos, de unos 28 × 30, colgados de un cordel que baja 10. */
const CHARMS_ART: Readonly<Record<AmuletId, () => string>> = {
  cuchara: () => shape("M-2 34L-1 20C-9 16 -8 4 0 4C8 4 9 16 2 20L3 34Z", "#c89a5b", 2.6) + shape("M4 30C10 24 16 26 16 32C12 36 6 35 4 30Z", "url(#h5)", 2),
  embudo: () => shape("M-13 6H13L4 20V32H-4V20Z", "url(#h3)", 2.8) + line("M-11 10H11", 1.8, PAPER),
  fuelle: () => shape("M-2 34L-4 26C-16 22 -14 6 0 4C14 6 16 22 4 26L2 34Z", "url(#h1)", 2.8) + line("M-10 12H10M-11 17H11M-8 22H8", 1.8),
  colador: () => shape("M-14 8H14C13 24 8 30 0 30C-8 30 -13 24 -14 8Z", PAPER, 2.8) + [[-7, 14], [0, 14], [7, 14], [-4, 20], [4, 20], [0, 25]].map(([x, y]) => dot(x!, y!, 1.7)).join(""),
  reloj: () => shape("M-9 6H9C9 14 3 16 2 19C3 22 9 24 9 32H-9C-9 24 -3 22 -2 19C-3 16 -9 14 -9 6Z", "#fbf0d0", 2.6) + shape("M-6 30C-4 25 4 25 6 30Z", "var(--yellow)", 1.4) + line("M-12 5H12M-12 33H12", 3.6),
  trebol: () => line("M0 20C1 26 3 30 6 34", 3) + [[-6, 11], [6, 11], [-6, 21], [6, 21]].map(([x, y]) => dot(x!, y!, 6.4, "url(#h5)", 2.4)).join(""),
  cascabel: () => dot(0, 18, 13, "url(#h2)", 2.8) + line("M-13 17H13M0 22V30", 2.4) + dot(0, 21, 2.6),
  lacre: () => shape("M0 4C6 8 13 5 13 13C18 18 13 24 12 28C6 34 3 30 -2 33C-9 34 -10 27 -14 23C-16 16 -11 14 -10 8C-5 5 -3 8 0 4Z", "var(--red)", 2.8) + star(0, 19, 7.4, `fill="none" stroke="${INK}" stroke-width="1.8"`),
  espejo: () => shape("M-3 24H3V37H-3Z", "#c89a5b", 2.4) + dot(0, 14, 12, "var(--yellow)", 2.6) + dot(0, 14, 7.6, "#e3ecef", 2) + cuts([[-4, 17, 3, 9, 1.6]], "#fffef6"),
  vela: () => shape("M-7 14H7V34H-7Z", PAPER, 2.6) + shape("M0 12C-6 7 -2 2 1 -3C4 2 6 8 0 12Z", "var(--yellow)", 2.2) + line("M-7 19C-4 24 -3 18 0 21", 1.8),
};
/** El amuleto colgado. Sin comprar, solo su contorno. */
export const amulet = (id: AmuletId, own: boolean): string =>
  svg(36, 50, carved(line("M18 0V12", 2.4) + put(18, 9, own ? CHARMS_ART[id]() : `<g opacity=".55">${CHARMS_ART[id]()}</g>`)));

/** El gato, sentado en el borde de atrás. */
export const cat = (): string => svg(96, 92, carved(
  `<g class="tail" style="transform-origin:78px 78px">${line("M74 80C98 78 96 52 84 48C76 46 74 54 80 56", 9)}</g>`
  + shape("M20 90C16 62 28 50 44 50C62 50 76 62 74 90Z", INK) + cuts([[30, 86, 32, 66, 1.8, 2], [64, 86, 62, 68, 1.8, -2]])
  + shape("M18 34L15 8L31 20C38 17 48 17 55 20L71 8L68 34C70 50 58 58 43 58C28 58 16 50 18 34Z", INK)
  + cuts([[20, 15, 25, 24, 2.4], [66, 15, 61, 24, 2.4]], "var(--red)")
  + [-1, 1].map((s) => `<ellipse cx="${43 + s * 12}" cy="35" rx="7.6" ry="6.6" fill="var(--yellow)"/><ellipse cx="${43 + s * 12}" cy="35" rx="2" ry="5.8" fill="${INK}"/>`).join("")
  + `<path d="M40 43H46L43 47Z" fill="var(--red)"/>` + cuts([[36, 50, 43, 48, 1.4, 1], [43, 48, 50, 50, 1.4, 1], [27, 44, 4, 40, 1.4], [27, 47, 5, 49, 1.4], [59, 44, 82, 40, 1.4], [59, 47, 81, 49, 1.4]])
  + `<g class="paw" style="transform-origin:26px 66px">${shape("M22 62C30 56 38 62 36 72L34 88C32 94 20 94 20 88Z", INK, 2.4)}${cuts([[24, 86, 24, 92, 1.3], [29, 86, 29, 92, 1.3]])}</g>`));

/** Un rayo, desde arriba hasta donde cae. */
export const bolt = (x: number, y: number): string => svg(1, 1, carved(shape(`M${x + 34} ${y - 330}L${x - 22} ${y - 190}L${x + 8} ${y - 194}L${x - 26} ${y - 84}L${x + 2} ${y - 88}L${x} ${y}L${x + 34} ${y - 116}L${x + 8} ${y - 112}L${x + 42} ${y - 222}L${x + 14} ${y - 218}L${x + 66} ${y - 330}Z`, "var(--yellow)", 3.4)));

/** La escoba en la que se van, con quien la monta a horcajadas. */
export const broom = (rider: string): string => svg(260, 220, carved(
  shape("M36 168L228 128L230 135L38 176Z", "#c89a5b", 3) + shape("M4 152C18 158 28 162 42 164L44 180C30 188 18 196 0 200C8 188 -6 180 6 174C-6 168 8 162 4 152Z", "url(#h2)", 3) + cuts([[8, 160, 36, 170, 1.6], [8, 176, 38, 174, 1.6], [8, 192, 38, 178, 1.6]], INK)
  + rider + shape("M112 150C120 140 134 140 138 148L132 166C126 172 116 170 112 164Z", INK, 3)));

/** Un caldero pequeño con cada caldo, para elegir. */
export const kettle = (fill: string, extra = ""): string => svg(150, 104, carved(
  shape("M14 34C2 74 34 98 75 98C116 98 148 74 136 34Z", INK) + cuts([[22, 56, 40, 84, 2.6, -4], [31, 54, 48, 84, 2, -3], [124, 58, 112, 80, 2, 3]])
  + `<ellipse cx="75" cy="34" rx="64" ry="19" fill="${INK}"/><ellipse cx="75" cy="34" rx="59" ry="15.5" fill="none" stroke="${PAPER}" stroke-width="2.4"/><ellipse cx="75" cy="35" rx="52" ry="12" fill="${fill}"/>` + extra));
