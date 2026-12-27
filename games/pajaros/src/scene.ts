import { RARITY, type DecorId } from "./balance.ts";
import { heightOf, paintBird, REST, star } from "./art-bird.ts";
import {
  arrow, board, BOOK, counter, decoration, featherIcon, feeder, garland, notebook, PAGE_COLORS, post, stampPaper, ware, whistle, wrap, write,
} from "./art-scene.ts";
import { CHIP, decorRect, pickerRect, type Hit, type Stage } from "./hits.ts";
import { CART, CART_W, H, UPPER, WIRE } from "./layout.ts";
import { AGAVE, box, Brush, clamp, dash, dot, hash, INK, oval, PAPER, path, ROSA, smooth, TAU, type Pen } from "./pen.ts";
import type { Food, Species } from "./species.ts";
import { blit, blitBird, piece, setRatio, sprite } from "./sprites.ts";
import { STAMP_S, World, type Actor, type Stamp } from "./world.ts";

const GOLD = "#ffc62e";
const SHADOW = "#2b2f45";
const STAMP = { w: 196, h: 176 } as const;
/** Franja que ocupan los cables, con lo que se mecen. */
const WIRES_TOP = UPPER - 24;
const WIRES_H = WIRE - UPPER + 76;

export interface Tip {
  text: string;
  x: number;
  y: number;
}
export interface Show {
  stage: Stage;
  hover: Hit | null;
  card: { title: string; text: string; x: number; y: number } | null;
  tips: Tip[];
}

