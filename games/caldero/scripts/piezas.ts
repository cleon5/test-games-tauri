import { COL, dim, HUES, INK, mix } from "../src/palette.ts";
import { RECIPES } from "../src/recipes.ts";

// Las piezas de la caricatura, de noche. Lo que lleva LUZ va a una imagen aparte, que la app tiñe del color del caldero.
// Al cambiar algo aquí, `pnpm --filter caldero hornear`: la app solo usa las imágenes que salen.
interface Look {
  /** De qué lado le llega la luz: 1, por la derecha; 0, por arriba. */
  side?: -1 | 0 | 1;
  /** Lo ancha que es la luz, o la sombra. */
  x?: number;
  y?: number;
  /** El contorno. */
  w?: number;
  /** Con luz propia: se ve igual de noche, con su sombra dura. */
  own?: boolean;
}
const DEEP: Record<string, string> = { [COL.red]: "#c4203f", [COL.yellow]: "#eaa01a", [COL.blue]: "#2653c9", [COL.green]: "#249048", [COL.orange]: "#d95a12", [COL.purple]: "#5f30b8", [COL.gold]: "#e59a14", [COL.pink]: "#e0618f", [COL.wine]: "#b01f4a" };
let count = 0;
const uid = (): string => `u${++count}`;
/** Una forma: su color, su luz o su sombra, y el contorno. */
function fig(d: string, color: string, { side = 1, x = 9, y = 7, w = 6, own = false }: Look = {}): string {
  const id = uid();
  const path = (fill: string, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
  const inside = own
    ? path(DEEP[color] ?? mix(color, "#3a2a9a", 0.28)) + path(color, `transform="translate(${-x} ${-y})"`)
    : path(mix(dim(color), color, 0.35)) + path("LUZ") + path(dim(color), `transform="translate(${-side * x * 0.75} ${side ? -y * 0.4 : y})"`);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inside}</g>${w ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` : ""}`;
}
const oval = (x: number, y: number, a: number, b = a): string => `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`;
const line = (d: string, w = 6, color = INK): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Brazos, palos y colas: una tira con contorno. */
const tube = (d: string, color: string, w = 17, own = false, edge = 11): string => line(d, w + edge) + line(d, w, own ? color : dim(color));
const at = (x: number, y: number, body: string, turn = 0, k = 1): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;
/** Lo pequeño: con luz propia y el contorno fino. */
const small = (d: string, color: string, more: Look = {}): string => fig(d, color, { own: true, x: 3, y: 3, w: 4, ...more });
const dot = (x: number, y: number, r: number, fill: string, w = 0): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${w ? `stroke="${INK}" stroke-width="${w}"` : ""}/>`;
const shine = (d: string, w = 5): string => line(d, w, "#fff");

/** Ancho, alto, el punto por el que se coloca, y el dibujo. */
export const DRAW = new Map<string, readonly [w: number, h: number, ax: number, ay: number, body: string]>();
/** El dibujo va en coordenadas del punto por el que se coloca; `box`, lo que ocupa a su alrededor. */
function def(name: string, [left, top, right, bottom]: readonly [number, number, number, number], body: string): void {
  DRAW.set(name, [right - left, bottom - top, -left, -top, `<g transform="translate(${-left} ${-top})">${body}</g>`]);
}

// ---------- El sitio
const tuft = (x: number, y: number): string => at(x, y, line("M-12 0L-16 -14M0 0V-20M12 0L16 -14", 6));
const bloom = (x: number, y: number, color: string): string => at(x, y, [0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-8" r="6" fill="${dim(color)}" stroke="${INK}" stroke-width="3.6" transform="rotate(${a})"/>`).join("") + dot(0, 0, 5, dim(COL.gold), 3.6));
def("ground", [0, 0, 1440, 108], fig("M10 112C4 70 60 40 200 40C300 38 360 40 420 40C640 46 840 40 1020 40C1140 38 1240 36 1300 38C1390 40 1438 70 1430 114Z", COL.grass, { side: 0, y: 5 })
  + `<ellipse cx="1370" cy="68" rx="44" ry="9" fill="${dim(COL.bark)}"/><ellipse cx="984" cy="76" rx="78" ry="8" fill="${mix(dim(COL.grass), INK, 0.25)}"/><ellipse cx="240" cy="78" rx="150" ry="8" fill="${mix(dim(COL.grass), INK, 0.25)}"/>`
  + tuft(300, 94) + tuft(640, 98) + tuft(1100, 92) + tuft(1270, 96) + bloom(236, 92, COL.pink) + bloom(450, 88, "#ffffff") + bloom(1030, 94, COL.gold) + bloom(1330, 94, COL.pink));
