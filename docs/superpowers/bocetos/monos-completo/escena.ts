/** Pinta el boceto con los dibujos de la app y los nuevos. */
import { banana, parrot } from "../../../../games/monos/src/art-animals.ts";
import { desk, lamp, loose, seated } from "../../../../games/monos/src/art-monkey.ts";
import { shop, SHOP_LIGHTS } from "../../../../games/monos/src/art-shop.ts";
import { hollow, tuft } from "../../../../games/monos/src/art-trunk.ts";
import { FLOOR, H, HOLLOW, homeOf, maxCam, PITCH, PLACES, SHELF_X, TOP, topAt, UNIT } from "../../../../games/monos/src/layout.ts";
import { at, d, drop, ellipse, hash, INK, rounded, scrap, shape, stroke, type Light, type Pen } from "../../../../games/monos/src/pen.ts";
import { Stickers } from "../../../../games/monos/src/stickers.ts";
import { BUBBLE_H, BUBBLE_LIFE, NOTE_LIFE, perchOf, type Box, type Bubble, type Walker } from "../../../../games/monos/src/world.ts";
import * as A from "./dibujos.ts";
import { HINT } from "./frases.ts";
import { BRANCH_Y, JOB_X, LINE_Y, TALL, WARES, type Id, type Juego } from "./juego.ts";

