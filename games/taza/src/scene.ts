import { CUPS, SIP, type CupId } from "./balance.ts";
import { CANVAS, CUP, LIQUID } from "./layout.ts";
import { createMoldView } from "./mold-view.ts";
import { fromCell, toCell } from "./mold.ts";
import type { Game } from "./sim.ts";

export interface Point {
  x: number;
  y: number;
}
/** Algo que dura un rato: `t` va de 0 a 1. */
interface Effect {
  start: number;
  seconds: number;
  draw: (t: number, now: number) => void;
  /** Por encima de la taza, sin recortar. */
  above: boolean;
  /** Pide más cuadros por segundo. */
  lively: boolean;
}

const NAVY = "#1f2f5c";
const PAPER = "#f4ecd8";
const TOMATO = "#d8452e";
const MUSTARD = "#e3a62f";
const STEEL = "#c9d1d3";
const EASE_MS = 110;
const ROCKET_S = { awake: 7, rest: 26 };
const WASH = { launch: 3.4, foam: 2.4, pour: 2.2 };

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** De celda a píxeles del lienzo: x desde el centro de la taza, y desde arriba de la mesa. */
export const toScene = ({ x, y }: Point): Point => ({ x: fromCell(x) * LIQUID.rx, y: LIQUID.y + fromCell(y) * LIQUID.ry });
export const toGrid = ({ x, y }: Point): Point => ({ x: toCell(x / LIQUID.rx), y: toCell((y - LIQUID.y) / LIQUID.ry) });
export const inCup = ({ x, y }: Point): boolean => (x / LIQUID.rx) ** 2 + ((y - LIQUID.y) / LIQUID.ry) ** 2 < 0.94;

