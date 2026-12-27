/** La tienda. Lo que se toca lleva tinta y color fuerte; lo demás, no. */
import { box, dots, el, INK, ln, ot, p, pen, pic, star, vol, wire } from "./pen.ts";

pen.width = 3.4;
/** Madera clara para lo que se usa, pintura verde para la estructura, ciruela para el fondo. */
export const W = { l: "#ffbf78", m: "#e8944a", d: "#b8612e", dd: "#7c3a20" };
const PAINT = { l: "#2b8f8c", d: "#1b6468" };
const PLUM = { l: "#5a2d66", m: "#4a2352", d: "#37193f" };
const RED = { l: "#ff5a6e", d: "#cc3a5a" };
const CREAM = { l: "#fff1d0", d: "#e8cf9c" };
const GOLD = { l: "#ffd34d", d: "#dd9f2c" };
const nail = (x: number, y: number): string => ot(el(x, y, 4), GOLD.l, 2.4);
const shift = (x: number, y: number, body: string): string => `<g transform="translate(${x} ${y})">${body}</g>`;

/** El dibujo del marco sobresale de la escena: por arriba asoma el tejado. */
export const FRAME_AT = { x: -12, y: -52 };
const post = (x: number, w: number): string => vol(`M${x} 44H${x + w}V300H${x}Z`, PAINT.d, PAINT.l, -7, 0) + vol(`M${x - 5} 286H${x + w + 5}V304H${x - 5}Z`, PAINT.d, PAINT.l, 0, -6);
const EMBLEMS = [
  "M-9 -34H9V-28H6V-14C24 -6 28 10 22 22C18 30 -18 30 -22 22C-28 10 -24 -6 -6 -14V-28H-9Z",
  "M8 -32A32 32 0 1 0 30 12A27 27 0 1 1 8 -32Z",
  "M-34 0Q0 -38 34 0Q0 38 -34 0ZM0 -13A13 13 0 1 0 0 13A13 13 0 1 0 0 -13Z",
  "M0 -34L9 -10L34 -9L14 7L21 31L0 17L-21 31L-14 7L-34 -9L-9 -10Z",
  "M-32 0C-32 -40 32 -40 32 0ZM-10 6H10L13 28Q0 34 -13 28Z",
] as const;
const STRIPES = 27;
function awning(): string {
  const at = (i: number, a: number, b: number) => a + ((b - a) * i) / STRIPES;
  return Array.from({ length: STRIPES }, (_, i) => {
    const [a, b, c, d] = [at(i, 26, 1374), at(i + 1, 26, 1374), at(i, -8, 1408), at(i + 1, -8, 1408)];
    const { l, d: dark } = i % 2 ? CREAM : RED;
    return vol(`M${a} -12H${b}L${d} 34C${d} 56 ${c} 56 ${c} 34Z`, dark, l, 0, -9);
  }).join("");
}
export const FRAME = pic(1424, 516, shift(12, 52,
  // Pared del taller: rayas casi del mismo tono y el charco de luz del farol
  p("M868 40H1376V306H868Z", "#4a3a80") + Array.from({ length: 7 }, (_, i) => p(`M${892 + i * 72} 40h36v266h-36Z`, "#514189")).join("")
  + p(el(948, 112, 104), "#5f4f9a") + p(el(948, 112, 68), "#7462ae") + p("M868 238H1376V306H868Z", "#3c2e6c") + p("M868 232H1376V240H868Z", "#6353a0")
  // Estructura
  + post(850, 25) + post(10, 25) + post(1365, 25)
  + p("M872 58H1366V74Q1120 82 872 74Z", "#2b1638", 'opacity=".28"')
  + vol("M4 38H1396V60H4Z", PAINT.d, PAINT.l, 0, -6)
  // Frente, bajo la barra
  + p("M4 340H1396V466H4Z", PLUM.m) + Array.from({ length: 11 }, (_, i) => ln(`M${108 + i * 108} 362V466`, PLUM.d, 4)).join("") + p("M4 340H1396V378H4Z", PLUM.d) + ln("M4 340V466M1396 340V466", INK, 5)
  // Dibujos calados en la madera, uno por sitio: los tapa la comanda
  + EMBLEMS.map((d, i) => p(d, "#643672", `transform="translate(${[110, 262, 414, 566, 716][i]} 420)"`)).join("")
  + ln("M24 370Q420 377 796 370", INK, 7) + ln("M24 370Q420 377 796 370", "#cfd6ea", 3) + nail(24, 370) + nail(796, 370) + [110, 262, 414, 566, 716].map((x) => vol(`M${x + 19} 350H${x + 35}L${x + 33} 380H${x + 21}Z`, W.d, W.l, -4, 0)).join("")
  // Tejado: banderines y toldo
  + [44, 1356].map((x, i) => wire(`M${x} -14V-46`, W.l, 3) + ot(i ? `M${x} -46L${x - 32} -37L${x} -28Z` : `M${x} -46L${x + 32} -37L${x} -28Z`, GOLD.l, 3)).join("")
  + awning() + vol("M18 -22H1382V-8H18Z", PAINT.d, PAINT.l, 0, -5) + ot(el(16, -15, 9), GOLD.l) + ot(el(1384, -15, 9), GOLD.l)
  // Tablillas del día y del nombre
  + vol("M56 -10L300 -14L306 42L52 46Z", PLUM.d, PLUM.l, -3, -5) + ln("M64 -2L293 -6L298 35L60 38Z", "#7c4a88", 2.4) + nail(68, 18) + nail(290, 14)
  + vol("M500 -38C560 -46 820 -48 880 -40L888 40C820 48 560 50 494 44Z", PLUM.d, PLUM.l, -4, -6) + ln("M510 -28C570 -35 812 -37 871 -31L877 31C812 37 570 39 505 34Z", GOLD.l, 3)), false);

