import { GOLDEN_LENGTH, ORDER } from "./balance.ts";
import { banana, parrot, raccoon } from "./art-animals.ts";
import { bell, book, branch, bunch, fork, megaphone, paperBall, peg, rope, signpost } from "./art-line.ts";
import { desk, lamp, loose, seated, suitcase } from "./art-monkey.ts";
import { shop, SHOP_LIGHTS } from "./art-shop.ts";
import { hollow, PUBLISHED_PER_ROW, slotOf, tuft } from "./art-trunk.ts";
import { orderBox, signs, type Action, type Sign, type Stage, type Target } from "./hits.ts";
import { FLOOR, H, homeOf, HOLLOW, PITCH, PLACES, SHELF_X, TOP, topAt, UNIT } from "./layout.ts";
import { d, drop, ellipse, hash, INK, rounded, scrap, shape, stroke, type Light } from "./pen.ts";
import type { Sheet } from "./sheet.ts";
import type { Spine } from "./shelf.ts";
import { Stickers } from "./stickers.ts";
import { BRANCH_Y, CARD_SIZE, HINT_SIZE, LINE_Y, sag, thingsOf, WORD_SIZE, type Piece, type Things } from "./things.ts";
import { BOOK_FALLS_S, BUBBLE_LIFE, CLOSING_S, NOTE_LIFE } from "./world.ts";

const TYPE = '"Courier Prime", "Courier New", monospace';
const HAND = 'Grandstander, "Segoe Print", cursive';
const LETTER = 5;
/** Hueco de cada letra en su lienzo: las 27, en claro y en oscuro. */
const CELL = { w: 8, h: 12, columns: 9, rows: 6 };
/** Espacio de sobra por encima del tronco para setas y musgo. */
const TILE_ROOM = 20;
const SHOWN_BOOKS = 2 * PUBLISHED_PER_ROW;
const FULL_STEPS = 20;
/** Veces por segundo que se repintan las compras. */
const SHOP_FPS = 5;
/** Hierbas distintas. */
const BLADES = 9;

/** Lo que enseña la escena, además de los carteles. */
export interface Show extends Stage {
  hover: Target | null;
  rung: number;
  /** Cuánto del libro mínimo está escrito, de 0 a 1. */
  full: number;
  books: Spine[];
  streak: number;
  sheet: Sheet;
  /** `x`: su centro o, con `side`, el borde que toca: así no tapa lo que explica. */
  card: { title: string; text: string; x: number; side?: "left" | "right" } | null;
}

interface TextStyle {
  font?: string;
  align?: CanvasTextAlign;
  halo?: boolean;
}

