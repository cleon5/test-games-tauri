import { carved, cuts, dot, INK, lens, line, PAPER, put, shape, svg, type Cut } from "./pen.ts";
import type { EffectId, WitchId } from "./recipes.ts";

/**
 * Las brujas. El origen de cada una es el centro de la cara. Un efecto es una capa o un cambio
 * sobre la misma bruja, no otro dibujo.
 */
type Fx = EffectId | null;

const RAYS = Array.from({ length: 15 }, (_, i): Cut => {
  const a = (i / 15) * 2 * Math.PI;
  const r = (i % 2 ? 100 : 86) * 1.22;
  return [74 * Math.cos(a), 74 * Math.sin(a) - 14, r * Math.cos(a), r * Math.sin(a) - 14, 4.2];
});
function rays() {
  const d = RAYS.map(lens).join("");
  return `<g class="rays" style="transform-origin:0 -14px"><path d="${d}" fill="var(--yellow)" stroke="${INK}" stroke-width="2"/></g>`;
}

function retamaHat(y = 0) {
  return put(0, y, shape("M-68 -13C-46 -32 44 -34 70 -15C48 0 -44 2 -68 -13Z", INK)
    + shape("M-38 -20C-36 -44 -28 -66 -14 -80C4 -98 34 -96 48 -76C36 -80 24 -76 22 -64C28 -50 36 -36 38 -20C14 -12 -16 -12 -38 -20Z", INK)
    + `<path d="M-37 -30C-14 -22 16 -22 36 -30L38 -19C16 -11 -16 -11 -38 -19Z" fill="url(#h2)"/>`
    + cuts([[-30, -36, -14, -72, 2.4, 3], [-21, -36, -7, -72, 2, 2.5], [-11, -37, 0, -66, 1.5, 1], [28, -38, 17, -62, 1.5, -1], [8, -84, 38, -82, 1.8, -4], [-60, -13, -42, -19, 2], [44, -20, 62, -15, 1.8]])
    // Un ramito de retama, su flor.
    + line("M-30 -26C-40 -38 -46 -46 -50 -58M-36 -34C-46 -38 -54 -40 -60 -40", 2.5) + [[-50, -58], [-60, -40], [-44, -47], [-53, -48], [-38, -37]].map(([a, b]) => dot(a!, b!, 4.6, "var(--yellow)", 2)).join(""));
}
/** Lo que brota del sombrero: tallos, hojas y flores. */
function garden(): string {
  const stem = (d: string) => line(d, 7) + line(d, 3, "var(--green)");
  const leaf = (x: number, y: number, turn: number, k = 1) => put(x, y, shape("M0 0C4 -12 18 -16 28 -8C22 4 10 8 0 0Z", "url(#h5)", 2.6), ` rotate(${turn}) scale(${k})`);
  const flower = (x: number, y: number, r: number, hue: string, turn = 0) =>
    put(x, y, Array.from({ length: 6 }, (_, i) => `<ellipse cx="0" cy="${-r}" rx="${r * 0.52}" ry="${r * 0.72}" fill="${hue}" stroke="${INK}" stroke-width="2.4" transform="rotate(${turn + i * 60})"/>`).join("") + dot(0, 0, r * 0.52, "var(--yellow)", 2.4));
  return stem("M-22 -72C-34 -96 -58 -92 -66 -112M4 -90C2 -108 10 -118 4 -134M34 -84C52 -92 56 -112 76 -114M-46 -24C-70 -30 -82 -46 -84 -62M50 -22C72 -28 84 -40 90 -56")
    + leaf(-36, -92, 200, 0.8) + leaf(-54, -94, 20, 0.7) + leaf(6, -112, 150, 0.8) + leaf(5, -106, -12, 0.9) + leaf(56, -98, 20, 0.8) + leaf(-72, -36, 70, 0.8) + leaf(-66, -30, 190, 0.8) + leaf(76, -32, 30, 0.8) + leaf(66, -26, -90, 0.7)
    + flower(-68, -118, 15, "url(#h1)", 12) + flower(4, -142, 17, "#fbf5e4") + flower(80, -118, 14, "url(#h2)", 20) + flower(-86, -68, 11, "#fbf5e4", 8) + flower(93, -62, 12, "url(#h1)");
}

const HA = [[-96, -40, -16, 25], [-80, -78, -10, 19], [62, -50, 14, 27], [56, -86, 10, 19]] as const;
/** Lágrimas de risa, a los dos lados. */
const tears = () => [-1, 1].map((s) => shape(`M${s * 36} 2C${s * 44} 4 ${s * 54} 14 ${s * 50} 22C${s * 44} 26 ${s * 38} 14 ${s * 36} 2Z`, "url(#h3)", 2.4) + shape(`M${s * 52} 28C${s * 60} 32 ${s * 66} 42 ${s * 61} 47C${s * 54} 48 ${s * 52} 38 ${s * 52} 28Z`, "url(#h3)", 2.2)).join("");