export function createScene(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const still = document.createElement("canvas");
  const s = still.getContext("2d", { willReadFrequently: true })!;
  /** Los cables quietos: solo se trazan cuando se mueven. */
  const lines = document.createElement("canvas");
  const l = lines.getContext("2d", { willReadFrequently: true })!;
  let linesKey = "";
  let width = 0;
  let ratio = 1;
  let drawnKey = "";

  function resize(): number {
    ratio = devicePixelRatio || 1;
    setRatio(ratio);
    width = innerWidth;
    lines.width = Math.round(width * ratio);
    lines.height = Math.round(WIRES_H * ratio);
    linesKey = "";
    for (const layer of [canvas, still]) {
      layer.width = Math.round(width * ratio);
      layer.height = Math.round(H * ratio);
    }
    canvas.style.width = `${width}px`;
    canvas.style.height = `${H}px`;
    drawnKey = "";
    return width;
  }

  /** Lo que casi nunca cambia va en una capa aparte y solo se repinta cuando cambia. */
  function backdrop(stage: Stage, hover: Hit | null): void {
    const { world, offers, decor, nextDecor, found, ready } = stage;
    const near = hover?.target.type === "upgrade" ? hover.target.id : "";
    const key = JSON.stringify([width, ratio, world.hasSecond, offers.map((o) => [o.price, o.can]), [...decor], nextDecor?.near && [nextDecor.id, nextDecor.can], found, ready, near, stage.whistle >= 1, hover?.target.type]);
    if (key === drawnKey) return;
    drawnKey = key;
    s.setTransform(ratio, 0, 0, ratio, 0, 0);
    s.clearRect(0, 0, width, H);
    const b = new Brush(s);
    const { posts, sign } = world.layout;
    const wires = world.hasSecond ? [WIRE, UPPER] : [WIRE];

    b.cut(() => { for (const x of posts) post(b, x, H, wires); });
    for (const id of ["maceta", "casita", "tronco", "hamaca", "faro", "luna", "buzon"] as const) {
      if (decor.has(id)) b.at(...decorAt(id, world), 0, 1, 1, () => b.cut(() => decoration(b, id, 0)));
    }
    if (nextDecor?.near) ghostDecor(b, stage);

    // El puesto.
    b.cut(() => {
      offers.forEach((o, i) => {
        const lift = near === o.id ? -4 : 0;
        b.at(CART.x + 5 + CART.item * (i + 0.5), CART.top + 1 + lift, 0, 1, 1, () => ware(b, o.id));
      });
      counter(b, CART.x, CART.top, CART_W, H + 4);
    });
    offers.forEach((o, i) => {
      const x = CART.x + 5 + CART.item * (i + 0.5);
      s.fillStyle = o.can ? GOLD : o.price ? "#f0e4c8" : "#9fc7ae";
      s.fill(box(x - 20.5, CART.top + 8.5, 41, 14, 2.4));
      write(s, o.price ?? "listo", x, CART.top + 19.4, 11.5, o.price && !o.can ? "#6b5a48" : INK, { weight: 700, condensed: true });
    });

    // El letrero.
    b.cut(() => {
      board(b, sign.x, sign.y, 112, 30);
      b.line(path(`M${sign.x + 8} ${sign.y + 32}L${sign.x + 8} ${sign.y + 38}L${sign.x + 104} ${sign.y + 38}L${sign.x + 104} ${sign.y + 32}`), 1.5, "#3a3b46");
    });
    featherIcon(s, sign.x + 19, sign.y + 17, 0.92, -0.35, GOLD, false);
    const lift = (type: string) => (hover?.target.type === type ? -2 : 0);
    b.at(sign.x + 21, sign.y + 58 + lift("album"), 0, 1, 1, () => b.cut(() => notebook(b)));
    b.at(sign.x + 58, sign.y + 58 + lift("whistle"), 0, 1, 1, () => b.cut(() => whistle(b, stage.whistle >= 1)));
    b.at(sign.x + 94, sign.y + 58 + lift("duck"), 0, 1, 1, () => b.cut(() => arrow(b, false)));
    s.fillStyle = INK;
    s.fill(box(sign.x + 3, sign.y + 67, 36, 13, 6.5));
    s.fillStyle = ready ? GOLD : PAPER;
    s.fill(box(sign.x + 4, sign.y + 68, 34, 11, 5.5));
    write(s, ready ? "¡Lista!" : found, sign.x + 21, sign.y + 77.4, 10, INK, { weight: 700, condensed: true });
  }

  const decorAt = (id: Exclude<DecorId, "faroles" | "papel">, world: World): [number, number] => {
    const [x, y, w, h] = decorRect(id, world);
    return id === "casita" ? [x + 14, y + 14] : [x + w / 2, y + h];
  };

  /** El siguiente adorno se insinúa donde iría, con su precio. */
  function ghostDecor(b: Brush, { nextDecor, world }: Stage): void {
    const { id, price, can } = nextDecor!;
    const [x, y, w, h] = decorRect(id, world);
    s.save();
    s.globalAlpha = can ? 0.62 : 0.34;
    b.flat = "#8fa3b8";
    if (id === "faroles" || id === "papel") garland(s, id, x + 12, x + w, () => y, [], 0, false, "#8fa3b8");
    else b.at(...decorAt(id, world), 0, 1, 1, () => b.cut(() => decoration(b, id, 0)));
    b.flat = null;
    s.restore();
    s.fillStyle = INK;
    s.fill(box(x + w / 2 - 23, y + h - 16, 46, 16, 3.4));
    s.fillStyle = can ? GOLD : "#f0e4c8";
    s.fill(box(x + w / 2 - 22, y + h - 15, 44, 14, 2.4));
    write(s, price ?? "", x + w / 2, y + h - 4.2, 11.5, INK, { weight: 700, condensed: true });
  }

  function strand(k: Pen, stage: Stage, index: 0 | 1): void {
    const wire = stage.world.wires[index];
    k.lineCap = k.lineJoin = "round";
    wire.trace(k, -10, width + 10);
    k.strokeStyle = PAPER;
    k.lineWidth = 5;
    k.stroke();
    k.strokeStyle = "#22242f";
    k.lineWidth = 2.6;
    k.stroke();
  }
  function wires(stage: Stage): void {
    const { world } = stage;
    const busy = world.wires.some((w) => w.moving);
    const key = `${world.hasSecond}|${world.actors.filter((a) => a.state === "perch").map((a) => Math.round(a.slot)).join()}`;
    if (busy || key !== linesKey) {
      linesKey = busy ? "" : key;
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.clearRect(0, 0, lines.width, lines.height);
      l.setTransform(ratio, 0, 0, ratio, 0, -WIRES_TOP * ratio);
      if (world.hasSecond) strand(l, stage, 1);
      strand(l, stage, 0);
    }
    c.drawImage(lines, 0, WIRES_TOP, width, WIRES_H);
  }

  function guest(a: Actor, stage: Stage, hover: Hit | null): void {
    const { world, night } = stage;
    const { species, unknown, shot, letter } = a.visit;
    const pose = world.poseOf(a, night);
    const focus = hover && (hover.target.type === "bird" || hover.target.type === "letter") && hover.target.id === a.visit.id;
    // Vienen de lejos: arriba, donde se acaba el lienzo, son un punto.
    const fade = clamp((a.y - heightOf(species) * 1.2 + world.drop) / 60, 0, 1);
    // Con las alas abiertas es más alta.
    const tall = heightOf(species) + pose.show * 13 * species.look.size;
    if (fade <= 0) return;
    const who = String(a.visit.id);
    c.save();
    const hidden = unknown && a.shown < 1;
    if (a.posing > 0 && !shot) rays(a.x, a.y - tall * 0.5, tall * 0.78, world.time);
    blitBird(c, who, species, a.x, a.y, pose, { scale: fade, flat: hidden ? SHADOW : null });
    if (hidden && a.shown > 0) {
      // El color entra de abajo arriba.
      c.save();
      c.beginPath();
      c.rect(a.x - 90, a.y + 60 - (tall + 100) * a.shown, 180, (tall + 100) * a.shown);
      c.clip();
      blitBird(c, who, species, a.x, a.y, pose, { scale: fade });
      c.restore();
    }
    if (letter) envelope(a.x + a.turn * 6, a.y - 4, world.time);
    if (a.flash > 0) {
      c.globalAlpha = a.flash * a.flash * 0.9;
      const glow = c.createRadialGradient(a.x, a.y - tall / 2, 4, a.x, a.y - tall / 2, 74);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(1, "#ffffff00");
      c.fillStyle = glow;
      c.fillRect(a.x - 80, a.y - tall / 2 - 80, 160, 160);
      c.globalAlpha = 1;
    }
    if (fade < 1) return c.restore();
    if (hidden && !shot && a.state !== "out") bubble("?", a.x, a.y - tall - 9 - Math.sin(world.time * 3 + a.slot) * 1.5, ROSA);
    else if (!shot && a.state === "perch" && !letter && RARITY[species.rarity].pay >= 20) {
      for (let i = 0; i < 3; i++) star(c, a.x - 16 + i * 16, a.y - tall - 4 - Math.sin(world.time * 2.4 + i * 1.8) * 4, 4.2 * (0.6 + 0.4 * Math.sin(world.time * 4 + i * 2)), GOLD);
    }
    if (a.startled > 1.6) write(c, "!", a.x + 12, a.y - tall - 2, 17, ROSA, { halo: true, weight: 700 });
    else if (!pose.eye && !pose.fly && a.blink > 0) {
      for (let i = 0; i < 2; i++) {
        const t = (world.time * 0.35 + i * 0.5 + hash(a.slot)) % 1;
        c.globalAlpha = Math.sin(t * Math.PI);
        piece(c, "z", a.x + a.turn * (12 + t * 9), a.y - tall + 4 - t * 15, 0, { ox: 9, oy: 16, w: 18, h: 22 }, (k) => write(k, "z", 0, 0, 13, INK, { halo: true, weight: 700 }));
      }
    }
    c.restore();
    if (focus && !shot && !letter) viewfinder(a, world, tall);
  }

  /** Marco de la cámara: enseña cuántas estrellas daría la foto en este instante. */
  function viewfinder(a: Actor, world: World, tall: number): void {
    const stars = world.starsNow(a);
    const color = stars === 3 ? GOLD : PAPER;
    const [w, h] = [44 * a.visit.species.look.size + 22, tall + 24];
    const [x, y] = [a.x - w / 2, a.y - tall - 14];
    const k = 9;
    c.lineCap = c.lineJoin = "round";
    for (const [line, tone] of [[5.6, INK], [2.8, color]] as const) {
      c.strokeStyle = tone;
      c.lineWidth = line;
      c.beginPath();
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) {
        c.moveTo(cx + sx * k, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + sy * k);
      }
      c.stroke();
    }
    c.fillStyle = INK;
    c.fill(box(a.x - 25, y - 18, 50, 16, 8));
    for (let i = 0; i < 3; i++) starShape(a.x - 14 + i * 14, y - 10, 5.6, i < stars ? GOLD : "#5a6078");
  }

  function starShape(x: number, y: number, r: number, color: string): void {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const [a, k] = [-Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? r * 0.46 : r];
      c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    c.fill();
  }

  function rays(x: number, y: number, r: number, time: number): void {
    const size = Math.round(r / 6) * 6;
    const out = size + 15;
    piece(c, `rayos${size}`, x, y, time * 0.9, { ox: out, oy: out, w: out * 2, h: out * 2 }, (k) => {
      const p = new Path2D();
      for (let i = 0; i < 12; i++) {
        const [a, long] = [(i / 12) * TAU, i % 2 ? 7 : 11];
        const at = (d: number, side: number) => [Math.cos(a) * d - Math.sin(a) * side, Math.sin(a) * d + Math.cos(a) * side] as const;
        p.moveTo(...at(size, -2)); p.lineTo(...at(size + long, 0)); p.lineTo(...at(size, 2)); p.closePath();
      }
      k.lineJoin = "round";
      k.lineWidth = 3;
      k.strokeStyle = INK;
      k.stroke(p);
      k.fillStyle = GOLD;
      k.fill(p);
    });
  }

  function bubble(text: string, x: number, y: number, color: string): void {
    piece(c, `burbuja${text}${color}`, x, y - 4, 0, { ox: 12, oy: 12, w: 24, h: 24 }, (k) => {
      dot(k, 0, 0, 10.4, INK);
      dot(k, 0, 0, 9.4, PAPER);
      dot(k, 0, 0, 7.8, color);
      write(k, text, 0, 4.8, 14, "#fff", { weight: 700 });
    });
  }

  function envelope(x: number, y: number, time: number): void {
    piece(c, "sobre", x, y - 3, Math.sin(time * 2) * 0.06 - 0.08, { ox: 16, oy: 13, w: 32, h: 26 }, (k0) => {
      const b = new Brush(k0);
      b.cut(() => {
      b.fill(box(-10, -7, 20, 14, 1.4), "#fffaf0");
      b.detail((k) => {
        for (let i = 0; i < 6; i++) { k.fillStyle = i % 2 ? "#c13c3c" : "#2f6fae"; k.fillRect(-10 + i * 3.4, 5.2, 3, 1.8); k.fillRect(-10 + i * 3.4, -7, 3, 1.6); }
        dash(k, INK, 1, [-9, -5], [0, 1.4], [9, -5]);
        dot(k, 0, 1.4, 1.9, "#c13c3c");
      });
      }, { paper: 1.4 });
    });
  }

  function food(k: Pen, id: Food, x: number, y: number): void {
    const b = new Brush(k);
    b.at(x, y, 0, 1, 1, () => b.cut(() => {
      if (id === "semillas") for (const [dx, dy, r, color] of [[-6, 2, 0.5, "#3c3430"], [5, 3, -0.4, "#8a5a34"], [0, -5, 0.1, "#d9a441"]] as const) b.fill(oval(dx, dy, 3.4, 5.6, r), color);
      else if (id === "fruta") { b.fill(oval(0, 0, 8.6), "#f28c28"); b.detail((q) => { dot(q, 0, 0, 6.8, "#ffc463"); for (let i = 0; i < 6; i++) dash(q, "#f28c28", 1, [0, 0], [Math.cos(i * TAU / 6) * 7, Math.sin(i * TAU / 6) * 7]); }); }
      else if (id === "nectar") { b.fill(path("M0 -10C5 -3 7.6 0 7.6 3.4A7.6 7.6 0 0 1 -7.6 3.4C-7.6 0 -5 -3 0 -10Z"), "#ec4b8b"); b.detail((q) => dash(q, "#ffffffb8", 1.8, [-3.8, 2], [-2.6, 6])); }
      else for (const [dx, color] of [[-4, "#cf6f7f"], [4, "#e58f9c"]] as const) b.line(path(`M${dx} 8Q${dx - 5} 3 ${dx} 0Q${dx + 5} -4 ${dx} -8`), 3.6, color);
    }, { paper: 1.4, ink: 0.7 }));
  }

  function picker(stage: Stage, hover: Hit | null): void {
    const [x, y, w, h] = pickerRect(stage, stage.picker!.feeder);
    const fx = stage.world.layout.feeders[stage.picker!.feeder]!;
    stampPaper(c, x, y, w, h);
    c.fillStyle = PAPER;
    c.beginPath(); c.moveTo(fx - 7, y + h - 2.6); c.lineTo(fx, y + h + 7); c.lineTo(fx + 7, y + h - 2.6); c.fill();
    stage.picker!.foods.forEach((f, i) => {
      const cx = x + 6 + CHIP.w * (i + 0.5);
      const on = hover?.target.type === "food" && hover.target.food === f.food;
      if (on || f.current) {
        c.fillStyle = on ? "#f3dfb0" : "#f3ead2";
        c.fill(box(cx - 27, y + 6, 54, CHIP.h - 2, 5));
      }
      c.globalAlpha = f.can || f.current ? 1 : 0.5;
      piece(c, `comida-${f.food}`, cx, y + 21, 0, { ox: 16, oy: 16, w: 32, h: 32 }, (k) => food(k, f.food, 0, 0));
      c.globalAlpha = 1;
      write(c, f.price, cx, y + 49, 12.5, f.can ? INK : "#6f5f4d", { weight: 700, condensed: true });
    });
  }

  /** Ficha de lo que hay bajo el ratón. */
  function card({ title, text, x, y }: NonNullable<Show["card"]>): void {
    c.font = `italic 700 15px ${BOOK}`;
    const top = c.measureText(title).width;
    c.font = `600 12.5px ${"Bahnschrift, sans-serif"}`;
    const lines = wrap(c, text, 230);
    const w = Math.ceil(Math.max(top, ...lines.map((l) => c.measureText(l).width))) + 26;
    const h = 28 + lines.length * 15 + 4;
    const left = clamp(x - w / 2, 6, width - w - 6);
    const up = y - h;
    stampPaper(c, left, up, w, h);
    c.fillStyle = INK;
    c.textAlign = "left";
    c.font = `italic 700 15px ${BOOK}`;
    c.fillText(title, left + 13, up + 20);
    lines.forEach((line, i) => write(c, line, left + 13, up + 37 + i * 15, 12.5, "#4a4652", { align: "left" }));
  }

  function stampFace(k: Pen, it: Stamp): void {
    const { species } = it;
    const color = PAGE_COLORS[species.page - 1]!;
    const [w, h] = [STAMP.w, STAMP.h];
    stampPaper(k, -w / 2, -h / 2, w, h);
    k.fillStyle = color;
    k.fillRect(-w / 2 + 9, -h / 2 + 9, w - 18, 86);
    k.save();
    k.beginPath();
    k.rect(-w / 2 + 9, -h / 2 + 9, w - 18, 86);
    k.clip();
    dot(k, 0, -h / 2 + 62, 52, "#ffffff2e");
    dash(k, INK, 2, [-w / 2, -h / 2 + 84], [w / 2, -h / 2 + 82]);
    const fit = Math.min(1.55, 66 / heightOf(species));
    k.translate(-4, -h / 2 + 83);
    paintBird(k, species, { ...REST, time: 0.6, show: 1, sing: 0.5 }, { scale: fit });
    k.restore();
    write(k, RARITY[species.rarity].name.toUpperCase(), w / 2 - 14, -h / 2 + 21, 10, "#fff", { align: "right", weight: 700, condensed: true });
    for (let i = 0; i < 3; i++) starShape(-w / 2 + 19 + i * 13, -h / 2 + 19, 5.2, i < it.stars ? GOLD : "#ffffff50");
    k.fillStyle = INK;
    k.textAlign = "left";
    k.font = `italic 700 16px ${BOOK}`;
    k.fillText(species.name, -w / 2 + 11, -h / 2 + 112, w - 22);
    k.font = `600 11.5px Bahnschrift, sans-serif`;
    wrap(k, species.note, w - 24).slice(0, 4).forEach((line, i) => write(k, line, -w / 2 + 11, -h / 2 + 127 + i * 13.4, 11.5, "#4a4652", { align: "left" }));
  }

  /** El timbre de quien acabas de conocer: sale, se deja leer y se va al cuaderno. */
  function stamp(it: Stamp, world: World): void {
    const enter = clamp(it.age / 0.4, 0, 1);
    const exit = smooth(clamp((it.age - STAMP_S + 0.6) / 0.6, 0, 1));
    const back = 1 + 2.7 * (enter - 1) ** 3 + 1.7 * (enter - 1) ** 2;
    const home = { x: world.layout.sign.x + 21, y: world.layout.sign.y + 58 + world.drop };
    const x = clamp(it.x, STAMP.w / 2 + 8, width - STAMP.w / 2 - 8);
    const y = WIRE - 84 - STAMP.h / 2 + world.drop * 0.6;
    const size = back * (1 - exit * 0.9);
    if (size <= 0.02) return;
    const { species } = it;
    const image = sprite(`timbre-${species.id}`, `${it.stars}`, STAMP.w + 12, STAMP.h + 12, (k) => {
      k.translate(STAMP.w / 2 + 6, STAMP.h / 2 + 6);
      stampFace(k, it);
    });
    c.save();
    c.translate(x + (home.x - x) * exit, y + (home.y - y) * exit - Math.sin(exit * Math.PI) * 40);
    c.rotate(-0.035 + exit * 0.5);
    c.scale(size, size);
    const [w, h] = [STAMP.w, STAMP.h];
    blit(c, image, -w / 2 - 6, -h / 2 - 6);
    // Matasellos.
    const press = clamp((it.age - 0.55) / 0.16, 0, 1);
    if (press > 0) {
      c.globalAlpha = press * 0.5;
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      const grow = 1 + (1 - press) * 0.7;
      for (const r of [17, 13]) { c.beginPath(); c.arc(w / 2 - 28, -h / 2 + 82, r * grow, 0, TAU); c.stroke(); }
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(w / 2 - 46, -h / 2 + 76 + i * 6); c.quadraticCurveTo(w / 2 - 62, -h / 2 + 72 + i * 6, w / 2 - 78, -h / 2 + 77 + i * 6); c.stroke(); }
    }
    c.restore();
  }

  function flock(world: World): void {
    for (const f of world.flyers) {
      const up = Math.round(World.flap(f) * 3) * 3;
      const dir = Math.sign(f.speed);
      const image = sprite(`bandada${up}`, "", 32, 32, (k) => {
        k.translate(16, 16);
        const body = path(`M10 0Q3 -3 1 -1.6L-5 ${-up - 2}L-3.4 0L-11 -1Q-2 4 10 0Z`);
        k.lineJoin = "round";
        k.lineWidth = 3.4;
        k.strokeStyle = PAPER;
        k.stroke(body);
        k.fillStyle = "#33415f";
        k.fill(body);
      });
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.size * dir, f.size);
      blit(c, image, -16, -16);
      c.restore();
    }
  }

  function storm(world: World): void {
    const { gloom, bolt, time } = world;
    if (gloom <= 0) return;
    c.save();
    c.globalAlpha = gloom;
    c.lineCap = "round";
    c.lineWidth = 1.6;
    c.strokeStyle = "#5b93c9b0";
    c.beginPath();
    for (const d of world.rain) { c.moveTo(d.x, d.y); c.lineTo(d.x + d.long * 0.16, d.y - d.long); }
    c.stroke();
    if (bolt.light > 0.3) {
      let [x, y] = [bolt.x, 66];
      const p = new Path2D();
      p.moveTo(x, y);
      // Quebrado: baja en diagonal y retrocede de golpe.
      for (let i = 0; y < WIRE - 20; i++) p.lineTo((x += i % 2 ? 9 + hash(bolt.seed + i) * 12 : -12 - hash(bolt.seed + i) * 16), (y += i % 2 ? 4 : 26 + hash(bolt.seed + i + 40) * 14));
      for (const [w, color] of [[9, INK], [7, PAPER], [4, GOLD]] as const) { c.lineWidth = w; c.strokeStyle = color; c.lineJoin = "miter"; c.stroke(p); }
    }
    const count = Math.ceil(width / 330);
    for (let i = 0; i < count; i++) {
      const x = ((i * 330 + time * 13 + hash(i) * 120) % (width + 320)) - 130;
      const y = 44 + hash(i + 9) * 26 - (1 - gloom) * 90;
      const k = 0.8 + hash(i + 3) * 0.45;
      const lit = bolt.light > 0.5;
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      piece(c, `nube${lit}`, 0, 0, 0, { ox: 62, oy: 40, w: 128, h: 74 }, (q0) => {
        const b = new Brush(q0);
        const p = new Path2D();
        for (const [dx, dy, r] of [[-38, 6, 14], [-18, -3, 20], [8, -8, 24], [32, 1, 18], [46, 8, 11], [0, 9, 17]] as const) { p.moveTo(dx + r, dy); p.arc(dx, dy, r, 0, TAU); }
        b.cut(() => {
          b.fill(p, lit ? "#c9d2e2" : "#74819c");
          b.inside(p, (q) => { q.fillStyle = "#5c6884"; q.beginPath(); q.ellipse(4, 24, 66, 15, 0, 0, TAU); q.fill(); });
        });
      });
      c.restore();
    }
    c.restore();
  }

  function lens({ world, coming, binoculars }: Stage): void {
    if (!binoculars) return;
    const [x, y] = [world.layout.posts.at(-1)! - 40, WIRE + 48];
    const strange = !!coming && !coming.known;
    piece(c, `lente${strange}`, x, y, 0, { ox: 24, oy: 24, w: 62, h: 48 }, (k) => {
      dash(k, "#3a3b46", 2.4, [34, -6], [14, -2]);
      dot(k, 0, 0, 23, INK);
      dot(k, 0, 0, 22, PAPER);
      dot(k, 0, 0, 18.6, strange ? "#f7d9e6" : "#d8e8ee");
    });
    if (!coming) return;
    c.save();
    c.beginPath(); c.arc(x, y, 18.6, 0, TAU); c.clip();
    if (binoculars > 1) {
      const fit = Math.min(0.72, 27 / heightOf(coming.species));
      blitBird(c, "lente", coming.species, x - 1, y + 13, { ...REST, time: world.time }, { scale: fit, flat: binoculars > 2 && coming.known ? null : SHADOW, paper: 1.2, ink: 0 });
    } else write(c, "?", x, y + 9, 26, "#6b7690", { weight: 700 });
    c.restore();
    c.strokeStyle = coming.known ? AGAVE : ROSA;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, 20.4, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - coming.seconds / 30, 0.02, 1));
    c.stroke();
    if (!coming.known) bubble("?", x + 17, y - 14, ROSA);
  }

  function draw({ stage, hover, card: info, tips }: Show): void {
    const { world, night } = stage;
    backdrop(stage, hover);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, width, H);
    flock(world);
    storm(world);
    c.save();
    c.translate(0, world.drop);
    if (night) {
      const glow = (x: number, y: number, r: number) => {
        const light = c.createRadialGradient(x, y, 2, x, y, r);
        light.addColorStop(0, "#ffd97666");
        light.addColorStop(1, "#ffd97600");
        c.fillStyle = light;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      };
      if (stage.decor.has("faroles")) for (let x = world.layout.sign.x + 160; x < world.layout.posts[1]!; x += 72) glow(x, world.wires[0].at(x) + 14, 40);
      if (stage.decor.has("faro")) glow(world.layout.decor.faro, H - 51, 46);
      if (stage.decor.has("luna")) glow(world.layout.decor.luna, decorRect("luna", world)[1] + 16, 44);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(still, 0, Math.round(world.drop * ratio));
    c.setTransform(ratio, 0, 0, ratio, 0, world.drop * ratio);
    write(c, stage.amount, world.layout.sign.x + 34, world.layout.sign.y + 23, 17, "#ffffff", { align: "left", weight: 700 });
    for (const id of ["bebedero", "veleta"] as const) {
      if (!stage.decor.has(id)) continue;
      // Ocho dibujos en bucle bastan para el agua y el viento.
      const phase = id === "bebedero" ? Math.floor(world.time * 4) % 8 : Math.round(4 * Math.sin(world.time * 0.4));
      const at = decorAt(id, world);
      piece(c, `${id}${phase}`, at[0], at[1], 0, { ox: 34, oy: 54, w: 68, h: 60 }, (k) => {
        const b = new Brush(k);
        b.cut(() => decoration(b, id, id === "bebedero" ? phase / 4 : phase / 4));
      });
    }
    const y = (x: number) => world.wires[0].at(x);
    const { feeders: spots, posts, sign } = world.layout;
    const used = spots.slice(0, stage.feeders.length);
    if (stage.decor.has("faroles")) garland(c, "faroles", sign.x + 142, posts[1]! - 52, y, used, world.time, night);
    if (stage.decor.has("papel")) garland(c, "papel", posts[1]! + 26, posts[2]! - (posts.length > 3 ? 52 : 18), y, used, world.time, night);
    if (stage.stormIn && stage.decor.has("veleta")) write(c, stage.stormIn, world.layout.posts.at(-1)! - 30, decorRect("veleta", world)[1] + 12, 11.5, INK, { halo: true, align: "right", weight: 700 });

    wires(stage);
    for (const a of world.actors) if (a.wire === 1) guest(a, stage, hover);
    stage.feeders.forEach((f, i) => {
      const x = spots[i]!;
      const on = hover?.target.type === "feeder" && hover.target.index === i;
      const full = Math.ceil((f.left / stage.capacity) * 12) / 12;
      const phase = f.food === "gusanos" && f.left > 0 ? Math.floor(world.time * 6) % 8 : 0;
      piece(c, `comedero-${f.food}-${full}-${phase}-${on}`, x, y(x), world.swings[i]!.angle, { ox: 32, oy: 6, w: 64, h: 78 }, (k) => {
        const b = new Brush(k);
        b.cut(() => feeder(b, f.food, full, (phase / 8) * TAU), on ? { paperColor: "#ffe9a8" } : {});
        if (f.left > 0) return;
        k.fillStyle = INK;
        k.fill(box(-21, 53, 42, 15, 7.5));
        k.fillStyle = "#ffc4b4";
        k.fill(box(-20, 54, 40, 13, 6.5));
        write(k, "Vacío", 0, 64.4, 11, "#8a1f14", { weight: 700, condensed: true });
      });
    });
    lens(stage);
    for (const a of world.actors) if (a.wire === 0) guest(a, stage, hover);
    if (world.ducked) {
      piece(c, "levantar", posts[0]!, WIRE - 26, 0, { ox: 16, oy: 16, w: 32, h: 32 }, (k) => {
        const b = new Brush(k);
        b.cut(() => arrow(b, true));
      });
    }

    for (const f of world.feathers) {
      if (f.caught) {
        c.globalAlpha = 1 - f.caught / 0.35;
        for (let i = 0; i < 5; i++) star(c, f.x + Math.cos(i * 1.26) * f.caught * 70, f.y + Math.sin(i * 1.26) * f.caught * 70, 4, GOLD);
      }
      const color = f.caught ? GOLD : f.color;
      piece(c, `pluma${color}`, f.x, f.y, f.turn, { ox: 16, oy: 12, w: 32, h: 24 }, (k) => featherIcon(k, 0, 0, 0.85, 0, color));
      c.globalAlpha = 1;
    }
    if (stage.picker && !world.ducked) picker(stage, hover);
    for (const t of tips) {
      c.font = "700 14px Bahnschrift, sans-serif";
      const w = c.measureText(t.text).width + 24;
      const [x, top] = [clamp(t.x - w / 2, 6, width - w - 6), t.y - 34 - Math.abs(Math.sin(world.time * 2.6)) * 5];
      const p = box(x, top, w, 24, 6);
      const px = clamp(t.x, x + 12, x + w - 12);
      p.addPath(path(`M${px - 7} ${top + 23}L${px} ${top + 32}L${px + 7} ${top + 23}Z`));
      c.lineWidth = 5; c.lineJoin = "round"; c.strokeStyle = PAPER; c.stroke(p);
      c.fillStyle = ROSA; c.fill(p);
      write(c, t.text, x + w / 2, top + 17, 14, "#fff", { weight: 700 });
    }
    c.restore();
    c.setTransform(ratio, 0, 0, ratio, 0, 0);

    for (const n of world.notes) {
      const life = n.big ? 2.4 : 1.5;
      const pop = Math.min(1, n.age * 7);
      c.globalAlpha = clamp((life - n.age) / 0.4, 0, 1);
      write(c, n.text, n.x, n.y - 26 * (1 - (1 - n.age / life) ** 2), (n.big ? 21 : 16) * (0.6 + 0.4 * pop), n.color, { halo: true, weight: 700 });
      c.globalAlpha = 1;
    }
    if (world.combo.count > 2) write(c, `×${world.combo.count}`, clamp(world.mouse.x + 22, 30, width - 30), world.mouse.y - 12, 18, "#b06a00", { halo: true, weight: 700 });
    for (const it of world.stamps) stamp(it, world);
    if (info) card(info);
  }

  return { resize, draw };
}