def("shroom", [-30, -48, 30, 4], fig("M-8 0C-9 -10 -8 -18 -6 -24H8C9 -16 10 -10 9 0Z", COL.paper, { side: 0, y: 3, w: 5 }) + fig("M-26 -20C-24 -48 24 -48 27 -20C14 -13 -14 -13 -26 -20Z", COL.orange, { side: 0, y: 4, w: 5 }) + dot(-11, -29, 4, dim(COL.paper)) + dot(5, -34, 5, dim(COL.paper)) + dot(16, -25, 3, dim(COL.paper)));
def("hut", [-92, -272, 92, 6], `<g transform="translate(-100 -400)">${fig("M132 196V158H158V214Z", "#8f9ad0", { side: 1, x: 6 })}${fig("M40 400C34 350 40 300 52 262H146C158 300 164 350 158 400Z", "#ffe3b0", { x: 12 })}${fig("M74 400C70 366 76 340 98 340C120 340 126 366 122 400Z", COL.bark, { x: 5 })}${dot(112, 374, 4.5, COL.gold, 3)}
  ${dot(100, 302, 17, COL.gold, 5.5)}${line("M100 286V318M84 302H116", 4.5)}${fig("M14 272C10 236 44 190 84 172C96 152 116 146 136 152C124 160 124 172 130 184C164 204 188 240 184 272C140 290 58 290 14 272Z", COL.wine, { x: 12 })}
  ${[[60, 236, 13], [108, 218, 16], [150, 248, 12], [96, 264, 8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r! * 0.8}" fill="${dim(COL.paper)}" stroke="${INK}" stroke-width="4.6"/>`).join("")}</g>`);
def("table", [-150, -66, 150, 14], fig("M-112 -40L-124 8H-94L-86 -40ZM86 -40L96 8H126L114 -40Z", COL.bark, { x: 5 }) + fig("M-146 -60C-80 -68 80 -68 146 -60L138 -34H-138Z", COL.wood, { side: 0, y: 5 }) + line("M-104 -48H-60M20 -46H84", 3.6, mix(dim(COL.wood), INK, 0.4)));
def("bowl", [-48, -8, 48, 40], fig("M-42 0C-38 24 -20 34 0 34C20 34 38 24 42 0Z", COL.iron2, { x: 6 }) + line("M-24 16C-10 22 12 22 26 15", 4, dim(COL.gold)));
def("lamp", [-96, -252, 62, 6], fig("M-26 0C-12 -50 -14 -100 -14 -140C-16 -170 -30 -196 -56 -200C-72 -202 -80 -196 -88 -186C-86 -212 -62 -224 -40 -218C-26 -214 -14 -204 -6 -190C-6 -214 2 -234 22 -246C18 -226 18 -206 20 -188C28 -200 40 -206 54 -204C38 -190 26 -166 24 -136C22 -90 26 -40 38 0Z", "#8f5fc9", { side: -1 }) + line("M0 -70C6 -60 8 -50 6 -38M4 -122C8 -114 8 -106 6 -98", 5)
  + line("M-60 -200V-178", 5) + fig("M-78 -164H-42L-46 -126H-74Z", COL.gold, { own: true, x: 6, y: 0, w: 5 }) + `<path d="M-60 -156C-52 -146 -50 -138 -60 -132C-70 -138 -68 -146 -60 -156Z" fill="#fff"/>` + fig("M-84 -162C-78 -180 -42 -180 -36 -162Z", COL.iron, { side: 0, y: 3, w: 5 }) + line("M-78 -124H-42", 8));
def("sign", [-68, -94, 68, 4], tube("M0 0V-34", COL.bark, 9) + fig("M-58 -84C-20 -92 30 -90 60 -82C62 -66 60 -44 56 -28C20 -22 -30 -22 -58 -28C-62 -46 -62 -70 -58 -84Z", COL.wood, { side: 1, x: 7, y: 6 }) + dot(-48, -56, 3.4, INK) + dot(49, -54, 3.4, INK));
def("stump", [-64, -56, 64, 6], fig("M-46 -40L-56 0H56L46 -40Z", COL.bark, { side: -1 }) + fig(oval(0, -40, 48, 12), "#f0b878", { side: -1, x: 5, y: 3, w: 5 }) + line("M-22 -40C-14 -46 16 -46 24 -40C16 -34 -14 -34 -22 -40", 3.4));
def("mound", [-66, -78, 66, 8], fig("M-60 0C-52 -34 -30 -58 -2 -60C28 -60 52 -34 60 0Z", COL.bark, { side: -1 }) + `<ellipse cx="0" cy="-42" rx="34" ry="17" fill="${INK}"/>` + [[-12, 13], [14, 11]].map(([x, r]) => dot(x!, -44, r!, "#fff3cf", 4.6) + dot(x! - 4, -45, r! * 0.55, INK)).join("") + dot(-42, -14, 5, dim(COL.wood)) + dot(34, -16, 6, dim(COL.wood)));
def("twinkle", [-14, -14, 14, 14], `<path d="M0 -13L3.500 -3.500L13 0L3.500 3.500L0 13L-3.500 3.500L-13 0L-3.500 -3.500Z" fill="#fff3b8"/>`);

// ---------- El caldero y el fuego
/** La boca es una elipse centrada en el punto de colocación: 208 × 66 por fuera, 182 × 53 por dentro. */
const HOLE = "M-182 0a182 53 0 1 1 364 0a182 53 0 1 1 -364 0Z";
def("pot", [-262, -72, 262, 196], [-1, 1].map((s) => fig(`M${s * 142} 140L${s * 162} 182C${s * 164} 192 ${s * 138} 194 ${s * 132} 184L${s * 104} 144Z`, "#4a5488", { side: s === 1 ? -1 : 1, x: 5 })).join("")
  + [-1, 1].map((s) => tube(`M${s * 196} 44C${s * 250} 34 ${s * 262} 104 ${s * 204} 104`, "#4a5488", 14)).join("")
  + `<mask id="hole" maskUnits="userSpaceOnUse" x="-270" y="-80" width="540" height="290"><rect x="-270" y="-80" width="540" height="290" fill="#fff"/><path d="${HOLE}" fill="#000"/></mask><g mask="url(#hole)">${fig("M-190 10C-246 86 -174 158 -70 164H70C174 158 246 86 190 10Z", COL.iron, { side: 0, y: -9 })}${line("M-176 74C-176 104 -160 128 -136 144", 13, mix(dim(COL.iron), "#ffffff", 0.22))}${line("M-172 54V55", 13, mix(dim(COL.iron), "#ffffff", 0.22))}</g>`
  + fig(`${oval(0, 0, 208, 66)}${HOLE}`, COL.iron2, { side: 0, y: -7 }) + line("M-172 14C-150 40 -84 58 0 58C84 58 150 40 172 14", 5, "LUZ"));
def("logs", [-122, -34, 122, 12], tube("M-104 -2L98 -20", COL.bark, 17, false, 10) + tube("M-98 -20L104 -2", COL.wood, 17, false, 10) + dot(104, -2, 6, dim("#f0b878")) + dot(-104, -2, 6, dim("#f0b878")));
const FLAME = "M-1 2C-28 0 -30 -30 -15 -46C-13 -36 -7 -36 -7 -46C-9 -62 0 -74 8 -82C6 -64 28 -46 26 -24C24 -8 14 2 -1 2Z";
const flame = (outer: string): string => fig(FLAME, outer, { own: true, x: 5, y: 0, w: 5.5 }) + `<path d="M-2 0C-14 -2 -14 -16 -7 -25C-3 -19 0 -22 1 -31C9 -23 14 -14 12 -8C10 -2 4 0 -2 0Z" fill="${COL.gold}"/>`;
def("flame", [-34, -88, 32, 8], flame("#ff5a2b"));
def("flame2", [-34, -88, 32, 8], flame(COL.orange));
def("spark", [-20, -54, 20, 6], small("M0 0C-16 -3 -14 -19 -6 -27C-4 -39 0 -45 4 -50C4 -39 16 -27 15 -15C14 -5 8 0 0 0Z", COL.yellow));
def("spoon", [-28, -218, 44, 20], line("M2 -8C6 -70 14 -132 26 -192", 24) + line("M2 -8C6 -70 14 -132 26 -192", 13, dim("#ffb45c")) + fig(oval(0, -4, 20, 13), "#ffb45c", { side: 0, y: 3 }) + fig(oval(27, -198, 11), "#ffb45c", { side: 0, y: 3, w: 5.5 }));
def("bellows", [-56, -84, 88, 10], tube("M38 -12L74 -4", COL.steel, 9) + fig("M-44 -12C-44 -26 36 -26 44 -12C44 0 -44 2 -44 -12Z", COL.bark, { x: 5 }) + [-20, -32, -44].map((y, i) => tube(`M${-34 + i} ${y}H${34 - i}`, i % 2 ? COL.wine : COL.red, 8, false, 7)).join("") + fig("M-46 -52C-44 -68 38 -68 44 -52C42 -44 -42 -42 -46 -52Z", COL.wood, { side: -1, x: 5, y: 4 }) + small("M0 -76L4 -67L13 -66L6 -60L8 -51L0 -56L-8 -51L-6 -60L-13 -66L-4 -67Z", COL.gold, { w: 3.6 }));

// ---------- Lo que se echa, con mal genio, y lo que se embotella
const grump = (x: number, y: number, k: number): string => at(x, y, [-9, 10].map((s) => dot(s, 0, 8, "#fff3cf", 4) + dot(s + 1.5, 1.5, 4.6, INK) + dot(s, 0, 1.6, "#fff")).join("") + line("M-19 -12L-3 -5M20 -12L4 -5", 4.6) + line("M-7 17C-3 11 5 11 9 17", 4.2), 0, k);
def("food1", [-29, -34, 29, 27], fig("M-25 1C-28 -18 -13 -24 0 -21C14 -24 28 -17 25 1C24 17 12 23 0 23C-13 23 -24 17 -25 1Z", COL.red, { own: true, x: 5, y: 4, w: 5 }) + small("M-14 -22L-5 -18L0 -31L6 -18L15 -23L8 -13H-7Z", COL.green, { w: 3.6 }) + grump(0, 0, 0.74));
def("food2", [-34, -28, 34, 27], fig("M-28 3C-24 -18 14 -25 22 -5C31 -4 32 5 24 7C14 28 -20 25 -28 3Z", COL.yellow, { own: true, x: 5, y: 4, w: 5 }) + grump(-3, -1, 0.72));
def("food3", [-28, -34, 28, 27], fig(oval(0, 1, 23, 22), COL.blue, { own: true, x: 5, y: 4, w: 5 }) + small("M-11 -21L-6 -15L0 -27L6 -15L11 -21L9 -10H-9Z", "#2653c9", { w: 3.6 }) + grump(0, 2, 0.72));
const GLASS = "M-10 -66H10V-48C12 -40 28 -34 28 -18C28 -2 16 2 0 2C-16 2 -28 -2 -28 -18C-28 -34 -12 -40 -10 -48Z";
/** Una botella, con lo que lleva dentro. */
function bottle(inside: string): string {
  const id = uid();
  return `<clipPath id="${id}"><path d="${GLASS}"/></clipPath><g clip-path="url(#${id})"><rect x="-32" y="-70" width="64" height="76" fill="${HUES[0]}"/>${inside}<path d="M12 -46C26 -38 34 -24 26 0H36V-60H12Z" fill="${INK}" opacity=".16"/></g><path d="${GLASS}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${shine("M-18 -18C-18 -26 -15 -30 -10 -33", 5)}${small("M-10 -80H10L9 -64H-9Z", COL.cork)}`;
}
const layer = (y: number, h: number, fill: string): string => `<rect x="-32" y="${y}" width="64" height="${h}" fill="${fill}"/>`;
HUES.forEach((color, i) => def(`bottle${i}`, [-33, -86, 33, 8], bottle(i ? layer(-38, 42, color) : "")));
for (const { id, shares } of RECIPES) {
  let top = 4;
  def(`potion-${id}`, [-33, -86, 33, 8], bottle(shares.map((share, i) => ((top -= share * 44), share ? layer(top, share * 44 + 1, HUES[i + 1]!) : "")).join("")));
}
def("bubble", [-36, -36, 36, 36], `<circle r="31" fill="#fff" fill-opacity=".12" stroke="${INK}" stroke-width="5"/>${shine("M-20 -6C-18 -15 -12 -20 -4 -21", 6)}${dot(14, 14, 4, "#fff")}`);
def("coin", [-15, -15, 15, 15], small(oval(0, 0, 12), COL.gold) + `<path d="M0 -7L2 -2.500L7 -2L3.500 1.500L4.500 6.500L0 4L-4.500 6.500L-3.500 1.500L-7 -2L-2 -2.500Z" fill="#b96a00"/>`);
const STAR = "M0 -18L5.500 -6L18 -5L8.500 3.500L11.500 16L0 9.500L-11.500 16L-8.500 3.500L-18 -5L-5.500 -6Z";
def("star", [-23, -23, 23, 21], small(STAR, COL.gold, { w: 5 }));
def("star0", [-23, -23, 23, 21], `<path d="${STAR}" fill="${mix(dim(COL.iron), INK, 0.6)}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
def("heart", [-19, -19, 19, 18], small("M0 14C-14 4 -17 -4 -12 -11C-7 -17 -1 -12 0 -7C1 -12 7 -17 12 -11C17 -4 14 4 0 14Z", COL.wine));
const cloud = (blobs: readonly (readonly [number, number, number])[], fill: string, w = 5): string => blobs.map(([x, y, r]) => dot(x, y, r + w / 2, INK)).join("") + blobs.map(([x, y, r]) => dot(x, y, r - w / 2, fill)).join("");
def("puff", [-26, -26, 26, 24], cloud([[-9, 4, 13], [8, 5, 14], [0, -7, 14]], "#dfe4ff", 4));
def("soot", [-26, -26, 26, 24], cloud([[-9, 4, 13], [8, 5, 14], [0, -7, 14]], "#4a4a86", 4));
/** Nube de pensar, de `w` × `h`, con las burbujas que bajan hasta quien piensa. */
function thought(name: string, w: number, h: number, r: number, n: number): void {
  const rim = Array.from({ length: n }, (_, i) => (i / n) * 2 * Math.PI + 0.3).map((a) => [(w / 2 - r) * Math.cos(a), -h / 2 - 22 + (h / 2 - r) * Math.sin(a), r * (1 + 0.1 * Math.sin(a * 5))] as const);
  def(name, [-w / 2 - 12, -h - 34, w / 2 + 12, 10], cloud(rim, "#fff", 6) + `<ellipse cx="0" cy="${-h / 2 - 22}" rx="${w / 2 - r}" ry="${h / 2 - r * 0.6}" fill="#fff"/>` + cloud([[-10, -11, 8]], "#fff", 5) + cloud([[-2, 2, 5]], "#fff", 4));
}
thought("thought", 140, 88, 24, 9);
thought("thought-row", 226, 80, 24, 12);
thought("thought-crowd", 264, 84, 25, 13);
thought("thought-rows", 232, 106, 27, 12);
thought("thought-both", 270, 108, 28, 13);
def("hand", [-14, -12, 60, 72], fig("M-5 4C-8 -8 8 -11 10 1L13 20C18 14 26 16 26 22C32 18 39 22 38 28C46 26 50 34 48 44C46 58 36 64 26 64C12 64 6 52 0 40C-4 32 4 30 8 36Z", "#ffffff", { own: true, x: 4, y: 4, w: 5 }) + line("M14 22V32M26 24V33M38 30V37", 3.6));

// ---------- La gente
const palm = (x: number, y: number, color: string, turn = 0, side: -1 | 1 = 1): string => at(x, y, fig("M-15 8C-20 -8 -8 -18 -4 -14C-2 -24 10 -24 10 -14C18 -18 24 -8 18 0C22 10 12 20 0 20C-8 20 -13 16 -15 8Z", color, { side, x: 5, y: 4, w: 5 }), turn);
const shoes = (x: number, color: string, side: -1 | 1): string => [-1, 1].map((s) => `<g transform="translate(${s * x} 0) scale(${s} 1)">${fig("M-14 0C-16 -20 8 -22 16 -16C28 -18 40 -26 42 -16C44 -4 34 0 28 0Z", color, { side: side * s as -1 | 1, x: 5, y: 5, w: 5 })}</g>`).join("");
/** Un sombrero de bruja, con la punta caída. */
const hat = (color: string, band: string, side: -1 | 1, k: number, turn: number): string => at(0, 0, fig("M-54 4C-54 -28 -44 -58 -34 -82C-28 -104 -8 -112 14 -116C34 -122 46 -142 70 -134C62 -122 68 -108 50 -100C36 -94 34 -84 40 -68C48 -44 52 -22 54 4Z", color, { side, x: 13 }) + line("M-28 -76C-14 -70 -4 -72 6 -80M34 -82C26 -78 20 -78 14 -82", 5)
  + fig("M-55 2C-20 14 20 14 55 2L50 -24C20 -12 -20 -12 -49 -24Z", band, { side, x: 8, y: 0 }) + fig("M-104 6C-84 -8 -62 -2 -54 0C-20 12 20 12 54 0C66 -4 90 -10 104 4C100 24 52 32 0 32C-52 32 -104 24 -104 6Z", color, { side, x: 6, y: 9 }), turn, k);

const [MUSTARD, SMOCK] = ["#ffc531", "#fff1d0"];
def("retama-body", [-90, -86, 62, 14], shoes(17, COL.purple, 1) + tube("M-36 -48C-66 -44 -74 -26 -60 -12", MUSTARD) + palm(-58, -10, COL.peach, 150) + fig("M-50 -8C-60 -50 -40 -78 0 -78C40 -78 60 -50 50 -8C30 2 -30 2 -50 -8Z", MUSTARD) + fig("M-22 -6C-26 -26 -22 -46 -18 -54H22C28 -40 28 -22 24 -5C8 0 -8 0 -22 -6Z", SMOCK, { x: 5 }));
def("retama-arm", [-16, -128, 94, 18], tube("M0 0C38 -2 64 -38 62 -82", MUSTARD) + palm(63, -96, COL.peach, 10));
def("retama-head", [-98, -66, 98, 66], [[-70, 4, 24], [-62, 30, 19], [74, 6, 20]].map(([x, y, r]) => fig(oval(x!, y!, r!), "#dfe6f2", { x: 6 })).join("") + fig("M-68 0C-72 -38 -40 -60 4 -60C50 -60 80 -34 74 4C70 42 44 58 4 58C-36 58 -64 40 -68 0Z", COL.peach, { x: 11 }) + `<ellipse cx="-34" cy="24" rx="15" ry="11" fill="${dim("#ff7f86")}"/>`);
def("retama-nose", [-34, -24, 34, 24], fig("M-27 2C-29 -16 -7 -22 11 -16C29 -10 29 12 13 16C-5 22 -23 18 -27 2Z", "#ff9d86", { x: 6, y: 6 }));
def("retama-hat", [-114, -156, 118, 54], hat("#2fae6b", "#ff5d73", 1, 1.02, -8));

def("centella-body", [-68, -16, 68, 66], fig("M-62 60C-64 4 -30 -10 0 -10C30 -10 64 4 62 60Z", "#e8407c", { side: 0, y: -7 }));
def("centella-grip", [-104, -26, 104, 30], [-1, 1].map((s) => tube(`M${s * 44} 4C${s * 58} 12 ${s * 70} 14 ${s * 80} 4`, "#e8407c", 15) + palm(s * 82, 0, COL.lime, s * 100, -s as -1 | 1)).join(""));
const puff = (x: number, y: number, r: number): string => fig(oval(x, y, r), "#ff7a1f", { side: x < 0 ? 1 : -1, x: 9, y: 9 });
def("centella-head", [-116, -80, 116, 72], puff(-66, -8, 36) + puff(66, -10, 36) + puff(-78, 36, 30) + puff(76, 34, 30) + puff(-46, -42, 28) + puff(46, -44, 28) + fig("M-52 -24C-54 -50 -28 -60 0 -60C28 -60 54 -50 52 -22C50 18 26 60 0 60C-26 60 -50 16 -52 -24Z", COL.lime, { side: 0, y: -8 }));
def("centella-nose", [-12, -10, 14, 14], fig("M-7 -4C-10 9 8 12 10 0", "#8fc93a", { side: 0, w: 5, y: -2 }));
def("centella-hat", [-92, -116, 92, 38], hat("#8a4fe0", COL.gold, -1, 0.8, 6));

def("bruma-body", [-64, -150, 92, 14], shoes(14, "#d8364f", -1) + tube("M24 -118C62 -110 72 -80 48 -64", "#3f56d6") + palm(44, -62, COL.lilac, 200, -1) + fig("M-40 -6C-46 -70 -28 -142 0 -142C28 -142 46 -70 40 -6C22 4 -22 4 -40 -6Z", "#3f56d6", { side: -1, x: 12 }) + line("M-14 -40C-10 -36 8 -36 12 -40M-15 -66C-10 -62 8 -62 13 -66", 5, dim(COL.gold)));
def("bruma-arm", [-96, -92, 18, 18], tube("M0 0C-46 8 -72 -22 -68 -54", "#3f56d6") + palm(-68, -60, COL.lilac, 180, -1));
def("bruma-head", [-84, -84, 88, 154], fig("M-36 -48C-66 -16 -66 94 -76 144C-58 148 -46 136 -40 122C-34 64 -30 14 -22 -26Z", "#18b9b4", { side: -1 }) + fig("M36 -48C66 -16 64 94 78 144C60 150 46 138 40 122C34 64 30 14 22 -26Z", "#18b9b4", { side: -1 }) + fig("M-36 -36C-40 -78 40 -82 40 -36C42 8 26 44 6 70C0 80 -16 78 -18 66C-32 34 -36 0 -36 -36Z", COL.lilac, { side: -1, x: 10 }));
def("bruma-nose", [-98, -14, 18, 54], fig("M4 -2C-22 -12 -64 0 -90 34C-96 44 -86 48 -78 44C-64 36 -28 38 2 26C14 18 14 4 4 -2Z", "#dcbcff", { side: -1, x: 4, y: 9 }) + dot(-44, 11, 6, dim("#8f5fc9"), 3.6));
def("bruma-hat", [-100, -128, 100, 40], hat(COL.wine, COL.gold, -1, 0.88, 4));

def("king-body", [-66, -84, 66, 14], shoes(18, "#2f3c8f", -1) + fig("M-46 -8C-54 -50 -36 -76 0 -76C36 -76 54 -50 46 -8C24 2 -24 2 -46 -8Z", COL.wine, { side: -1 }) + fig("M-14 -72C-18 -44 -18 -20 -14 -4H14C18 -20 18 -44 14 -72Z", COL.paper, { side: -1, x: 4 }) + dot(0, -26, 4.6, INK) + dot(0, -46, 4.6, INK));
def("king-head", [-62, -56, 62, 50], fig("M-56 2C-58 -34 -34 -50 0 -50C34 -50 58 -34 56 2C54 32 32 44 0 44C-32 44 -54 32 -56 2Z", "#ffb98a", { side: -1, x: 10 }));
def("king-nose", [-74, -14, 74, 38], fig("M0 16C-14 28 -40 38 -62 24C-70 18 -66 10 -58 14C-44 18 -34 2 -16 2C-8 2 -4 6 0 10C4 6 8 2 16 2C34 2 44 18 58 14C66 10 70 18 62 24C40 38 14 28 0 16Z", COL.paper, { side: -1, x: 3 }) + fig(oval(0, 2, 14, 12), "#ff8a6a", { side: -1, x: 4, y: 4, w: 5 }));
def("king-top", [-82, -94, 82, 16], at(0, 0, fig("M-52 0L-66 -58L-30 -30L0 -72L30 -30L66 -58L52 0C24 10 -24 10 -52 0Z", COL.gold, { side: -1 }) + dot(-66, -60, 9, "#ff5d73", 5) + dot(0, -76, 9, "#39c0ff", 5) + dot(66, -60, 9, "#5fd06a", 5), -6));

def("knight-body", [-66, -84, 66, 14], shoes(18, "#6f7fb8", -1) + fig("M-46 -8C-54 -50 -36 -76 0 -76C36 -76 54 -50 46 -8C24 2 -24 2 -46 -8Z", COL.steel, { side: -1 }) + fig("M-24 -62H24V-24C20 -12 8 -8 0 -6C-8 -8 -20 -12 -24 -24Z", COL.wine, { side: -1, x: 5, w: 5 }) + line("M0 -54V-20M-13 -40H13", 7, dim(COL.paper)));
def("knight-head", [-66, -70, 66, 58], fig("M-50 42C-62 -10 -54 -62 0 -62C54 -62 62 -10 50 42C30 54 -30 54 -50 42Z", COL.steel, { side: -1, x: 11 }) + `<path d="M-42 -28C-20 -36 20 -36 42 -28L40 10C18 16 -18 16 -40 10Z" fill="#0b1032" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + line("M-18 28V38M0 30V41M18 28V38", 5) + dot(-46, -44, 3.4, INK) + dot(46, -44, 3.4, INK));
def("knight-nose", [-66, -14, 10, 28], fig("M2 -4C-24 -10 -52 -4 -58 8C-60 20 -40 24 0 16Z", "#ff9d86", { side: -1, x: 5, y: 5, w: 5.5 }));
def("knight-top", [-22, -92, 92, 12], fig("M-12 6C-20 -30 -8 -66 30 -80C66 -90 88 -62 74 -42C66 -54 50 -52 38 -40C22 -26 16 -10 14 6Z", COL.red, { side: -1 }) + line("M10 -34C18 -50 32 -60 48 -62", 4.6));

const SHEET = "M-54 -4C-62 -78 -54 -146 0 -148C54 -146 62 -78 54 -4C44 -20 34 -20 26 0C16 -18 -8 -18 -16 0C-24 -20 -44 -20 -54 -4Z";
def("ghost-body", [-66, -156, 66, 6], fig(SHEET, "#f2f7ff", { side: -1, x: 11 }));
def("ghost-top", [-48, -42, 48, 18], at(0, 0, fig("M-26 0C-30 -38 30 -38 26 0Z", "#8a5a3c", { side: -1, x: 6 }) + fig("M-42 0C-20 -8 20 -8 42 0C40 12 -40 12 -42 0Z", "#8a5a3c", { side: -1, x: 3, y: 5 }), 10));

def("snail-body", [-100, -116, 100, 8], fig("M-88 0C-94 -14 -82 -20 -68 -30C-76 -60 -76 -84 -60 -90C-42 -92 -40 -60 -34 -36C-10 -20 50 -18 94 0Z", COL.hay, { side: -1, x: 6 }) + fig(oval(20, -58, 52, 50), COL.orange, { own: true, x: 9, y: 9 }) + line("M20 -58C28 -70 46 -62 42 -46C36 -28 6 -28 0 -50C-6 -80 26 -96 50 -80", 6, "#a83c08") + shine("M-14 -82C-6 -94 6 -98 14 -98", 6));
def("snail-top", [-36, -44, 36, 12], at(0, 0, fig("M-20 0C-24 -30 24 -30 20 0Z", COL.green, { side: -1, x: 5, w: 5 }) + fig("M-31 0C-14 -6 14 -6 31 0C29 9 -29 9 -31 0Z", COL.green, { side: -1, x: 3, y: 4, w: 5 }) + tube("M0 -24C2 -32 8 -34 12 -32", COL.wine, 4, false, 7), 8));

// ---------- El gato y el murciélago
def("cat-body", [-54, -40, 54, 36], fig("M-46 8C-52 -22 -28 -34 2 -34C34 -34 52 -14 47 12C42 32 -40 32 -46 8Z", COL.cat, { side: 0, y: 5 }));
def("cat-head", [-52, -48, 52, 36], fig("M-40 12C-46 -8 -44 -26 -40 -42L-16 -26C-4 -30 8 -30 18 -26L40 -42C46 -26 48 -8 42 12C30 34 -28 34 -40 12Z", COL.cat, { side: 0, y: 5 }) + `<path d="M-33 -28L-22 -20L-32 -12ZM33 -28L23 -20L32 -12Z" fill="${dim(COL.pink)}"/><path d="M-4 14H6L1 20Z" fill="${COL.pink}"/>` + line("M1 20C-1 26 -7 26 -9 23M1 20C3 26 9 26 11 23", 3.4, mix(dim(COL.cat), "#ffffff", 0.35)));
def("cat-tail", [-20, -76, 34, 16], tube("M0 0C-12 -28 2 -42 12 -48C22 -54 18 -64 10 -64", COL.cat, 9));
def("cat-leg", [-12, -10, 12, 32], tube("M0 2V20", COL.cat, 9, false, 9));
def("bat", [-60, -34, 60, 32], fig("M0 -8C-15 -28 -37 -26 -54 -14C-42 -10 -38 -2 -36 10C-28 0 -19 2 -13 12C-9 20 9 20 13 12C19 2 28 0 36 10C38 -2 42 -10 54 -14C37 -26 15 -28 0 -8Z", COL.purple, { side: 0, y: 4, w: 5 }) + fig("M-13 -4L-12 -22L-4 -13H4L12 -22L13 -4C12 12 -12 12 -13 -4Z", COL.purple, { side: 0, y: 4, w: 5 }));

// ---------- La luna, de nueva a llena
const FACE = (x: number): string => line(`M${x - 13} -5C${x - 10} -11 ${x - 4} -11 ${x - 1} -5M${x + 9} -5C${x + 12} -11 ${x + 18} -11 ${x + 21} -5M${x - 6} 12C${x - 1} 20 ${x + 9} 20 ${x + 14} 12`, 4.6);
function moon(n: number, lit: string, face = ""): void {
  const id = uid();
  def(`moon${n}`, [-48, -48, 48, 48], `<clipPath id="${id}"><circle r="40"/></clipPath><circle r="40" fill="#39439a"/><g clip-path="url(#${id})"><path d="${lit}" fill="#ffe27a" stroke="${INK}" stroke-width="5"/></g><circle r="40" fill="none" stroke="${INK}" stroke-width="6"/>${face}`);
}
moon(1, "M22 -44C40 -22 40 22 22 44H60V-44Z");
moon(2, "M4 -44C-20 -24 -20 24 4 44H-60V-44Z", line("M-32 -6C-29 -11 -24 -11 -21 -6M-31 11C-27 17 -21 17 -18 13", 4.6));
moon(3, "M4 -46V46H-60V-46Z", line("M-29 -6C-26 -12 -20 -12 -17 -6M-26 11C-21 18 -13 18 -9 12", 4.6));
moon(4, "M2 -46C32 -24 32 24 2 46H-60V-46Z", FACE(-10));
def("moon5", [-48, -48, 48, 48], fig(oval(0, 0, 40), "#ffe27a", { own: true, x: 6, y: 6 }) + dot(22, -20, 6, "#f0c04a") + dot(-24, 20, 5, "#f0c04a") + dot(18, 26, 4, "#f0c04a") + FACE(-4));
def("rays", [-112, -112, 112, 112], Array.from({ length: 12 }, (_, i) => `<path d="M-13 -62L0 -106L13 -62Z" fill="${COL.gold}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" transform="rotate(${i * 30})"/>`).join(""));

// ---------- Lo que se compra, se lee o se cuelga
for (const [id, color] of [["tag", COL.paper], ["tag-on", COL.gold]] as const) def(id, [-48, -20, 46, 20], small("M-42 0L-28 -15H38C43 -14 43 14 38 15H-28Z", color, { w: 5 }) + dot(-28, 0, 3.4, INK));
def("book", [-44, -62, 44, 8], fig("M-38 -48C-20 -54 -8 -50 0 -46C8 -50 20 -54 38 -48V0C20 -6 8 -2 0 4C-8 -2 -20 -6 -38 0Z", COL.wine, { own: true, x: 0, y: 5, w: 5.5 }) + fig("M-30 -54C-16 -58 -6 -54 0 -48C6 -54 16 -58 30 -54V-10C16 -14 6 -10 0 -4C-6 -10 -16 -14 -30 -10Z", COL.paper, { own: true, x: 0, y: 4, w: 5 }) + line("M0 -46V-8", 4) + dot(-15, -36, 6, COL.orange, 3) + line("M-23 -22H-9M9 -42H22M9 -33H20M9 -24H22", 3.4));
def("crown", [-32, -38, 32, 6], small("M-22 0L-27 -24L-13 -14L0 -32L13 -14L27 -24L22 0Z", COL.gold) + dot(0, -9, 4, COL.red) + dot(-13, -7, 3, COL.blue) + dot(13, -7, 3, COL.blue));
def("check", [-17, -15, 17, 15], line("M-9 0L-3 7L9 -7", 12) + line("M-9 0L-3 7L9 -7", 6, COL.green));
def("cross", [-30, -30, 30, 30], line("M-18 -18L18 18M18 -18L-18 18", 17) + line("M-18 -18L18 18M18 -18L-18 18", 9, COL.red));
const LOOP = line("M0 8C-6 6 -6 -2 0 -2C6 -2 6 6 0 8", 7) + line("M0 8C-6 6 -6 -2 0 -2C6 -2 6 6 0 8", 3, COL.gold);
const stick = (d: string, color: string, w = 5): string => tube(d, color, w, true, 6);
const CHARMS: Record<string, string> = {
  cuchara: stick("M0 12V32", COL.cork) + small(oval(0, 38, 8, 9), COL.cork),
  embudo: small("M-14 12H14L4 28V42H-4V28Z", COL.blue),
  fuelle: small("M0 10C14 12 16 30 8 40C0 46 -12 40 -14 30C-14 20 -10 12 0 10Z", "#8a8fc4") + small("M3 17L-5 28H1L-3 38L8 25H2Z", COL.gold, { w: 3 }),
  colador: small("M-14 14H14C14 30 8 40 0 40C-8 40 -14 30 -14 14Z", COL.steel) + [[-6, 21], [0, 21], [6, 21], [-3, 28], [3, 28]].map(([x, y]) => dot(x!, y!, 1.8, INK)).join(""),
  reloj: small("M-11 10H11C11 22 2 24 2 27C2 30 11 32 11 44H-11C-11 32 -2 30 -2 27C-2 24 -11 22 -11 10Z", COL.paper) + `<path d="M-7 42C-5 36 5 36 7 42Z" fill="${COL.orange}"/>` + stick("M-12 10H12M-12 44H12", COL.cork),
  trebol: stick("M0 30C0 36 2 40 5 44", COL.green, 4) + [[-7, 18], [7, 18], [-7, 30], [7, 30]].map(([x, y]) => small(oval(x!, y!, 8, 7), COL.green, { w: 3.6 })).join(""),
  cascabel: small(oval(0, 26, 14), COL.gold) + line("M-12 28H12M0 28V38", 3.6),
  lacre: small(oval(0, 26, 14), COL.wine) + `<path d="M0 17L3 24L10 24L4 28L6 35L0 31L-6 35L-4 28L-10 24L-3 24Z" fill="${COL.gold}"/>`,
  espejo: stick("M0 36V46", COL.purple) + small(oval(0, 22, 12, 13), COL.purple) + `<ellipse cx="0" cy="22" rx="7.500" ry="8.500" fill="#d6ecfa"/>` + shine("M-3 24L3 17", 3),
  vela: small("M-7 22H7V46H-7Z", COL.paper) + small("M0 22C-7 18 -4 12 0 6C5 12 7 18 0 22Z", COL.orange, { w: 3.6 }),
};
for (const [id, body] of Object.entries(CHARMS)) def(`charm-${id}`, [-20, -6, 20, 50], LOOP + body);

// ---------- Lo que les pasa
def("frog", [-76, -108, 76, 8], fig(oval(-48, -12, 22, 13), COL.green, { side: 0, y: 4 }) + fig(oval(48, -12, 22, 13), COL.green, { side: 0, y: 4 }) + fig("M-52 -36C-56 -62 -46 -76 -44 -84C-40 -104 -12 -104 -8 -84H8C12 -104 40 -104 44 -84C46 -76 56 -62 52 -36C46 -8 -46 -8 -52 -36Z", COL.green, { side: 0, y: 5 }) + `<path d="M-32 -26C-24 -12 24 -12 32 -26C20 -20 -20 -20 -32 -26Z" fill="${dim("#e8f59a")}"/>` + line("M-36 -44C-20 -28 20 -28 36 -44", 5));
def("beard", [-62, -14, 62, 172], fig("M-50 -4C-34 10 34 10 50 -4C62 10 60 26 54 36C62 52 58 70 48 80C54 98 44 116 32 122C32 142 14 160 0 164C-14 160 -32 142 -32 122C-44 116 -54 98 -48 80C-58 70 -62 52 -54 36C-60 26 -62 10 -50 -4Z", COL.orange, { x: 10 }) + line("M-24 34C-30 62 -24 92 -14 116M0 36V136M24 34C30 62 24 92 14 116", 4.6));
def("snowcap", [-62, -44, 62, 16], fig("M-52 0C-56 -20 -34 -20 -28 -26C-14 -40 14 -38 26 -26C38 -22 56 -16 52 0C44 10 34 -4 24 4C14 10 6 -2 -4 4C-16 10 -24 -2 -34 4C-42 10 -50 8 -52 0Z", "#ffffff", { own: true, x: 0, y: 6, w: 5.5 }));
def("flower", [-26, -76, 28, 6], stick("M0 0C-2 -16 2 -26 0 -40", COL.green, 6) + small("M0 -14C8 -24 18 -22 22 -18C16 -8 8 -8 0 -14Z", COL.green) + [0, 72, 144, 216, 288].map((a) => small(oval(12 * Math.sin((a * Math.PI) / 180), -50 - 12 * Math.cos((a * Math.PI) / 180), 9), COL.pink)).join("") + dot(0, -50, 7, COL.gold, 4));
def("fish", [-46, -52, 46, 8], small("M-36 -20C-24 -44 8 -44 22 -26L40 -38C38 -26 38 -14 40 -2L22 -16C8 4 -24 4 -36 -20Z", COL.blue, { x: 4, y: 5, w: 5 }) + dot(-20, -24, 7, "#fff3cf", 3.6) + dot(-21, -23, 3.4, INK) + line("M-4 -30C0 -22 0 -16 -4 -8M8 -30C12 -22 12 -16 8 -8", 3.6));
def("pumpkin", [-62, -56, 62, 50], tube("M0 -36C-2 -44 4 -48 10 -48", COL.green, 7, true, 8) + fig("M0 -36C14 -44 30 -42 38 -36C62 -28 62 26 38 36C28 44 12 44 0 38C-12 44 -28 44 -38 36C-62 26 -62 -28 -38 -36C-30 -42 -14 -44 0 -36Z", COL.orange, { own: true }) + line("M-22 -36C-32 -14 -32 16 -22 38M22 -36C32 -14 32 16 22 38", 4, "#d95a12") + `<path d="M-32 -12L-8 -10L-18 8ZM32 -12L8 -10L18 8ZM-32 16C-14 24 14 24 32 16C28 36 14 28 8 34L0 26L-8 34C-14 28 -28 36 -32 16Z" fill="${COL.gold}" stroke="${INK}" stroke-width="4.6" stroke-linejoin="round"/>`);
def("fan", [-172, -192, 172, 10], Array.from({ length: 9 }, (_, i) => { const a = ((i - 4) * 21 * Math.PI) / 180, [x, y, color] = [142 * Math.sin(a), -142 * Math.cos(a), i % 2 ? COL.green : "#18b9b4"]; return tube(`M0 -2L${x} ${y}`, color, 13, false, 10) + fig(oval(x, y, 21), color, { side: 0, y: 4, w: 5 }) + dot(x, y, 11, COL.gold) + dot(x, y, 6, COL.blue); }).join(""));
def("broom", [-104, -40, 116, 36], tube("M-36 4L104 -12", COL.wood, 11) + fig("M-30 -10C-52 -24 -74 -18 -92 -22C-86 -4 -88 12 -92 26C-72 26 -50 26 -28 16Z", COL.hay, { side: 0, y: 4 }) + line("M-36 -4C-52 -8 -66 -8 -78 -10M-34 8C-52 8 -66 8 -80 10", 4) + tube("M-30 -8V14", COL.wine, 7, false, 7));
def("bolt", [-46, -218, 46, 8], fig("M10 -210L-30 -106H-4L-20 0L34 -130H4L26 -210Z", COL.yellow, { own: true, x: 5, y: 0 }));
