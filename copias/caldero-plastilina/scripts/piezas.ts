import { COL, HUES } from "../src/clay.ts";
import { RECIPES } from "../src/recipes.ts";

// Las piezas de plastilina: cada una es una forma plana que un filtro infla, ilumina y llena de huellas.
// Al cambiar algo aquí, `pnpm --filter caldero hornear`: la app solo usa la imagen que sale.
type Size = "s" | "m" | "l";
/** Cuánto se infla cada pieza: según su tamaño. */
const PUFF: Record<Size, readonly [blur: number, rise: number]> = { s: [2.4, 6], m: [5.5, 13], l: [12, 30] };
export const filters = (seed: number, w = 900, h = 300): string => (Object.entries(PUFF) as [Size, readonly [number, number]][]).map(([id, [blur, rise]]) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="${w + 120}" height="${h + 120}" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="${seed}" result="wob"/><feDisplacementMap in="SourceGraphic" in2="wob" scale="${id === "s" ? 2.4 : 5}" xChannelSelector="R" yChannelSelector="G" result="src"/>
  <feGaussianBlur in="src" stdDeviation="${blur}" result="near"/><feGaussianBlur in="src" stdDeviation="${blur * 2.7}" result="wide"/><feComposite in="near" in2="wide" operator="arithmetic" k2=".4" k3=".42" result="hill"/><feTurbulence type="fractalNoise" baseFrequency=".022 .04" numOctaves="2" seed="${seed + 20}" result="thumb"/>
  <feComposite in="hill" in2="thumb" operator="arithmetic" k2="1" k3="${{ s: 0.05, m: 0.13, l: 0.17 }[id]}" result="h"/>
  <feDiffuseLighting in="h" surfaceScale="${rise}" diffuseConstant="1.18" lighting-color="#fff4e2" result="lit"><feDistantLight azimuth="236" elevation="50"/></feDiffuseLighting>
  <feSpecularLighting in="h" surfaceScale="${rise * 0.8}" specularConstant=".42" specularExponent="16" lighting-color="#fff" result="shine"><feDistantLight azimuth="232" elevation="54"/></feSpecularLighting>
  <feComposite in="src" in2="lit" operator="arithmetic" k1="1.02" k2=".1" result="a"/><feComposite in="a" in2="shine" operator="arithmetic" k2="1" k3=".55" result="b"/><feComposite in="b" in2="src" operator="in"/>
</filter>`).join("");

const p = (d: string, fill: string, size: Size = "m", more = ""): string => `<path d="${d}" fill="${fill}" filter="url(#${size})" ${more}/>`;
const e = (x: number, y: number, rx: number, ry: number, fill: string, size: Size = "m", turn = 0): string => `<g filter="url(#${size})"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${turn} ${x} ${y})"/></g>`;
/** Un churro: una tira enrollada con la mano. */
const roll = (d: string, fill: string, w: number, size: Size = "s"): string => `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${size})"/>`;
/** Una marca hecha con el palillo. */
const mark = (d: string, w = 2.4, color = "rgba(30,14,10,.42)"): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x: number, y: number, body: string, turn = 0, k = 1): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;

/** Ancho, alto, el punto por el que se coloca, el dibujo y cuántas versiones «hierven». */
export const DRAW = new Map<string, readonly [w: number, h: number, ax: number, ay: number, body: string, boil: number]>();
const def = (name: string, w: number, h: number, ax: number, ay: number, body: string, boil = 2): void => void DRAW.set(name, [w, h, ax, ay, body, boil]);

// ---------- El sitio
def("ground", 1440, 100, 20, 0, p("M4 112C2 70 14 34 70 24C150 8 230 22 330 16C520 6 640 22 820 14C1000 6 1160 24 1290 16C1370 12 1428 30 1434 112Z", COL.moss, "l")
  + e(1270, 44, 170, 15, COL.earth, "m") + e(1120, 56, 60, 9, COL.earth) + e(720, 48, 190, 17, "#5b4034") + e(150, 50, 120, 12, COL.moss2) + e(960, 62, 70, 9, COL.moss2)
  + [[40, 20], [352, 22], [388, 26], [1010, 18], [1080, 24], [1405, 22]].map(([x, y], i) => [-26, -6, 16, 34].map((t, k) => at(x! + k * 5, y! + 8, p("M-4 4C-3 -8 -1 -16 2 -22C5 -14 6 -6 5 4Z", k % 2 ? COL.moss2 : "#9dbb4c", "s"), t + i * 3)).join("")).join("")
  + [[70, 74], [330, 72], [560, 78], [900, 80], [1190, 74], [1350, 70]].map(([x, y], i) => e(x!, y!, 13 + (i % 3) * 4, 8, i % 2 ? COL.grey : "#9a9298")).join(""), 1);
