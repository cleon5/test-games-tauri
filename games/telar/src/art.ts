import { rareOf, type Dye, type RareId } from "./dyes.ts";
import { LOOM, SCENE } from "./layout.ts";

/** Nogal, latón y tijeras: todo lo que no es tela. */
export const shears = (height: number): string =>
  `<svg viewBox="0 0 70 86" width="${(70 * height) / 86}" height="${height}" aria-hidden="true"><g stroke="#1b2130" stroke-width="2" stroke-linejoin="round"><path d="M31 44L44 2Q50 20 39 50Z" fill="#c9d3da"/><path d="M39 48Q30 50 28 60A13 13 0 1 1 14 56Q24 54 31 43Z" fill="#b3202f"/><circle cx="16" cy="69" r="6.5" fill="#f1f7f2"/><path d="M39 44L26 2Q20 20 31 50Z" fill="#e7edf0"/><path d="M31 48Q40 50 42 60A13 13 0 1 0 56 56Q46 54 39 43Z" fill="#cf2f3f"/><circle cx="54" cy="69" r="6.5" fill="#f1f7f2"/><circle cx="35" cy="47" r="3" fill="#c79a3b"/></g></svg>`;

/** Telas dobladas, una por color. */
export const folded = (colors: string[], height: number): string =>
  `<svg viewBox="0 0 70 60" width="${(70 * height) / 60}" height="${height}" aria-hidden="true"><g stroke="#1b2130" stroke-width="1.6">${colors.map((color, k) => {
    const y = 54 - k * 7.4;
    return `<path d="M4 ${y}H58Q66 ${y} 66 ${y - 3.7}T58 ${y - 7.4}H4Q8 ${y - 3.7} 4 ${y}Z" fill="${color}"/>`;
  }).join("")}</g></svg>`;

export const spool = (dye: Dye): string =>
  `<svg width="40" height="78" viewBox="0 0 40 78" aria-hidden="true"><path d="M20 -6V6" stroke="#2f1b14" stroke-width="2"/><g stroke="#1b2130" stroke-width="1.4"><path d="M6 6H34V13H6ZM6 65H34V72H6Z" fill="#d9b98a"/><path d="M9 13H31V31H9Z" fill="${dye.c[2]}"/><path d="M9 31H31V38H9Z" fill="${dye.a[0]}"/><path d="M9 38H31V65H9Z" fill="${dye.f[2]}"/></g><path d="M9 17L31 15M9 21L31 19M9 25L31 23M9 29L31 27M9 35L31 33M9 43L31 41M9 48L31 46M9 53L31 51M9 58L31 56M9 63L31 61" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/></svg>`;

/** El frasco de tinte, con su tapón de corcho. */
export function flask(rare: RareId, full: boolean): string {
  const { ramp } = rareOf(rare);
  return `<svg width="40" height="72" viewBox="0 0 40 72" aria-hidden="true"><g stroke="#1b2130" stroke-width="2" stroke-linejoin="round"><path d="M14 4H26V15H14Z" fill="#d9b98a"/><path d="M14 14H26V26Q37 33 37 46V60Q37 69 28 69H12Q3 69 3 60V46Q3 33 14 26Z" fill="#f6fbfa"/></g>${full ? `<path d="M4.5 47Q12 43 20 47T35.5 47V60Q35.5 67.5 28 67.5H12Q4.5 67.5 4.5 60Z" fill="${ramp[2]}"/><path d="M4.5 47Q12 43 20 47T35.5 47" fill="none" stroke="${ramp[1]}" stroke-width="2.5"/>` : `<path d="M6 64Q20 60 34 64Q32 67.5 28 67.5H12Q8 67.5 6 64Z" fill="${ramp[2]}"/>`}<path d="M9 40V56" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></svg>`;
}

export const rod = `<svg width="${SCENE.w}" height="30" aria-hidden="true"><path d="M60 5H1636V13H60Z" fill="var(--wood2)" stroke="var(--wood3)" stroke-width="1.5"/><path d="M62 7.5H1634" stroke="#8d6048" stroke-width="1.5"/></svg>`;

const drum = (x: number, h: number, core: string): string =>
  `<path d="M${x} -14H${x + 46}V${h + 14}H${x}Z" fill="var(--wood)" stroke="var(--wood3)" stroke-width="2"/><path d="M${x + 7} -13V${h + 13}M${x + 11} -13V${h + 13}" stroke="var(--wood2)" stroke-width="3"/><path d="M${x + 38} -13V${h + 13}" stroke="var(--wood3)" stroke-width="5"/>${core}`;
/** Los dos rodillos, a los lados de una tela de ese alto. */
export const beams = (h: number): string => `<svg width="${SCENE.w}" height="${h + 16}" aria-hidden="true">${drum(14, h, `<path d="M60 0H71M60 ${h}H71" stroke="var(--wood3)" stroke-width="2"/>`)}${drum(1574, h, `<rect id="full" y="0" height="${h}" fill="var(--warp)" stroke="#1b2130" stroke-opacity=".6"/>`)}<g fill="var(--brass)" stroke="#5d430f"><circle cx="37" cy="-8" r="4"/><circle cx="1597" cy="-8" r="4"/><circle cx="37" cy="${h + 8}" r="4"/><circle cx="1597" cy="${h + 8}" r="4"/></g></svg>`;

/** La regla del pie: una marca cada cuarto de hora tejido, y la hora real donde empieza cada motivo. */
export function ruler(hours: { row: number; text: string }[]): string {
  const marks = Array.from({ length: 33 }, (_, q) => `<path d="M${LOOM.x + q * 45} 6V${q % 4 ? 11 : 17}" stroke="#f0dcc0" stroke-width="${q % 4 ? 1 : 2}"/>`).join("");
  const texts = hours.map(({ row, text }) => `<text x="${LOOM.x + row * LOOM.cell + 6}" y="24">${text}</text>`).join("");
  return `<svg width="${SCENE.w}" height="32"><path d="M0 4H${SCENE.w}V30H0Z" fill="var(--wood)" stroke="var(--wood3)" stroke-width="2"/><path d="M2 7H1638" stroke="var(--wood2)" stroke-width="2.5"/>${marks}${texts}</svg>`;
}

/** El peine, los lizos y la lanzadera. */
export const carriage = (h: number): string => `<div id="reed"><svg width="60" height="${h + 32}" aria-hidden="true"><path d="M2 14V${h + 18}M5 14V${h + 18}M8 14V${h + 18}" stroke="#cfd6da" stroke-width="1.4"/><path d="M-2 0H12V16H-2ZM-2 ${h + 16}H12V${h + 32}H-2Z" fill="var(--wood2)" stroke="var(--wood3)" stroke-width="1.5"/>${[34, 40, 46, 52].map((x) => `<g class="shaft"><path d="M${x} 6V${h + 26}" stroke="var(--wood3)" stroke-width="4"/><path d="M${x} 8V${h + 24}" stroke="#b98a5e" stroke-width="2"/></g>`).join("")}</svg></div><div id="shuttle"><svg width="16" height="40" aria-hidden="true"><path d="M8 -4Q18 10 16 20T8 44Q-2 30 0 20T8 -4Z" fill="#d9b98a" stroke="var(--wood3)" stroke-width="1.5"/><path id="bobbin" d="M5 10H11V31H5Z" fill="#bd1e3c" stroke="#1b2130"/></svg></div>`;
