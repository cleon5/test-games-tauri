import { SHAPES } from "../balance.ts";
import { degree, loopsOf, middle, shapeOf, type Point, type Star } from "../figure.ts";
import type { Con } from "../sim.ts";
import { circle, curve, dot, ink, INK, mix, oval, TAU, type Ctx, type Tone } from "./pen.ts";
import { drawStar } from "./star.ts";

const COLORS: Tone[] = [["#ff7f6e", "#d9503f"], ["#54d3a4", "#2aa37a"], ["#ff93c4", "#dc5f9a"], ["#ffa14d", "#dc7424"], ["#b993ff", "#8a62d8"], ["#45cbe0", "#1f9bb3"]];
const GOLD: Tone = ["#ffd34d", "#e39d1c"];
const ASLEEP: Tone = ["#36569f", "#2c4789"];
const GOLD_ASLEEP: Tone = ["#8d7a4e", "#74633d"];
const BODY = 34;
const HEAD = 32;

/** Una constelación cerrada, vista como el bicho que es. */
export interface Beast {
  con: Con;
  awake: Tone;
  asleep: Tone;
  shape: keyof typeof SHAPES;
  loops: Star[][];
  ring: Set<Star>;
  tips: Set<Star>;
  /** La estrella que hace de nariz, y las que llevan pata. */
  head: Star;
  feet: Star[];
  at: Point;
  /** De 0, dormido, a 1. Despierta hasta `until`. */
  wake: number;
  until: number;
  poked: number;
  born: number;
}
export function beastOf(con: Con, index: number): Beast {
  const { stars, links } = con;
  const loops = loopsOf(con);
  const head = [...stars].sort((a, b) => b.grade - a.grade || degree(links, a) - degree(links, b) || a.y - b.y)[0]!;
  const low = stars.filter((s) => s !== head).sort((a, b) => b.y - a.y);
  const feet = low.filter((s, i) => i === 0 || Math.abs(s.x - low[0]!.x) > 44).slice(0, 2);
  return {
    con,
    awake: con.gold ? GOLD : COLORS[index % COLORS.length]!,
    asleep: con.gold ? GOLD_ASLEEP : ASLEEP,
    shape: shapeOf(con),
    loops,
    ring: new Set(loops.flat()),
    tips: new Set(stars.filter((s) => degree(links, s) === 1)),
    head,
    feet,
    at: middle(stars),
    wake: 0,
    until: -1,
    poked: -99,
    born: -99,
  };
}

const GESTURE_S = 2.4;
/** Dónde está cada estrella: quieta, respirando o en pleno gesto, que depende de la forma. */
function pose({ con, shape, ring, tips, at, wake, poked }: Beast, now: number): Map<Star, Point> {
  const t = now - poked;
  const amp = t < GESTURE_S ? Math.exp(-1.9 * t) : 0;
  return new Map(con.stars.map((s, i) => {
    let { x, y } = s;
    if (wake > 0) {
      x += Math.sin(now * 1.7 + i) * 1.3 * wake;
      y += Math.cos(now * 2.1 + i * 1.7) * 1.8 * wake;
    }
    if (t >= GESTURE_S) return [s, { x, y }];
    const [dx, dy] = [x - at.x, y - at.y];
    if (shape === "path") y += Math.sin(t * 15 - i * 1.2) * 17 * amp;
    else if (shape === "branch") {
      if (tips.has(s)) {
        x += Math.sin(t * 17 + i * 2) * 11 * amp;
        y += Math.cos(t * 17 + i * 2) * 14 * amp;
      }
    } else if (shape === "loop") {
      // Una vuelta entera, y un saltito.
      const u = Math.min(1, t / 1.3);
      const a = (1 - (1 - u) ** 3) * TAU;
      x = at.x + dx * Math.cos(a) - dy * Math.sin(a);
      y = at.y + dx * Math.sin(a) + dy * Math.cos(a) - Math.sin(u * Math.PI) * 18;
    } else if (shape === "comet") {
      if (ring.has(s)) y -= Math.abs(Math.sin(t * 7)) * 12 * amp;
      else {
        x += Math.sin(t * 13 + i * 0.5) * 20 * amp;
        y += Math.cos(t * 13 + i * 0.5) * 12 * amp;
      }
    } else {
      x = at.x + dx * (1 - Math.sin(t * 14) * 0.2 * amp);
      y = at.y + dy * (1 + Math.sin(t * 14) * 0.26 * amp);
    }
    return [s, { x, y }];
  }));
}

