/** Paisajes apagados y sin contorno, para que manden los personajes. Miden 814 × 250. */
import type { PlaceId } from "../data.ts";
import { el, ln, p, star } from "./pen.ts";

type At = readonly [x: number, y: number, k: number];
const each = (list: readonly At[], draw: (x: number, y: number, k: number) => string): string => list.map(([x, y, k]) => draw(x, y, k)).join("");
const put = (x: number, y: number, k: number, body: string): string => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
const cloud = (c: string) => (x: number, y: number, k: number): string => put(x, y, k, p("M-46 12C-62 12 -62 -8 -44 -8C-42 -26 -14 -28 -8 -14C2 -26 30 -20 28 -4C48 -6 52 12 36 12Z", c));
/** La sombra que echa el toldo. */
const SHADE = p("M0 0H814V20Q610 27 407 21T0 24Z", "#2b1638", 'opacity=".2"');

/** Mangle: raíces en el agua y barbas colgando. */
const mangrove = (trunk: string, leaf: string, light: string) => (x: number, y: number, k: number): string =>
  put(x, y, k, ln("M0 0C-4 -30 6 -50 0 -78M0 -8L-16 6M0 -10L16 6M2 -40L22 -62", trunk, 10) + p("M-62 -78C-70 -106 -38 -122 -22 -112C-10 -134 34 -130 38 -110C62 -112 72 -88 58 -74C40 -64 -44 -64 -62 -78Z", leaf) + p("M-50 -88C-52 -106 -30 -112 -20 -104C-8 -120 18 -118 26 -106C6 -108 -20 -100 -50 -88Z", light)
    + ln("M-48 -72v22M-30 -68v34M-10 -68v18M20 -68v30M40 -70v20", leaf, 6));
const tent = (a: string, b: string, flag: string) => (x: number, y: number, k: number): string =>
  put(x, y, k, p("M0 -120L74 -48H-74Z", a) + p("M0 -120L-26 -48H-50ZM0 -120L26 -48H0Z", b) + p("M-66 -48H66V6H-66Z", a) + p("M-44 -48H-22V6H-44ZM0 -48H22V6H0Z", b) + p("M-74 -50H74q-5 18 -18.500 0q-13 18 -18.500 0q-5 18 -18.500 0q-13 18 -18.500 0q-5 18 -18.500 0q-13 18 -18.500 0q-5 18 -18.500 0q-13 18 -18.500 0Z", b) + ln("M0 -120V-140", a, 3) + p("M0 -142L24 -134L0 -126Z", flag));
const pine = (dark: string, snow: string) => (x: number, y: number, k: number): string =>
  put(x, y, k, p("M-5 0H5V-16H-5Z", "#7f8fa0") + p("M0 -92L20 -56H11L28 -30H16L34 -6H-34L-16 -30H-28L-11 -56H-20Z", dark) + p("M0 -92L20 -56Q10 -62 4 -56Q-6 -62 -20 -56ZM-11 -56L-28 -30Q-12 -38 -4 -31Q8 -38 28 -30L16 -48Q4 -40 -11 -56Z", snow));
const wheel = (x: number, y: number, r: number): string => {
  const at = (i: number, k = r) => [x + k * Math.cos(i * 0.785), y + k * Math.sin(i * 0.785)] as const;
  const spokes = [0, 1, 2, 3].map((i) => `M${at(i).join(" ")}L${at(i + 4).join(" ")}`).join("");
  return ln(el(x, y, r) + el(x, y, r * 0.62) + spokes, "#8f97e0", 5) + ln(`M${x - 34} ${y + r + 26}L${x} ${y}L${x + 34} ${y + r + 26}`, "#7c84d0", 8)
    + Array.from({ length: 8 }, (_, i) => p(el(...at(i), 12), ["#f09aa8", "#ffe0a0", "#8fd8cc"][i % 3]!)).join("");
};
const grave = (x: number, y: number, k: number): string => put(x, y, k, p("M-13 0V-20A13 13 0 0 1 13 -20V0Z", "#8a82b8") + ln("M0 -26V-12M-5 -21H5", "#6f66a0", 3));