/** El rótulo, dibujado letra a letra como trazos gordos. */
const GLYPHS: Readonly<Record<string, readonly [width: number, d: string]>> = {
  L: [20, "M3 0L4 31L20 29"],
  o: [20, "M10 11C3 11 1 17 1 22C1 28 4 32 10 32C16 32 19 28 19 22C19 16 16 11 10 11Z"],
  d: [20, "M18 22C18 16 14 12 10 12C4 12 1 17 1 22C1 28 4 32 10 32C15 32 18 27 18 22M18 -2L19 32"],
  e: [19, "M2 22H18C18 14 14 11 10 11C4 11 1 16 1 22C1 28 5 32 10 32C14 32 17 30 18 27"],
  s: [15, "M14 14C11 10 2 10 2 16C2 22 14 20 14 27C14 33 4 33 1 28"],
  i: [4, "M2 13V32M2 1V1.5"],
  m: [28, "M2 32V12M2 18C4 11 14 10 14 18V32M14 18C16 11 26 10 26 18V32"],
  p: [20, "M2 12V43M2 22C2 16 6 12 10 12C16 12 19 17 19 22C19 28 16 32 10 32C5 32 2 28 2 22"],
  r: [13, "M2 32V12M2 19C4 13 8 11 13 13"],
};
const TILT = [-5, 4, 0, -4, 5, 0, -5, 4, -3, 5, -4, 3, -5];
const DROP = [0, -2, 0, 2, -1, 0, -2, 2, -1, 1, -2, 2, 0];
function lettering(text: string): string {
  let x = 0;
  const letters = [...text].map((c, i) => {
    const glyph = GLYPHS[c];
    if (!glyph) return ((x += 13), "");
    const [w, d] = glyph;
    const here = (dy: number, color: string, width: number) => `<g transform="translate(${x} ${DROP[i]! + dy}) rotate(${TILT[i]} ${w / 2} 22)">${ln(d, color, width)}</g>`;
    const parts = [here(4, INK, 15), here(0, INK, 15), here(0, GOLD.d, 8.6), here(-1.4, GOLD.l, 6.6)];
    x += w + 9.5;
    return parts;
  });
  // Primero toda la tinta y luego todo el color: las letras se tocan sin taparse.
  return [0, 1, 2, 3].map((layer) => letters.map((l) => (l ? l[layer] : "")).join("")).join("");
}
export const LOGO = pic(372, 80, `<g transform="translate(16 20) scale(1.03)">${lettering("Lo de siempre")}</g>`, false);
/** Los botones del tejado. */
export const BOOK = pic(30, 30, ot(box(3, 4, 22, 23, 3), RED.d, 2.8) + ot(box(7, 3, 20, 23, 2.5), RED.l, 2.8) + ot(box(11, 8, 12, 7, 1.500), CREAM.l, 2.2), false);
export const BAR = pic(1424, 82, shift(12, 0, vol("M-6 8H1406V62H-6Z", W.m, W.l, 0, -9, ln("M70 24h80M168 24h16M330 42h110M640 22h64M722 22h20M1150 26h50", "#f5a95e", 3), 5) + vol("M-6 58H1406V74Q700 79 -6 74Z", W.d, W.m, 0, -6, "", 5)), false);