/** Un timbre fijo para el álbum. */
export function paintStamp(canvas: HTMLCanvasElement, species: Species, known: boolean, w: number, h: number, show = 0): void {
  const ratio = devicePixelRatio || 1;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  const color = PAGE_COLORS[species.page - 1]!;
  c.fillStyle = known ? color : "#d9d2c0";
  c.fillRect(0, 0, w, h);
  dot(c, w / 2, h * 0.62, h * 0.56, known ? "#ffffff2e" : "#ffffff48");
  const line = h * 0.86;
  dash(c, known ? INK : "#8d8a84", 1.8, [0, line + 1], [w, line - 1]);
  const { look } = species;
  // Las colas largas y los picos grandes necesitan más aire.
  const long = look.tailType?.[1] ?? 14;
  const fit = Math.min((h * 0.72) / (heightOf(species) + show * 17 * look.size), (w * 0.86) / ((40 + long * 0.75 + (look.beakType?.[1] ?? 6)) * look.size));
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.translate(w * (look.kind === "owl" ? 0.5 : 0.52 + Math.min(0.1, long / 500)), line);
  paintBird(c, species, { ...REST, time: 0.6, show, sing: show }, { scale: fit, flat: known ? null : "#7f7a72", ...(known ? {} : { paper: 0, ink: 0 }) });
  c.restore();
}

/** Los otros dos regalos de la carta. */
export function paintGift(canvas: HTMLCanvasElement, gift: "costal" | "plumas"): void {
  const ratio = devicePixelRatio || 1;
  canvas.width = Math.round(78 * ratio);
  canvas.height = Math.round(58 * ratio);
  const c = canvas.getContext("2d")!;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (gift === "costal") {
    const b = new Brush(c);
    b.at(30, 54, 0, 1.6, 1.6, () => b.cut(() => ware(b, "costal"), { scale: 1.6 }));
  } else for (const [x, y, turn, color] of [[24, 36, -0.7, ROSA], [50, 40, 0.3, "#2f6fae"], [38, 24, -0.25, GOLD]] as const) featherIcon(c, x, y, 1.6, turn, color);
}