function write(c: CanvasRenderingContext2D, say: string, x: number, y: number, size: number, color: string, { font = HAND, align = "center", halo }: TextStyle = {}): void {
  c.font = `700 ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  if (halo) {
    c.lineWidth = 3;
    c.lineJoin = "round";
    c.strokeStyle = INK;
    c.strokeText(say, x, y + 0.5);
  }
  c.fillStyle = color;
  c.fillText(say, x, y + 0.5);
}

export type Scene = ReturnType<typeof createScene>;

/** Dibuja la franja. No cambia nada del juego. */
export function createScene(canvas: HTMLCanvasElement, still: () => boolean) {
  const c = canvas.getContext("2d")!;
  const tiles = new Map<string, HTMLCanvasElement>();
  const stickers = new Stickers();
  // Todas las letras de la cinta, en un solo lienzo.
  const type = document.createElement("canvas");
  const cells = new Map<string, number>();
  const counter = document.createElement("canvas");
  let counterKey = "";
  let px = UNIT;
  let width = 0;
  let scroll = 0;
  /** De 0 a 1: la rama, el cordel y la horquilla asoman por detrás del tronco. */
  let up = 0;
  let last = 0;

  /** Ajusta el lienzo al ancho de la ventana y devuelve cuántas unidades caben. */
  function resize(): number {
    px = devicePixelRatio * UNIT;
    width = innerWidth / UNIT;
    canvas.width = Math.ceil(width * px);
    canvas.height = Math.ceil(H * px);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${H * UNIT}px`;
    tiles.clear();
    stickers.resize(px);
    cells.clear();
    type.width = Math.ceil(CELL.w * px) * CELL.columns;
    type.height = Math.ceil(CELL.h * px) * CELL.rows;
    counter.width = Math.ceil((SHELF_X + 4) * px);
    counter.height = Math.ceil((FLOOR - TOP + 24) * px);
    counterKey = "";
    return width;
  }

  const text = (say: string, x: number, y: number, size: number, color: string, style?: TextStyle): void => write(c, say, x, y, size, color, style);
  /** Un papel, pintado una vez para cada tamaño y color. */
  const paper = (x: number, y: number, w: number, h: number, seed: number, color: string, edge: string, line: number): void =>
    stickers.float(c, `papel ${w} ${h} ${seed} ${color} ${edge} ${line}`, [-w / 2 - 3, -h / 2 - 3, w + 6, h + 6], (pen) => scrap(pen, 0, 0, w, h, seed, color, edge, line), x, y);

  const widths = new Map<string, number>();
  const measure = (say: string, size: number): number => {
    const key = `${size} ${say}`;
    let known = widths.get(key);
    if (known === undefined) {
      if (widths.size > 500) widths.clear();
      c.font = `700 ${size}px ${HAND}`;
      known = c.measureText(say).width;
      widths.set(key, known);
    }
    return known;
  };

  /** Cada hueco se pinta una vez; los estantes se llenan en 20 saltos. */
  function tile(k: number, show: Show): HTMLCanvasElement {
    const published = k * HOLLOW === SHELF_X;
    const books = show.world.closing > 0 ? show.books.slice(0, -1) : show.books;
    const full = 0.12 + 0.84 * (Math.floor(Math.min(1, show.full) * FULL_STEPS) / FULL_STEPS);
    const key = published ? `libros ${books.length}` : `${k} ${full}`;
    const ready = tiles.get(key);
    if (ready) return ready;
    if (tiles.size > 60) tiles.clear();
    const fresh = document.createElement("canvas");
    fresh.width = Math.ceil(HOLLOW * px);
    fresh.height = Math.ceil((H - TOP + TILE_ROOM) * px);
    const pen = fresh.getContext("2d")!;
    pen.scale(px, px);
    pen.translate(0, TILE_ROOM - TOP);
    hollow(pen, k, full, published ? books.slice(-SHOWN_BOOKS) : undefined);
    tiles.set(key, fresh);
    return fresh;
  }

  const look = (show: Show, x: number, y: number): [number, number] => {
    const { world, view } = show;
    // Mientras alguien lee, todos le miran.
    const reader = world.monkeys[world.reader ?? -1];
    const target = reader ? { x: reader.x - view.cam, y: FLOOR - 36 } : view.mouse;
    if (target.y < -400) return [0, 0.3];
    const [dx, dy] = [target.x - x, target.y - y];
    const far = Math.hypot(dx, dy) || 1;
    const pull = Math.min(1, far / 30);
    return [(dx / far) * pull, (dy / far) * pull];
  };

  /** Oscurece lo ya dibujado, y nada más: la ventana es transparente. */
  function shade(paint: () => void): void {
    c.globalCompositeOperation = "source-atop";
    paint();
    c.globalCompositeOperation = "source-over";
  }

  function drawTrunk(show: Show, cam: number, t: number): void {
    const [from, to] = [Math.floor(cam / HOLLOW), Math.floor((cam + width) / HOLLOW)];
    const base = c.getTransform();
    for (let k = from; k <= to + 1; k++) {
      if (hash(k + 40) <= 0.25) continue;
      const paint = (pen: CanvasRenderingContext2D) => tuft(pen, 0, 0, k + 3, 0.95 + hash(k + 8) * 0.4);
      stickers.float(c, `mata ${k}`, [-30, -30, 60, 36], paint, k * HOLLOW - cam + (hash(k) - 0.5) * 10, topAt(k * HOLLOW) + 2, Math.sin(t * 1.2 + k) * 0.03);
    }
    c.setTransform(1, 0, 0, 1, 0, Math.round(base.f));
    for (let k = from; k <= to; k++) c.drawImage(tile(k, show), Math.round((k * HOLLOW - cam) * px), Math.round((TOP - TILE_ROOM) * px));
    c.setTransform(base);
  }

  /** Las compras se pintan aparte, unas pocas veces por segundo. */
  function drawShop(show: Show, cam: number, t: number): void {
    const press = show.hover?.type === "action" && show.hover.action === "press";
    const key = `${show.rung} ${press} ${Math.floor(t * SHOP_FPS)}`;
    const top = TOP - 22;
    if (key !== counterKey) {
      counterKey = key;
      const pen = counter.getContext("2d")!;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, counter.width, counter.height);
      pen.setTransform(px, 0, 0, px, 0, -top * px);
      shop(pen, FLOOR, t, show.rung, press);
    }
    c.drawImage(counter, -cam, top, counter.width / px, counter.height / px);
  }

  /** Compras, mesas y monos sentados, con la luz de sus lámparas. */
  function drawRoom(show: Show, cam: number, t: number): void {
    const { world } = show;
    const lights: Light[] = [];
    if (cam < SHELF_X) {
      drawShop(show, cam, t);
      lights.push(...SHOP_LIGHTS);
      // La cuenta va en la etiqueta del tintero. A saltos de ancho, para no pintar un papel por cifra.
      const x = PLACES.tinta.x + 18 - cam;
      paper(x, FLOOR - 9.4, Math.ceil((measure(show.ink, 11) + 13) / 4) * 4, 14.5, 5, "#fff3d6", INK, 0.9);
      text(show.ink, x, FLOOR - 9.2, 11, "#33409a");
    }
    c.save();
    c.translate(-cam, 0);
    for (const m of world.monkeys) {
      const x = homeOf(m.index) - 24;
      if (x - cam > width + 20 || x - cam < -PITCH - 20) continue;
      if (m.mode !== "desk") {
        const paint = (pen: CanvasRenderingContext2D) => {
          desk(pen, 0, 0);
          lamp(pen, 46, -12, []);
        };
        stickers.pin(c, "mesa sola", [-2, -30, 56, 32], paint, x, FLOOR);
        lights.push({ x: x + 42.6, y: FLOOR - 19, r: 30 });
        continue;
      }
      const reads = world.reader === m.index;
      seated(c, stickers, x, FLOOR, {
        i: m.index,
        t: t && t + m.index,
        mood: m.asleep ? "dormido" : m.frenzy > 0 ? "euforia" : "normal",
        look: look(show, x + 24 - cam, FLOOR - 34),
        typed: m.typed < 0.2,
        gold: m.gold && m.typed < 1.5,
        wave: (m.hop > 0 && m.frenzy <= 0) || reads,
        up: reads ? 5 : m.hop > 0 ? Math.sin(Math.min(1, m.hop / 0.5) * Math.PI) * 5 : 0,
      }, lights);
      if (reads) megaphone(c, x + 28, FLOOR - 33, t);
    }
    const spare = homeOf(world.monkeys.length) - 24;
    if (spare - cam < width) stickers.pin(c, "mesa vacía", [-2, -16, 56, 18], (pen) => desk(pen, 0, 0, true), spare, FLOOR);
    shade(() => {
      if (world.closing > 0) {
        // Se apagan las luces y vuelven al caer el libro.
        const dark = Math.min(1, (CLOSING_S - world.closing) / 0.5, world.closing / 0.4);
        c.fillStyle = `rgb(18 10 38 / ${(dark * 0.62).toFixed(3)})`;
        c.fillRect(cam, 0, width, H);
        return;
      }
      for (const { x, y, r } of lights) {
        stickers.float(c, `luz ${r}`, [-r, -r, r * 2, r * 2], (pen) => {
          const glow = pen.createRadialGradient(0, 0, 0, 0, 0, r);
          glow.addColorStop(0, "#ffdf9440");
          glow.addColorStop(0.45, "#ffc66a16");
          glow.addColorStop(1, "#ffb85000");
          pen.fillStyle = glow;
          pen.fillRect(-r, -r, r * 2, r * 2);
        }, x, y);
      }
    });
    c.restore();
  }

  function drawLoose({ world, books, view }: Show, cam: number, t: number): void {
    for (const f of world.fruit) banana(c, f.x - cam, f.y - 4, f.age < 0.6 ? f.age * 9 : 0.1);
    const { parrot: bird } = world;
    if (bird && !view.ducked) parrot(c, bird.x, topAt(bird.x + cam) + bird.y, t, bird.state === "comes" || (bird.state === "goes" && bird.wait < 0));
    for (const m of world.monkeys) {
      const x = m.x - cam;
      if (m.mode === "desk" || x < -40 || x > width + 40) continue;
      loose(c, m.index, x, m.y, m.mode === "leave" ? "walk" : m.mode, m.t, m.mode === "leave" ? 1 : m.vx);
      if (m.mode === "leave") suitcase(c, x + 13, m.y - 6 - Math.abs(Math.sin(m.t * 15)) * 1.4, m.index);
    }
    for (const b of world.balls) if (b.t > 0) stickers.float(c, "papel arrugado", [-5, -5, 10, 10], paperBall, b.x - cam, b.y, b.t * b.spin);
    const book = books.at(-1);
    if (world.closing > 0 && world.closing < BOOK_FALLS_S && book) {
      const fall = Math.min(1, (BOOK_FALLS_S - world.closing) / 0.5);
      const slot = slotOf(books.length - 1);
      const y = 40 + (slot.y - 40) * fall * fall;
      c.save();
      c.translate(slot.x - cam, y);
      c.rotate((1 - fall) * 2.4);
      shape(c, rounded(-4.6, -17, 9.2, 17, 2), book.color, 1);
      stroke(c, d("M-2.6 -13.6L2.6 -13.6M-2.6 -3.4L2.6 -3.4"), 1, "#fff1cf");
      c.restore();
    }
    world.bits.forEach((b, i) => {
      c.save();
      c.translate(b.x - cam, b.y);
      c.rotate(b.life * 9 + i);
      shape(c, ellipse(0, 0, 1.9, 1.1), b.color, 0.4);
      c.restore();
    });
  }

  /** Pega una letra de la cinta ya pintada: hay cientos en cada cuadro. */
  function glyph(ch: string, dark: boolean, x: number, y: number): void {
    const [w, h] = [Math.ceil(CELL.w * px), Math.ceil(CELL.h * px)];
    const key = `${ch}${dark}`;
    let cell = cells.get(key);
    const place = (n: number) => [(n % CELL.columns) * w, Math.floor(n / CELL.columns) * h] as const;
    if (cell === undefined) {
      cell = cells.size;
      cells.set(key, cell);
      const [left, top] = place(cell);
      const pen = type.getContext("2d")!;
      pen.save();
      pen.beginPath();
      pen.rect(left, top, w, h);
      pen.clip();
      pen.translate(left, top);
      pen.scale(px, px);
      write(pen, ch, CELL.w / 2, CELL.h / 2, 8.4, dark ? INK : "#75624c", { font: TYPE });
      pen.restore();
    }
    const [left, top] = place(cell);
    c.drawImage(type, left, top, w, h, x - CELL.w / 2, y - CELL.h / 2, w / px, h / px);
  }

  /** La cinta de papel, al borde de la pantalla, y la hierba que asoma por detrás. */
  function drawTape({ sheet, view }: Show, cam: number, t: number, now: number, dt: number): void {
    const top = (x: number) => FLOOR + 0.6 + Math.sin(x / 46 + t * 0.7) * 1.1;
    for (let k = Math.floor(cam / 23) - 1; k * 23 < cam + width + 20; k++) {
      if (hash(k + 70) < 0.45) continue;
      const x = k * 23 - cam + hash(k) * 12;
      const seed = ((k % BLADES) + BLADES) % BLADES;
      stickers.float(c, `hierba ${seed}`, [-7, -10, 14, 12], (pen) => {
        for (const j of [-1, 0, 1]) {
          stroke(pen, d(`M${j * 1.4} 0Q${j * 2} -4 ${j * 3.4} ${-5.4 - hash(seed + j) * 3}`), 1.1, j ? "#5f9a52" : "#86bd63", 0.5);
        }
      }, x, top(x) + 1, Math.sin(t * 1.4 + k) * 0.09);
    }
    const ribbon = new Path2D();
    ribbon.moveTo(-4, H + 4);
    for (let x = -4; x <= width + 6; x += 6) ribbon.lineTo(x, top(x));
    ribbon.lineTo(width + 6, H + 4);
    ribbon.closePath();
    shape(c, ribbon, "#f7ead0", 1.1);

    // Despierta se desliza; en reposo avanza a golpes, como el carro de una máquina.
    const behind = sheet.total - scroll;
    scroll = !t || !view.awake || behind > 40 ? sheet.total : scroll + behind * Math.min(1, dt * 4);
    const letters = sheet.letters(Math.ceil(width / LETTER) + 4, now);
    for (let i = 0; i < letters.length; i++) {
      const { ch, state } = letters[i]!;
      if (ch === " ") continue;
      const x = width - 8 - (scroll - 1 - (sheet.total - letters.length + i)) * LETTER;
      const y = top(x) + 5.4;
      if (state === "golden" || state === "lit") {
        c.fillStyle = state === "golden" ? "#ffcf4a" : "#bfe6b4";
        c.beginPath();
        c.ellipse(x, y, 3.6, 4.1, 0, 0, 7);
        c.fill();
      }
      glyph(ch, state !== "", x, y);
    }
  }

  // --- Lo que cuelga ---

  const isOver = ({ hover }: Show, action: Action): boolean => hover?.type === "action" && hover.action === action;
  const clip = (x: number, y: number, turn: number, size = 1): void => {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    stickers.float(c, "pinza", [-4, -6, 8, 12], peg, 0, 0, turn);
    c.restore();
  };

  /** La rama con sus cosas y la horquilla: asoman por detrás del tronco. */
  function drawBranch(show: Show, at: Things, t: number): void {
    const { hand, bananas, world } = show;
    const sway = (speed: number, phase: number, much: number) => t && Math.sin(t * speed + phase) * much;
    const over = isOver(show, "bananas");
    c.save();
    c.translate((up - 1) * (at.tip + 20), 0);
    stickers.pin(c, `rama ${at.tip}`, [-2, BRANCH_Y - 26, at.tip + 16, 36], (pen) => branch(pen, BRANCH_Y, at.tip), 0, 0);
    stickers.float(c, `racimo ${bananas}`, [-17, -4, 34, 34], (pen) => bunch(pen, bananas), at.bunch.x, at.bunch.y, sway(1.4, 0, 0.05) + (over ? sway(9, 0, 0.05) : 0));
    const length = 21 + Math.round(hand?.kind === "duck" ? hand.pull : 0);
    const pulled = isOver(show, "duck") || hand?.kind === "duck";
    stickers.float(c, `cuerda ${length} ${pulled}`, [-7, -2, 14, length + 16], (pen) => rope(pen, length, pulled), at.rope.x, at.rope.y, sway(1.1, 2, 0.04));
    const read = isOver(show, "album");
    c.translate(at.book.x, at.book.y);
    c.scale(1 + world.bump * 0.18, 1 + world.bump * 0.18);
    stickers.float(c, `libro ${read}`, [-14, -2, 29, 46], (pen) => book(pen, read), 0, 0, sway(1.2, 4, 0.04));
    c.restore();
    const deep = TOP + 10 - LINE_Y;
    stickers.float(c, "horquilla", [-11, -14, 28, deep + 16], (pen) => fork(pen, deep), at.post, LINE_Y + (1 - up) * 90);
  }

  /** El cordel con su frase y la campanilla. */
  function drawLine(show: Show, at: Things, t: number): void {
    const { line, world, hand } = show;
    const swing = (x: number) => Math.sin(((x - at.tip) / (at.post - at.tip)) * Math.PI) * (t && Math.sin(t * 22) * world.shake * 1.6);
    c.save();
    c.globalAlpha = up;
    c.translate(0, (1 - up) * 60);
    const cord = new Path2D();
    cord.moveTo(at.tip - 3, BRANCH_Y - 7);
    for (let x = at.tip + 4; x <= at.post - 5; x += 6) cord.lineTo(x, sag(at, x) + swing(x));
    cord.lineTo(at.post - 5, LINE_Y);
    stroke(c, cord, 1.2, "#e8d3a2", 0.55);
    if (!line.kept || line.phase === "done") for (const piece of at.pieces) drawPiece(show, at, piece, t, swing(piece.x));
    const pull = Math.round(hand?.kind === "pull" ? hand.pull : 0);
    const rung = isOver(show, "pull") || hand?.kind === "pull";
    stickers.float(c, `campana ${pull} ${line.ready} ${rung}`, [-14, -5, 28, 40 + pull], (pen) => bell(pen, pull, line.ready, rung), at.bell.x, at.bell.y, t && Math.sin(t * 24) * world.ring * 0.35);
    if (line.phase === "done" && !line.kept && line.t > 0.5) {
      const { x, y, w, h } = at.keep;
      const over = isOver(show, "keep");
      paper(x + w / 2, y + h / 2, w, h, 11, "#ffd766", over ? "#d65a45" : INK, over ? 1.6 : 1);
      text("Guardar en el libro", x + w / 2, y + h / 2, 9, INK);
    }
    c.restore();
  }

  /** Un trozo de la frase: cartel, hueco o palabra colgada. */
  function drawPiece({ line, hover }: Show, at: Things, piece: Piece, t: number, swing: number): void {
    const { gap, w, h } = piece;
    const hung = gap === null ? null : line.hung[gap] ?? null;
    // La palabra llega volando desde donde se cazó; la frase guardada se va al libro.
    const flown = hung && t ? Math.min(1, hung.age / 0.32) : 1;
    const near = 1 - (1 - flown) ** 3;
    const away = line.kept ? Math.min(1, line.t / 0.6) ** 2 : 0;
    let { x, y } = piece;
    if (hung && flown < 1) {
      x = hung.from.x + (x - hung.from.x) * near;
      y = hung.from.y + (y - hung.from.y) * near - Math.sin(flown * Math.PI) * 10;
    }
    x += (at.book.x - x) * away;
    y += (at.book.y + 22 - y) * away;
    const lit = line.lit === piece.part;
    const over = gap !== null && hover?.type === "gap" && hover.gap === gap;
    const seed = piece.text.length * 7 + piece.part * 5;
    c.save();
    c.globalAlpha *= 1 - line.gone;
    c.translate(x, y + swing - line.gone * 14);
    c.rotate((hash(seed) - 0.5) * 0.05 + (t && Math.sin(t * 1.5 + piece.part * 1.7) * 0.018));
    const scale = (lit ? 1.14 : 1) * (1 - away * 0.8);
    c.scale(scale, scale);
    const { size } = at;
    stickers.float(c, `cartel ${piece.text} ${hung !== null} ${size.toFixed(3)} ${lit} ${over}`, [-w / 2 - 3, -h / 2 - 3, w + 6, h + 7], (pen) => {
      if (gap !== null && !hung) {
        const box = rounded(-w / 2, -h / 2, w, h, 4);
        pen.fillStyle = "#fffaf0f2";
        pen.fill(box);
        pen.setLineDash([3.2, 2.4]);
        stroke(pen, box, 1.1, "#9a5a3c");
        write(pen, piece.text, 0, 0, HINT_SIZE * size, "#8a4a30");
        return;
      }
      scrap(pen, 0.7, 1.5, w, h, seed, "#2b161338", "#0000", 0);
      scrap(pen, 0, 0, w, h, seed, lit ? "#ffe99a" : hung ? "#ffd766" : "#fff3d6", over ? "#d65a45" : INK, over ? 1.6 : 1);
      write(pen, piece.text, 0, 0, (hung ? WORD_SIZE : CARD_SIZE) * size, INK, { font: hung ? TYPE : HAND });
    }, 0, 0);
    if (flown >= 1 && !away) for (const u of w > 40 ? [-w / 2 + 7, w / 2 - 7] : [0]) clip(u, -h / 2 - 1.2, (hash(seed + u) - 0.5) * 0.3, Math.min(1, size));
    c.restore();
  }

  /** El poste con flechas y la cuenta de la tinta, si las compras quedan lejos. */
  function drawAway(show: Show, at: Things): void {
    for (const [box, action, say] of [[at.home, "home", "Compras"], [at.toPress, "toPress", "Publicar"]] as const) {
      if (!box) continue;
      const over = isOver(show, action);
      stickers.pin(c, `poste ${say} ${over}`, [-2, -2, 50, 36], (pen) => {
        signpost(pen, action === "toPress", over);
        write(pen, say, 26, 8, 8.4, INK);
      }, box.x, box.y);
    }
    if (!at.figure) return;
    const { x, y } = at.figure;
    stickers.float(c, "gota suelta", [-7, -8, 14, 16], (pen) => drop(pen, 0, 0, 1.2, "#5a6be0"), x, y);
    text(show.ink, x + 8, y, 12, "#fff3d6", { align: "left", halo: true });
  }

  function drawBubbles(show: Show, cam: number, t: number): void {
    const { world, view, hover, line } = show;
    if (!view.awake) return;
    for (const b of world.bubbles) {
      const over = hover?.type === "bubble" && hover.bubble === b;
      const gold = b.text.length >= GOLDEN_LENGTH;
      const seed = b.text.length * 13 + b.lane * 7 + b.text.charCodeAt(0);
      const grow = (t ? Math.min(1, 0.2 + b.age * 5) : 1) * (over ? 1.12 : 1);
      c.save();
      c.globalAlpha = Math.min(1, Math.max(0, (BUBBLE_LIFE - b.age) / 0.7));
      c.translate(b.x - cam, b.y + (t && Math.sin(t * 2 + b.x) * 0.9));
      c.rotate((hash(seed) - 0.5) * 0.12 + (t && Math.sin(t * 1.6 + seed) * 0.02));
      c.scale(grow, grow);
      // Las que copian de la lista de la lora van en papel verde.
      const color = b.copied ? "#dff3cf" : gold ? "#ffd766" : "#fffaf0";
      stickers.float(c, `palabra ${b.text} ${b.copied} ${over}`, [-b.width / 2 - 2, -9, b.width + 5, 19], (pen) => {
        scrap(pen, 0.6, 1.4, b.width, 13, seed, "#2b161340", "#0000", 0);
        scrap(pen, 0, 0, b.width, 13, seed, color, over ? "#d65a45" : gold ? "#a86f16" : "#6b4a3a", over ? 1.5 : 0.9);
        write(pen, b.text, 0, 0, 9.4, INK, { font: TYPE });
      }, 0, 0);
      // La pinza dice que sirve para la frase.
      if (line.fits(b.text) !== null) clip(b.width / 2 - 5, -6.6, 0.22);
      c.restore();
    }
  }

  const LOOKS = {
    paper: ["#fff3d6", INK],
    gold: ["#ffd766", INK],
    wood: ["#6b4636", "#ffe9c4"],
    round: ["#6b4636", "#ffe9c4"],
  } as const;

  function drawSign(sign: Sign, show: Show): void {
    const { x, y, w, h, look: style, size } = sign;
    const [color, ink] = LOOKS[style];
    const over = sign.action !== null && show.hover?.type === "action" && show.hover.action === sign.action;
    const [edge, line] = [over ? "#d65a45" : INK, over ? 1.6 : 1.05];
    const [mx, my] = [x + w / 2, y + h / 2];
    if (style === "round") {
      shape(c, ellipse(mx, my, w / 2), color, line, edge);
      const way = sign.action === "left" ? -1 : 1;
      shape(c, d(`M${mx - 2.6 * way} ${my - 4.4}L${mx + 4 * way} ${my}L${mx - 2.6 * way} ${my + 4.4}Z`), ink, 0);
      return;
    }
    paper(mx, my, w, h, Math.round(w * 3 + size), color, edge, line);
    let left = x + 6;
    if (sign.icon === "drop") {
      const [far, big, ink] = size > 10 ? [10, 1.25, "#5a6be0"] : [7.6, 0.85, style === "wood" ? "#a7a4d6" : "#5a6be0"];
      stickers.float(c, `gota ${big} ${ink}`, [-7, -8, 14, 16], (pen) => drop(pen, 0, 0, big, ink), x + far, my);
      left = x + (size > 10 ? 18 : 13);
    } else if (sign.icon === "scissors") {
      stickers.float(c, "tijeras", [2, -8, 17, 16], (pen) => {
        stroke(pen, d("M9 2L15 -4.4M9 -2L15 4.4"), 1.2, "#8a98a8", 0.4);
        for (const s of [-1, 1]) stroke(pen, ellipse(7, s * 3, 2.1), 1.1, "#c9533f", 0.3);
      }, x, my);
      left = x + 20;
    }
    text(sign.text, left, my, size, ink, { align: "left" });
    if (sign.extra) text(sign.extra, x + w - 5, my, size, "#5a4bb0", { align: "right" });
  }

  function drawCard({ title, text: say, x, side }: NonNullable<Show["card"]>): void {
    const y = TOP - 33;
    const w = Math.ceil(Math.max(measure(title, 10), measure(say, 8.8)) + 18);
    const mid = side ? x + (side === "left" ? w / 2 : -w / 2) : x;
    const mx = Math.max(w / 2 + 3, Math.min(width - w / 2 - 3, mid));
    paper(mx, y, w, 27, 17, "#fffaf0", INK, 1.1);
    text(title, mx, y - 6, 10, INK);
    text(say, mx, y + 5.6, 8.8, "#5d4437");
  }

  function drawOrder(show: Show): void {
    const box = orderBox(show);
    if (!box) return;
    const { x, y, w, h } = box;
    const mx = x + w / 2;
    const bottom = y + h;
    // El pico sale de encima de la lora, aunque el globo esté corrido.
    const beak = Math.max(x + 10, Math.min(x + w - 10, show.world.parrot?.x ?? mx));
    shape(c, d(`M${beak - 5} ${bottom - 1}C${beak - 3} ${bottom + 4} ${beak - 3} ${bottom + 6} ${beak - 5} ${bottom + 8}C${beak + 1} ${bottom + 6} ${beak + 4} ${bottom + 3} ${beak + 5} ${bottom - 1}Z`), "#fffaf0", 1.1);
    paper(mx, y + h / 2, w, h, 31, "#fffaf0", INK, 1.1);
    c.fillStyle = "#fffaf0";
    c.fillRect(beak - 4.4, bottom - 2.4, 8.8, 2.6);
    const { order } = show;
    if (!order || show.world.parrot?.say) {
      text(box.text, mx, y + h / 2, 10, INK);
      return;
    }
    text(box.text, mx, y + h / 2 - 5.4, 10, INK);
    for (let i = 0; i < ORDER.words; i++) {
      const [dx, dy] = [mx - 13 + i * 13, y + h / 2 + 6.4];
      shape(c, ellipse(dx, dy, 4), i < order.got ? "#5fbf6a" : "#eadcc0", 0.8);
      if (i < order.got) stroke(c, d(`M${dx - 2} ${dy + 0.2}L${dx - 0.4} ${dy + 1.8}L${dx + 2.2} ${dy - 1.8}`), 1.3, "#fff");
      else if (i === order.got) {
        // El reloj del encargo se va vaciando.
        const pie = new Path2D();
        pie.moveTo(dx, dy);
        pie.arc(dx, dy, 3.4, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * order.left) / ORDER.lasts);
        pie.closePath();
        shape(c, pie, "#e2a93f", 0);
      }
    }
  }

  function draw(now: number, show: Show): void {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const { view, world } = show;
    const t = still() ? 0 : now / 1000;
    const cam = Math.round(view.cam * px) / px;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(px, 0, 0, px, 0, view.drop * px);
    const shown = view.awake && view.drop === 0 && world.closing <= 0;
    up = still() ? Number(shown) : up + (Number(shown) - up) * Math.min(1, dt * 9);
    if (up < 0.01) up = 0;
    const things = up ? thingsOf(show) : null;
    if (things) drawBranch(show, things, t);
    drawTrunk(show, cam, t);
    drawRoom(show, cam, t);
    drawLoose(show, cam, t);
    drawTape(show, cam, t, now, dt);
    if (view.drop === 0) {
      for (const m of world.monkeys) {
        const x = m.x - cam;
        if (!m.asleep || m.mode !== "desk" || x < -20 || x > width + 20) continue;
        for (let j = 0; j < 3; j++) {
          const up = (t * 0.5 + j / 3) % 1;
          c.globalAlpha = Math.max(0.05, Math.sin(up * Math.PI));
          // Pintada y escalada: con un tamaño de letra nuevo en cada cuadro, la memoria crecería sin parar.
          const size = (7 + up * 4) / 11;
          c.save();
          c.translate(x + 13 + up * 7, FLOOR - 40 - up * 15);
          c.scale(size, size);
          stickers.float(c, "z", [-7, -8, 14, 16], (pen) => write(pen, "z", 0, 0, 11, "#dcebff", { halo: true }), 0, 0);
          c.restore();
        }
      }
      c.globalAlpha = 1;
      drawBubbles(show, cam, t);
      if (things) drawLine(show, things, t);
      if (things && shown) drawAway(show, things);
      for (const sign of signs(show)) drawSign(sign, show);
      // El ladrón pasa por delante de los precios.
      const { thief } = world;
      if (thief) raccoon(c, thief.x, topAt(thief.x + cam) + thief.y, now / 1000, thief.dir, thief.caught);
      if (view.awake && show.card) drawCard(show.card);
      if (view.awake && show.streak > 1) text(`Racha ×${show.streak}`, width - 44, TOP - 66, 12 + show.streak, "#ffd766", { halo: true });
      drawOrder(show);
      const { hand } = show;
      if (hand?.kind === "banana") banana(c, hand.x, hand.y, 0.2 + (t && Math.sin(t * 8) * 0.1), 1.25);
    }
    for (const n of world.notes) {
      c.globalAlpha = Math.min(1, (NOTE_LIFE - n.age) * 3);
      text(n.text, n.x - cam, n.y - n.age * 14, n.big ? 13 : 10, n.color, { halo: true });
    }
    c.globalAlpha = 1;
  }

  return { resize, draw, measure };
}
