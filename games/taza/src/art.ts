import type { CupId, Path } from "./balance.ts";
import { CLOTH_TOP, CUP, SCENE } from "./layout.ts";
import { seededRandom } from "./random.ts";

/** Lámina impresa a pocas tintas: el color va un poco corrido respecto a la línea. */
const print = (w: number, h: number, color: string, ink: string, extra = "") =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g transform="translate(2.5 2)">${color}</g><g class="ink">${ink}</g>${extra}</svg>`;

export function cloth(): string {
  const { w, h } = SCENE;
  const top = CLOTH_TOP;
  const edge = `M34 ${top + 4}C300 ${top - 5} 520 ${top + 5} 760 ${top}S1240 ${top - 4} 1398 ${top + 3}`;
  const shape = `${edge}L1426 ${h + 6}H4Z`;
  const fringe = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const y = top + 6 + t * (h - top);
    return `M${34 - 30 * t} ${y}l${-9 - 3 * Math.sin(i * 2.1)} 5M${1398 + 28 * t} ${y}l${9 + 3 * Math.cos(i * 1.7)} 5`;
  }).join("");
  const stripe = (at: number, width: number, color: string) => {
    const lean = at < w / 2 ? -0.24 : 0.22;
    return `<path d="M${at} ${top}l${width} 0l${lean * 110} 110h${-width * 1.1}z" fill="${color}"/>`;
  };
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="overflow:hidden">
    <clipPath id="cloth-cut"><path d="${shape}"/></clipPath>
    <path d="${shape}" fill="var(--linen)"/>
    <g clip-path="url(#cloth-cut)">
      ${stripe(70, 15, "var(--tomato)")}${stripe(94, 4, "var(--tomato)")}${stripe(1322, 15, "var(--tomato)")}${stripe(1312, 4, "var(--tomato)")}
      <path d="M0 ${top + 15}H${w}" stroke="var(--linen-dark)" stroke-width="2" stroke-dasharray="7 5"/>
      <ellipse cx="${CUP.x + 16}" cy="${h - 22}" rx="278" ry="40" fill="var(--linen-dark)"/>
    </g>
    <path d="${edge}" class="ink"/><path d="M34 ${top + 4}L4 ${h}M1398 ${top + 3}L1426 ${h}" class="ink"/><path d="${fringe}" class="ink thin"/>
  </svg>`;
}

/** La taza de peltre: blanca, con el borde azul, desconchones y años. */
export function mug(): string {
  const { x, y, rx, ry, innerX, innerY } = CUP;
  const base = 296;
  const body = `M${x - rx} ${y}C${x - rx + 4} ${y + 66} ${x - 250} ${base - 26} ${x - 222} ${base}C${x - 150} ${base + 36} ${x + 150} ${base + 36} ${x + 222} ${base}C${x + 250} ${base - 26} ${x + rx - 4} ${y + 66} ${x + rx} ${y}Z`;
  const shade = `M${x + rx} ${y}C${x + rx - 4} ${y + 66} ${x + 250} ${base - 26} ${x + 222} ${base}C${x + 186} ${base + 18} ${x + 120} ${base + 25} ${x + 60} ${base + 27}C${x + 170} ${base - 6} ${x + 200} ${y + 90} ${x + 196} ${y + 40}Z`;
  const handle = `M${x + 262} ${y + 30}C${x + 330} ${y + 4} ${x + 358} ${y + 40} ${x + 338} ${y + 84}C${x + 322} ${y + 118} ${x + 276} ${y + 136} ${x + 238} ${y + 136}`;
  const random = seededRandom(31);
  const specks = Array.from({ length: 46 }, () => {
    const px = x + (random() - 0.5) * 470;
    const py = y + 78 + random() * 96;
    return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(0.7 + random() * 1.3).toFixed(1)}"/>`;
  }).join("");
  const chip = (cx: number, cy: number, s: number) =>
    `<path d="M${cx} ${cy}q${7 * s} ${-6 * s} ${13 * s} ${-1 * s}q${6 * s} ${7 * s} ${-2 * s} ${10 * s}q${-9 * s} ${4 * s} ${-13 * s} ${-2 * s}z" fill="var(--iron)" stroke="var(--rust)" stroke-width="${2 * s}"/>`;
  return `<svg width="${SCENE.w}" height="${SCENE.h}" viewBox="0 0 ${SCENE.w} ${SCENE.h}" aria-hidden="true">
    <defs><clipPath id="mug-cut"><path d="${body}"/></clipPath>
      <linearGradient id="well" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c4b4"/><stop offset=".32" stop-color="#f1ede0"/></linearGradient></defs>
    <path d="${handle}" fill="none" stroke="var(--navy)" stroke-width="31" stroke-linecap="round"/>
    <path d="${handle}" fill="none" stroke="var(--enamel)" stroke-width="25" stroke-linecap="round"/>
    <path d="${handle}" fill="none" stroke="var(--enamel-dark)" stroke-width="8" stroke-linecap="round" transform="translate(6 6)"/>
    <path d="${body}" fill="var(--enamel)"/>
    <g clip-path="url(#mug-cut)">
      <path d="${shade}" fill="var(--enamel-dark)"/>
      <path d="M${x - 252} ${y + 62}C${x - 246} ${y + 104} ${x - 236} ${y + 124} ${x - 218} ${y + 142}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
      <g fill="var(--navy)" opacity=".6">${specks}</g>
      ${chip(x - 214, y + 122, 1.1)}${chip(x + 158, base - 4, 1.4)}
    </g>
    <path d="${body}" class="ink"/>
    <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="var(--navy)"/>
    <ellipse cx="${x}" cy="${y - 1}" rx="${rx - 5}" ry="${ry - 4}" fill="none" stroke="#5470b5" stroke-width="2.500" stroke-dasharray="420 900" stroke-dashoffset="-700"/>
    <ellipse cx="${x}" cy="${y}" rx="${innerX}" ry="${innerY}" fill="url(#well)"/>
    ${chip(x + 222, y + 48, 0.8)}
    <path id="gild" pathLength="100" d="M${x} ${y + ry - 4}A${rx - 6.5} ${ry - 4} 0 0 1 ${x} ${y - ry + 4}A${rx - 6.5} ${ry - 4} 0 0 1 ${x} ${y + ry - 4}" fill="none" stroke="var(--mustard)" stroke-width="7" stroke-dasharray="0 100"/>
    <g id="medals"></g>
  </svg>`;
}

