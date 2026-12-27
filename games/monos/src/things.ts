import { HINTS } from "./frames.ts";
import type { Stage, Target } from "./hits.ts";
import { PLACES, TOP } from "./layout.ts";
import { perchOf, type Box } from "./world.ts";

/** Dónde están el cordel, la rama y lo que cuelga de ella. Lo usan a la vez el dibujo y el ratón. */

/** Altura del cordel en su punta y de la rama. */
export const LINE_Y = TOP - 74;
export const BRANCH_Y = TOP - 61;
/** Letra de los carteles, de las palabras cazadas y de lo que pide un hueco. */
export const CARD_SIZE = 10.4;
export const WORD_SIZE = 10.6;
export const HINT_SIZE = 8.2;
/** Lo que ocupa cada letra de Courier Prime, según el tamaño. */
const TYPED = 0.6;
/** De aquí en adelante la etiqueta del tintero ya no se ve. */
const INK_AWAY = PLACES.tinta.x - 18;
/** Y aquí ya no se ve ninguna compra: hace falta el poste para volver. */
const SHOP_AWAY = PLACES.press.x + 42;
const POST = { w: 46, h: 17 };

export interface Piece {
  /** Centro. */
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  gap: number | null;
  /** Qué trozo es de los que se van leyendo. */
  part: number;
}

export interface Things {
  /** Punta de la rama y horquilla: entre las dos va el cordel. */
  tip: number;
  post: number;
  /** Cuánto se encoge la frase para caber. */
  size: number;
  pieces: Piece[];
  bunch: { x: number; y: number };
  rope: { x: number; y: number };
  book: { x: number; y: number };
  bell: { x: number; y: number };
  keep: Box;
  home: Box | null;
  toPress: Box | null;
  /** La cuenta de la tinta, si el tintero queda lejos. */
  figure: { x: number; y: number; w: number } | null;
  /** Hasta dónde llega por la izquierda lo que hay a la altura de los precios. */
  edge: number;
}

const centered = (x: number, y: number, w: number, h: number): Box => ({ x: x - w / 2, y: y - h / 2, w, h });

/** Lo que baja el cordel en `x`. */
export function sag({ tip, post }: Pick<Things, "tip" | "post">, x: number): number {
  const k = Math.max(0, Math.min(1, (x - tip) / (post - tip)));
  return LINE_Y + 3.4 * (1 - k) + Math.sin(k * Math.PI) * 5;
}

export function thingsOf({ view, measure, line, press, ink }: Stage): Things {
  const { cam, width } = view;
  const tight = width < 800 ? 0.8 : 1;
  const tip = 152 * tight;
  const post = perchOf(width) - 76;
  const [from, to] = [tip + 6, post - 24];

  // La frase va centrada, y encogida si no cabe.
  const raw: Pick<Piece, "text" | "gap" | "w" | "part">[] = [];
  const { cards, gaps, pre, post: after } = line.frame;
  cards.forEach((card, i) => {
    if (card) raw.push({ text: card, gap: null, w: measure(card, CARD_SIZE) + 11, part: i * 2 });
    if (i >= gaps.length) return;
    const hung = line.hung[i];
    // La que abre la frase lleva mayúscula.
    const word = hung && (i || cards[0] ? hung.word : hung.word[0]!.toUpperCase() + hung.word.slice(1));
    const text = word ? pre[i] + word + after[i] : HINTS[gaps[i]!];
    raw.push({ text, gap: i, w: word ? text.length * TYPED * WORD_SIZE + 13 : Math.max(44, measure(text, HINT_SIZE) + 14), part: i * 2 + 1 });
  });
  const between = 3.5;
  const total = raw.reduce((sum, p) => sum + p.w + between, -between);
  const size = Math.min(1.14, (to - from) / total);
  let left = (from + to) / 2 - (total * size) / 2;
  const pieces = raw.map((p) => {
    const w = p.w * size;
    const x = left + w / 2;
    left += w + between * size;
    return { ...p, x, y: sag({ tip, post }, x) + 9, w, h: 15 * size };
  });

  const home = cam > SHOP_AWAY ? { x: 5, y: TOP - 25, ...POST } : null;
  const toPress = home && press.ready ? { x: 56, y: TOP - 25, ...POST } : null;
  const start = toPress ? 110 : home ? 60 : 8;
  const figure = cam > INK_AWAY ? { x: start, y: TOP - 13, w: measure(ink, 12) + 16 } : null;
  return {
    tip, post, size, pieces,
    bunch: { x: 33 * tight, y: BRANCH_Y },
    rope: { x: 80 * tight, y: BRANCH_Y },
    book: { x: 118 * tight, y: BRANCH_Y - 3 },
    bell: { x: post - 11, y: LINE_Y + 1 },
    keep: centered((from + to) / 2, LINE_Y + 36, 92, 15),
    home, toPress, figure,
    edge: figure ? figure.x + figure.w + 4 : 0,
  };
}

/** Todo lo que se toca de lo que cuelga, lo de encima primero. */
export function gripsOf(stage: Stage): { box: Box; target: Target }[] {
  const { line } = stage;
  const at = thingsOf(stage);
  const out: { box: Box; target: Target }[] = [];
  const add = (box: Box | null, target: Target) => box && out.push({ box, target });
  const readable = line.phase === "done" && !line.kept;
  add(centered(at.bell.x, at.bell.y + 16, 22, 38), { type: "action", action: "pull" });
  if (readable) add(at.keep, { type: "action", action: "keep" });
  if (!line.kept && line.phase !== "out") {
    for (const { gap, ...piece } of at.pieces) {
      const full = gap !== null && line.hung[gap] !== null && line.phase === "open";
      add(centered(piece.x, piece.y, piece.w, piece.h + 2), readable ? { type: "action", action: "keep" } : full ? { type: "gap", gap } : { type: "trunk" });
    }
  }
  add(centered(at.rope.x, at.rope.y + 19, 16, 38), { type: "action", action: "duck" });
  add(centered(at.book.x, at.book.y + 22, 27, 40), { type: "action", action: "album" });
  add(centered(at.bunch.x, at.bunch.y + 16, 30, 35), { type: "action", action: "bananas" });
  add(at.home, { type: "action", action: "home" });
  add(at.toPress, { type: "action", action: "toPress" });
  return out;
}

/** Zonas de lo que cuelga donde no puede flotar ninguna palabra. */
export function hangingBoxes(stage: Stage): Box[] {
  const { tip, bell, keep, figure, home, toPress } = thingsOf(stage);
  return [
    { x: 0, y: BRANCH_Y - 8, w: tip, h: 48 },
    { x: bell.x - 11, y: LINE_Y, w: 34, h: 38 },
    stage.line.phase === "done" ? keep : null, home, toPress,
    figure && { x: figure.x - 6, y: figure.y - 8, w: figure.w + 8, h: 16 },
  ].filter((b) => b !== null);
}