export const SCENERY: Readonly<Record<PlaceId, { sun: readonly [string, string]; art: string }>> = {
  pantano: {
    sun: ["#fffbe0", "#fff0b8"],
    art: p("M0 0H814V250H0Z", "#ffe3b8") + p("M0 78Q190 60 400 84T814 70V250H0Z", "#ffd3a4") + each([[232, 52, 1], [520, 36, 0.8], [700, 66, 1.1]], cloud("#fff2d6"))
      + p("M0 138Q130 112 270 130T560 122T814 136V250H0Z", "#f0b9a4") + each([[60, 160, 0.62], [196, 158, 0.5], [330, 160, 0.66], [640, 158, 0.56], [486, 160, 0.46]], mangrove("#cf9ca4", "#d9a6a6", "#e4b5ae"))
      + p("M0 156Q200 148 420 158T814 152V250H0Z", "#9ed3c0") + each([[-4, 186, 1.02], [262, 178, 0.82], [560, 182, 0.9], [806, 190, 1.05]], mangrove("#7d90a0", "#86a39f", "#9ab8ad"))
      + ln("M110 184h70M330 196h96M470 176h54M640 204h84M40 212h60", "#c4e8d8", 5) + p(el(400, 214, 28, 7) + el(168, 206, 22, 6) + el(676, 224, 26, 7), "#6fb796") + p(el(406, 207, 7, 5), "#f7b7c4"),
  },
  feria: {
    sun: ["#fff3c4", "#7f88d8"],
    art: p("M0 0H814V250H0Z", "#414d9c") + p("M0 92Q210 74 420 96T814 86V250H0Z", "#5560b2") + ([[60, 44], [214, 30], [352, 62], [472, 34], [618, 56], [742, 32]] as const).map(([x, y]) => star(x, y, 6, "#ffe6a8")).join("")
      + p("M0 172Q60 128 110 164Q170 120 240 166Q330 122 400 168Q500 120 570 164Q660 124 720 166Q780 136 814 158V250H0Z", "#6670c4") + wheel(158, 116, 78)
      + each([[378, 204, 0.86], [742, 206, 0.92]], tent("#d98a9c", "#f7dcc0", "#ffd97a")) + each([[560, 208, 1.12]], tent("#6fbcb4", "#e4f0dc", "#f09aa8"))
      + p("M0 200Q210 188 430 204T814 198V250H0Z", "#4f8f8a")
      + ln("M0 24Q100 62 204 28Q306 62 408 28Q510 62 612 28Q714 62 814 24", "#333d80", 3) + Array.from({ length: 25 }, (_, i) => p(el(i * 34 + 4, 26 + 17 * Math.abs(Math.sin(i * 0.5236)), 5.5), ["#ffe0a0", "#f09aa8", "#8fd8cc"][i % 3]!)).join(""),
  },
  puerto: {
    sun: ["#ffffff", "#e4f6f4"],
    art: p("M0 0H814V250H0Z", "#c3e4ec") + p("M0 80Q240 62 470 86T814 74V250H0Z", "#d8f0f0") + each([[140, 46, 1], [470, 34, 0.8], [690, 58, 1.05]], cloud("#f0fbfb"))
      + p("M0 158L92 70L160 132L250 48L356 150L452 88L540 148L640 60L742 142L814 96V250H0Z", "#a3cbdc") + p("M92 70L120 96L104 104L90 94L76 104L64 97ZM250 48L288 84L268 96L250 80L232 98L212 86ZM640 60L672 88L654 100L640 86L622 100L606 92ZM452 88L474 104L452 112L436 100Z", "#f4fcff")
      + p("M0 150H814V250H0Z", "#83bfd4") + ln("M60 166h64M210 160h44M330 174h80M470 162h50M596 176h70M720 164h50", "#b4dde8", 5)
      + put(430, 172, 1, p("M-40 0H44L30 22H-26Z", "#8c7aa8") + ln("M0 0V-62", "#8c7aa8", 5) + p("M5 -60L40 -8H5ZM-5 -52L-32 -8H-5Z", "#f7ecd8"))
      + put(716, 190, 1, p("M-20 0L-13 -104H13L20 0Z", "#f4f0ea") + p("M-17.500 -36H17.500L15 -66H-15Z", "#e59aa4") + p("M-17 -104H17V-112H-17Z", "#7f8fa8") + p("M-10 -112H10V-130H-10Z", "#ffe0a0") + p("M-15 -130L0 -146L15 -130Z", "#e59aa4"))
      + p("M0 190Q120 168 270 192T560 186T814 184V250H0Z", "#eef8fb") + each([[42, 212, 1], [112, 218, 0.74], [292, 214, 0.8], [578, 212, 0.9], [784, 222, 0.96]], pine("#7fb4b4", "#ffffff")),
  },
  castillo: {
    sun: ["#fff8d8", "#9a86d8"],
    art: p("M0 0H814V250H0Z", "#6a58ac") + p("M0 74Q220 52 430 80T814 66V250H0Z", "#7f69bd") + p("M0 128Q240 104 460 134T814 122V250H0Z", "#957dcb") + each([[120, 52, 1], [660, 40, 1.1], [330, 84, 0.8]], cloud("#9181cc"))
      + ([[40, 36], [250, 26], [560, 22], [770, 62]] as const).map(([x, y]) => star(x, y, 6, "#e8dcff")).join("")
      + p("M300 206Q360 160 460 158Q560 160 620 206Z", "#5f7f98") + p("M372 186V110H362V94H372V102H384V94H396V102H408V94H418V110H408V132H440V72H430V54H442V63H456V54H468V63H482V54H494V72H484V132H514V102H504V86H515V95H528V86H541V95H554V86H566V102H556V186Z", "#4d3f8c") + p("M356 96L390 40L424 96ZM424 58L462 -4L500 58ZM498 88L535 32L572 88Z", "#8a5a94")
      + ([[382, 122], [455, 86], [528, 114], [420, 148], [492, 148]] as const).map(([x, y]) => p(`M${x} ${y + 18}v-11a6 6 0 0 1 12 0v11Z`, "#ffdf9a")).join("") + p("M446 186v-22a16 16 0 0 1 32 0v22Z", "#332870")
      + p("M0 194Q200 176 420 200T814 190V250H0Z", "#578a86") + p("M436 250Q472 222 456 188H470Q480 224 526 250Z", "#a3b39c") + each([[74, 214, 1], [142, 222, 0.8], [668, 216, 0.95], [744, 212, 1.1], [286, 220, 0.72]], grave)
      + ln("M18 210C22 170 8 150 20 116M18 160L-4 138M18 144L40 122M796 212C790 170 806 150 796 120M796 156L816 134M797 170L774 146", "#4d3f8c", 8),
  },
};
/** El paisaje de fondo, con la sombra del toldo. */
export const landscape = (place: PlaceId): string => SCENERY[place].art + SHADE;
