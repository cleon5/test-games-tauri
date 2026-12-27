import { GLASS, radius } from "./balance.ts";
import { wax, type Bubble } from "./sim.ts";

/** Píxeles de la página por unidad del juego. */
export const UNIT = 2;
const WIDTH = GLASS.width * UNIT;
const HEIGHT = GLASS.height * UNIT;
/** Por dentro del vidrio, algo más ancho que lo que alcanza la cera. */
const OUTLINE = "M43 0H101C111 78 137 126 137 184C137 222 128 246 124 264H20C16 246 7 222 7 184C7 126 33 78 43 0Z";
/** Lo que tarda el dibujo en alcanzar a la simulación: suaviza los 10 pasos por segundo. */
const EASE_MS = 120;
/** Lo que está en la mano sigue al cursor casi sin retraso. */
const HAND_EASE_MS = 25;
/** Campo en el centro de una burbuja. Bajo, para que varias juntas no se quemen. */
const FIELD = 0.5;
/** Hasta dónde llega el campo, en radios. Corto, para que cada burbuja conserve su color. */
const REACH = 1.5;
const PICK_MARGIN = 3;
const MAX_SPARKS = 60;

interface Shown {
  x: number;
  y: number;
  r: number;
  rgb: [number, number, number];
}

export interface Scene {
  /** La bola en la mano y dónde está el cursor, en unidades. `null` si se ve fuera de la lámpara. */
  held: { bubble: Bubble; at: { x: number; y: number } | null } | null;
  marked: Bubble | null;
  /** De 0 a 1. */
  warmth: number;
  glitter: number;
  /** Lo que la página encoge la lámpara: recogida no hacen falta tantos puntos. */
  zoom: number;
}

function makeLayer() {
  const canvas = document.createElement("canvas");
  return { canvas, ctx: canvas.getContext("2d")! };
}