def("shroom", 50, 50, 25, 46, roll("M25 42C24 34 26 30 25 24", COL.cream, 11) + p("M4 24C6 6 44 4 46 24C34 29 16 29 4 24Z", COL.orange) + e(16, 15, 4, 3, COL.cream, "s") + e(31, 12, 5, 3.6, COL.cream, "s") + e(39, 20, 3, 2.4, COL.cream, "s"));
def("hut", 270, 250, 130, 240, p("M58 240C46 180 60 140 74 120H188C204 144 214 184 204 240Z", COL.cream, "l")
  + p("M84 240C80 196 92 176 112 174C134 174 142 200 140 240Z", COL.bark) + mark("M100 190V234M114 184V236M127 190V234") + e(131, 210, 4.5, 4.5, COL.gold, "s")
  + e(172, 178, 21, 22, COL.bark) + e(172, 178, 14.5, 15.5, "#ffdc6e", "s") + mark("M172 163V194M157 178H187", 4, COL.bark)
  + roll("M196 96C202 70 194 60 200 34", COL.grey, 24, "m") + roll("M188 34H212", "#9a9298", 9)
  + p("M10 128C6 60 74 20 132 22C200 20 262 62 256 126C230 146 170 138 132 138C90 138 36 148 10 128Z", COL.wine, "l")
  + [[62, 78, 19, 14], [118, 52, 22, 14], [176, 76, 20, 15], [108, 104, 14, 9], [220, 104, 15, 11], [36, 112, 10, 8]].map(([x, y, a, b]) => e(x!, y!, a!, b!, COL.cream, "s")).join("")
  + [70, 156, 196].map((x, i) => at(x, 238, p("M-5 4C-4 -10 -1 -20 2 -26C6 -16 7 -6 6 4Z", COL.moss2, "s"), i * 14 - 12)).join(""), 1);
def("log", 310, 96, 155, 90, p("M22 22C80 12 230 14 288 22C300 40 300 72 288 88C220 96 90 96 22 88C10 70 10 40 22 22Z", COL.bark, "l") + [36, 50, 66].map((y, i) => mark(`M${50 + i * 12} ${y}C110 ${y - 5} 170 ${y + 6} ${240 - i * 18} ${y}`)).join("")
  + e(286, 55, 17, 32, COL.cut, "m") + mark("M286 34C296 40 297 68 286 76C276 68 277 42 286 34M286 45C291 48 291 62 286 65C281 62 281 48 286 45", 2, "rgba(110,60,20,.55)") + roll("M70 20C66 6 74 2 72 -4", COL.moss2, 5), 1);
def("bowl", 92, 44, 46, 10, p("M4 10C8 34 26 42 46 42C66 42 84 34 88 10Z", COL.cream) + roll("M6 10C30 16 62 16 86 10", "#fff3da", 8) + mark("M20 26C34 34 58 34 72 26", 2.2, "rgba(190,90,50,.6)"), 1);
def("lamp", 110, 262, 70, 256, roll("M70 256C66 190 78 130 66 60C62 34 44 26 34 34", COL.bark, 13, "m") + mark("M66 200C70 180 66 170 70 150") + roll("M34 34V52", COL.black, 4)
  + p("M18 56H50L46 92H22Z", "#ffd766", "m") + p("M12 58C18 44 50 44 56 58Z", COL.black) + roll("M18 94H50", COL.black, 7) + mark("M34 58V92", 3, COL.black), 1);
def("sign", 156, 104, 78, 100, roll("M78 100V60", COL.bark, 13, "m") + p("M8 14C50 6 110 8 148 12C152 30 150 50 146 62C100 68 50 66 10 62C4 46 4 28 8 14Z", COL.cut, "m") + mark("M20 20C60 16 100 20 138 18M18 56C60 60 100 54 138 57", 2, "rgba(110,60,20,.4)") + e(18, 37, 3.4, 3.4, COL.black, "s") + e(138, 36, 3.4, 3.4, COL.black, "s"), 1);
def("stump", 90, 50, 45, 46, p("M10 12C16 4 74 4 80 12L86 46H4Z", COL.bark) + e(45, 12, 35, 9, COL.cut, "s") + mark("M28 12C34 8 56 8 62 12C56 16 34 16 28 12", 2, "rgba(110,60,20,.55)"), 1);