/** La bandeja de ingredientes: el fondo va detrás de los montones y el labio, delante. */
export const TRAY = pic(516, 100, vol(box(4, 8, 508, 86, 12), W.d, W.l, -5, -5) + [0, 1, 2, 3, 4, 5].map((i) => ot(box(16 + i * 82, 16, 74, 66, 9), PLUM.d, 3) + p(box(20 + i * 82, 50, 66, 28, 6), "#5a2d66")).join(""), false);
export const TRAY_LIP = pic(516, 34, vol("M4 6Q258 12 512 6V20Q512 30 500 30H16Q4 30 4 20Z", W.d, W.l, -3, -6) + [0, 1, 2, 3, 4, 5].map((i) => ot(el(53 + i * 82, 19, 6.500), GOLD.l, 2.6)).join(""), false);
/** El papel de la comanda, con el borde de abajo rasgado, y su pinza. */
const PAPER = `M5 5H141V86${Array.from({ length: 8 }, (_, i) => `l-8.5 ${i % 2 ? -8 : 8}l-8.500 ${i % 2 ? 8 : -8}`).join("")}Z`;
export const TICKET = pic(146, 106, ot(PAPER, "#fffaf0", 3.6) + ln("M100 14V50", "#e6d6b4", 3, 'stroke-dasharray="1 8"'), false);
export const TICKET_ON = pic(166, 126, `<g transform="translate(10 10)">${ln(PAPER, GOLD.l, 19)}${ot(PAPER, "#fffaf0", 3.6)}${ln("M100 14V50", "#e6d6b4", 3, 'stroke-dasharray="1 8"')}</g>`, false);
export const PEG = pic(26, 36, vol("M5 3H21L19 33H7Z", W.d, W.l, -4, 0) + ln("M5 15H21", INK, 3), false);
export const POT = pic(210, 134, vol(el(12, 54, 11, 14), "#c98a1e", "#ffd34d", -3, -3) + vol(el(198, 54, 11, 14), "#c98a1e", "#ffd34d", -3, -3) + vol("M46 100l-14 27h20l12 -20ZM164 100l14 27h-20l-12 -20Z", "#24234a", "#4b4a86", -3, -3)
  + vol("M18 30C2 80 28 120 105 120C182 120 208 80 192 30Z", "#2d2b5c", "#4d4b8f", -14, -10, p("M38 50C30 72 36 90 48 98C56 100 58 92 53 84C47 72 48 60 52 50C52 42 42 42 38 50Z", "#8a88d0") + p(el(62, 106, 5, 4), "#8a88d0") + p("M118 74A17 17 0 1 0 122 101A13.500 13.500 0 1 1 118 74Z", "#ffd34d", `stroke="${INK}" stroke-width="3"`)) + ot(el(105, 30, 92, 21), "#6a68b0", 4) + ot(el(105, 28, 81, 14), "#1c1a3d", 3), false);