export function createLavaView(canvas: HTMLCanvasElement, bubbles: () => readonly Bubble[], scene: () => Scene) {
  const ctx = canvas.getContext("2d")!;
  const field = makeLayer();
  const lava = makeLayer();
  const outline = new Path2D(OUTLINE);
  const shown = new Map<Bubble, Shown>();
  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    x: Math.random() * WIDTH, y: Math.random() * HEIGHT, size: 1 + 1.6 * Math.random(), speed: 4 + 9 * Math.random(),
  }));
  // Un degradado nuevo por bola y fotograma llenaba la memoria: se guarda hasta que cambia el color.
  const glows = new Map<Shown, { color: string; soft: CanvasGradient }>();
  let warm = { alpha: -1, soft: null as CanvasGradient | null };
  let last = 0;

  /** Halo de radio 1, para dibujarlo escalado. */
  function glowOf(s: Shown): CanvasGradient {
    const color = s.rgb.map(Math.round).join(" ");
    const kept = glows.get(s);
    if (kept?.color === color) return kept.soft;
    const soft = field.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    // (1 - d²)²: suave en el borde, para que dos burbujas cercanas formen un cuello.
    for (const d of [0, 0.25, 0.5, 0.75, 1]) soft.addColorStop(d, `rgb(${color} / ${FIELD * (1 - d * d) ** 2})`);
    glows.set(s, { color, soft });
    return soft;
  }

  /** La bombilla está abajo y alumbra más cuanto más calienta. */
  function warmth(level: number): CanvasGradient {
    const alpha = Math.round((0.25 + 0.6 * level) * 100) / 100;
    if (warm.soft && warm.alpha === alpha) return warm.soft;
    const soft = ctx.createLinearGradient(0, HEIGHT, 0, 110);
    soft.addColorStop(0, `rgb(255 214 140 / ${alpha})`);
    soft.addColorStop(1, "rgb(255 214 140 / 0)");
    warm = { alpha, soft };
    return soft;
  }

  function follow(now: number, held: Scene["held"]): void {
    const passed = Math.min(1000, now - last);
    const ease = (ms: number) => 1 - Math.exp(-passed / ms);
    const t = ease(EASE_MS);
    last = now;
    const alive = new Set(bubbles());
    for (const b of alive) {
      const s = shown.get(b) ?? { x: b.x, y: b.y, r: 0, rgb: [...b.color.rgb] as Shown["rgb"] };
      const hand = held?.bubble === b ? held.at : null;
      const to = hand ?? b;
      const pace = hand ? ease(HAND_EASE_MS) : t;
      s.x += (to.x - s.x) * pace;
      s.y += (to.y - s.y) * pace;
      s.r += (radius(wax(b)) - s.r) * t;
      s.rgb.forEach((c, i) => (s.rgb[i] = c + (b.color.rgb[i]! - c) * t));
      shown.set(b, s);
    }
    // Las fundidas y las derretidas encogen en su sitio en vez de desaparecer de golpe.
    for (const [b, s] of shown) {
      if (alive.has(b)) continue;
      s.r -= s.r * t;
      if (s.r >= 0.5) continue;
      shown.delete(b);
      glows.delete(s);
    }
  }

  function drawLava(scale: number, visible: Shown[]): void {
    const { width, height } = canvas;
    field.ctx.setTransform(1, 0, 0, 1, 0, 0);
    field.ctx.clearRect(0, 0, width, height);
    field.ctx.globalCompositeOperation = "lighter";
    for (const s of visible) {
      const unit = scale * UNIT;
      const reach = REACH * s.r;
      field.ctx.setTransform(unit * reach, 0, 0, unit * reach, unit * s.x, unit * s.y);
      field.ctx.fillStyle = glowOf(s);
      field.ctx.fillRect(-1, -1, 2, 2);
    }
    lava.ctx.clearRect(0, 0, width, height);
    lava.ctx.drawImage(field.canvas, 0, 0);
  }

  function draw(now: number): void {
    const view = scene();
    const scale = devicePixelRatio * view.zoom;
    const [width, height] = [Math.round(WIDTH * scale), Math.round(HEIGHT * scale)];
    if (canvas.width !== width || canvas.height !== height) {
      for (const each of [canvas, field.canvas, lava.canvas]) Object.assign(each, { width, height });
      lava.ctx.filter = "url(#goo)";
    }
    follow(now, view.held);
    const out = view.held && !view.held.at ? view.held.bubble : null;
    const visible = [...shown].filter(([b]) => b !== out).map(([, s]) => s);
    drawLava(scale, visible);

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.save();
    ctx.clip(outline);
    ctx.fillStyle = warmth(view.warmth);
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(lava.canvas, 0, 0, WIDTH, HEIGHT);
    sparks.slice(0, view.glitter * 4).forEach((p, i) => {
      ctx.fillStyle = Math.sin(now / 300 + i * 2) > 0.2 ? "#c79a45" : "#fff";
      ctx.fillRect(p.x + 4 * Math.sin(now / 900 + i), (p.y + (now / 1000) * p.speed) % HEIGHT, p.size, p.size);
    });
    ctx.fillStyle = "rgb(255 255 255 / 0.42)";
    for (const { x, y, r } of visible) {
      ctx.beginPath();
      ctx.ellipse(UNIT * (x - r * 0.34), UNIT * (y - r * 0.4), UNIT * r * 0.22, UNIT * r * 0.12, -0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    const ring = view.marked && view.marked !== out && shown.get(view.marked);
    if (ring) {
      ctx.beginPath();
      ctx.arc(UNIT * ring.x, UNIT * ring.y, UNIT * ring.r + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#fbfaf5";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = "#35363b";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** La bola que se ve en ese punto, en unidades de la botella. */
  function pick(x: number, y: number, except: Bubble | null = null, margin = PICK_MARGIN): Bubble | null {
    let best: Bubble | null = null;
    let nearest = margin;
    for (const b of bubbles()) {
      const s = shown.get(b);
      const gap = s && b !== except ? Math.hypot(s.x - x, s.y - y) - s.r : Infinity;
      if (gap < nearest) [nearest, best] = [gap, b];
    }
    return best;
  }

  /** Dónde se ve una bola ahora mismo, en unidades. */
  const seen = (b: Bubble): Readonly<Shown> | undefined => shown.get(b);

  return { draw, pick, seen };
}