export function createScene(canvas: HTMLCanvasElement, game: Game, calm: () => boolean) {
  const ctx = canvas.getContext("2d")!;
  const mold = createMoldView();
  let effects: Effect[] = [];
  let [dirty, easing, lastEase] = [true, false, 0];
  /** Durante el lavado se sigue viendo la taza vieja. */
  let washing: { start: number; swapped: boolean } | null = null;
  let fill = 1;
  let nextRocket = 4;
  let awake = false;
  let spoon: { phase: "comes" | "stirs" | "leaves" | "flees"; start: number } | null = null;
  /** Dónde caería lo que llevas en la mano. */
  let aim: (Point & { radius: number }) | null = null;
  let last = performance.now() / 1000;
  let seconds = last;

  const leaves = () => game.cup === "te" && !game.cookies;
  mold.pour(game.cup);
  mold.ease(game.mold, true);
  mold.paint(leaves());

  function resize(): void {
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = CANVAS.w * ratio;
    canvas.height = CANVAS.h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, CANVAS.left * ratio, CANVAS.top * ratio);
  }
  resize();

  const add = (secondsLong: number, draw: Effect["draw"], { above = true, lively = true, wait = 0 } = {}) =>
    effects.push({ start: seconds + wait, seconds: secondsLong, draw, above, lively });

  // --- Dibujos sueltos ---
  function oval(x: number, y: number, rx: number, ry: number): void {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 2 * Math.PI);
  }
  function ring(at: Point, radius: number, alpha: number, color = "255 240 214", width = 2): void {
    ctx.strokeStyle = `rgb(${color} / ${alpha})`;
    ctx.lineWidth = width;
    oval(at.x, at.y, radius, radius * 0.3);
    ctx.stroke();
  }
  function halo(x: number, y: number, radius: number, color: string, alpha: number): void {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgb(${color} / ${alpha})`);
    g.addColorStop(1, `rgb(${color} / 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function rocket(x: number, y: number, size: number, lean: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.scale(size, size);
    ctx.fillStyle = "#ffcf5a";
    ctx.beginPath();
    ctx.moveTo(-3, 7);
    ctx.quadraticCurveTo(0, 17 + 4 * Math.sin(seconds * 40), 3, 7);
    ctx.fill();
    ctx.fillStyle = TOMATO;
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, 1);
    ctx.lineTo(-8, 9);
    ctx.lineTo(8, 9);
    ctx.lineTo(4, 1);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(7, -4, 4, 8);
    ctx.lineTo(-4, 8);
    ctx.quadraticCurveTo(-7, -4, 0, -13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = NAVY;
    oval(0, -3, 1.8, 1.8);
    ctx.fill();
    ctx.restore();
  }

  // --- Efectos ---
  function drip(cell: Point): void {
    const at = toScene(cell);
    const from = at.y - 140;
    if (!calm()) {
      add(0.34, (t) => {
        const y = from + (at.y - from) * t * t;
        ctx.fillStyle = "#3a1f12";
        ctx.beginPath();
        ctx.moveTo(at.x, y - 15);
        ctx.bezierCurveTo(at.x + 9, y, at.x + 6, y + 8, at.x, y + 8);
        ctx.bezierCurveTo(at.x - 6, y + 8, at.x - 9, y, at.x, y - 15);
        ctx.fill();
        ctx.fillStyle = "rgb(255 240 214 / .7)";
        oval(at.x - 2, y + 2, 1.5, 2.500);
        ctx.fill();
      });
    }
    add(1.3, (t) => {
      for (const lag of [0, 0.18, 0.36]) if (t > lag) ring(at, 78 * (t - lag), 0.75 * (1 - t), undefined, 2.500);
    }, { above: false, wait: 0.32 });
    add(0.5, (t) => {
      ctx.fillStyle = "#4b2a19";
      for (let i = 0; i < 7; i++) {
        const side = (i - 3) * 9;
        oval(at.x + side * t * 1.6, at.y - (30 - Math.abs(i - 3) * 5) * Math.sin(Math.PI * t), 2.600 * (1 - t) + 0.8, 2.600 * (1 - t) + 0.8);
        ctx.fill();
      }
    }, { wait: 0.32 });
    // Un rato mojado: brilla donde la mancha va a correr.
    add(24, (t) => halo(at.x, at.y, 52, "196 226 190", 0.2 * (1 - t)), { above: false, lively: false, wait: 0.4 });
  }

  function gust(cell: Point, towns: Point[]): void {
    const from = toScene(cell);
    add(0.8, (t) => {
      ctx.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * 2 * Math.PI + 0.3;
        const [near, far] = [20 + 90 * t, 48 + 120 * t];
        ctx.strokeStyle = `rgb(255 250 236 / ${0.75 * (1 - t)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(from.x + near * Math.cos(angle), from.y + near * 0.3 * Math.sin(angle));
        ctx.quadraticCurveTo(from.x + far * Math.cos(angle + 0.12), from.y + far * 0.3 * Math.sin(angle + 0.12), from.x + far * Math.cos(angle + 0.3), from.y + far * 0.3 * Math.sin(angle + 0.3));
        ctx.stroke();
      }
    }, { above: false });
    for (const town of towns.map(toScene)) {
      add(0.9, (t) => {
        const k = ease(t);
        ctx.fillStyle = "#e7e8d2";
        for (let i = 0; i < 6; i++) {
          const wobble = 6 * Math.sin(i * 2.4 + t * 8);
          oval(from.x + (town.x - from.x) * k + wobble, from.y + (town.y - from.y) * k - 42 * Math.sin(Math.PI * k) + wobble * 0.4, 2, 2);
          ctx.fill();
        }
      });
      add(1, (t) => ring(town, 30 * t, 0.9 * (1 - t), "231 232 210"), { above: false, wait: 0.85 });
    }
  }

  function splash(cell: Point): void {
    const at = toScene(cell);
    add(1.4, (t) => {
      ring(at, 60 + 130 * t, 0.8 * (1 - t), undefined, 4);
      ring(at, 50 + 80 * t, 0.6 * (1 - t), undefined, 2);
    }, { above: false });
    add(0.6, (t) => {
      ctx.fillStyle = "#4b2a19";
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * 2 * Math.PI;
        const far = 66 + 42 * t;
        oval(at.x + far * Math.cos(angle), at.y + far * 0.3 * Math.sin(angle) - 46 * Math.sin(Math.PI * t), 3.500 * (1 - t) + 1, 3.500 * (1 - t) + 1);
        ctx.fill();
      }
    });
  }

  function war(cell: Point): void {
    const at = toScene(cell);
    add(7, (t, now) => {
      for (let i = 0; i < 9; i++) {
        const beat = Math.sin(now * (5 + (i % 4)) + i * 1.9);
        if (beat < 0.35) continue;
        const [x, y] = [at.x + 42 * Math.sin(i * 2.3), at.y + 11 * Math.cos(i * 3.1)];
        halo(x, y, 13, i % 2 ? "255 120 60" : "255 214 120", beat * (1 - t));
      }
    }, { above: false });
  }
  function bloom(cell: Point): void {
    const at = toScene(cell);
    add(3, (t) => ring(at, 70 * ease(t), 1 - t, "214 236 176", 3), { above: false });
  }

  function gain(at: Point, text: string): void {
    add(1.5, (t) => {
      const y = at.y - 26 - 34 * ease(t);
      ctx.globalAlpha = clamp01((1 - t) * 3);
      ctx.font = '19px "Franklin Gothic Medium", "Arial Narrow", sans-serif';
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = 6;
      ctx.strokeStyle = NAVY;
      ctx.strokeText(text, at.x, y);
      ctx.fillStyle = "#fff4d2";
      ctx.fillText(text, at.x, y);
      ctx.globalAlpha = 1;
    }, { lively: false });
  }

  function launch(from: Point, wait = 0, seconds = 3): void {
    const lean = from.x / 900 + (Math.random() - 0.5) * 0.2;
    const size = 0.8 + Math.random() * 0.35;
    const where = (t: number): Point => ({ x: from.x + lean * 420 * t * t, y: from.y - 6 - 400 * t * t });
    add(seconds, (t) => {
      ctx.fillStyle = PAPER;
      for (let i = 1; i < 12; i++) {
        const back = t - i * 0.028;
        if (back < 0) break;
        const { x, y } = where(back);
        ctx.globalAlpha = 0.5 * (1 - i / 12) * (1 - t * 0.6);
        oval(x + 2 * Math.sin(i * 5), y + 12, 2 + i * 0.7, 2 + i * 0.7);
        ctx.fill();
      }
      ctx.globalAlpha = clamp01((1 - t) * 5);
      const at = where(t);
      rocket(at.x, at.y, size, Math.atan2(lean * 840 * t, 800 * t + 40));
      ctx.globalAlpha = 1;
    }, { wait });
  }

  function drawSpoon(): void {
    if (!spoon) return;
    const t = seconds - spoon.start;
    let [x, y] = [70, LIQUID.y - 6];
    if (spoon.phase === "comes") {
      const down = ease(clamp01(t / 2.4));
      y = -260 + (LIQUID.y - 62 + 260) * down + (calm() ? 0 : 5 * Math.sin(t * 2.2));
      ctx.fillStyle = `rgb(0 0 0 / ${0.3 * down})`;
      oval(x, LIQUID.y + 6, 60 * down, 18 * down);
      ctx.fill();
    } else if (spoon.phase === "stirs") {
      const angle = t * 3.2;
      [x, y] = [128 * Math.cos(angle), LIQUID.y - 4 + 34 * Math.sin(angle)];
      ctx.lineCap = "round";
      for (let i = 1; i < 5; i++) {
        ctx.strokeStyle = `rgb(255 240 214 / ${0.4 - i * 0.08})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, LIQUID.y, 128 - i * 12, 36 - i * 4, 0, angle - 1.1 - i * 0.2, angle - 0.25);
        ctx.stroke();
      }
    } else {
      const up = clamp01(t / (spoon.phase === "flees" ? 0.7 : 1.4));
      y = LIQUID.y - 62 - 430 * up * up;
      if (spoon.phase === "flees") x += 9 * Math.sin(t * 50);
      if (up >= 1) {
        spoon = null;
        return;
      }
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = "round";
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 3;
    // El mango sube y se ensancha al final.
    ctx.fillStyle = STEEL;
    ctx.beginPath();
    ctx.moveTo(38, -10);
    ctx.quadraticCurveTo(84, -44, 112, -150);
    ctx.quadraticCurveTo(130, -226, 144, -262);
    ctx.quadraticCurveTo(166, -276, 170, -250);
    ctx.quadraticCurveTo(146, -196, 128, -138);
    ctx.quadraticCurveTo(100, -36, 50, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    oval(0, 0, 56, 21);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#98a5aa";
    oval(-1, 3, 44, 13);
    ctx.fill();
    ctx.fillStyle = "#eef2f0";
    oval(-14, 7, 20, 4);
    ctx.fill();
    ctx.restore();
  }

  /** La bombilla del mate, siempre puesta. */
  function drawBombilla(): void {
    const at = toScene(SIP);
    ctx.lineCap = "round";
    for (const [color, width] of [[NAVY, 13], [STEEL, 8], ["#f2f5f3", 2.500]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(at.x, at.y);
      ctx.lineTo(at.x + 82, at.y - 104);
      ctx.quadraticCurveTo(at.x + 92, at.y - 118, at.x + 116, at.y - 122);
      ctx.stroke();
    }
    ring(at, 13, 0.5);
  }

  function smoke(now: number): void {
    const lamps = mold.lamps().filter((l) => l.level >= 4);
    const step = Math.max(1, Math.floor(lamps.length / 6));
    for (let n = 0; n < 6; n++) {
      const lamp = lamps[n * step];
      if (!lamp) return;
      for (let i = 0; i < 4; i++) {
        const t = (now * 0.16 + i / 4 + n * 0.17) % 1;
        ctx.fillStyle = `rgb(214 206 194 / ${0.34 * Math.sin(Math.PI * t)})`;
        oval(lamp.x + 14 * t * t + 2 * Math.sin(i + now), LIQUID.y + lamp.y - 4 - 40 * t, 2 + 6 * t, 2 + 5 * t);
        ctx.fill();
      }
    }
  }
  function satellites(now: number): void {
    for (let i = 0; i < 3; i++) {
      const a = now * (0.22 + i * 0.07) + i * 2.1;
      const [x, y] = [(212 - i * 34) * Math.cos(a), 92 - i * 14 + (30 - i * 5) * Math.sin(a)];
      ctx.fillStyle = MUSTARD;
      ctx.fillRect(x - 7, y - 1.5, 4, 3);
      ctx.fillRect(x + 3, y - 1.5, 4, 3);
      ctx.fillStyle = PAPER;
      ctx.fillRect(x - 2.500, y - 2.500, 5, 5);
    }
  }

  /** Cohetes, espuma y líquido nuevo. */
  function drawWash(now: number): void {
    if (!washing) return;
    const t = now - washing.start - WASH.launch;
    if (t < 0) return;
    const up = clamp01(t / (WASH.foam * 0.5));
    const down = clamp01((t - WASH.foam) / 0.9);
    if (up >= 1 && !washing.swapped) {
      washing.swapped = true;
      mold.pour(game.cup);
      mold.ease(game.mold, true);
      mold.paint(leaves());
      fill = 0;
    }
    if (t > WASH.foam) fill = ease(clamp01((t - WASH.foam) / WASH.pour));
    if (down < 1) {
      for (let i = 0; i < 90; i++) {
        const angle = i * 2.399;
        const r = Math.sqrt((i + 0.5) / 90);
        const grow = clamp01(up * 1.9 - (i % 9) * 0.1) * (1 - down);
        const size = (13 + ((i * 37) % 17)) * grow;
        const x = r * 236 * Math.cos(angle) + (calm() ? 0 : 3 * Math.sin(now * 3 + i));
        const y = LIQUID.y - 10 * up + r * 66 * Math.sin(angle) - size * 0.4;
        ctx.fillStyle = i % 3 ? "#fffdf6" : "#e4eef0";
        oval(x, y, size, size * 0.86);
        ctx.fill();
        ctx.strokeStyle = "rgb(31 47 92 / .35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    if (t > WASH.foam + WASH.pour) {
      fill = 1;
      washing = null;
    }
  }

  function draw(ms: number): void {
    const now = ms / 1000;
    const dt = Math.min(0.2, Math.max(0, now - last));
    last = seconds = now;
    if ((dirty || easing) && !washing && ms - lastEase >= EASE_MS) {
      lastEase = ms;
      dirty = false;
      easing = mold.ease(game.mold, calm());
      mold.paint(leaves());
    }
    ctx.clearRect(-CANVAS.left, -CANVAS.top, CANVAS.w, CANVAS.h);
    ctx.save();
    oval(0, CUP.y, CUP.innerX, CUP.innerY);
    ctx.clip();
    if (fill > 0) {
      const [w, h] = [LIQUID.rx * (0.55 + 0.45 * fill), LIQUID.ry * (0.55 + 0.45 * fill)];
      const y = LIQUID.y + 22 * (1 - fill);
      ctx.fillStyle = "rgb(31 24 20 / .28)";
      oval(0, y - 3, w + 3, h + 3);
      ctx.fill();
      ctx.drawImage(mold.liquid, -w, y - h, w * 2, h * 2);
      if (fill >= 1) {
        ctx.drawImage(mold.world, -LIQUID.rx, LIQUID.y - LIQUID.ry);
        ctx.globalCompositeOperation = "lighter";
        if (!calm()) {
          for (const [i, lamp] of mold.lamps().entries()) {
            const beat = 0.5 + 0.5 * Math.sin(now * (lamp.level === 2 ? 7 : 1.6) + i * 2.4);
            const color = lamp.level === 2 ? "255 132 40" : lamp.level === 5 ? "190 220 255" : "255 200 110";
            halo(lamp.x, LIQUID.y + lamp.y, game.party > 0 ? 9 : 6, color, (game.party > 0 ? 0.8 : 0.5) * beat);
          }
        }
        for (const e of effects) if (!e.above && now >= e.start) e.draw(Math.min(1, (now - e.start) / e.seconds), now);
        ctx.globalCompositeOperation = "source-over";
        if (aim) {
          ctx.setLineDash([9, 6]);
          ring(aim, aim.radius, 0.95, undefined, 2.500);
          ctx.setLineDash([]);
        }
      }
    }
    ctx.restore();

    if (fill >= 1) {
      if (CUPS[game.cup].sip && !washing) drawBombilla();
      if (game.era >= 4 && !calm()) smoke(now);
      if (game.era === 5) {
        satellites(calm() ? 0 : now);
        if ((nextRocket -= dt) <= 0 && !calm()) {
          nextRocket = (awake ? ROCKET_S.awake : ROCKET_S.rest) * (0.6 + Math.random() * 0.8);
          const at = game.mold.pick(5, Math.random);
          if (at) launch(toScene(at));
        }
      }
    }
    drawWash(now);
    drawSpoon();
    for (const e of effects) if (e.above && now >= e.start) e.draw(Math.min(1, (now - e.start) / e.seconds), now);
    effects = effects.filter((e) => now < e.start + e.seconds);
  }

  return {
    draw, resize, drip, gust, splash, war, bloom, gain,
    refresh: () => (dirty = true),
    sip: () => {
      const at = toScene(SIP);
      for (const wait of [0, 0.4, 0.8]) add(1.1, (t) => ring(at, 74 * (1 - t), 0.8 * t, undefined, 3), { above: false, wait });
    },
    spoon: (phase: "comes" | "stirs" | "leaves" | "flees") => (spoon = { phase, start: performance.now() / 1000 }),
    setAwake: (on: boolean) => (awake = on),
    aimAt: (at: Point | null, cells = 0) => (aim = at && { ...at, radius: (fromCell(cells) - fromCell(0)) * LIQUID.rx }),
    /** Despegan todos y se friega. Con movimiento reducido, se cambia sin más. */
    wash: (from: Point[], cup: CupId) => {
      spoon = null;
      effects = [];
      if (calm()) {
        mold.pour(cup);
        dirty = true;
        return;
      }
      from.forEach((at, i) => launch(toScene(at), 0.1 + i * 0.11, 2.2));
      washing = { start: performance.now() / 1000, swapped: false };
    },
    get washing() {
      return washing !== null;
    },
    get lively() {
      return washing !== null || (spoon !== null && spoon.phase !== "comes") || effects.some((e) => e.lively && seconds >= e.start - 0.1);
    },
  };
}