/** `look` es dónde está el ratón, en el cielo. */
export function drawBeast(c: Ctx, beast: Beast, now: number, look: Point): void {
  const { con, loops, head, feet, wake } = beast;
  const at = pose(beast, now);
  const place = (s: Star): Point => at.get(s)!;
  const age = now - beast.born;
  const grow = Math.min(1, age / 0.8);
  const spring = grow >= 1 ? 1 : Math.max(0, 1 - Math.cos(grow * 9) * Math.exp(-4.5 * grow));
  const [w, r, h] = [BODY * spring, HEAD * spring, place(head)];
  const light = mix(beast.asleep[0], beast.awake[0], wake);
  const dark = mix(beast.asleep[1], beast.awake[1], wake);
  const edge = mix("#1a2766", INK, wake);
  const startled = now - beast.poked < 1.2;
  const lines = (dx: number, dy: number) => {
    c.beginPath();
    for (const [a, b] of con.links) {
      const [p, q] = [place(a), place(b)];
      c.moveTo(p.x + dx, p.y + dy);
      c.lineTo(q.x + dx, q.y + dy);
    }
    c.stroke();
  };
  const body = (color: string, width: number, shift: Point = { x: 0, y: 0 }, extra = 0) => {
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = Math.max(0.1, width);
    c.lineCap = c.lineJoin = "round";
    lines(shift.x, shift.y);
    if (grow > 0.3) for (const loop of loops) {
      c.beginPath();
      loop.forEach((s, i) => (i ? c.lineTo(place(s).x + shift.x, place(s).y + shift.y) : c.moveTo(place(s).x + shift.x, place(s).y + shift.y)));
      c.closePath();
      c.fill();
    }
    dot(c, h.x + shift.x, h.y + shift.y, Math.max(0.1, r + extra), color);
  };

  if (spring > 0.5) {
    const kick = now - beast.poked < 1.6 ? Math.sin(now * 24) * 5 : 0;
    feet.forEach((s, i) => {
      for (const o of [-9, 9]) ink(c, oval(place(s).x + o, place(s).y + 22 + kick * Math.sign(o) * (i ? 1 : -1), 8.5, 9), light, dark, { w: 3.6, line: edge });
    });
  }
  body(edge, w + 8, undefined, 4);
  body(dark, w);
  body(light, w - 7, { x: -2.5, y: -3.5 }, -4);
  if (grow > 0.6) for (const loop of loops) {
    const points = loop.map(place);
    const m = middle(points);
    const size = Math.min(...points.map((p) => Math.hypot(p.x - m.x, p.y - m.y)));
    [[0, 0.17], [0.36, 0.12], [0.7, 0.2]].forEach(([turn, big]) => {
      const p = points[Math.floor(turn! * points.length)]!;
      dot(c, m.x + (p.x - m.x) * 0.42, m.y + (p.y - m.y) * 0.42, size * big!, dark);
    });
  }
  // La costura: las líneas que uniste.
  c.setLineDash([9, 8]);
  c.strokeStyle = mix("#9fb8ee", "#fff6d8", wake);
  c.lineWidth = 3;
  lines(0, 0);
  c.setLineDash([]);
  for (const s of con.stars) if (s !== head) drawStar(c, place(s).x, place(s).y, s.grade, { size: 0.74, t: now * wake + s.id, face: false });
  if (age < 0.45) return;

  const open = wake > 0.5;
  const angle = Math.atan2(look.y - h.y, look.x - h.x);
  for (const s of [-1, 1]) {
    const [ex, ey] = [h.x + s * 12.5, h.y - 11];
    if (open) {
      ink(c, circle(ex, ey, startled ? 11.5 : 10), "#ffffff", null, { w: 3 });
      dot(c, ex + Math.cos(angle) * 3.6, ey + Math.sin(angle) * 3.6, 4.6, INK);
    } else curve(c, edge, 3, ex - 7, ey, ex, ey + 6, ex + 7, ey);
  }
  if (open && startled) {
    c.fillStyle = INK;
    c.fill(oval(h.x, h.y + 17, 7, 8));
    dot(c, h.x, h.y + 21, 3.6, "#ff7f6e");
  } else curve(c, edge, 3, h.x - 9, h.y + 13, h.x, h.y + (open ? 24 : 18), h.x + 9, h.y + 13);
  drawStar(c, h.x, h.y + 3, head.grade || 1, { size: 0.44, face: false });
}