const TYPE = '"Courier Prime", "Courier New", monospace', HAND = 'Grandstander, "Segoe Print", cursive';
const IDS: Id[] = ["escritura", "cafe", "tinta", "mono"];
const inside = (b: Box, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
const mid = (x: number, y: number, w: number, h: number): Box => ({ x: x - w / 2, y: y - h / 2, w, h });
export const short = (n: number) => (n < 1000 ? String(Math.floor(n)) : n < 1e6 ? `${(n / 1000).toFixed(n < 1e5 ? 1 : 0).replace(".", ",")} K` : `${(n / 1e6).toFixed(1).replace(".", ",")} M`);
export const THEME_ASK: Record<string, string> = { animal: "Quiero 3 animales", comida: "Quiero 3 cosas de comer", color: "Quiero 3 colores", insulto: "Quiero 3 insultos de abuela" };

export interface Piece { x: number; w: number; text: string; gap: number | null }
export type Target =
  | { type: "bubble"; bubble: Bubble } | { type: "monkey"; monkey: Walker } | { type: "ware"; id: Id } | { type: "gap"; gap: number }
  | { type: "bananas" | "rope" | "book" | "bell" | "keep" | "home" | "left" | "right" | "bucket" | "mango" | "ink" | "trunk" | "raise" };

export function createScene(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!, stickers = new Stickers(), tiles = new Map<string, HTMLCanvasElement>(), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let px: number = UNIT, width = 0, scroll = 0, last = 0;

  function resize(w: number): number {
    px = devicePixelRatio * UNIT;
    width = w / UNIT;
    canvas.width = Math.ceil(width * px);
    canvas.height = Math.ceil(H * px);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${H * UNIT}px`;
    tiles.clear();
    stickers.resize(px);
    return width;
  }
  function text(say: string, x: number, y: number, size: number, color: string, { font = HAND, align = "center" as CanvasTextAlign, halo = false } = {}, pen: Pen = c) {
    pen.font = `700 ${size}px ${font}`;
    pen.textAlign = align;
    pen.textBaseline = "middle";
    if (halo) { pen.lineWidth = 3; pen.lineJoin = "round"; pen.strokeStyle = INK; pen.strokeText(say, x, y + 0.5); }
    pen.fillStyle = color;
    pen.fillText(say, x, y + 0.5);
  }
  const measure = (say: string, size: number, font = HAND) => { c.font = `700 ${size}px ${font}`; return c.measureText(say).width; };

  // --- Dónde está cada cosa ---
  function places(j: Juego) {
    const { view, world } = j, cam = view.cam, tight = width < 800 ? 0.8 : 1;
    const tip = 152 * tight, post = perchOf(width) - 76;
    const from = tip + 6, to = post - 24;
    // La frase, centrada en el cordel y encogida si hace falta.
    const raw: { text: string; gap: number | null; w: number }[] = [];
    const { cards, gaps, pre, post: tail } = j.line.frame;
    // La que abre la frase lleva mayúscula.
    const first = (word: string, i: number) => (i || cards[0] ? word : word[0]!.toUpperCase() + word.slice(1));
    cards.forEach((card, i) => {
      if (card) raw.push({ text: card, gap: null, w: measure(card, 10.4) + 11 });
      if (i < gaps.length) { const hung = j.line.hung[i], hint = HINT[gaps[i]!], word = hung && pre[i] + first(hung.word, i) + tail[i]; raw.push({ text: word ?? hint, gap: i, w: word ? measure(word, 10.6, TYPE) + 13 : Math.max(44, measure(hint, 8.2) + 14) }); }
    });
    const GAP = 3.5, total = raw.reduce((s, p) => s + p.w + GAP, -GAP), size = Math.min(1.14, (to - from) / total);
    let x = (from + to) / 2 - (total * size) / 2;
    const pieces: Piece[] = raw.map((p) => { const piece = { x: x + (p.w * size) / 2, w: p.w * size, text: p.text, gap: p.gap }; x += (p.w + GAP) * size; return piece; });
    const sag = (u: number) => { const k = Math.max(0, Math.min(1, (u - tip) / (post - tip))); return LINE_Y + 3.4 * (1 - k) + Math.sin(k * Math.PI) * 5; };
    // El mango cuelga sobre el escritorio más cercano a la orilla.
    const seat = Math.round((width - 84 + cam - homeOf(0)) / PITCH), mango = homeOf(Math.max(0, seat)) - cam;
    const prices = IDS.map((id) => { const place = PLACES[id], label = short(j.cost(id)), w = Math.ceil(measure(label, 9) / 2) * 2 + 20; return { id, label, ...mid(Math.max(w / 2 + 2, place.x + place.w / 2 - cam), TOP - 9, w, 14), seen: place.x + place.w - cam > 14 }; });
    for (let i = prices.length - 2; i >= 0; i--) prices[i]!.x = Math.min(prices[i]!.x, prices[i + 1]!.x - prices[i]!.w - 2);
    return {
      tip, post, pieces, size, sag, mango,
      prices: prices.filter((p) => p.seen && p.x >= 0),
      bunch: { x: 33 * tight, y: BRANCH_Y }, rope: { x: 80 * tight, y: BRANCH_Y }, book: { x: 118 * tight, y: BRANCH_Y - 3 },
      bell: { x: post - 11, y: LINE_Y + 1 }, keep: mid((from + to) / 2, LINE_Y + 36, 92, 15),
      home: cam > 60, left: cam > 4, right: cam < maxCam(world.monkeys.length, width) - 4,
    };
  }
  type Places = ReturnType<typeof places>;

  /** Zonas que ninguna palabra debe tapar. */
  function busy(j: Juego): Box[] {
    const p = places(j), out: Box[] = [...p.prices, { x: 0, y: BRANCH_Y - 8, w: p.tip, h: 48 }, { x: p.bell.x - 10, y: LINE_Y, w: 34, h: 36 }, { x: p.mango - 14, y: LINE_Y - 6, w: width - p.mango + 20, h: 40 }];
    if (j.world.parrot) out.push({ x: perchOf(width) - 84, y: TOP - 72, w: 168, h: 72 });
    if (j.tower) out.push({ x: homeOf(j.tower.base) - j.view.cam - 22, y: LINE_Y, w: 44, h: H - LINE_Y });
    const { from, to } = j.zone();
    if (j.cloud) out.push({ x: from - 20, y: TOP - 72, w: to - from + 40, h: 72 });
    return out;
  }

  function targetAt(j: Juego, x: number, y: number): Target | null {
    const { view, world } = j, cam = view.cam, trunk = view.overTrunk(x, y);
    if (view.ducked) return trunk ? { type: "raise" } : null;
    if (view.awake) {
      const p = places(j);
      if (j.bucket && inside(mid(j.bucket.x, topAt(j.bucket.x + cam) - 10, 26, 34), x, y)) return { type: "bucket" };
      if (inside(mid(p.bell.x, p.bell.y + 16, 22, 38), x, y)) return { type: "bell" };
      if (j.line.phase === "done" && !j.line.kept && (inside(p.keep, x, y) || p.pieces.some((q) => inside(mid(q.x, p.sag(q.x) + 9, q.w, 17), x, y)))) return { type: "keep" };
      const piece = p.pieces.find((q) => inside(mid(q.x, p.sag(q.x) + 9, q.w, 17), x, y));
      if (piece) return piece.gap !== null && j.line.hung[piece.gap] && j.line.phase === "open" ? { type: "gap", gap: piece.gap } : { type: "trunk" };
      if (inside(mid(p.rope.x, p.rope.y + 19, 16, 38), x, y)) return { type: "rope" };
      if (inside(mid(p.book.x, p.book.y + 22, 27, 34), x, y)) return { type: "book" };
      if (inside(mid(p.bunch.x, p.bunch.y + 16, A.BUNCH.w, A.BUNCH.h + 8), x, y)) return { type: "bananas" };
      if (p.home && inside({ x: 6, y: TOP - 28, w: 48, h: 20 }, x, y)) return { type: "home" };
      const price = p.prices.find((q) => inside(q, x, y));
      if (price) return { type: "ware", id: price.id };
      if (p.left && Math.hypot(x - 13, y - TOP - 29) < 10) return { type: "left" };
      if (p.right && Math.hypot(x - width + 13, y - TOP - 29) < 10) return { type: "right" };
      const bubble = world.bubbles.filter((b) => inside(mid(b.x - cam, b.y, b.width, BUBBLE_H), x, y)).at(-1);
      if (bubble) return { type: "bubble", bubble };
      if (inside(mid(p.mango, LINE_Y + 10, 20, 26), x, y)) return { type: "mango" };
    }
    const u = x + cam;
    const monkey = [...world.monkeys].reverse().find((m) => !["desk", "held", "leave"].includes(m.mode) && Math.abs(m.x - u) < 13 && y > m.y - 42 && y < m.y) ??
      world.monkeys.find((m) => m.mode === "desk" && Math.abs(m.x - u) < 13 && y > FLOOR - 46 && y < FLOOR - 12 && trunk);
    if (monkey) return { type: "monkey", monkey };
    if (!trunk) return null;
    if (Math.abs(u - PLACES.tinta.x - 18) < 25 && y > FLOOR - 19) return { type: "ink" };
    for (const id of IDS) { const place = PLACES[id]; if (u >= place.x - 3 && u <= place.x + place.w + 3) return { type: "ware", id }; }
    return { type: "trunk" };
  }

  // --- Lo de siempre ---
  const SPINES = ["#e2a93f", "#35607f", "#e58a6d", "#3f6b3d", "#b7a3cf"].map((color, i) => ({ title: "", color, ink: "#fff", height: 104 + i * 8 }));
  function tile(k: number, start: boolean): HTMLCanvasElement {
    const shelf = k * HOLLOW === SHELF_X, key = `${k} ${start}`, ready = tiles.get(key);
    if (ready) return ready;
    const fresh = document.createElement("canvas");
    fresh.width = Math.ceil(HOLLOW * px);
    fresh.height = Math.ceil((H - TOP + 20) * px);
    const pen = fresh.getContext("2d")!;
    pen.scale(px, px);
    pen.translate(0, 20 - TOP);
    hollow(pen, k, start ? 0.14 : 0.6, shelf ? (start ? [] : SPINES) : undefined);
    tiles.set(key, fresh);
    return fresh;
  }
  function drawTrunk(j: Juego, cam: number, t: number) {
    const [a, b] = [Math.floor(cam / HOLLOW), Math.floor((cam + width) / HOLLOW)];
    for (let k = a; k <= b + 1; k++) if (hash(k + 40) > 0.25) stickers.float(c, `mata ${k}`, [-30, -30, 60, 36], (pen) => tuft(pen, 0, 0, k + 3, 0.95 + hash(k + 8) * 0.4), k * HOLLOW - cam + (hash(k) - 0.5) * 10, topAt(k * HOLLOW) + 2, Math.sin(t * 1.2 + k) * 0.03);
    const base = c.getTransform();
    c.setTransform(1, 0, 0, 1, 0, Math.round(base.f));
    for (let k = a; k <= b; k++) c.drawImage(tile(k, j.start), Math.round((k * HOLLOW - cam) * px), Math.round((TOP - 20) * px));
    c.setTransform(base);
  }
  const look = (j: Juego, x: number, y: number): [number, number] => {
    // Mientras alguien lee, todos le miran.
    const who = j.reader && j.world.monkeys[j.reader.index], [mx, my] = who ? [who.x - j.view.cam, FLOOR - 36] : [j.view.mouse.x, j.view.mouse.y];
    if (my < -400) return [0, 0.3];
    const [dx, dy] = [mx - x, my - y], far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 30);
    return [(dx / far) * pull, (dy / far) * pull];
  };
  function drawRoom(j: Juego, cam: number, t: number) {
    const { world, view } = j, lights: Light[] = [];
    c.save();
    c.translate(-cam, 0);
    if (cam < SHELF_X) {
      shop(c, FLOOR, t, j.level.escritura + 1, false);
      lights.push(...SHOP_LIGHTS);
      // La cuenta de la tinta va en la etiqueta del tintero.
      const n = short(j.ink), w = measure(n, 11) + 13, x = PLACES.tinta.x + 18;
      scrap(c, x, FLOOR - 9.4, w, 14.5, 5, "#fff3d6", INK, 0.9);
      text(n, x, FLOOR - 9.2, 11, "#33409a");
    }
    if (j.tower) j.tower.up.map((i) => world.monkeys[i]!).reverse().forEach((m, k) => loose(c, m.index, m.x + (t && Math.sin(t * 2.2 + m.y) * (FLOOR - m.y) * 0.022), m.y, k ? "walk" : "held", k ? 0 : t * 0.35, 0));
    for (const m of world.monkeys) {
      const x = homeOf(m.index) - 24;
      if (x - cam > width + 20 || x - cam < -PITCH - 20) continue;
      if (m.mode !== "desk") {
        stickers.pin(c, "mesa sola", [-2, -30, 56, 32], (pen) => { desk(pen, 0, 0); lamp(pen, 46, -12, []); }, x, FLOOR);
        lights.push({ x: x + 42.6, y: FLOOR - 19, r: 30 });
        continue;
      }
      const reads = j.reader?.index === m.index;
      seated(c, stickers, x, FLOOR, {
        i: m.index, t: t && t + m.index, mood: m.asleep ? "dormido" : m.frenzy > 0 ? "euforia" : "normal", look: look(j, x + 24 - cam, FLOOR - 34),
        typed: m.typed < 0.2, gold: m.gold && m.typed < 1.5, wave: (m.hop > 0 && m.frenzy <= 0) || reads, up: reads ? 5 : m.hop > 0 ? Math.sin(Math.min(1, m.hop / 0.5) * Math.PI) * 5 : 0,
      }, lights);
      if (reads) A.megaphone(c, x + 28, FLOOR - 33, t);
    }
    const spare = homeOf(world.monkeys.length) - 24;
    if (spare - cam < width) stickers.pin(c, "mesa vacía", [-2, -16, 56, 18], (pen) => desk(pen, 0, 0, true), spare, FLOOR);
    c.globalCompositeOperation = "source-atop";
    for (const { x, y, r } of lights) stickers.float(c, `luz ${r}`, [-r, -r, r * 2, r * 2], (pen) => { const g = pen.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, "#ffdf9440"); g.addColorStop(0.45, "#ffc66a16"); g.addColorStop(1, "#ffb85000"); pen.fillStyle = g; pen.fillRect(-r, -r, r * 2, r * 2); }, x, y);
    c.globalCompositeOperation = "source-over";
    if (j.job !== null) {
      const m = world.monkeys[j.job]!, busyTray = j.trayIn < 4;
      loose(c, m.index, m.x, m.y, "walk", 0, 0.01);
      A.waiter(c, m.x, m.y);
      A.tray(c, m.x + 13, m.y - 18 - (j.trayIn < 0.5 ? (0.5 - j.trayIn) * 20 : 0), busyTray);
    }
    c.restore();
    void view;
  }
  function drawTape(j: Juego, cam: number, t: number, now: number, dt: number) {
    const { sheet, view } = j, top = (x: number) => FLOOR + 0.6 + Math.sin(x / 46 + t * 0.7) * 1.1, ribbon = new Path2D();
    for (let k = Math.floor(cam / 23) - 1; k * 23 < cam + width + 20; k++) {
      if (hash(k + 70) < 0.45) continue;
      const x = k * 23 - cam + hash(k) * 12, seed = ((k % 9) + 9) % 9;
      stickers.float(c, `hierba ${seed}`, [-7, -10, 14, 12], (pen) => { for (const i of [-1, 0, 1]) stroke(pen, d(`M${i * 1.4} 0Q${i * 2} -4 ${i * 3.4} ${-5.4 - hash(seed + i) * 3}`), 1.1, i ? "#5f9a52" : "#86bd63", 0.5); }, x, top(x) + 1, Math.sin(t * 1.4 + k) * 0.09);
    }
    ribbon.moveTo(-4, H + 4);
    for (let x = -4; x <= width + 6; x += 6) ribbon.lineTo(x, top(x));
    ribbon.lineTo(width + 6, H + 4);
    ribbon.closePath();
    shape(c, ribbon, "#f7ead0", 1.1);
    const behind = sheet.total - scroll;
    scroll = !t || !view.awake || behind > 40 ? sheet.total : scroll + behind * Math.min(1, dt * 4);
    const letters = sheet.letters(Math.ceil(width / 5) + 4, now);
    letters.forEach(({ ch, state }, i) => {
      if (ch === " ") return;
      const x = width - 8 - (scroll - 1 - (sheet.total - letters.length + i)) * 5, y = top(x) + 5.4;
      if (state === "golden" || state === "lit") { c.fillStyle = state === "golden" ? "#ffcf4a" : "#bfe6b4"; c.fill(ellipse(x, y, 3.6, 4.1)); }
      stickers.float(c, `letra ${ch}${state !== ""}`, [-4, -6, 8, 12], (pen) => text(ch, 0, 0, 8.4, state !== "" ? INK : "#75624c", { font: TYPE }, pen), x, y);
    });
  }

  // --- Lo nuevo ---
  function paper(x: number, y: number, w: number, h: number, seed: number, color: string, edge = INK, line = 1) {
    scrap(c, x + 0.7, y + 1.5, w, h, seed, "#2b161338", "#0000", 0);
    scrap(c, x, y, w, h, seed, color, edge, line);
  }
  /** Rama, cordel, horquilla y mango: asoman por detrás del tronco al despertar. */
  function drawBack(j: Juego, p: Places, t: number, hover: Target | null) {
    const { up, view } = j, hide = 1 - up, over = (type: string) => hover?.type === type;
    if (up < 0.01) return;
    c.save();
    c.translate(-hide * (p.tip + 20), 0);
    A.branch(c, BRANCH_Y, p.tip);
    A.bunch(c, p.bunch.x, p.bunch.y, j.bananas, Math.sin(t * 1.4) * 0.05 + (over("bananas") ? Math.sin(t * 9) * 0.05 : 0));
    A.rope(c, p.rope.x, p.rope.y, 21 + j.rope, Math.sin(t * 1.1 + 2) * 0.04, over("rope"));
    A.book(c, p.book.x, p.book.y, Math.sin(t * 1.2 + 4) * 0.04, over("book"), j.bump);
    c.restore();
    c.save();
    c.translate(0, hide * 90);
    A.fork(c, p.post, LINE_Y, TOP + 10);
    const right = width + 4;
    A.mangoBranch(c, p.mango, LINE_Y + 9, right, j.mango.ripe, Math.sin(t * 1.3) * 0.05);
    c.restore();
    void view;
  }
  function drawLine(j: Juego, p: Places, t: number, hover: Target | null) {
    const { line, up, view } = j;
    if (up < 0.05) return;
    c.save();
    c.globalAlpha = up;
    c.translate(0, (1 - up) * 60);
    const shake = Math.sin(t * 22) * j.shake * 1.6, cord = new Path2D();
    cord.moveTo(p.tip - 3, BRANCH_Y - 7);
    for (let x = p.tip + 4; x <= p.post - 5; x += 6) cord.lineTo(x, p.sag(x) + Math.sin(((x - p.tip) / (p.post - p.tip)) * Math.PI) * shake);
    cord.lineTo(p.post - 5, LINE_Y);
    stroke(c, cord, 1.2, "#e8d3a2", 0.55);
    const going = line.phase === "out" ? Math.min(1, line.t / 0.45) : line.phase === "in" ? 1 - Math.min(1, line.t / 0.5) : 0, home = Math.min(1, line.kept ? line.t / 0.6 : 0);
    if (!(line.kept && line.phase !== "done")) p.pieces.forEach((piece, i) => {
      const y0 = p.sag(piece.x) + 9, seed = piece.text.length * 7 + i * 5, hung = piece.gap === null ? null : line.hung[piece.gap];
      const fly = hung ? Math.min(1, hung.age / 0.32) : 1, ease = 1 - (1 - fly) ** 3, lit = line.phase === "read" && line.lit === partIndex(j, i);
      let x = hung ? hung.from.x + (piece.x - hung.from.x) * ease : piece.x, y = hung ? hung.from.y + (y0 - hung.from.y) * ease - Math.sin(fly * Math.PI) * 10 : y0;
      const to = home * home;
      x += (p.book.x - x) * to;
      y += (p.book.y + 22 - y) * to;
      c.save();
      c.globalAlpha *= 1 - going;
      c.translate(x, y + Math.sin(((x - p.tip) / (p.post - p.tip)) * Math.PI) * shake - going * 14);
      c.rotate((hash(seed) - 0.5) * 0.05 + (t && Math.sin(t * 1.5 + i * 1.7) * 0.018) + shake * 0.02);
      const s = (lit ? 1.14 : 1) * (1 - to * 0.8);
      c.scale(s, s);
      const w = piece.w, h = 15 * p.size, over = hover?.type === "gap" && hover.gap === piece.gap;
      if (piece.gap !== null && !hung) {
        const box = rounded(-w / 2, -h / 2, w, h, 4);
        c.fillStyle = "#fffaf0f2";
        c.fill(box);
        c.setLineDash([3.2, 2.4]);
        stroke(c, box, 1.1, "#9a5a3c");
        c.setLineDash([]);
        text(piece.text, 0, 0, 8.2 * p.size, "#8a4a30");
      } else {
        paper(0, 0, w, h, seed, lit ? "#ffe99a" : hung ? "#ffd766" : "#fff3d6", over ? "#d65a45" : INK, over ? 1.6 : 1);
        text(piece.text, 0, 0, (hung ? 10.6 : 10.4) * p.size, INK, { font: hung ? TYPE : HAND });
      }
      if (fly >= 1 && !to) for (const u of piece.w > 40 ? [-w / 2 + 7, w / 2 - 7] : [0]) A.peg(c, u, -h / 2 - 0.6, (hash(seed + u) - 0.5) * 0.3, 0.86);
      c.restore();
    });
    A.bell(c, p.bell.x, p.bell.y, Math.sin(t * 24) * j.ring * 0.35, j.pull, j.ready, hover?.type === "bell");
    if (line.phase === "done" && !line.kept && line.t > 0.5) {
      const { x, y, w, h } = p.keep, over = hover?.type === "keep";
      paper(x + w / 2, y + h / 2, w, h, 11, "#ffd766", over ? "#d65a45" : INK, over ? 1.6 : 1);
      text("Guardar en el libro", x + w / 2, y + h / 2, 9, INK);
    }
    c.restore();
    void view;
  }
  /** Número de trozo, contando también los textos vacíos. */
  function partIndex(j: Juego, i: number): number {
    let n = -1;
    for (let k = 0; k < j.line.frame.parts.length; k++) {
      if (j.line.frame.cards[k] && ++n === i) return k * 2;
      if (k < j.line.frame.gaps.length && ++n === i) return k * 2 + 1;
    }
    return -1;
  }
  function drawBubbles(j: Juego, cam: number, t: number, hover: Target | null) {
    for (const b of j.world.bubbles) {
      const over = hover?.type === "bubble" && hover.bubble === b, gold = b.text.length >= 8, seed = b.text.length * 13 + b.lane * 7 + b.text.charCodeAt(0), useful = j.gapFor(b.text) !== null;
      const grow = (t ? Math.min(1, 0.2 + b.age * 5) : 1) * (over ? 1.12 : 1);
      c.save();
      c.globalAlpha = Math.min(1, Math.max(0, (BUBBLE_LIFE - b.age) / 0.7));
      c.translate(b.x - cam, b.y + (t && Math.sin(t * 2 + b.x) * 0.9));
      c.rotate((hash(seed) - 0.5) * 0.12 + (t && Math.sin(t * 1.6 + seed) * 0.02));
      c.scale(grow, grow);
      paper(0, 0, b.width, 13, seed, b.copied ? "#dff3cf" : gold ? "#ffd766" : "#fffaf0", over ? "#d65a45" : "#6b4a3a", over ? 1.5 : 0.9);
      text(b.text, 0, 0, 9.4, INK, { font: TYPE });
      // La pinza dice que esta palabra sirve para la frase.
      if (useful) A.peg(c, b.width / 2 - 5, -6.6, 0.22, 1.1);
      c.restore();
    }
  }
  function drawCard(title: string, say: string, x: number, y = TOP - 33) {
    const w = Math.max(measure(title, 10), measure(say, 8.8)) + 18, m = Math.max(w / 2 + 3, Math.min(width - w / 2 - 3, x));
    paper(m, y, w, 27, 17, "#fffaf0", INK, 1.1);
    text(title, m, y - 6, 10, INK);
    text(say, m, y + 5.6, 8.8, "#5d4437");
  }
  function drawParrotSay(j: Juego) {
    const bird = j.world.parrot;
    if (!bird || bird.state === "comes") return;
    const say = bird.say || (j.order && THEME_ASK[j.order.theme]);
    if (!say || (bird.state === "goes" && bird.wait < 0)) return;
    const asks = !bird.say && j.order, h = asks ? 27 : 17, w = measure(say, 10) + 20, y = TOP - 39 - h / 2, low = y + h / 2, x = bird.x;
    paper(x, y, w, h, 31, "#fffaf0", INK, 1.1);
    shape(c, d(`M${x - 5} ${low - 1}C${x - 3} ${low + 4} ${x - 3} ${low + 6} ${x - 5} ${low + 8}C${x + 1} ${low + 6} ${x + 4} ${low + 3} ${x + 5} ${low - 1}Z`), "#fffaf0", 1.1);
    c.fillStyle = "#fffaf0";
    c.fillRect(x - 4.4, low - 2.4, 8.8, 2.6);
    text(say, x, asks ? y - 5.4 : y, 10, INK);
    if (asks) for (let i = 0; i < 3; i++) shape(c, ellipse(x - 13 + i * 13, y + 6.4, 4), i < asks.got ? "#5fbf6a" : "#eadcc0", 0.8);
  }
  /** Dónde caería el mono que llevas en la mano. */
  function drawSpot(j: Juego, cam: number, t: number) {
    const spot = j.dropSpot(), m = j.world.monkeys[j.world.held ?? -1];
    if (!m) return;
    if (j.job === null && spot?.type !== "tower") {
      const on = spot?.type === "job";
      c.save();
      c.setLineDash([4, 3]);
      c.lineDashOffset = -t * 8;
      stroke(c, ellipse(JOB_X - 6 - cam, FLOOR - 18, 27, 25), on ? 2.4 : 1.3, on ? "#ffd766" : "#ffd76699");
      c.restore();
      if (on) drawCard("A la tetera", "Lanza plátanos a los demás", JOB_X - cam);
    }
    if (spot?.type === "tower") {
      c.save();
      c.setLineDash([4, 3]);
      c.lineDashOffset = -t * 8;
      stroke(c, ellipse(spot.x - cam, spot.y - 26, 15, 14), 2.2, "#ffd766");
      c.restore();
      const n = (j.tower?.up.length ?? 0) + 2;
      text(`${n} de ${TALL}`, spot.x - cam + 32, spot.y - 26, 10, "#ffd766", { halo: true });
    }
  }

  function draw(now: number, j: Juego, hover: Target | null) {
    const dt = Math.min(0.1, (now - last) / 1000), { view, world } = j, t = calm.matches ? 0 : now / 1000, cam = Math.round(view.cam * px) / px, p = places(j);
    last = now;
    j.mango.x = p.mango;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(px, 0, 0, px, 0, view.drop * px);
    if (!view.ducked) drawBack(j, p, t, hover);
    drawTrunk(j, cam, t);
    drawRoom(j, cam, t);
    for (const f of world.fruit) banana(c, f.x - cam, f.y - 4, f.y < FLOOR ? f.age * 9 : 0.1);
    const { parrot: bird } = world;
    if (bird && !view.ducked) parrot(c, bird.x, topAt(bird.x + cam) + bird.y, t, bird.state === "comes" || (bird.state === "goes" && bird.wait < 0));
    if (j.bucket && !view.ducked) A.bucket(c, j.bucket.x, topAt(j.bucket.x + cam) + 1.4, j.bucket.full, hover?.type === "bucket" || j.bucket.held);
    if (j.cloud && !view.ducked) {
      for (const q of j.cloud.drops) drop(c, q.x, q.y, 0.62);
      A.cloud(c, j.cloud.x, BRANCH_Y + 4, t || 1, Math.min(1, j.cloud.t * 1.6) * Math.min(1, Math.max(0.01, 18.6 - j.cloud.t)));
    }
    for (const m of world.monkeys) if (m.mode === "walk" || m.mode === "fly" || m.mode === "eat" || m.mode === "held") loose(c, m.index, m.x - cam, m.y, m.mode, m.t, m.vx);
    for (const b of j.balls) if (b.t > 0) A.paperBall(c, b.x - cam, b.y, b.t * b.spin);
    for (const b of world.bits) at(c, b.x - cam, b.y, b.life * 9, 1, () => shape(c, ellipse(0, 0, 1.9, 1.1), b.color, 0.4));
    drawTape(j, cam, t, now, dt);
    if (view.drop === 0) {
      for (const m of world.monkeys) if (m.asleep && m.mode === "desk") for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; c.globalAlpha = Math.max(0.05, Math.sin(u * Math.PI)); text("z", m.x - cam + 13 + u * 7, FLOOR - 40 - u * 15, 7 + u * 4, "#dcebff", { halo: true }); }
      c.globalAlpha = 1;
      if (view.awake) {
        for (const q of p.prices) {
          const ready = j.ink >= j.cost(q.id), over = hover?.type === "ware" && hover.id === q.id;
          stroke(c, d(`M${q.x + q.w / 2} ${q.y + q.h}L${PLACES[q.id].x + PLACES[q.id].w / 2 - cam} ${TOP + 7}`), 0.7, "#e8d3a2", 0.3);
          paper(q.x + q.w / 2, q.y + 7, q.w, 14, Math.round(q.w * 3), ready ? "#ffd766" : "#6b4636", over ? "#d65a45" : INK, over ? 1.6 : 1);
          drop(c, q.x + 7.6, q.y + 7, 0.85, ready ? "#5a6be0" : "#a7a4d6");
          text(q.label, q.x + 13, q.y + 7, 9, ready ? INK : "#ffe9c4", { align: "left" });
        }
        drawBubbles(j, cam, t, hover);
        for (const [show, x, way, type] of [[p.left, 13, -1, "left"], [p.right, width - 13, 1, "right"]] as const) if (show) { shape(c, ellipse(x, TOP + 29, 9), "#6b4636", hover?.type === type ? 1.6 : 1, hover?.type === type ? "#d65a45" : INK); shape(c, d(`M${x - 2.6 * way} ${TOP + 24.6}L${x + 4 * way} ${TOP + 29}L${x - 2.6 * way} ${TOP + 33.4}Z`), "#ffe9c4", 0); }
        if (p.home) {
          A.signpost(c, 14, TOP + 1, hover?.type === "home", (x, y) => text("Compras", x + 1, y, 8.6, INK));
          drop(c, 68, TOP - 16, 1.2);
          text(short(j.ink), 76, TOP - 16, 12, "#fff3d6", { align: "left", halo: true });
        }
      }
      drawLine(j, p, t, hover);
      drawParrotSay(j);
      drawSpot(j, cam, t);
      if (j.carry) banana(c, j.carry.x, j.carry.y, 0.2 + Math.sin(t * 8) * 0.1, 1.25);
      if (view.awake && world.held === null) {
        if (hover?.type === "ware") { const { name, effect } = WARES[hover.id], x = PLACES[hover.id].x + PLACES[hover.id].w / 2 - cam; drawCard(`${name} ${j.level[hover.id]}`, hover.id === "cafe" && j.job === null ? `${effect}. Al lado cabe un mono` : effect, x); }
        else if (hover?.type === "ink") drawCard(`${short(j.ink)} de tinta`, `+${short(j.rate)} por segundo`, PLACES.tinta.x + 18 - cam);
        else if (hover?.type === "mango" && j.mango.ripe > 0) drawCard("Mango", `Está a ${TALL} monos de alto`, p.mango, TOP - 40);
        else if (hover?.type === "book") drawCard("El libro", "Tus frases, tus monos y tus compras", p.book.x + 40);
        else if (hover?.type === "rope") drawCard("Tira", "Para ver lo que hay detrás", p.rope.x);
        else if (hover?.type === "bananas") drawCard("Plátanos", "Arrastra uno y lánzalo", p.bunch.x + 10);
        else if (hover?.type === "bell" && !j.ready && j.line.phase === "open") drawCard("Campanilla", "Cuando la frase esté completa", p.bell.x, TOP - 26);
        else if (hover?.type === "monkey") {
          const { monkey: m } = hover, job = j.job === m.index ? ", en la tetera" : "", say = j.nameOf(m.index) + job, w = measure(say, 8.8) + 12, y = m.mode === "desk" ? FLOOR - 4 : j.job === m.index ? FLOOR - 4 : m.y - 48;
          paper(m.x - cam, y, w, 12.5, m.index + 3, "#6b4636", INK, 1);
          text(say, m.x - cam, y, 8.8, "#ffe9c4");
        }
      }
    }
    for (const n of world.notes) { c.globalAlpha = Math.min(1, (NOTE_LIFE - n.age) * 3); text(n.text, n.x - cam, n.y - n.age * 14, n.big ? 13 : 10, n.color, { halo: true }); }
    c.globalAlpha = 1;
  }
  return { resize, draw, targetAt, places, busy };
}