// ---------- El caldero y el fuego
/** La boca es una elipse centrada en el ancla: 206 × 68 por fuera, 182 × 53 por dentro. */
def("pot", 480, 246, 240, 78, [[150, 226], [240, 234], [330, 226]].map(([x, y]) => e(x!, y!, 18, 15, COL.iron)).join("")
  + [-1, 1].map((s) => roll(`M${240 + s * 200} 104C${240 + s * 238} 94 ${240 + s * 242} 146 ${240 + s * 196} 140`, COL.iron2, 14, "m")).join("")
  + p("M38 78C6 160 66 232 158 238H322C414 232 474 160 442 78C424 124 340 140 240 140S56 124 38 78Z", COL.iron, "l") + roll("M40 134C108 184 372 184 440 134", COL.iron2, 10)
  + `<path d="M240 10C354 10 446 38 446 78S354 146 240 146S34 118 34 78S126 10 240 10ZM240 26C140 26 58 46 58 78S140 131 240 131S422 110 422 78S340 26 240 26Z" fill-rule="evenodd" fill="${COL.iron2}" filter="url(#m)"/>`, 1);
def("logs", 250, 46, 125, 40, roll("M24 30L214 18", COL.bark, 19, "m") + roll("M30 16L222 32", "#6d452f", 19, "m") + e(222, 32, 9, 9.5, COL.cut, "s") + e(24, 30, 9, 9.5, COL.cut, "s"), 1);
def("flame", 60, 90, 30, 84, p("M30 86C4 84 2 56 16 40C18 50 24 50 24 40C22 24 30 12 38 4C36 22 58 40 56 62C54 78 44 86 30 86Z", COL.red));
def("flame2", 60, 90, 30, 84, p("M30 86C4 84 2 56 16 40C18 50 24 50 24 40C22 24 30 12 38 4C36 22 58 40 56 62C54 78 44 86 30 86Z", COL.orange));
def("spark", 40, 56, 20, 52, p("M20 53C4 50 6 34 14 26C16 14 20 8 24 3C24 14 36 26 35 38C34 48 28 53 20 53Z", COL.yellow));
def("spoon", 70, 230, 24, 212, roll("M26 200C30 140 38 80 48 22", "#b9783f", 12, "m") + e(24, 206, 17, 12, "#b9783f", "m", -8) + e(49, 20, 9, 9, "#cf8d4e", "s"), 1);
def("bellows", 130, 84, 50, 78, p("M10 66C10 54 84 54 92 66C92 76 10 78 10 66Z", COL.bark) + [58, 47, 36].map((y, i) => roll(`M${18 + i} ${y}H${82 - i}`, i % 2 ? "#b93b2c" : COL.red, 11)).join("") + p("M8 26C10 14 84 14 90 26C90 34 10 36 8 26Z", COL.bark) + roll("M90 64L122 70", COL.iron2, 9) + e(48, 15, 11, 7, COL.gold, "s"));