export const BOWL = pic(100, 78, vol("M6 14C6 50 24 62 34 64L28 74H72L66 64C76 62 94 50 94 14Z", "#8f9cc4", "#dfe6fa", -8, -4, p("M20 28C20 42 26 50 32 52C37 52 36 46 32 42C28 36 28 30 27 26C25 22 20 24 20 28Z", "#ffffff")) + ot(el(50, 15, 45, 12), "#f4f7ff") + ot(el(50, 16, 36, 7.5), "#5f6b99", 2.6));
export const PESTLE = pic(44, 90, vol("M11 10C12 -1 32 -1 33 10L29 56C40 64 38 85 22 87C6 85 4 64 15 56Z", "#8f9cc4", "#f4f7ff", -5, -2) + ot("M13 18H31V26H13Z", "#ff5a6e", 2.6));
export const BELLOWS = pic(116, 78, vol("M2 54L36 40V64L2 63Z", "#7a86ac", "#c4cce4", -2, -5) + vol("M32 50L92 14L100 62L34 60Z", RED.d, RED.l, -4, -5, ln("M48 38L52 62M64 28L70 63M80 20L87 63", RED.d, 5))
  + vol("M28 48C48 26 78 8 106 4L112 13C84 20 56 36 36 56Z", W.d, W.l, -3, -4) + vol("M28 58C50 66 82 68 112 62L113 72H34Z", W.d, W.l, -3, -4) + ot(el(107, 9, 6), GOLD.l, 2.8));
