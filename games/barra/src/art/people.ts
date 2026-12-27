/** Los clientes, en caricatura. Cada uno mide 180 × 240, con los pies en el borde de abajo. */
import type { WhoId } from "../data.ts";
import { box, dots, el, INK, ln, ot, p, pic, vol, wire } from "./pen.ts";

type Spot = readonly [x: number, y: number];
export interface Look {
  /** Dónde empieza la cabeza, y dónde van la boca y el cuello: ahí se ponen los efectos. */
  top: Spot;
  mouth: Spot;
  neck: Spot;
  hand: readonly [dark: string, light: string];
  body: string;
  face: string;
}

/** Ojos enormes, casi pegados. */
const eyes = (cx: number, cy: number, gap: number, r: number | [number, number], skin: string, brow: string = INK, w = "#ffffff", pup: string = INK): string => {
  const [rl, rr] = Array.isArray(r) ? r : [r, r];
  return [-1, 1].map((s) => { const k = s < 0 ? rl : rr; return `<g transform="translate(${cx + (s * gap) / 2} ${cy})">
  <ellipse rx="${k}" ry="${k * 1.12}" fill="${w}" stroke="${INK}" stroke-width="3"/><g class="pup" style="--a:${(k * 0.4).toFixed(1)}"><circle r="${k * 0.42}" fill="${pup}"/><circle cx="${-k * 0.14}" cy="${-k * 0.16}" r="${k * 0.13}" fill="${pup === INK ? "#ffffff" : "#ffffff00"}"/></g><ellipse class="lid" rx="${k}" ry="${k * 1.12}" fill="${skin}" stroke="${INK}" stroke-width="3"/>
  <g transform="translate(0 ${-k * 1.12 - 8})"><g class="brow ${s < 0 ? "l" : "r"}">${ln(`M${-k * 0.9} 2Q0 -6 ${k * 0.9} 2`, INK, 9)}${ln(`M${-k * 0.9} 2Q0 -6 ${k * 0.9} 2`, brow, 4.5)}</g></g></g>`; }).join("");
};
/** Todas las bocas a la vez: el ánimo decide cuál se ve. */
const mouths = (cx: number, cy: number, w: number): string => {
  const [a, h] = [cx - w / 2, w / 2]; const t = Math.min(15, w * 0.32);
  return `<path class="m m-ok" d="M${a} ${cy - 2}q${h} ${h * 0.8} ${w} 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path class="m m-bored" d="M${a} ${cy + 3}q${h * 0.34} -9 ${h * 0.67} 0t${h * 0.67} 0t${h * 0.66} 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <g class="m m-angry"><rect x="${a}" y="${cy - t / 2}" width="${w}" height="${t}" rx="${t * 0.4}" fill="#ffffff" stroke="${INK}" stroke-width="3.6"/>${ln([1, 2, 3].map((i) => `M${a + (w * i) / 4} ${cy - t / 2}v${t}`).join("") + `M${a} ${cy}h${w}`, INK, 2.4)}</g>
  <g class="m m-glad"><path d="M${a - 3} ${cy - 5}q${h + 3} ${h * 0.34} ${w + 6} 0q-1 ${h * 1.5} ${-h - 3} ${h * 1.5}t${-h - 3} ${-h * 1.5}Z" fill="#8f1f3f" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/><ellipse cx="${cx}" cy="${cy + h * 0.86}" rx="${h * 0.52}" ry="${h * 0.28}" fill="#ff7d92"/></g>
  <ellipse class="m m-wow" cx="${cx}" cy="${cy + 3}" rx="${w * 0.24}" ry="${w * 0.34}" fill="#8f1f3f" stroke="${INK}" stroke-width="3.6"/>`;
};
const face = (body: string): string => `<svg width="180" height="240" viewBox="0 0 180 240">${body}</svg>`;