/** El cuello, de vértebra en vértebra. */
const NECK = 86;
const neck = () => shape(`M-15 50C-20 20 -12 -10 -17 ${36 - NECK}H17C12 -10 20 20 15 50Z`, PAPER) + cuts([0, 1, 2, 3, 4].map((i): Cut => [-13, 38 - i * 17, 13, 36 - i * 17, 1.8, 3]), INK);
const CAPE = "M-34 34C-70 42 -86 74 -90 104C-58 122 -28 138 0 146C28 138 58 122 90 104C86 74 70 42 34 34C14 54 -14 54 -34 34Z";
/** La capa a rombos, y una gola de arlequín. */
const diamonds = () => `<clipPath id="rombos"><path d="${CAPE}"/></clipPath><g clip-path="url(#rombos)">${Array.from({ length: 49 }, (_, i) => {
  const [col, row] = [i % 7, Math.floor(i / 7)];
  const [x, y] = [-96 + col * 32 + (row % 2) * 16, 26 + row * 21];
  return shape(`M${x} ${y - 21}L${x + 16} ${y}L${x} ${y + 21}L${x - 16} ${y}Z`, `url(#h${[1, 3, 2][(col + row * 2) % 3]})`, 2);
}).join("")}</g><path d="${CAPE}" class="ink"/>` + [-34, -20, -7, 7, 20, 34].map((x) => dot(x, 48 - Math.abs(x) * 0.28, 9, PAPER, 2.8)).join("");
/** Sin sombrero se le ve el moño. */
const bun = () => dot(2, -46, 13, "#b9ab8c", 3) + shape("M-37 -10C-42 -34 -20 -44 0 -44C22 -44 42 -34 37 -10C22 -24 -22 -24 -37 -10Z", "#b9ab8c", 3) + cuts([[-26, -20, -8, -38, 1.6, 3], [26, -20, 8, -38, 1.6, -3], [-4, -50, 9, -48, 1.4, 2]], INK);
const wings = () => [-1, 1].map((s) => `<g transform="translate(${s * 38} -96) scale(${s} 1)">${shape("M0 6C12 -26 38 -40 66 -38C60 -30 62 -26 66 -22C56 -20 56 -14 58 -8C48 -8 44 -2 44 4C30 6 14 12 0 6Z", PAPER, 3)}${cuts([[12, 0, 46, -28, 1.7, -3], [16, 4, 44, -12, 1.6, -2]], INK)}</g>`).join("");
/** Estatua: lo negro pasa a oro y las tallas, a negro. */
const gilded = (art: string) => art
  .replaceAll(`fill="${PAPER}"/>`, `fill="${INK}" class="carved"/>`)
  .replaceAll(`fill="${INK}" stroke`, 'fill="var(--yellow)" stroke')
  .replaceAll(`fill="${PAPER}" stroke`, 'fill="#fbe39a" stroke')
  .replaceAll('fill="var(--red)"', `fill="${INK}"`);
/** Un destello de cuatro puntas. */
const glint = (x: number, y: number, r: number) => shape(`M${x} ${y - r * 1.5}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r * 1.5}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r * 1.5}Z`, "#fffbe6", 1.8);

export function retama(fx: Fx): string {
  const arm = (skin: string) => shape("M56 62C78 62 92 60 100 50L112 64C104 84 84 96 58 98Z", INK) + cuts([[66, 74, 96, 66, 2, -2]]) + shape("M98 50C100 40 114 38 120 46C126 54 120 66 110 68C102 66 98 58 98 50Z", skin, 3);
  if (fx === "sapo") {
    return shape("M-84 190C-104 90 -70 30 0 28C70 30 104 90 84 190Z", "url(#h5)")
      + `<path d="M-44 200C-54 110 -30 62 0 60C30 62 54 110 44 200Z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>` + cuts([[-30, 100, 30, 100, 1.6, 3], [-34, 122, 34, 122, 1.6, 3], [-36, 144, 36, 144, 1.6, 3]], INK)
      + arm("var(--green)")
      + shape("M-62 12C-70 -26 -42 -40 -28 -26C-16 -34 16 -34 28 -26C42 -40 70 -26 62 12C54 46 -54 46 -62 12Z", "url(#h5)")
      + `<g class="throat" style="transform-origin:0 30px">${shape("M-34 30C-30 54 30 54 34 30C14 40 -14 40 -34 30Z", PAPER, 3)}</g>`
      + line("M-52 10C-30 34 30 34 52 10", 4) + dot(-7, -4, 1.8) + dot(7, -4, 1.8)
      + [-1, 1].map((s) => dot(s * 40, -20, 13, "#fff6d8", 3.2) + `<ellipse cx="${s * 40}" cy="-19" rx="8" ry="3.6" fill="${INK}"/>`).join("")
      + [[-46, 4], [48, 2], [-56, 70], [60, 74], [-62, 110], [66, 116]].map(([a, b]) => dot(a!, b!, 3.4, "var(--yellow)", 1.8)).join("")
      + put(0, -20, retamaHat(), " scale(.82)");
  }
  if (fx === "oro") return gilded(retama(null)) + [[-74, 40, 9], [52, -58, 11], [-52, -66, 7], [78, 118, 8]].map(([x, y, r]) => glint(x!, y!, r!)).join("");
  const skin = fx === "luz" ? "var(--yellow)" : PAPER;
  const face = retamaFace(fx, skin);
  return (fx === "luz" ? rays() : "")
    + shape("M-30 34C-74 44 -92 92 -98 190H98C92 92 74 44 30 34Z", INK)
    + cuts([[-78, 180, -62, 120, 2.6, 3], [-64, 180, -50, 126, 2.2, 3], [-48, 180, -38, 136, 1.8, 2], [78, 180, 66, 130, 2, -3], [-20, 180, -16, 148, 1.5]])
    + shape(CAPE, "url(#h2)") + (fx === "rombos" ? diamonds() : "")
    + line("M-6 144L0 118L7 144M-70 100C-56 78 -44 62 -30 52M70 100C56 78 44 62 30 52", 2.6)
    + arm(skin)
    + (fx === "estira" ? neck() + put(0, -NECK, face) : face);
}
/** La cara con el sombrero, que a veces va por su cuenta. */
function retamaFace(fx: Fx, skin: string): string {
  return shape("M-44 -8C-58 2 -56 26 -42 30C-34 32 -28 26 -30 18ZM44 -8C58 2 56 26 42 30C34 32 28 26 30 18Z", "#b9ab8c", 3) + cuts([[-50, 4, -40, 24, 1.5, -2], [50, 4, 40, 24, 1.5, 2]], INK)
    + shape("M-36 -14C-42 12 -30 34 -10 40C-4 46 8 46 12 40C32 34 42 12 36 -14Z", skin)
    + (fx === "risa" ? line("M-27 -5L-10 1L-26 8M29 -5L12 1L28 8", 3.6) : fx === "luz" ? dot(-15, 0, 7, "#fffbe6", 2.6) + dot(17, 0, 7, "#fffbe6", 2.6) + dot(-15, 0, 2.6) + dot(17, 0, 2.6) : line("M-25 2C-21 -7 -11 -7 -7 2M9 2C13 -7 23 -7 27 2", 3.4))
    + line("M-28 -9C-22 -14 -12 -14 -7 -9M9 -9C14 -14 24 -14 29 -9", 2.2)
    + shape("M-2 0C2 10 14 14 10 22C6 28 -8 27 -9 19C-8 12 -5 8 -4 0", skin, 2.8)
    + (fx === "risa"
      ? `<path d="M-22 24C-8 30 12 30 25 22C24 50 -14 54 -22 24Z" fill="${INK}"/><path d="M-10 42C-2 34 12 34 17 38C10 47 -4 48 -10 42Z" fill="var(--red)"/><path d="M-12 27h7v6h-6zM4 28h7l-1 6h-6z" fill="#fff6d8"/>`
      : line("M-17 30C-6 37 10 37 20 28", 3)) + dot(15, 19, 2.2) + cuts([[-31, 12, -22, 17, 1.2], [-30, 17, -21, 22, 1.2], [24, 12, 32, 9, 1.2], [24, 17, 32, 14, 1.2]], fx === "luz" ? INK : "var(--red)")
    + (fx === "rombos" ? shape("M22 6L29 14L22 22L15 14Z", "url(#h1)", 2.2) : "")
    + (fx === "volador" ? bun() + `<g class="puffs" style="transform-origin:0 -110px">${wings()}${put(0, -62, retamaHat(), " rotate(-9)")}</g>` : retamaHat())
    + (fx === "brote" ? garden() : "")
    + (fx === "risa" ? tears() + `<g class="puffs" style="transform-origin:0 0">${HA.map(([x, y, turn, size]) => `<text x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y})" font-size="${size}" class="ha">JA</text>`).join("")}</g>` : "");
}