/** Una estrella esmaltada por cada civilización que se fue. */
export function medals(count: number): string {
  const shown = Math.min(count, 14);
  return Array.from({ length: shown }, (_, i) => {
    const dx = (i - (shown - 1) / 2) * 24;
    const y = CUP.y + CUP.ry * Math.sqrt(1 - (dx / CUP.rx) ** 2) + 11;
    const points = Array.from({ length: 10 }, (_, p) => {
      const [r, a] = [p % 2 ? 3 : 7, (p * Math.PI) / 5 - Math.PI / 2];
      return `${(CUP.x + dx + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
    return `<polygon points="${points}" fill="var(--mustard)" stroke="var(--navy)" stroke-width="1.500" stroke-linejoin="round"/>`;
  }).join("");
}

export const paperSheet = (): string => print(286, 256,
  `<path d="M10 14L268 4l8 238L16 252z" fill="var(--news-dark)"/><path d="M4 8L266 2l6 238L9 246z" fill="var(--news)"/>`,
  `<path d="M4 8L266 2l6 238L9 246z"/><path d="M272 240l6 3-3-232-8-6M9 246l5 5 264-8" class="thin"/>`);

export const moka = (): string => print(112, 172,
  `<path d="M24 164L17 112l13-12h44l13 12-7 52z" fill="#b9c3c6"/><path d="M58 100h16l13 12-7 52H60z" fill="#8f9ca3"/>
   <path d="M32 91L20 38 6 31l14-6h62l-9 66z" fill="#c8d0d1"/><path d="M58 25h24l-9 66H58z" fill="#9aa7ad"/>
   <path d="M20 25l13-12h36l13 12z" fill="#dfe4e2"/><circle cx="51" cy="8" r="6" fill="var(--tomato)"/>
   <path d="M80 36h20q8 0 6 8l-9 40H86l8-38H79z" fill="var(--navy)"/><path d="M29 91h48v9H29z" fill="#6f7d86"/>`,
  `<path d="M24 164L17 112l13-12h44l13 12-7 52zM32 91L20 38 6 31l14-6h62l-9 66zM20 25l13-12h36l13 12zM29 91h48v9H29z"/>
   <circle cx="51" cy="8" r="6"/><path d="M80 36h20q8 0 6 8l-9 40H86l8-38H79z"/><path d="M42 113l2 44M60 112l-1 45M41 38l5 46M60 38l-2 46" class="thin"/>`);

const straw = (x1: number, y1: number, x2: number, y2: number) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--navy)" stroke-width="12"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--news)" stroke-width="7.500"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--tomato)" stroke-width="7.500" stroke-dasharray="7 7"/>`;
export const straws = (): string => print(84, 196,
  `<path d="M16 96h52l-6 92H22z" fill="#a9cfc6"/>`,
  `<path d="M16 96h52l-6 92q-20 6-40 0z"/><ellipse cx="42" cy="96" rx="26" ry="6"/><path d="M24 108l3 62" stroke="#fff" stroke-width="4"/>`,
).replace("<g transform", `${straw(34, 176, 14, 14)}${straw(44, 178, 47, 4)}${straw(50, 176, 74, 22)}<g opacity=".72" transform`);
export const strawAlone = (): string => `<svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true">${straw(8, 8, 128, 138)}</svg>`;

function biscuit(cx: number, cy: number, rx: number, ry: number): { color: string; ink: string } {
  const edge = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;
    const r = 1 + 0.035 * Math.cos(a * 16);
    return `${i ? "L" : "M"}${(cx + rx * r * Math.cos(a)).toFixed(1)} ${(cy + ry * r * Math.sin(a)).toFixed(1)}`;
  }).join("");
  const holes = [[-0.4, -0.3], [0, -0.42], [0.4, -0.3], [-0.52, 0.12], [-0.17, 0.02], [0.19, 0.02], [0.52, 0.12], [-0.28, 0.45], [0.04, 0.5], [0.33, 0.44]]
    .map(([u, v]) => `<ellipse cx="${cx + u! * rx}" cy="${cy + v! * ry}" rx="2.300" ry="1.300" fill="var(--navy)" stroke="none"/>`).join("");
  return {
    color: `<path d="${edge}" fill="#b9793a" transform="translate(0 7)"/><path d="${edge}" fill="#e0a75f"/>`,
    ink: `<path d="M${cx - rx} ${cy}v7a${rx} ${ry} 0 0 0 ${2 * rx} 0v-7"/><path d="${edge}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.8}" ry="${ry * 0.78}" class="thin" stroke="#8a5423"/>${holes}`,
  };
}
export function cookies(): string {
  const pile = [biscuit(62, 58, 44, 15), biscuit(100, 60, 44, 15), biscuit(78, 44, 44, 15)];
  const front = biscuit(82, 28, 44, 15);
  // Como los terrones: cada galleta tapa las líneas de las de debajo.
  const stack = [...pile, front].map((b, i) => `<g${i === pile.length ? ' class="ready"' : ""}><g transform="translate(2 1.500)">${b.color}</g><g class="ink">${b.ink}</g></g>`).join("");
  return print(164, 104,
    `<ellipse cx="82" cy="74" rx="78" ry="25" fill="var(--enamel)"/><ellipse cx="82" cy="70" rx="56" ry="16" fill="var(--enamel-dark)"/>`,
    `<ellipse cx="82" cy="74" rx="78" ry="25" stroke-width="5"/>`, stack);
}
export function cookieAlone(): string {
  const { color, ink } = biscuit(62, 34, 56, 24);
  return print(126, 74, color, ink);
}

const cube = (x: number, y: number) => ({
  color: `<path d="M${x} ${y}l15-6 15 6-15 7z" fill="#fff"/><path d="M${x} ${y}l15 7v16l-15-7z" fill="#f3eee0"/><path d="M${x + 15} ${y + 7}l15-7v16l-15 7z" fill="#d5cfbe"/>`,
  ink: `<path d="M${x} ${y}l15-6 15 6v16l-15 7-15-7zM${x} ${y}l15 7 15-7M${x + 15} ${y + 7}v16"/>`,
});
const CUBES = [[13, 60], [57, 60], [35, 62], [22, 44], [48, 45], [35, 47], [28, 28], [43, 29], [35, 13]] as const;
export const SUGAR_CUBES = CUBES.length;
export function sugar(): string {
  const cubes = CUBES.map(([x, y]) => cube(x, y));
  // Cada terrón lleva su línea encima de los de atrás: por eso no van en dos capas.
  const pile = cubes.map((c) => `<g class="cube"><g transform="translate(2 1.500)">${c.color}</g><g class="ink">${c.ink}</g></g>`).join("");
  return print(102, 132,
    `<path d="M5 76h92c0 28-16 44-30 46H35C21 120 5 104 5 76z" fill="#7fb5ad"/><path d="M62 122c10-10 18-26 18-46h17c0 28-16 44-30 46z" fill="#5a948f"/>`,
    `<path d="M5 76h92c0 28-16 44-30 46H35C21 120 5 104 5 76z"/><path d="M34 122h34v6H34zM14 88c3 12 8 20 15 26" class="thin"/>`,
  ).replace("<g transform", `${pile}<g transform`);
}

export const candle = (): string => print(66, 150,
  `<ellipse cx="33" cy="134" rx="29" ry="10" fill="var(--enamel)"/><path d="M22 76h22v56q-11 6-22 0z" fill="#e8b64c"/><path d="M36 76h8v56l-8 3z" fill="#c78f28"/><path d="M22 76h8v15q-4 6-8 0z" fill="#f4d58a"/>`,
  `<ellipse cx="33" cy="134" rx="29" ry="10"/><path d="M22 76h22v56q-11 6-22 0zM22 91q4 6 8 0V76M33 76v-7"/>`,
  `<g id="flame"><path d="M33 72c-13-6-13-20-3-32 1 6 4 7 6 3 8 12 10 24-3 29z" fill="var(--tomato)"/><path d="M33 71c-7-4-6-12-1-19 5 7 8 14 1 19z" fill="#ffd45c"/></g>`);

const EMBLEMS: Record<Path, string> = {
  pacifico: `<path d="M12 34C18 26 24 20 34 14M18 28c-6-1-8-5-8-9 5 0 8 3 8 9zM24 22c-5-2-6-6-5-10 5 1 7 5 5 10zM22 25c3 5 8 5 11 3-3-4-7-5-11-3zM28 18c3 4 8 4 11 1-3-3-7-4-11-1z"/>`,
  guerrero: `<path d="M11 13l24 22M35 13L11 35M10 29l7 8M36 29l-7 8"/>`,
  cientifico: `<ellipse cx="23" cy="24" rx="14" ry="5.500" transform="rotate(35 23 24)"/><ellipse cx="23" cy="24" rx="14" ry="5.500" transform="rotate(-35 23 24)"/><circle cx="23" cy="24" r="2"/>`,
};
/** Banderita de palillo, de las que se clavan en las croquetas. */
export const flag = (path: Path): string => `<svg width="152" height="104" viewBox="0 0 152 104" aria-hidden="true">
  <path d="M8 4V100" stroke="var(--navy)" stroke-width="6" stroke-linecap="round"/><path d="M8 5V99" stroke="#e3c08a" stroke-width="2.500" stroke-linecap="round"/>
  <path d="M12 8c26-8 48 8 74 3 22-4 38-3 60 0l-13 18 13 19c-24-4-40-4-62 0-26 4-46-9-72-2z" fill="var(--flag)"/>
  <path d="M9 6c26-8 48 8 74 3 22-4 38-3 60 0l-13 18 13 19c-24-4-40-4-62 0-26 4-46-9-72-2z" class="ink"/>
  <g transform="translate(6 2)" fill="none" stroke="var(--news)" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${EMBLEMS[path]}</g></svg>`;

export const sponge = (): string => print(178, 88,
  `<path d="M8 34q-4-14 10-16l138-6q14 0 13 14l-3 34q-1 12-14 13l-130 5q-12 0-12-12z" fill="#f0c33c"/><path d="M8 34q-4-14 10-16l138-6q14 0 13 14v4L8 38z" fill="#5f9a6b"/>
   <g fill="#c99a1e"><circle cx="30" cy="54" r="4"/><circle cx="52" cy="67" r="3"/><circle cx="146" cy="46" r="4"/><circle cx="154" cy="60" r="2.500"/><circle cx="22" cy="68" r="2.500"/></g>`,
  `<path d="M8 34q-4-14 10-16l138-6q14 0 13 14l-3 34q-1 12-14 13l-130 5q-12 0-12-12zM8 38l161-8"/>`);

export const SACHETS: Record<CupId, { color: string; liquid: string }> = {
  cafe: { color: "#7a3f24", liquid: "#2b170f" },
  te: { color: "#c98a2b", liquid: "#6d3410" },
  chocolate: { color: "#a5452f", liquid: "#4a2616" },
  mate: { color: "#5f8a4a", liquid: "#3f4a1c" },
};
export const sachet = (cup: CupId): string => print(104, 118,
  `<path d="M6 8h92v104H6z" fill="${SACHETS[cup].color}"/><path d="M6 8h92v14H6z" fill="var(--news)"/><circle cx="52" cy="66" r="29" fill="var(--news)"/><ellipse cx="52" cy="66" rx="20" ry="9" fill="${SACHETS[cup].liquid}"/>`,
  `<path d="M6 8l4-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 4 4v104l-4 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-4-4z"/><path d="M6 22h92" class="thin"/><ellipse cx="52" cy="66" rx="22" ry="11"/><path d="M73 62q10-2 8 5-2 5-10 4M46 48q-4-5 0-9M56 48q-4-5 0-9" class="thin"/>`);