export const MAT = pic(136, 42, ot(el(8, 27, 5, 9), "#ffd34d") + ot(el(128, 27, 5, 9), "#ffd34d") + vol(el(68, 21, 60, 17), "#7a2f9c", "#b455d6", -5, -5) + star(68, 19, 11, "#ffd34d") + dots([[36, 19], [100, 19]], 4, "#ffd34d"));
export const LAMP = pic(60, 88, ln("M30 0V20", INK, 5) + vol("M10 36C12 14 48 14 50 36Z", "#c98a1e", "#ffd34d", -4, -4) + ot("M13 36H47L43 76H17Z", "#fff3a8") + ot("M30 42C41 54 39 70 30 70C21 70 19 54 30 42Z", "#ff9a2e", 2.6) + p("M30 54C35 60 34 67 30 67C26 67 25 60 30 54Z", "#fff3a8") + vol("M12 75H48V85H12Z", "#c98a1e", "#ffd34d", -4, -3));
export const SHELF = pic(244, 34, vol("M24 8H40Q38 26 24 30ZM222 8H206Q208 26 222 30Z", W.dd, W.d, -2, -2) + vol("M2 2Q122 6 242 2V14Q122 18 2 14Z", W.d, W.l, 0, -4), false);
export const PLANTER = pic(56, 42, vol("M6 8H50L44 39H12Z", "#c94a18", "#ff8236", -5, -3) + vol("M2 3H54V14H2Z", "#c94a18", "#ffa061", -4, -4));
export const LEAVES = pic(56, 42, vol("M28 40C10 36 1 18 5 7C18 11 26 22 28 34Z", "#2b8a3a", "#5ed34f", -3, -3) + vol("M28 40C46 36 55 18 51 7C38 11 30 22 28 34Z", "#2b8a3a", "#5ed34f", -3, -3) + vol("M28 40C16 24 21 6 28 2C37 8 40 24 28 40Z", "#2b8a3a", "#8cec6a", -3, -3));
export const JAR = pic(56, 66, ot("M8 15C1 24 3 60 11 62H45C53 60 55 24 48 15Z", "#d9f2ff") + p("M7 44Q28 38 49 44L46 60H10Z", "#ffd34d") + ln("M14 24q-3 8 -2 14", "#ffffff", 5) + vol("M6 5H50V16H6Z", W.d, W.l, -3, -4) + ot(box(9, 21, 38, 23, 5), "#ffffff", 2.8));
export const COIN = pic(28, 28, ot(el(14, 14, 11.5), "#ffd34d", 3) + ln("M9 17q-1 -8 6 -9", "#fff6d8", 3), false);
/** Adorno de la pared, hasta que llega el alambique: sin tinta, para que no parezca que se toca. */
export const JARS = pic(140, 74, p("M6 14h22v8q10 6 10 18v16H-4V40q0 -12 10 -18Z", "#6c5ca8") + p(box(42, 20, 22, 36, 4), "#7a6ab6") + p("M80 8h12v16q12 6 12 18v14H68V42q0 -12 12 -18Z", "#6c5ca8") + p(box(108, 26, 24, 30, 4), "#7a6ab6") + p(box(0, 56, 138, 9, 3), "#382b66"), false);
export const STILL_ART = pic(136, 108, wire("M52 14C78 -2 104 12 106 40V60", "#ff9a5a", 7) + vol("M10 58C10 34 28 26 44 26C60 26 78 34 78 58C78 82 64 92 44 92C24 92 10 82 10 58Z", "#b8501f", "#ff9a5a", -6, -5, p("M20 52C20 42 26 36 32 34C37 33 37 40 32 45C28 50 28 58 25 62C21 64 20 60 20 52Z", "#ffd9b8")) + vol("M32 28C32 10 56 10 56 28Z", "#b8501f", "#ff9a5a", -3, -3) + ot(box(28, 60, 32, 14, 5), "#ffd34d", 2.6) + ot(box(92, 58, 28, 32, 6), "#d9f2ff") + vol("M4 90H132V101H4Z", W.d, W.l, 0, -4), false);
/** La manivela gira alrededor de su centro: 30, 30. */
export const CRANK = pic(60, 60, wire("M30 30L50 12", "#cfd6ea", 6) + ot(el(30, 30, 9), "#cfd6ea") + ot(el(51, 11, 8), "#ff5a6e"), false);
export const TEAPOT = pic(66, 62, wire("M50 26Q68 24 62 42Q58 50 50 48", "#5ed34f", 5) + vol("M14 34Q2 30 2 16L10 14Q12 24 22 26Z", "#2b8a3a", "#5ed34f", -2, -2) + vol("M12 38C12 20 22 16 34 16C46 16 56 22 56 38C56 54 46 59 34 59C22 59 12 54 12 38Z", "#2b8a3a", "#5ed34f", -5, -4, dots([[28, 40], [42, 44], [36, 30]], 4, "#ffffff")) + vol("M22 18Q34 8 46 18Z", "#2b8a3a", "#8cec6a", -2, -2) + ot(el(34, 9, 4.5), "#ffd34d", 2.6), false);
export const CUP = pic(48, 40, wire("M36 16Q48 14 44 24Q41 30 34 28", "#ffffff", 4) + vol("M6 10H38C38 28 32 36 22 36C12 36 6 28 6 10Z", "#b9c3e0", "#ffffff", -4, -3) + ot(el(22, 11, 16, 5), "#c98a3e", 2.6), false);
/** Dos caños para sacar dos botellas. */
export const SPOUTS = pic(210, 40, ([20, 162] as const).map((x) => vol(`M${x} 8H${x + 28}V20Q${x + 14} 32 ${x} 20Z`, "#c98a1e", "#ffd34d", -3, -3)).join(""), false);
/** Bombillas para el cartel. */
export const BULBS = pic(416, 112, ([[20, 20], [82, 16], [146, 14], [208, 13], [270, 13], [334, 15], [396, 19], [404, 56], [398, 98], [334, 103], [270, 105], [208, 106], [146, 105], [82, 103], [18, 99], [12, 56]] as const).map(([x, y], i) => ot(el(x, y, 6), i % 2 ? CREAM.l : "#ff8a3c", 2.8)).join(""), false);
/** El gato del tejado. */
export const CAT = pic(96, 62, wire("M70 24Q92 24 86 46Q84 56 74 54", "#4b3278", 7, 5) + vol("M10 30C10 16 26 12 44 14C66 14 78 20 76 32H10Z", "#33205a", "#5a3f92", -3, -3) + vol("M4 20L6 4L16 11H26L36 4L38 20C38 30 30 33 21 33C12 33 4 30 4 20Z", "#33205a", "#5a3f92", -3, -3) + ln("M11 20q4 4 7 0M24 20q4 4 7 0", "#ffd34d", 2.8) + p("M19 24h4l-2 3Z", "#ff9db4"));
pen.width = 3.2;