/** El humo de las orejas. */
const PUFFS = [[60, 0, 9], [74, -10, 12], [92, -24, 15], [80, -34, 12]] as const;
/** El estornudo: una llamarada desde la boca. */
const sneeze = () => {
  const flame = "M10 22C34 6 40 14 58 0C56 12 66 14 88 -10C86 6 98 10 118 2C106 14 112 24 128 26C110 32 112 42 122 54C98 44 88 52 84 66C76 50 62 52 50 60C52 46 36 44 10 30Z";
  // Hacia la izquierda, que a la derecha está el frasco.
  return `<g transform="scale(-1 1)"><g class="puffs" style="transform-origin:10px 26px">${shape(flame, "url(#h1)", 3)}${put(4, 9, shape(flame, "var(--yellow)", 2), " scale(.62)")}${put(6, 15.5, `<path d="${flame}" fill="#fff6d8"/>`, " scale(.3)")}
    ${[[136, 6, 4], [144, 34, 3], [132, 62, 3.6], [104, -14, 3], [152, 18, 2.4]].map(([x, y, r]) => dot(x!, y!, r!, "var(--yellow)", 2)).join("")}</g></g>`;
};

export function centella(fx: Fx): string {
  if (fx === "encoge") return put(0, SHRUNK.y, one(null), ` scale(${SHRUNK.k})`);
  if (fx === "plumas") return fan() + one(null);
  if (fx === "gemela") return put(-116, 4, one(null) + CROSS, " scale(-.94 .94)") + one(null) + CROSS;
  return one(fx) + (fx === "fuego" ? sneeze() : "");
}
/** Ceño de estar discutiendo. */
const CROSS = shape("M-25 -13L-3 -5L-4 -10L-24 -18ZM26 -14L4 -6L5 -11L25 -19Z", INK, 1.5);