export const LOOKS: Readonly<Record<WhoId, Look>> = {
  // Abuela: toda gafas
  rem: {
    top: [90, 2], mouth: [94, 160], neck: [90, 196], hand: ["#e8a07c", "#ffc9a3"],
    body: ln("M52 6L128 44M126 4L54 46", INK, 9) + ln("M52 6L128 44M126 4L54 46", "#ffd34d", 4) + ot(el(52, 6, 6), "#ff6f61") + ot(el(126, 5, 6), "#ff6f61") + vol(el(90, 28, 26, 20), "#9d95cf", "#c9c3ee")
      + vol("M26 248C18 200 44 170 90 170C136 170 162 200 154 248Z", "#12827f", "#1fb0a6", -8, -5, dots([[48, 204], [72, 226], [112, 222], [136, 202], [92, 200], [40, 234], [146, 232]], 6, "#ffd34d"))
      + vol("M24 104C2 96 6 62 32 62C32 38 62 30 82 40C102 26 138 34 146 60C174 60 178 98 156 106Z", "#9d95cf", "#c9c3ee") + vol("M36 98C36 62 62 54 90 54C118 54 144 62 144 98C148 138 128 178 90 180C52 178 32 138 36 98Z", "#e8a07c", "#ffc9a3", -6, -4)
      + vol("M34 92C30 62 58 48 82 58C104 46 150 54 147 94C134 74 112 68 92 72C70 66 48 72 34 92Z", "#9d95cf", "#c9c3ee", -4, -4) + p(el(48, 142, 11, 7), "#ff9d8c") + p(el(134, 142, 11, 7), "#ff9d8c") + ot(el(34, 130, 6), "#ffd34d", 2.6) + ot(el(148, 130, 6), "#ffd34d", 2.6),
    face: eyes(90, 106, 48, 19, "#ffc9a3", "#c9c3ee") + ln(el(66, 106, 24) + el(114, 106, 24), INK, 8) + ln(el(66, 106, 24) + el(114, 106, 24), "#ff6f61", 4) + ot("M84 116C74 136 78 150 92 150C108 150 104 132 98 116Z", "#ffb48c", 3) + p(el(100, 141, 2.6), "#8f4a3a") + mouths(94, 161, 26),
  },
  // Ogro: todo mandíbula
  bru: {
    top: [92, 6], mouth: [92, 134], neck: [92, 192], hand: ["#5d9a35", "#8ed04b"],
    body: vol("M-6 250C-8 196 8 166 42 156H142C176 166 192 196 188 250Z", "#5d9a35", "#8ed04b", -8, -5) + vol("M30 250C28 214 40 184 58 170L92 214L126 170C144 184 156 214 154 250Z", "#a5452a", "#e2703c", -6, -4) + ot(el(92, 230, 5), "#ffd34d", 2.6)
      + vol(el(50, 58, 16, 12), "#5d9a35", "#8ed04b", -3, -3) + vol(el(134, 58, 16, 12), "#5d9a35", "#8ed04b", -3, -3) + ln("M40 66a6 6 0 1 0 9 5", INK, 6) + ln("M40 66a6 6 0 1 0 9 5", "#ffd34d", 3)
      + vol("M60 54C60 34 76 26 92 26C110 26 126 34 126 54C128 72 134 80 150 96C176 122 166 176 92 178C18 176 8 122 34 96C50 80 56 72 60 54Z", "#5d9a35", "#8ed04b", -8, -6) + dots([[34, 122], [44, 112], [36, 136], [150, 122], [142, 112], [149, 136]], 3, "#5d9a35")
      + vol("M70 28C66 4 118 4 114 28Z", "#3a2a5c", "#5b4690", -4, -3) + p("M70 27L114 27L113 19L71 19Z", "#ff5a6e") + ot("M54 30Q92 18 130 30Q126 38 92 34Q58 38 54 30Z", "#5b4690"),
    face: eyes(92, 62, 25, 11.5, "#8ed04b", "#3f6b22") + vol(el(92, 90, 23, 15), "#5d9a35", "#a9e066", -4, -4) + p(el(85, 95, 4, 3), INK) + p(el(99, 95, 4, 3), INK) + mouths(92, 128, 78) + ot("M50 138C48 118 54 104 60 98C68 108 72 122 70 138ZM112 138C110 122 118 104 128 94C136 108 136 124 132 138Z", "#fff6d8"),
  },
  // Fantasma: todo bigote
  eva: {
    top: [94, 10], mouth: [90, 152], neck: [90, 176], hand: ["#a9cfe6", "#eefaff"],
    body: vol("M34 212C28 150 20 92 46 54C64 28 118 28 136 54C162 92 152 150 148 212C140 228 132 228 124 212C116 200 108 200 100 214C92 228 84 228 76 214C68 200 60 200 54 212C48 226 40 226 34 212Z", "#a9cfe6", "#eefaff", -9, -6)
      + vol("M42 62C42 24 92 2 134 16C168 26 178 62 170 96C162 72 152 58 134 54C140 60 138 64 136 68C108 48 72 48 42 62Z", "#e0a22e", "#ffd34d", -4, -4, ln("M66 12L56 66M94 4L90 62M126 8L118 66M150 14L146 70", "#ff7a4d", 10)) + ot(el(168, 102, 11), "#ffffff")
      + vol("M90 178L62 162V194ZM90 178L118 162V194Z", "#c22f4e", "#ff5a6e", -3, -3) + ot(el(90, 178, 7), "#ff5a6e"),
    face: eyes(92, 96, 44, [13, 19], "#d6eefa", "#6b8ba6") + ln(el(114, 96, 24), INK, 8) + ln(el(114, 96, 24), "#ffd34d", 4) + ln("M136 106Q156 130 146 170", INK, 2.4) + mouths(90, 152, 22) + vol("M90 128C76 112 46 114 22 136C16 120 0 126 6 142C14 160 58 156 90 138C122 156 168 160 174 142C180 126 164 120 158 136C134 114 104 112 90 128Z", "#5f7f9c", "#86a9c6", -3, -4) + ot(el(90, 122, 11, 9), "#d6eefa"),
  },
  // Conde: todo cuello y ojeras
  con: {
    top: [90, 6], mouth: [96, 142], neck: [90, 200], hand: ["#a7a9cf", "#dfe0f5"],
    body: vol("M40 180L2 58C40 70 62 100 70 142H110C118 100 140 70 178 58L140 180L90 200Z", "#b3203f", "#ff4a62", -5, -4) + vol("M8 250C10 212 24 184 56 172L90 200L124 172C156 184 170 212 172 250Z", "#3a2163", "#6a3fa8", -8, -5) + ot("M70 168L90 202L110 168Z", "#ffffff") + ot("M90 178l-13 -8v16ZM90 178l13 -8v16Z", "#2b1638", 2)
      + vol("M60 78L20 48L54 104ZM120 78L160 48L126 104Z", "#a7a9cf", "#dfe0f5", -3, -3) + vol("M56 62C56 36 72 26 90 26C108 26 124 36 124 62C124 108 112 156 90 168C68 156 56 108 56 62Z", "#a7a9cf", "#dfe0f5", -6, -4)
      + vol("M52 74C42 24 66 8 90 8C114 8 138 24 128 74C124 56 114 46 103 46L90 68L77 46C66 46 56 56 52 74Z", "#1c1030", "#3d2a63", -4, -4) + ln("M68 22q8 -6 18 -6", "#8d78c4", 4) + p("M58 98q15 16 30 2q-14 6 -30 -2ZM94 100q14 14 30 -2q-14 8 -30 2Z", "#8a7fb8"),
    face: eyes(91, 84, 31, 15, "#c4c3e6", "#1c1030") + ot("M88 92C80 108 66 122 74 129C86 134 96 120 98 98Z", "#dfe0f5", 3) + mouths(96, 142, 22) + ot("M86 143l3.500 13l5 -12ZM100 144l5 12l3 -13Z", "#ffffff", 2),
  },
  // Gnomo: todo gorro y nariz
  cic: {
    top: [126, 10], mouth: [92, 197], neck: [92, 214], hand: ["#e8936a", "#ffc199"],
    body: vol("M44 146L0 118L36 176ZM138 146L182 118L148 176Z", "#e8936a", "#ffc199", -4, -4) + ln("M34 150L14 134M148 150L168 134", "#d9744f", 4) + vol("M12 250C14 216 44 200 92 200C140 200 170 216 172 250Z", "#a8472a", "#e8743c") + vol(el(92, 152, 50, 38), "#e8936a", "#ffc199", -5, -4)
      + vol("M42 164C28 208 50 246 92 250C134 246 156 208 142 164C132 190 116 184 92 186C68 184 52 190 42 164Z", "#cfc6dd", "#ffffff", -7, -4, ln("M66 200q-2 26 10 44M92 206v40M118 200q2 26 -10 44", "#cfc6dd", 4))
      + vol("M36 134C36 88 62 44 96 24C114 12 146 6 158 26C166 42 150 50 144 42C134 34 130 48 136 66C144 92 152 108 148 134C116 112 70 112 36 134Z", "#2a55b8", "#3f86f0", -7, -5, ln("M82 52q22 0 40 12M66 84q34 -8 66 4", "#2a55b8", 4)) + ot("M34 138C68 114 116 114 150 138L148 122C114 102 70 102 36 122Z", "#ffd34d") + ot("M98 74l18 4l-4 18l-18 -4Z", "#ff5a6e", 2.6) + ln("M102 80l8 10M111 82l-9 7", "#ffffff", 2.4),
    face: eyes(92, 142, 31, 14, "#ffc199", "#ffffff") + mouths(92, 199, 26) + vol(el(92, 170, 25, 20), "#e0503f", "#ff7f66", -4, -4, p(el(82, 160, 7, 4.5), "#ffc0ae")),
  },
  // Esqueleto: todo cráneo
  fal: {
    top: [98, 4], mouth: [90, 156], neck: [90, 200], hand: ["#d8c290", "#fff6d8"],
    body: ln("M90 176V250M30 250C30 212 50 194 90 196C130 194 150 212 150 250M48 218Q90 204 132 218M50 240Q90 226 130 240", INK, 17) + ln("M90 176V250M30 250C30 212 50 194 90 196C130 194 150 212 150 250M48 218Q90 204 132 218M50 240Q90 226 130 240", "#fff6d8", 9.500)
      + vol("M28 90C24 46 54 28 88 28C124 28 156 46 152 90C150 112 138 122 126 128L122 162C108 174 74 174 60 162L56 128C42 122 30 112 28 90Z", "#d8c290", "#fff6d8", -8, -6)
      + vol("M48 172C64 188 116 188 132 172L140 192C114 212 66 212 40 192Z", "#c94a18", "#ff8236", -4, -4, ln("M62 172l-4 34M86 180l-2 30M110 178l4 30", "#ffffff", 8)) + vol("M112 194L124 246L152 240L134 188Z", "#c94a18", "#ff8236", -4, -3, ln("M112 216l36 -6M118 236l34 -6", "#ffffff", 8))
      + vol("M46 52C50 18 74 10 100 12C128 14 146 30 144 60C116 40 78 36 46 52Z", "#1d8a55", "#35c078", -5, -4) + ot("M40 58C70 36 120 40 150 66L145 80C116 58 74 54 44 72Z", "#ffd34d") + ot(el(100, 13, 12), "#ffffff"),
    face: eyes(90, 102, 50, [22, 18], "#e9d8a8", "#d8c290", "#3a1f4d", "#ffe14d") + ot("M90 122l-9 15q9 4 18 0Z", "#3a1f4d", 2) + `<g>${ot("M66 146H114V164Q90 172 66 164Z", "#ffffff", 3)}${ln("M78 146v19M90 146v22M102 146v19", INK, 2.6)}${p("M91.500 147.500h9v19h-9Z", "#3a1f4d")}</g><ellipse class="m m-wow" cx="90" cy="160" rx="16" ry="14" fill="#3a1f4d" stroke="${INK}" stroke-width="3.6"/>`,
  },
  // Momia: toda venda, con un ojo que se sale
  mom: {
    top: [92, 6], mouth: [92, 152], neck: [92, 194], hand: ["#c9b78c", "#f4e8c8"],
    body: vol("M22 250C18 206 44 178 92 178C140 178 166 206 162 250Z", "#c9b78c", "#f4e8c8", -8, -5, ln("M20 212Q70 196 166 220M24 236Q90 216 160 246M60 180Q90 200 150 192", "#c9b78c", 4))
      + vol("M26 96L10 190Q28 202 48 188L44 110ZM156 96L172 190Q154 202 134 188L138 110Z", "#2458a8", "#3f86f0", -4, -3, ln("M20 128l30 6M16 152l34 6M14 176l34 4M132 134l32 -6M134 158l34 -6M134 180l36 -4", "#ffd34d", 9))
      + vol("M40 92C38 58 62 44 92 44C122 44 146 58 144 92C146 136 126 178 92 180C58 178 38 136 40 92Z", "#c9b78c", "#f4e8c8", -7, -5, ln("M36 70Q92 92 150 66M36 128Q80 112 150 134M44 150Q92 170 142 148M60 172Q92 160 128 168", "#c9b78c", 4.5))
      + vol("M24 106C16 50 50 14 92 14C134 14 168 50 160 106L140 96C140 66 122 54 92 54C62 54 44 66 44 96Z", "#2458a8", "#3f86f0", -5, -5, ln("M38 38L56 66M62 20L72 56M92 12V54M122 20L112 56M146 38L128 66M22 74l24 6M162 74l-24 6", "#ffd34d", 9))
      + ot("M80 22C78 4 106 4 104 22L98 34H86Z", "#5ed34f") + ot(el(87, 18, 3), "#ffffff", 2) + ot(el(97, 18, 3), "#ffffff", 2) + wire("M138 150Q172 146 166 172Q160 190 176 202", "#f4e8c8", 7),
    face: p("M46 106Q92 84 138 106Q140 124 92 128Q44 124 46 106Z", "#4a3358") + eyes(92, 106, 46, [20, 13], "#f4e8c8", "#c9b78c") + mouths(92, 152, 30),
  },
  // Sirena: toda melena y labios
  sir: {
    top: [90, 8], mouth: [92, 152], neck: [90, 200], hand: ["#d98fae", "#ffc4d6"],
    body: vol("M44 40C70 0 124 4 146 40C176 66 176 112 164 140C184 170 172 212 150 232C120 250 60 250 30 232C6 210 0 168 18 140C2 108 10 64 44 40Z", "#157f86", "#27c4b4", -8, -6, ln("M36 70q-18 36 -8 70M26 160q-10 34 10 60M152 66q16 38 4 76M158 160q12 30 -6 60M74 18q20 -8 44 6", "#157f86", 5))
      + vol("M50 250C46 206 64 184 92 184C120 184 138 206 134 250Z", "#d98fae", "#ffc4d6", -5, -4) + vol("M46 232Q58 206 78 222Q88 240 68 250H42ZM138 232Q126 206 106 222Q96 240 116 250H142Z", "#c9632a", "#ff9a3c", -3, -3, ln("M56 220l4 24M66 218l2 26M128 220l-4 24M118 218l-2 26", "#c9632a", 3))
      + vol("M42 104C40 66 62 50 92 50C122 50 144 66 142 104C142 146 124 180 92 182C60 180 42 146 42 104Z", "#d98fae", "#ffc4d6", -6, -4)
      + vol("M36 108C28 60 58 34 88 40C120 30 156 56 148 104C140 82 124 72 104 78C96 62 60 72 36 108Z", "#157f86", "#27c4b4", -5, -4) + p(el(54, 138, 10, 7), "#ff8aa8") + p(el(130, 138, 10, 7), "#ff8aa8") + dots([[76, 136], [84, 140], [108, 136], [101, 141]], 2, "#c9708f")
      + `<g transform="translate(128 46) rotate(20)">${ot("M0 -20L6 -6L21 -6L9 3L13 18L0 9L-13 18L-9 3L-21 -6L-6 -6Z", "#ff6f61")}</g>`,
    face: eyes(92, 108, 46, 18, "#ffb0c8", "#157f86") + ln("M50 98l-10 -6M54 90l-8 -9M134 98l10 -6M130 90l8 -9", INK, 4) + ot("M88 128q-8 10 4 12", "#ffc4d6", 3) + mouths(92, 153, 34) + ot("M74 152Q84 140 92 147Q100 140 110 152Q92 156 74 152Z", "#e0355f", 2.6),
  },
  // Loba: todo hocico y rulos
  lob: {
    top: [92, 4], mouth: [92, 166], neck: [92, 202], hand: ["#6b5566", "#a08898"],
    body: vol("M18 250C14 212 44 188 92 188C140 188 170 212 166 250Z", "#c2486a", "#ff86a6", -8, -5, dots([[44, 214], [68, 234], [116, 232], [140, 212], [92, 216], [36, 240], [150, 238]], 6, "#fff6d8")) + ot("M66 192L92 226L118 192L104 188H80Z", "#a08898")
      + vol("M44 74L24 16L74 48ZM140 74L160 16L110 48Z", "#6b5566", "#a08898", -4, -3) + p("M44 58L34 30L60 48ZM140 58L150 30L124 48Z", "#ff9db4")
      + vol("M30 104C28 62 56 40 92 40C128 40 156 62 154 104L168 128L148 130L152 148L134 146C128 178 112 190 92 190C72 190 56 178 50 146L32 148L36 130L16 128Z", "#6b5566", "#a08898", -7, -5)
      + vol("M58 140C58 116 76 108 92 108C108 108 126 116 126 140C128 172 112 186 92 186C72 186 56 172 58 140Z", "#c9b4c2", "#f1e4ec", -4, -4)
      + [[66, 34], [92, 24], [118, 34]].map(([x, y]) => vol(box(x! - 13, y! - 14, 26, 28, 9), "#1a8f88", "#45d6c2", -3, -2, ln(`M${x! - 13} ${y! - 4}h26M${x! - 13} ${y! + 5}h26`, "#1a8f88", 3))).join(""),
    face: eyes(92, 90, 42, 16, "#a08898", "#6b5566") + mouths(92, 160, 40) + ot("M74 164l5 13l6 -12ZM99 165l6 12l5 -13Z", "#ffffff", 2.4) + ot("M74 122Q92 110 110 122Q108 138 92 142Q76 138 74 122Z", INK, 2) + p(el(84, 122, 5, 3), "#8d78a4") + ln("M92 142v10", INK, 3.6),
  },
};
/** Cada uno con su tamaño: el gnomo apenas asoma y el ogro no cabe. */
export const SCALE: Readonly<Record<WhoId, number>> = { rem: 0.82, bru: 0.99, eva: 0.88, con: 0.94, cic: 0.72, fal: 0.8, mom: 0.86, sir: 0.92, lob: 0.88 };
export const customerHTML = (id: WhoId): string => `<div class="in">${pic(180, 264, `<g transform="translate(0 14)">${LOOKS[id].body}</g>`, true, [180, 264], "top:-14px")}${face(LOOKS[id].face)}<div class="fxo"></div></div>`;
export const FROG = `<div class="in">${pic(84, 74, vol("M4 56C4 40 18 32 42 32C66 32 80 40 80 56C80 70 64 72 42 72C20 72 4 70 4 56Z", "#3f9a35", "#74d94e", -4, -3) + p("M18 60Q42 74 66 60Q60 71 42 71Q24 71 18 60Z", "#d9f59a") + ot("M42 60l-12 -7v14ZM42 60l12 -7v14Z", "#ff5a6e", 2.4))}<svg width="84" height="74">${eyes(42, 22, 34, 15, "#74d94e", "#3f9a35")}${mouths(42, 47, 38)}</svg><div class="fxo"></div></div>`;
export const SON = `<div class="in">${pic(84, 110, vol("M14 112C12 90 22 82 42 82C62 82 72 90 70 112Z", "#5b4690", "#8f74d6", -4, -3) + ot("M34 82L42 98L50 82Z", "#ffffff", 2.4) + ot("M42 90l-10 -5v11ZM42 90l10 -5v11Z", "#ff5a6e", 2) + vol(el(42, 50, 31, 34), "#e8a07c", "#ffc9a3", -4, -3) + vol("M9 46C2 14 30 2 48 12C70 8 82 28 74 48C68 36 58 30 44 32C30 28 18 32 9 46Z", "#5e2c14", "#8f4a22", -3, -3) + ln("M46 14Q42 24 46 32", "#5e2c14", 3))}<svg width="84" height="110">${eyes(42, 46, 26, 12, "#ffc9a3", "#5e2c14")}${mouths(42, 76, 18)}${ot(el(43, 60, 9, 7), "#ffb48c", 2.6)}${ln("M26 70q8 -7 16 -1q8 -6 16 1", INK, 7)}${ln("M26 70q8 -7 16 -1q8 -6 16 1", "#8f4a22", 3)}</svg><div class="fxo"></div></div>`;