// ---------- Lo que se echa y lo que se embotella
def("food1", 48, 48, 24, 26, e(24, 27, 19, 17.5, COL.red) + [-60, -25, 12, 48].map((t) => at(24, 11, p("M-3 1C-3 -6 0 -11 3 -12C5 -6 5 -2 4 1Z", COL.green, "s"), t)).join("") + mark("M14 22C16 18 20 16 24 16", 2, "rgba(255,255,255,.35)"));
def("food2", 52, 46, 26, 24, p("M5 25C10 12 18 7 28 7C38 8 44 14 48 22C44 34 36 41 26 41C16 40 9 34 5 25Z", COL.yellow) + at(40, 9, p("M0 2C2 -8 12 -10 16 -6C14 2 6 6 0 2Z", COL.green, "s")) + [[18, 20], [28, 28], [32, 17], [19, 31]].map(([x, y]) => e(x!, y!, 1.4, 1.4, "#c98a12", "s")).join(""));
def("food3", 46, 46, 23, 25, e(23, 26, 17.5, 16.5, COL.blue) + p("M14 13L17 7L21 11L24 5L27 11L31 7L33 14C28 18 19 18 14 13Z", "#2c549b", "s"));
HUES.forEach((c, i) => def(`bottle${i}`, 66, 92, 33, 86, p("M23 20H43V38C44 44 60 50 60 66C60 82 50 87 33 87C16 87 6 82 6 66C6 50 22 44 23 38Z", c, "m") + roll("M22 22H44", c, 7) + p("M25 4H41L40 20H26Z", COL.cut, "s") + mark("M15 62C16 55 20 52 24 50", 4, "rgba(255,255,255,.5)") + p("M22 60C30 57 40 58 47 61L46 75C38 77 28 77 21 74Z", COL.cream, "s")));
def("bubble", 70, 70, 35, 35, `<radialGradient id="g" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".72" stop-color="#dff2ff" stop-opacity=".22"/><stop offset=".93" stop-color="#fff" stop-opacity=".78"/><stop offset="1" stop-color="#9fc4e6" stop-opacity=".9"/></radialGradient><circle cx="35" cy="35" r="31" fill="url(#g)"/><path d="M15 28C18 18 26 12 34 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".95"/><circle cx="50" cy="50" r="3.4" fill="#fff" opacity=".8"/>`, 1);
def("coin", 30, 30, 15, 15, e(15, 15, 12, 12, COL.gold, "s") + mark("M15 8L17 13L22 13L18 16.5L19.5 21.5L15 18.5L10.5 21.5L12 16.5L8 13L13 13Z", 1.8, "rgba(140,80,0,.6)"));
def("star", 40, 40, 20, 21, p("M20 3L25 14L37 15.5L28 23.5L31 36L20 29.5L9 36L12 23.5L3 15.5L15 14Z", COL.gold, "s"));
def("heart", 34, 32, 17, 17, p("M17 29C4 20 2 12 6 6C11 1 16 5 17 10C18 5 23 1 28 6C32 12 30 20 17 29Z", COL.pink, "s"));
def("puff", 48, 46, 24, 23, e(16, 26, 12, 11, "#e9e2d8", "s") + e(30, 27, 13, 12, "#e9e2d8", "s") + e(23, 16, 12, 11, "#f3ede4", "s"));
def("soot", 48, 46, 24, 23, e(16, 26, 12, 11, "#5a5360", "s") + e(30, 27, 13, 12, "#5a5360", "s") + e(23, 16, 12, 11, "#6b6472", "s"));
def("thought", 150, 118, 75, 112, [[34, 48, 26], [62, 30, 27], [96, 30, 27], [120, 50, 24], [92, 66, 26], [54, 68, 25]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0"/>`).join("").replace(/^/, '<g filter="url(#m)">').concat("</g>") + e(66, 99, 9, 7, "#fffaf0", "s") + e(74, 112, 5, 4, "#fffaf0", "s"), 1);
def("hand", 70, 76, 14, 10, p("M8 12C6 2 20 0 22 10L26 30C30 24 38 26 38 32C44 28 50 32 50 38C58 36 62 44 60 54C58 68 48 74 38 74C24 74 18 62 12 50C8 42 16 40 20 46Z", "#fff6e6", "m"));

// ---------- La gente
/** Un sombrero de bruja, con la punta caída. */
const hat = (c: string, band: string, bend: number): string => p(`M38 78C40 56 48 40 60 26C${68 + bend} ${10} ${92 + bend} ${8} ${100 + bend} ${22}C${88 + bend} 22 ${84 + bend} 30 88 42C94 54 100 66 104 78Z`, c, "m") + `<g filter="url(#m)"><ellipse cx="71" cy="82" rx="64" ry="13" fill="${c}"/></g>` + roll("M42 74C58 80 86 80 101 74", band, 10) + p("M64 66H80V83H64Z", COL.gold, "s");
def("retama-body", 184, 146, 92, 142, p("M8 142C2 84 38 40 92 38C146 40 182 84 176 142Z", COL.yellow, "l") + roll("M14 128C50 142 134 142 170 128", COL.cream, 10) + e(92, 66, 5.5, 5.5, COL.cream, "s") + e(92, 88, 5.5, 5.5, COL.cream, "s") + mark("M44 74C36 92 32 106 32 118M140 74C148 92 152 106 152 118"));
def("retama-head", 116, 92, 58, 48, e(15, 46, 14, 17, COL.grey) + e(101, 46, 14, 17, COL.grey) + mark("M9 40C16 38 20 44 16 50M107 40C100 38 96 44 100 50") + e(58, 48, 41, 37, COL.peach, "l") + e(33, 60, 8, 6, COL.pink, "s") + e(83, 60, 8, 6, COL.pink, "s"));
def("retama-hat", 160, 100, 71, 84, hat(COL.olive, COL.yellow, 8));
def("centella-body", 150, 90, 75, 86, p("M8 86C10 44 40 24 75 24C110 24 140 44 142 86Z", COL.wine, "l") + roll("M52 32C64 40 86 40 98 32", COL.cream, 9));
def("centella-head", 136, 104, 68, 52, [[22, 36, 17], [14, 58, 17], [24, 80, 17], [114, 36, 17], [122, 58, 17], [112, 80, 17], [44, 90, 14], [92, 90, 14]].map(([x, y, r]) => e(x!, y!, r!, r!, COL.red)).join("") + mark("M14 34C20 28 28 32 26 40M8 60C14 52 22 56 18 64M122 34C116 28 108 32 110 40M128 60C122 52 114 56 118 64") + e(68, 52, 37, 36, COL.pale, "l") + [[42, 60], [48, 66], [90, 60], [94, 67]].map(([x, y]) => e(x!, y!, 2.2, 2, "#d98a5e", "s")).join(""));
def("centella-hat", 160, 100, 71, 84, hat(COL.wine, COL.orange, -30));
def("bruma-body", 150, 206, 75, 202, p("M18 202C14 130 36 50 75 44C114 50 136 130 132 202Z", COL.navy, "l") + roll("M22 190C54 200 96 200 128 190", "#6f95df", 9) + mark("M52 90C46 130 44 160 44 182M98 90C104 130 106 160 106 182"));
def("bruma-head", 116, 170, 58, 48, [-1, 1].map((s) => roll(`M${58 + s * 28} 30C${58 + s * 42} 70 ${58 + s * 34} 110 ${58 + s * 40} 154`, COL.blue, 21, "m") + mark(`M${58 + s * 34} 50C${58 + s * 42} 84 ${58 + s * 36} 116 ${58 + s * 41} 144`)).join("") + p("M24 40C24 12 92 12 92 40C94 72 76 96 58 98C40 96 22 72 24 40Z", COL.sage, "l"));
def("bruma-hat", 160, 100, 71, 84, hat(COL.navy, "#6f95df", 14));
for (const [id, c] of [["peach", COL.peach], ["pale", COL.pale], ["sage", COL.sage]] as const) { def(`ball-${id}`, 40, 40, 20, 20, e(20, 20, 15, 15, c, "s")); }
def("eye", 30, 30, 15, 15, e(15, 15, 11.5, 11.5, "#fffdf6", "s"));

def("knight-body", 130, 112, 65, 108, p("M12 108C8 60 30 32 65 30C100 32 122 60 118 108Z", COL.steel, "l") + p("M44 52H86V80C84 92 72 98 65 100C58 98 46 92 44 80Z", COL.red) + roll("M65 60V90M52 72H78", COL.cream, 6) + roll("M18 98C44 108 86 108 112 98", "#717a8b", 9));
def("knight-head", 100, 92, 50, 50, p("M12 52C12 22 32 10 50 10C68 10 88 22 88 52C88 78 72 86 50 86C28 86 12 78 12 52Z", COL.steel, "l") + p("M20 40H80V60C70 64 30 64 20 60Z", "#2b2733", "s") + mark("M36 72V80M50 72V82M64 72V80", 3));
def("knight-top", 90, 66, 34, 60, roll("M34 58C30 40 38 20 58 10C76 4 84 14 78 22", COL.red, 15, "m") + e(34, 58, 8, 6, COL.gold, "s"));
def("king-body", 160, 118, 80, 114, p("M8 114C4 62 34 32 80 30C126 32 156 62 152 114Z", COL.purple, "l") + roll("M80 36V108", COL.cream, 19, "m") + [[80, 50], [80, 72], [80, 94]].map(([x, y]) => e(x!, y!, 3, 4, COL.black, "s")).join("") + roll("M42 40C60 54 100 54 118 40", COL.cream, 15, "m"));
def("king-head", 100, 92, 50, 48, e(50, 48, 37, 35, COL.peach, "l") + roll("M28 66C36 78 64 78 72 66", COL.hay, 17, "m") + e(27, 56, 7, 5, COL.pink, "s") + e(73, 56, 7, 5, COL.pink, "s"));
def("king-top", 90, 60, 45, 52, p("M10 52L6 16L26 32L45 6L64 32L84 16L80 52Z", COL.gold) + [[6, 14], [45, 6], [84, 14]].map(([x, y]) => e(x!, y! + 2, 5, 5, COL.red, "s")).join("") + e(45, 40, 6, 6, COL.blue, "s"));
def("ghost-body", 140, 160, 70, 156, p("M14 146C10 70 26 14 70 12C114 14 130 70 126 146C120 160 108 146 100 152C92 160 84 146 72 152C62 160 52 146 42 152C32 158 18 160 14 146Z", "#f4f0ea", "l") + mark("M36 90C34 108 34 122 36 134M104 90C106 108 106 122 104 134", 2.4, "rgba(90,80,110,.3)"));
def("ghost-top", 70, 50, 35, 44, p("M10 44C8 22 22 10 35 10C48 10 62 22 60 44Z", COL.black, "m") + roll("M4 44H66", COL.black, 9) + roll("M12 36H58", COL.purple, 7));
def("snail-body", 190, 140, 90, 136, p("M4 134C2 122 20 118 40 118H150C150 100 146 84 158 76C172 70 184 84 180 106C178 126 170 136 156 136H16Z", COL.hay, "m") + e(86, 78, 54, 50, COL.orange, "l") + mark("M86 78C94 70 104 80 96 90C84 100 66 86 74 68C84 48 118 56 118 84C116 112 78 118 62 104", 5, "rgba(120,40,10,.5)"));
def("snail-top", 60, 44, 30, 38, p("M8 38C8 16 20 8 30 8C40 8 52 16 52 38Z", COL.green) + roll("M4 38H56", COL.green, 9) + roll("M30 8C32 2 38 2 40 4", COL.red, 5));
def("frog", 140, 104, 70, 100, e(24, 88, 20, 11, COL.green) + e(116, 88, 20, 11, COL.green) + e(70, 68, 48, 34, COL.green, "l") + e(70, 82, 32, 19, "#d6e59a", "m") + e(46, 34, 17, 17, COL.green) + e(94, 34, 17, 17, COL.green) + mark("M38 62C54 76 86 76 102 62", 3.6));
def("beard", 110, 176, 55, 8, [[20, 26], [90, 26], [12, 70], [98, 70], [24, 116], [86, 116], [55, 150], [38, 142], [72, 142]].map(([x, y]) => e(x!, y!, 21, 25, COL.orange)).join("") + p("M8 6C20 22 90 22 102 6C110 60 100 130 55 168C10 130 0 60 8 6Z", COL.orange, "l") + mark("M34 40C28 70 34 100 42 128M56 36C52 70 56 110 56 144M78 40C84 70 78 100 70 128", 3));
def("rays", 220, 220, 110, 110, `<g filter="url(#s)">${Array.from({ length: 12 }, (_, i) => `<path d="M-10 -64L0 -106L10 -64Z" fill="${COL.yellow}" transform="translate(110 110) rotate(${i * 30})"/>`).join("")}</g>`);
def("snowcap", 120, 50, 60, 40, p("M8 40C4 22 24 20 32 14C46 0 74 2 86 14C98 18 116 24 112 40C104 50 94 36 84 44C74 50 66 38 56 44C44 50 36 38 26 44C18 50 10 48 8 40Z", "#fbfdff", "m"));

// ---------- El gato
def("cat-body", 92, 60, 46, 30, p("M8 34C6 14 26 8 46 10C68 8 88 14 86 36C84 52 66 54 46 54C26 54 10 52 8 34Z", COL.black, "l"));
def("cat-head", 72, 66, 36, 38, p("M10 34L8 6L26 18C32 16 40 16 46 18L64 6L62 34C62 52 50 62 36 62C22 62 10 52 10 34Z", COL.black, "m") + p("M15 12L22 20L15 25Z", COL.pink, "s") + p("M57 12L50 20L57 25Z", COL.pink, "s") + e(36, 45, 4, 3, COL.pink, "s"));
def("cat-tail", 40, 74, 12, 68, roll("M12 66C6 44 14 30 24 24C32 18 30 8 24 8", COL.black, 11, "m"));
def("cat-leg", 22, 34, 11, 6, roll("M11 8V26", COL.black, 11, "s"));
def("bat", 110, 56, 55, 28, p("M55 20C40 2 18 4 4 14C14 18 18 26 20 36C28 28 36 30 42 38C46 44 64 44 68 38C74 30 82 28 90 36C92 26 96 18 106 14C92 4 70 2 55 20Z", COL.purple) + e(55, 26, 13, 13, COL.purple) + p("M45 18L46 8L53 14Z", COL.purple, "s") + p("M65 18L64 8L57 14Z", COL.purple, "s"));

// ---------- La luna, de nueva a llena
const FACE = (x: number): string => mark(`M${x - 12} 42C${x - 9} 38 ${x - 4} 38 ${x - 2} 42M${x + 8} 42C${x + 11} 38 ${x + 16} 38 ${x + 18} 42M${x - 6} 58C${x - 1} 65 ${x + 8} 65 ${x + 13} 58`, 3, "rgba(110,60,0,.6)");
const SHADE = "#6d6683";
def("moon1", 96, 96, 48, 48, e(48, 48, 36, 36, SHADE) + p("M70 20C88 34 88 62 70 76C80 62 80 34 70 20Z", COL.gold, "s"), 1);
def("moon2", 96, 96, 48, 48, p("M58 6C30 8 12 28 12 50C12 74 32 92 58 90C44 80 36 66 36 48C36 30 44 16 58 6Z", COL.gold) + mark("M24 44C26 40 30 40 32 43M22 58C26 64 30 64 33 61", 3, "rgba(120,70,0,.6)"), 1);
def("moon3", 96, 96, 48, 48, e(48, 48, 36, 36, SHADE) + p("M50 12C24 12 12 30 12 48C12 66 24 84 50 84C46 62 46 34 50 12Z", COL.gold) + mark("M24 42C27 38 32 38 34 42M25 58C29 64 34 64 38 60", 3, "rgba(110,60,0,.6)"), 1);
def("moon4", 96, 96, 48, 48, e(48, 48, 36, 36, SHADE) + p("M48 12C26 12 12 30 12 48C12 66 26 84 48 84C78 78 78 18 48 12Z", COL.gold) + FACE(40), 1);
def("moon5", 96, 96, 48, 48, e(48, 48, 37, 37, COL.gold, "l") + e(66, 30, 7, 6, "#dfa51f", "s") + e(28, 66, 6, 5, "#dfa51f", "s") + e(64, 70, 4, 4, "#dfa51f", "s") + FACE(45), 1);

// ---------- Lo que se compra, se lee o se cuelga
def("star0", 40, 40, 20, 21, p("M20 3L25 14L37 15.5L28 23.5L31 36L20 29.5L9 36L12 23.5L3 15.5L15 14Z", "#3a3249", "s"), 1);
for (const [id, c] of [["tag", COL.cream], ["tag-on", COL.gold]] as const) def(id, 92, 40, 46, 20, p("M8 20C10 8 18 7 26 7H82C87 14 87 26 82 33H26C18 33 10 32 8 20Z", c) + e(17, 20, 3, 3, COL.black, "s"), 1);
def("book", 84, 72, 42, 66, p("M8 16C20 8 34 10 42 16C50 10 64 8 76 16V60C64 54 50 56 42 62C34 56 20 54 8 60Z", COL.cream) + roll("M42 17V60", "#d9c39a", 5) + p("M4 20C6 40 6 54 6 64C20 60 34 62 42 68C50 62 64 60 78 64C78 54 78 40 80 20L76 18V58C64 53 50 55 42 61C34 55 20 53 8 58V18Z", COL.wine, "s") + e(25, 32, 7, 7, COL.orange, "s") + mark("M16 46H34M50 28H68M50 36H66M50 44H68"), 1);
def("crown", 60, 40, 30, 36, p("M8 36L4 12L17 22L30 5L43 22L56 12L52 36Z", COL.gold) + e(30, 26, 4, 4, COL.red, "s") + e(17, 28, 3, 3, COL.blue, "s") + e(43, 28, 3, 3, COL.blue, "s"));
def("check", 30, 26, 15, 13, roll("M6 13L12 20L24 6", COL.green, 7), 1);
def("cross", 60, 60, 30, 30, roll("M12 12L48 48M48 12L12 48", COL.red, 10), 1);
def("neck", 40, 120, 20, 118, roll("M20 116V6", "#fff", 22, "m"), 1);
const LOOP = roll("M20 12C14 10 14 2 20 2C26 2 26 10 20 12", COL.gold, 4);
const CHARMS: Record<string, string> = {
  cuchara: roll("M20 14V36", "#b9783f", 6) + e(20, 42, 8, 9, "#b9783f", "s"),
  embudo: p("M6 16H34L24 32V46H16V32Z", COL.blue, "s"),
  fuelle: p("M20 14C34 16 36 34 28 44C20 50 8 44 6 34C6 24 10 16 20 14Z", "#6b6472", "s") + p("M22 22L15 32H20L16 42L27 29H21Z", COL.orange, "s"),
  colador: p("M6 18H34C34 34 28 44 20 44C12 44 6 34 6 18Z", COL.steel, "s") + [[14, 25], [20, 25], [26, 25], [17, 32], [23, 32], [20, 38]].map(([x, y]) => e(x!, y!, 1.6, 1.6, COL.black, "s")).join(""),
  reloj: p("M9 14H31C31 26 22 28 22 31C22 34 31 36 31 48H9C9 36 18 34 18 31C18 28 9 26 9 14Z", COL.cream, "s") + p("M13 46C15 40 25 40 27 46Z", COL.yellow, "s") + roll("M8 14H32M8 48H32", COL.bark, 5),
  trebol: roll("M20 34C20 40 22 44 25 48", COL.green, 4) + [[13, 22], [27, 22], [13, 34], [27, 34]].map(([x, y]) => e(x!, y!, 8, 7, COL.green, "s")).join(""),
  cascabel: e(20, 30, 14, 14, COL.gold, "s") + mark("M8 32H32M20 32V42", 3, "rgba(80,40,0,.7)"),
  lacre: e(20, 30, 14, 14, COL.red, "s") + mark("M20 21L23 28L30 28L24 32L26 39L20 35L14 39L16 32L10 28L17 28Z", 2),
  espejo: e(20, 26, 12, 13, COL.purple, "s") + e(20, 26, 8, 9, "#d6ecfa", "s") + roll("M20 40V52", COL.purple, 6),
  vela: p("M13 26H27V50H13Z", COL.cream, "s") + p("M20 26C13 22 16 16 20 10C25 16 27 22 20 26Z", COL.orange, "s"),
};
for (const [id, body] of Object.entries(CHARMS)) def(`charm-${id}`, 40, 56, 20, 4, LOOP + body, 1);

// ---------- Lo que les pasa
def("flower", 56, 78, 28, 74, roll("M28 74C26 58 30 48 28 34", COL.green, 6) + at(28, 60, p("M0 0C8 -10 18 -8 22 -4C16 6 8 6 0 0Z", COL.green, "s")) + [0, 72, 144, 216, 288].map((a) => e(28 + 13 * Math.sin((a * Math.PI) / 180), 24 - 13 * Math.cos((a * Math.PI) / 180), 9, 9, COL.pink, "s")).join("") + e(28, 24, 7, 7, COL.gold, "s"));
def("fish", 90, 56, 45, 50, p("M10 30C22 8 52 8 66 26L84 12C82 24 82 36 84 48L66 34C52 52 22 52 10 30Z", COL.blue) + p("M36 12C42 2 52 4 54 14Z", "#2c549b", "s") + e(24, 26, 5, 5, "#fffdf6", "s") + e(23, 27, 2.2, 2.2, COL.black, "s") + mark("M40 20C44 28 44 34 40 42M52 20C56 28 56 34 52 40"));
def("pumpkin", 116, 100, 58, 54, [[26, 56, 22, 34], [90, 56, 22, 34], [42, 54, 22, 38], [74, 54, 22, 38], [58, 54, 20, 40]].map(([x, y, a, b]) => e(x!, y!, a!, b!, COL.orange)).join("") + roll("M58 18C56 10 62 6 68 6", COL.green, 9) + p("M30 44L42 42L38 56Z", COL.gold, "s") + p("M86 44L74 42L78 56Z", COL.gold, "s") + p("M30 66C44 74 72 74 86 66C80 84 70 78 66 84L58 76L50 84C46 78 36 84 30 66Z", COL.gold, "s"));
def("fan", 340, 190, 170, 186, Array.from({ length: 9 }, (_, i) => { const a = ((i - 4) * 21 * Math.PI) / 180, [x, y] = [170 + 142 * Math.sin(a), 182 - 142 * Math.cos(a)]; return roll(`M170 184L${x} ${y}`, i % 2 ? COL.green : "#3c8f7d", 17) + e(x, y, 20, 20, i % 2 ? COL.green : "#3c8f7d") + e(x, y, 11, 11, COL.gold, "s") + e(x, y, 6, 6, COL.blue, "s"); }).join(""), 1);
def("broom", 210, 70, 96, 34, roll("M60 38L200 22", "#b9783f", 11, "m") + p("M66 26C44 14 22 18 6 14C10 34 8 48 6 62C26 60 46 60 68 50Z", COL.hay) + mark("M60 30C44 26 28 26 14 24M62 40C44 40 30 42 14 42M60 48C44 50 30 54 16 56") + roll("M66 26V50", COL.red, 8), 1);
def("bolt", 90, 220, 45, 214, p("M56 4L16 108H42L26 214L78 84H50L70 4Z", COL.gold), 1);
for (const [id, c] of [["king", COL.purple], ["knight", COL.steel], ["snail", COL.orange], ["ghost", "#f4f0ea"]] as const) def(`lump-${id}`, 110, 90, 55, 86, p("M8 88C2 40 26 8 56 8C88 8 108 44 102 88Z", c, "l"));

// ---------- Una botella por receta, con sus colores en capas
const GLASS = "M23 20H43V38C44 44 60 50 60 66C60 82 50 87 33 87C16 87 6 82 6 66C6 50 22 44 23 38Z";
for (const { id, shares } of RECIPES) {
  let top = 88;
  const layers = shares.map((share, i) => {
    top -= share * 48;
    return share ? `<rect x="0" y="${top}" width="66" height="${share * 48 + 1}" fill="${HUES[i + 1]}"/>` : "";
  });
  def(`potion-${id}`, 66, 92, 33, 86, `<clipPath id="g"><path d="${GLASS}"/></clipPath><g filter="url(#m)"><g clip-path="url(#g)"><rect width="66" height="92" fill="${HUES[0]}"/>${layers.join("")}</g></g>` + roll("M22 22H44", "#e8dfcd", 7) + p("M25 4H41L40 20H26Z", COL.cut, "s") + mark("M15 62C16 55 20 52 24 50", 4, "rgba(255,255,255,.55)"), 1);
}

// ---------- Las placas de lo que dicen, por líneas de texto, y su pico
for (let rows = 1; rows <= 5; rows++) {
  const h = rows * 24 + 36;
  def(`placa${rows}`, 560, h, 0, 0, `<rect x="9" y="9" width="542" height="${h - 18}" rx="17" fill="${COL.cream}" filter="url(#m)"/>`, 1);
}
def("pico", 48, 56, 24, 28, p("M8 4H40L26 50Z", COL.cream), 1);