/** Encogida, asoma lo justo por el borde. */
export const SHRUNK = { k: 0.5, y: 22 };
/** La cola de pavo real, abierta detrás de la cabeza. */
const fan = () => [...[-78, -52, -26, 26, 52, 78], ...[-65, -39, -13, 13, 39, 65, 0]].map((turn, i) => {
  const long = i < 6 ? 104 : 92;
  return `<g transform="translate(0 6) rotate(${turn})">${shape(`M-3 0C-6 ${-long * 0.5} -17 ${-long * 0.66} -14 ${-long * 0.86}C-10 ${-long - 6} 10 ${-long - 6} 14 ${-long * 0.86}C17 ${-long * 0.66} 6 ${-long * 0.5} 3 0Z`, `url(#h${[5, 6, 4][i % 3]})`, 2.6)}${dot(0, -long * 0.83, 8.4, "var(--yellow)", 2.2)}${dot(0, -long * 0.81, 4.6, "url(#h3)", 1.6)}</g>`;
}).join("");
/** La calabaza, con su cara a cuchillo y luz dentro. */
const pumpkin = () => [[-22, 21], [22, 21], [0, 24]].map(([x, r]) => `<ellipse cx="${x}" cy="8" rx="${r}" ry="31" fill="url(#h4)" stroke="${INK}" stroke-width="3.2"/>`).join("")
  + cuts([[-34, -8, -34, 24, 2, 3], [35, -8, 35, 24, 2, -3], [-10, 30, -9, 37, 1.6], [12, 29, 11, 37, 1.6]], INK)
  + ["M-25 4L-15 -11L-6 5Z", "M7 5L16 -11L26 4Z", "M-3 13L1 6L5 13Z", "M-29 15L-20 19L-16 14L-9 21L-3 17L4 21L10 16L17 20L22 15L30 14C24 32 -22 34 -29 15Z"].map((d) => shape(d, "var(--yellow)", 2.6)).join("");
/** Los pelos de punta de quien vuelve de muy arriba. */
const spikes = () => [-74, -56, -38, 38, 56, 74].map((turn, i) => `<g transform="translate(0 8) rotate(${turn})">${shape(`M-9 -20L${(i % 2) * 4 - 2} ${-60 - (i % 3) * 7}L9 -20Z`, "url(#h1)", 2.8)}</g>`).join("");

function one(fx: Fx): string {
  const skin = fx === "humo" ? "var(--red)" : PAPER;
  const curls: [number, number, number][] = [[-34, -6, 13], [-41, 9, 13], [-34, 25, 12], [34, -6, 13], [41, 9, 13], [34, 25, 12], [-24, 34, 10], [24, 34, 10]];
  const hair = () => `<g>${curls.map(([a, b, r]) => dot(a, b, r + 1.6)).join("")}${curls.map(([a, b, r]) => dot(a, b, r - 1.4, "url(#h1)")).join("")}</g>`
    + curls.map(([a, b, r]) => line(`M${a - r * 0.4} ${b + 1}a${r * 0.4} ${r * 0.4} 0 1 1 ${r * 0.5} ${r * 0.4}`, 1.8)).join("");
  const mouth = `<path d="M-15 20C-4 26 8 26 17 18C14 31 -9 33 -15 20Z" fill="${INK}"/><path d="M-6 23.5h5v5h-5z" fill="#fff6d8"/>`;
  return (fx === "cohete" ? spikes() : fx === "calabaza" ? "" : hair())
    + shape("M-30 32C-44 38 -58 52 -62 76H62C58 52 44 38 30 32Z", INK)
    + (fx === "calabaza" ? pumpkin() : shape("M-28 -14C-31 12 -20 32 0 35C20 32 31 12 28 -14Z", skin)
    + (fx === "cohete" ? cuts([[-25, 14, -14, 19, 4], [15, 24, 25, 16, 3.4], [-20, 21, -12, 24, 2.4]], INK) : "")
    + (fx === "fuego" ? line("M-20 -5L-6 1L-19 7M22 -6L8 0L21 6", 3.4) : dot(-11, 0, 8.4, "#fff6d8", 2.8) + dot(12, -1, 9, "#fff6d8", 2.8) + `<g class="pupil">${dot(-11, 0, 3.4)}${dot(12, -1, 3.6)}</g>`)
    + cuts([[-22, -10, -4, -12, 2, 2], [4, -13, 23, -11, 2, 2]], INK)
    + line("M1 5L-6 15L3 16", 2.6)
    + mouth
    + [[-20, 11], [-17, 15], [20, 10], [23, 14]].map(([a, b]) => dot(a!, b!, 1.3, skin === PAPER ? "var(--red)" : INK)).join(""))
    + shape("M-52 -12C-32 -28 30 -29 53 -14C32 -2 -32 0 -52 -12Z", INK)
    + shape("M-28 -18L-17 -42L-31 -42L4 -66L-3 -50L15 -52L28 -18C10 -12 -12 -12 -28 -18Z", INK)
    + `<path d="M-27 -26C-10 -19 12 -19 26 -26L28 -17C10 -11 -12 -11 -28 -17Z" fill="url(#h1)"/>`
    + cuts([[-19, -30, -9, -46, 1.8, 1], [-9, -30, 0, -50, 1.6, 1], [-18, -45, -2, -57, 1.5], [18, -32, 11, -47, 1.3], [-45, -12, -31, -17, 1.7], [33, -17, 46, -14, 1.5]])
    + (fx === "cohete" ? `<g class="puffs" style="transform-origin:4px -66px">${[[6, -76, 9], [16, -90, 12], [4, -106, 14], [20, -120, 10]].map(([a, b, r]) => dot(a!, b!, r!, PAPER, 2.8)).join("")}</g>` : "")
    + (fx === "humo" ? `<g class="puffs" style="transform-origin:0 0">${[-1, 1].map((s) => PUFFS.map(([a, b, r]) => dot(s * a, b, r, PAPER, 2.8) + line(`M${s * a - r * 0.4} ${b + r * 0.2}a${r * 0.4} ${r * 0.4} 0 1 1 ${r * 0.6} ${r * 0.3}`, 1.6)).join("")).join("")}</g>` : "");
}
/** La barba. `long` la acorta para que quepa en una viñeta. */
export const beard = (long = 1): string => {
  const y = (v: number) => Math.round(v * long);
  return shape(`M-28 6C-40 ${y(44)} -26 ${y(74)} -36 ${y(112)}C-44 ${y(150)} -24 ${y(176)} -34 ${y(208)}C-32 ${y(236)} -10 ${y(226)} -2 ${y(246)}C6 ${y(226)} 32 ${y(236)} 32 ${y(208)}C24 ${y(176)} 44 ${y(150)} 34 ${y(112)}C26 ${y(74)} 40 ${y(44)} 28 6C20 12 12 13 6 16C2 12 -2 12 -6 16C-12 13 -20 12 -28 6Z`, "url(#h4)")
    + `<path d="M-15 21C-4 27 8 27 17 19C14 31 -9 33 -15 21Z" fill="${INK}"/>`
    + cuts([[-24, y(46), -26, y(100), 2, 5], [-10, y(40), -12, y(120), 2.2, 6], [6, y(44), 8, y(110), 2, -5], [20, y(50), 24, y(100), 2, -4], [-26, y(130), -22, y(196), 2.2, -5], [-8, y(136), -4, y(214), 2.2, 5], [10, y(130), 12, y(206), 2.2, -5], [25, y(140), 22, y(198), 2, 4]], INK);
};
/** Por delante del borde. */
export const centellaHands = (): string => shape("M-74 32C-78 24 -66 20 -62 26C-58 20 -48 22 -48 29C-44 42 -52 48 -60 47C-70 48 -76 42 -74 32Z", PAPER, 3) + line("M-67 28V40M-60 27V40M-53 29V40", 2)
  + shape("M34 44C54 44 66 34 70 20L86 24C86 46 66 62 38 62Z", INK) + cuts([[46, 52, 72, 36, 1.8, -3]]) + shape("M66 22C64 10 78 4 86 10C94 14 92 28 84 30C76 32 68 30 66 22Z", PAPER, 3);

/** El sombrero de Bruma hecho pecera. */
function bowl(): string {
  const glass = "M-30 -22C-50 -44 -48 -88 -20 -104H36C62 -88 62 -44 30 -20C12 -13 -12 -13 -30 -22Z";
  return `<clipPath id="bowl"><path d="${glass}"/></clipPath><path d="${glass}" fill="#e8efe9"/>
    <g clip-path="url(#bowl)"><path d="M-54 -84C-36 -90 -22 -78 -6 -84C10 -90 26 -78 42 -84C52 -88 58 -84 64 -84V-8H-54Z" fill="url(#h3)" stroke="${INK}" stroke-width="2.6"/>
      ${line("M-28 -18C-34 -34 -20 -40 -28 -58M-18 -16C-22 -30 -12 -36 -16 -46", 5)}${line("M-28 -18C-34 -34 -20 -40 -28 -58M-18 -16C-22 -30 -12 -36 -16 -46", 2.4, "var(--green)")}</g>
    <g class="swims" style="transform-origin:8px -50px">${shape("M34 -52C46 -66 52 -64 54 -68C56 -54 56 -48 54 -34C50 -40 44 -40 34 -48Z", "url(#h4)", 2.6)}${shape("M-18 -48C-8 -68 24 -70 38 -50C24 -32 -8 -32 -18 -48Z", "url(#h4)", 3)}
      ${dot(-4, -53, 4.6, "#fff6d8", 2.2)}${dot(-5, -53, 1.9)}${line("M6 -62C11 -54 11 -46 6 -38M-17 -46C-13 -44 -11 -44 -9 -45", 2)}</g>
    ${[[-24, -72, 3.4], [-19, -80, 2.4], [-27, -63, 2]].map(([x, y, r]) => dot(x!, y!, r!, PAPER, 1.8)).join("")}
    <path d="${glass}" class="ink" style="stroke-width:4"/>${cuts([[-40, -72, -30, -96, 2.6, 4], [50, -40, 53, -66, 1.8, -2]], "#fffbe9")}${line("M-24 -104H40", 6)}`;
}
/** Pompas de té que salen al roncar. */
const bubbles = () => `<g class="puffs" style="transform-origin:-8px 30px">${[[-14, 30, 11], [-40, 18, 8], [-60, -2, 12], [-78, -34, 9], [-66, -62, 14], [-92, -84, 8]].map(([x, y, r]) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d8" fill-opacity=".72" stroke="${INK}" stroke-width="2.6"/>` + line(`M${x! - r! * 0.5} ${y! - r! * 0.1}a${r! * 0.5} ${r! * 0.5} 0 0 1 ${r! * 0.4} ${-r! * 0.45}`, 2, "#c98a3a")).join("")}</g>`;

const BRUMA_HAT = shape("M-30 -20C-30 -56 -14 -92 20 -98C50 -102 68 -82 64 -56C56 -70 42 -74 33 -62C28 -48 29 -34 30 -20C12 -14 -12 -14 -30 -20Z", INK)
  + `<path d="M-30 -29C-12 -22 12 -22 29 -29L30 -19C12 -13 -12 -13 -30 -19Z" fill="url(#h3)"/>`
  + cuts([[-22, -34, -6, -74, 2.2, 4], [-13, -34, 3, -78, 2, 4], [-3, -35, 10, -70, 1.5, 2], [22, -36, 24, -60, 1.4], [14, -88, 50, -80, 1.9, -4]]);
const BRUMA_BRIM = shape("M-58 -14C-36 -30 34 -31 58 -16C36 -4 -36 -2 -58 -14Z", INK) + cuts([[-50, -14, -34, -20, 1.8], [36, -20, 50, -16, 1.6]]);

/** Dónde cuelga la luna, desde la cara de Bruma. */
export const PENDANT = { x: 70, y: -36 };
/** El colgante: un aro que se va llenando de luna. */
export function pendant(moon: number): string {
  const { x, y } = PENDANT;
  // La parte iluminada: de nada a casi entera, en cinco lunas.
  const lit = moon < 2 ? "" : `<path d="M${x} ${y - 12}A12 12 0 0 1 ${x} ${y + 12}A${[5, 0.01, 6, 12][moon - 2]} 12 0 0 ${moon > 3 ? 1 : 0} ${x} ${y - 12}Z" fill="var(--yellow)" stroke="${INK}" stroke-width="1.8"/>`;
  return line(`M${x - 6} ${y - 20}V${y - 13}`, 2) + `<circle cx="${x}" cy="${y}" r="13.5" fill="var(--blue)" stroke="${INK}" stroke-width="3"/>` + (lit || dot(x, y, 9, INK)) + `<circle class="halo" cx="${x}" cy="${y}" r="19" fill="none" stroke="var(--yellow)" stroke-width="5"/>`;
}

/** Lo que queda cuando ella no está: el sombrero, las gafas y el sitio. */
const gone = () => `<path d="M-26 -8C-30 16 -16 46 -2 52C14 48 30 16 26 -8M-22 46C-52 54 -64 100 -70 206M22 46C52 54 64 100 70 206" class="ink" style="stroke-width:3" stroke-dasharray="13 11"/>`
  + [-1, 1].map((s) => dot(s * 12, 0, 9.5, "#fff6d8", 2.8)).join("") + line("M-2.5 0H2.5M-21 -2L-26 -5M21 -2L26 -5", 2.6);
const SHADE = "#4b4a46";
/** La sombra, que se ha soltado y saluda. */
const shadow = () => `<g transform="translate(-86 -30) rotate(-9)">${shape("M-22 40C-52 50 -64 100 -70 206H60C58 100 52 50 22 40C30 24 30 4 26 -14L56 -16C36 -30 34 -30 30 -29C28 -48 30 -70 64 -56C68 -82 50 -102 20 -98C-14 -92 -30 -56 -30 -29L-56 -15L-26 -14C-30 4 -30 24 -22 40Z", SHADE, 3)}${shape("M-46 78C-74 66 -92 38 -96 6L-80 2C-76 26 -62 46 -40 54Z", SHADE, 3)}${shape("M-98 8C-108 0 -106 -14 -98 -10L-96 -20L-90 -10L-84 -20L-82 -8C-74 -10 -76 2 -80 6Z", SHADE, 2.6)}${cuts([[-16, 2, -5, 2, 3, -2], [7, 2, 18, 2, 3, -2], [-6, 24, 10, 24, 3, 4]])}</g>`;
/** La luna, que ha bajado con su vaso para llevar. */
const visitor = () => put(76, -128, dot(0, 0, 45, "url(#h7)", 3.6) + dot(-20, -20, 7, "#ecd99a", 1.8) + dot(18, -28, 4.6, "#ecd99a", 1.6) + dot(26, 14, 6, "#ecd99a", 1.8)
  + line("M-26 -2C-22 -9 -14 -9 -10 -2M4 -2C8 -9 16 -9 20 -2", 3) + line("M-18 14C-10 24 6 24 14 13", 3.2) + dot(-28, 10, 5, "var(--red)") + dot(22, 8, 0) + cuts([[-40, 8, -30, 32, 2, 3], [-34, 22, -20, 38, 1.8, 2]], "#c79a2e")
  + `<g transform="translate(-50 2) rotate(-12)">${shape("M-10 -14H10L7 16H-7Z", "url(#h3)", 2.8)}${line("M2 -14L6 -30L14 -33", 3)}${shape("M-12 -18H12V-12H-12Z", PAPER, 2.4)}</g>`);

export function bruma(fx: Fx, moon = 1): string {
  // Del revés: la misma, con las medias al aire.
  if (fx === "reves") return `<g transform="translate(0 ${TURNED}) scale(1 -1)">${figure(fx, moon)}</g>`;
  if (fx === "ausente") return gone() + shape("M-100 60C-102 50 -116 48 -122 56C-126 64 -120 76 -110 78C-102 76 -98 68 -100 60Z", PAPER, 3) + BRUMA_BRIM + BRUMA_HAT + pendant(moon);
  return (fx === "luna" ? visitor() : fx === "sombra" ? shadow() : "") + figure(fx, moon);
}
/** Alrededor de qué altura se da la vuelta. */
export const TURNED = 118;
function figure(fx: Fx, moon: number): string {
  const hair = "M-28 -18C-46 20 -44 70 -58 122C-46 130 -30 126 -22 118L-16 10H16L22 118C30 126 46 130 58 122C44 70 46 20 28 -18Z";
  const up = fx === "flota" || fx === "reves", hem = up ? 142 : 206;
  return (up ? [-1, 1].map((s) => shape(`M${s * 12 - 9} ${hem - 8}L${s * 14 - 7} ${hem + 40}H${s * 14 + 7}L${s * 12 + 9} ${hem - 8}Z`, "url(#h6)", 3) + shape(`M${s * 14 - 8} ${hem + 38}H${s * 14 + 8}C${s * 14 + 9} ${hem + 46} ${s * 34} ${hem + 46} ${s * 38} ${hem + 40}C${s * 42} ${hem + 54} ${s * 30} ${hem + 58} ${s * 14 - s * 8} ${hem + 56}Z`, INK, 2.5)).join("") : "")
    + shape(`M-22 40C-52 50 -64 100 -70 ${hem}C-30 ${hem + 13} 30 ${hem + 13} 70 ${hem}C64 100 52 50 22 40Z`, INK)
    + cuts([[-54, hem - 6, -46, hem - 62, 2.6, 3], [-40, hem - 2, -34, hem - 60, 2.2, 2], [-26, hem, -22, hem - 50, 1.6, 1], [54, hem - 6, 48, hem - 60, 2, -3], [38, hem - 2, 34, hem - 48, 1.5, -1]])
    + (fx === "flota" ? line("M-46 96C-70 128 -96 96 -112 104", 6) + line("M-46 96C-70 128 -96 96 -112 104", 2.6, "#c89a5b") : "")
    + shape(hair, "url(#h3)") + cuts([[-36, 20, -46, 112, 2, 3], [-26, 26, -32, 116, 1.8, 2], [36, 20, 46, 112, 2, -3], [26, 26, 32, 116, 1.8, -2]], INK)
    + shape("M-54 74C-76 76 -92 72 -100 60L-114 74C-104 96 -80 106 -52 102Z", INK) + cuts([[-62, 88, -96, 78, 2, 2]]) + shape("M-100 60C-102 50 -116 48 -122 56C-126 64 -120 76 -110 78C-102 76 -98 68 -100 60Z", PAPER, 3)
    + shape("M-26 -16C-30 16 -16 46 -2 52C14 48 30 16 26 -16Z", PAPER)
    + (fx === "nieve" ? `<path d="M-4 6L-12 26L2 28Z" fill="var(--blue)"/>` : "")
    + [-1, 1].map((s) => dot(s * 12, 0, 9.5, "#fff6d8", 2.8)).join("") + line("M-2.5 0H2.5M-21 -2L-26 -5M21 -2L26 -5", 2.6)
    + (fx === "siesta" ? `<path d="M-21.5 0a9.5 9.5 0 0 0 19 0a9.5 9.5 0 0 0 -19 0zM2.5 0a9.5 9.5 0 0 0 19 0a9.5 9.5 0 0 0 -19 0z" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/>${line("M-20 2C-16 7 -8 7 -4 2M4 2C8 7 16 7 20 2", 2.8)}` : fx === "flota" ? `<g class="pupil">${dot(-12, 0, 3.6)}${dot(12, 0, 3.6)}</g>` : `<path d="M-21.5 0a9.5 9.5 0 0 1 19 0zM2.5 0a9.5 9.5 0 0 1 19 0z" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/><g class="pupil">${dot(-12, 3, 2.8)}${dot(12, 3, 2.8)}</g>`)
    + line("M-1 8L-9 27L2 28", 2.6) + line(fx === "flota" || fx === "siesta" ? "M-6 38a6 5 0 1 0 11 0a6 5 0 1 0 -11 0" : "M-9 39C-3 36 4 36 9 38", 2.8)
    + cuts([[16, 18, 22, 6, 1.3], [13, 26, 20, 14, 1.3], [10, 34, 17, 22, 1.3]], INK)
    + (fx === "siesta" ? put(-4, 6, BRUMA_BRIM + BRUMA_HAT, " rotate(-13)") : BRUMA_BRIM + (fx === "pez" ? bowl() : BRUMA_HAT))
    + pendant(moon)
    + (fx === "siesta" ? bubbles() : "")
    + (fx === "nieve" ? shape("M-64 -14C-58 -26 -42 -26 -36 -32C-34 -62 -16 -100 22 -106C54 -110 74 -86 68 -60C58 -56 60 -76 46 -72C34 -70 38 -52 32 -46C40 -38 34 -30 44 -26C58 -26 66 -18 60 -10C52 -4 46 -14 36 -8C26 -2 16 -12 6 -6C-6 0 -14 -12 -26 -6C-38 0 -46 -12 -64 -14Z", "#fbf5e4", 3)
      + cuts([[-20, -40, -6, -76, 1.6, 4], [6, -92, 40, -90, 1.6, -4], [-40, -18, -14, -16, 1.3, 1]], "#7aa0d2")
      + [-44, -18, 12, 40].map((a, i) => `<path d="M${a - 4} -8h8l-4 ${13 + 5 * (i % 2)}z" fill="#dfe8ee" stroke="${INK}" stroke-width="1.8"/>`).join("")
      + `<g class="flakes">${[[-74, -60], [-60, 6], [80, -30], [70, 20], [-84, -14], [88, 6]].map(([a = 0, b = 0]) => line(`M${a - 5} ${b}h10M${a - 3} ${b - 4}l6 8M${a + 3} ${b - 4}l-6 8`, 2.2, "#fbf5e4") + line(`M${a - 5} ${b}h10`, 1, INK)).join("")}</g>` : "");
}
/** Dónde está cada una en la mesa, y dónde tiene la boca. */
export const WITCHES: Readonly<Record<WitchId, { x: number; y: number; mouth: readonly [number, number]; art: (fx: Fx, moon?: number) => string }>> = {
  retama: { x: 330, y: 168, art: retama, mouth: [330, 196] },
  centella: { x: 826, y: 77, art: centella, mouth: [826, 101] },
  bruma: { x: 1050, y: 148, art: bruma, mouth: [1050, 186] },
};

/** Una viñeta: a quien bebe, con el efecto, sobre el color de la poción. */
export function vignette(who: WitchId, fx: EffectId, hue: number, id: string): string {
  const [w, h] = [212, 126];
  const { art } = WITCHES[who];
  const sky = Array.from({ length: 15 }, (_, i): Cut => [8, 12 + i * 8.5, 204, 12 + i * 8.5 + ((i * 7) % 3), 1.1]);
  const [x, y, scale] = PLACES[fx] ?? [106, who === "bruma" ? 82 : 80, 0.78];
  return svg(w, h, `<clipPath id="${id}"><rect x="3" y="3" width="206" height="120"/></clipPath><g clip-path="url(#${id})"><rect width="${w}" height="${h}" fill="url(#h${hue})" opacity=".34"/>${cuts(sky, INK)}
    ${carved(put(x, y, art(fx) + (fx === "barba" ? beard(0.5) : ""), ` scale(${scale})`))}</g><rect x="3" y="3" width="206" height="120" fill="none" stroke="${INK}" stroke-width="5"/>`, 'class="vignette"');
}
const PLACES: Partial<Record<EffectId, readonly [x: number, y: number, scale: number]>> = {
  estira: [106, 108, 0.6], volador: [106, 104, 0.6], oro: [106, 82, 0.74], rombos: [106, 70, 0.7],
  encoge: [106, 66, 1.1], calabaza: [106, 78, 0.92], plumas: [106, 92, 0.78], cohete: [106, 92, 0.72],
  reves: [106, 24, 0.62], sombra: [132, 78, 0.6], ausente: [106, 82, 0.74], luna: [84, 104, 0.6],
  sapo: [106, 80, 0.72], brote: [106, 98, 0.58], fuego: [146, 78, 0.8], gemela: [148, 74, 0.74], pez: [106, 88, 0.76], siesta: [124, 84, 0.76],
};

/** Los bigotes que deja el gato, y sus orejas. Donde la cara se mueve o no está, no se ponen. */
export function whiskers(who: WitchId, fx: Fx): string {
  if (fx && ["sapo", "encoge", "reves", "ausente", "calabaza", "estira"].includes(fx)) return "";
  const [y, wide] = ({ retama: [22, 26], centella: [17, 22], bruma: [30, 18] } as const)[who];
  return [-1, 1].map((s) => cuts([[s * wide, y, s * (wide + 34), y - 9, 2.6, s * 2], [s * wide, y + 5, s * (wide + 36), y + 5, 2.6], [s * wide, y + 10, s * (wide + 32), y + 18, 2.6, s * -2]], INK)).join("")
    + shape(`M-5 ${y - 8}H7L1 ${y - 1}Z`, "var(--red)", 2);
}
/** La corona de quien manda, en la punta de su sombrero. */
export const CROWNS: Readonly<Record<WitchId, readonly [x: number, y: number, turn: number]>> = { retama: [16, -92, 8], centella: [3, -66, 0], bruma: [26, -99, 10] };
export const crown = (who: WitchId): string => {
  const [x, y, turn] = CROWNS[who];
  return put(x, y, shape("M-14 2L-17 -15L-7 -7L0 -20L7 -7L17 -15L14 2Z", "var(--yellow)", 2.6) + dot(0, -3, 2.4, "var(--red)"), ` rotate(${turn})`);
};
