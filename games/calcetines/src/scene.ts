import { drawItem, peg } from "./art-item.ts";
import { basket, burst, glint, ground, lanterns, pipe, RARITY, rays, soap, stars } from "./art-place.ts";
import { agent, bundle, celebrity, coin, fluff, glass, HOLE, keeper, machine, portrait, post, routeSign, STALL, stallBack, stallFront, tin, TRADE, vortex, ware, type Mood } from "./art-scene.ts";
import { formatNumber } from "@testgames/core";
import { MARKETS, RUN, STOP_S } from "./balance.ts";
import { BUBBLE, bubbleRect, celebX, joins, OPTIONS, TAG, tagRect, type Hit, type Rect } from "./hits.ts";
import { G, H, LINE, PIPE, ropeAt, waitX } from "./layout.ts";
import { CELEBRITIES } from "./news.ts";
import {
  box, BUTTER, clamp, dot, DOWN, GUM, hash, HEAVY, INK, key, label, measure, MINT, MUTED, needle, oval, patch, path, RED, ribbon, SATIN, shout, shoutWidth, stitch, strokePath, TAU, UP, wrap, write,
} from "./pen.ts";
import type { Celeb, Game, Item } from "./sim.ts";
import { nextGoal } from "./shop.ts";
import { setRatio, stamp } from "./sprites.ts";
import { o, upper, type WorldDef } from "./worlds.ts";
import { NOTE_S, type Hung, type Yard } from "./yard.ts";

export interface Tip {
  text: string;
  x: number;
  y: number;
}
export interface Show {
  game: Game;
  yard: Yard;
  hover: Hit | null;
  /** Texto suelto sobre lo que señalas; los calcetines y los puestos llevan su propia ficha. */
  card: { title: string; text: string; x: number; y: number } | null;
  tips: Tip[];
}
const CELL = { ox: 36, oy: 72, w: 72, h: 80 } as const;
/** Los colores de satén, aclarados para leerse sobre tinta. */
const LIT: Record<string, string> = { [UP]: "#86f0a4", [DOWN]: "#ff9c8f", [INK]: "#e6e2ff", "#b07a00": BUTTER, "#7b4fd6": "#cdb4ff" };
const ease = (t: number): number => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const times = (n: number): string => `×${(Math.round(n * 10) / 10).toString().replace(".", ",")}`;

/** «un par», «dos estuches», «una suelta»: lo que pide un famoso. */
/** Una muestra de cada clase, siempre la misma, para carteles y puestos. */
const sample = ({ looks }: WorldDef, kind: number) => ({ kind, seed: (3 + kind * 5) % looks[kind]!, set: false });

export function wish(game: Game, celeb: Celeb): string {
  const { def } = game.here;
  const { sets } = CELEBRITIES[celeb.who]!;
  if (!sets) return `un${def.thing.fem ? "a" : "o"} suelt${o(def)}`;
  return celeb.wants > 1 ? `dos ${def.set.many}` : `un ${def.set.name}`;
}

export function createScene(canvas: HTMLCanvasElement) {
  /** Donde se dibuja: la pantalla o, mientras se cose, una imagen. */
  let c = canvas.getContext("2d")!;
  let width = 0;
  let ratio = 1;

  function resize(): number {
    ratio = devicePixelRatio || 1;
    setRatio(ratio);
    width = innerWidth;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(H * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${H}px`;
    return width;
  }

  /** Lo que cambia poco: se cose una vez en una imagen y se vuelve a coser solo si cambia `key`. `paint` usa las coordenadas de la escena. */
  function still(key: string, [x, y, w, h]: Rect, paint: () => void): void {
    stamp(c, key, 0, 0, { ox: -x, oy: -y, w, h }, (k) => {
      const screen = c;
      c = k;
      try {
        paint();
      } finally {
        c = screen;
      }
    });
  }

  // --- Lavadoras y lata ---
  function portals({ game, yard, hover }: Show): void {
    const { here } = game;
    const { layout, shake, flash, time } = yard;
    const world = here.def.id;
    const list = [...layout.portals.map((at, i) => ({ ...at, i, second: false })), ...(layout.dryer ? [{ ...layout.dryer, i: layout.portals.length, second: true }] : [])];
    // De arriba abajo: la de abajo tapa las patas de la que lleva encima.
    for (const { x, y, i, second } of list.sort((a, b) => a.y - b.y)) {
      const p = second ? null : here.portals[i]!;
      const done = p ? clamp(1 - p.left / p.long, 0, 1) : 0.5;
      const kick = shake[i] ?? 0;
      // Cuando está por soltar algo, tiembla.
      const eager = p && p.left < 2.5 ? (2.5 - p.left) / 2.5 : 0;
      const dx = yard.still ? 0 : Math.sin(time * 58 + i) * (kick * 2.6 + eager * 0.9);
      const on = (hover?.target.type === "portal" && hover.target.index === i) || (second && hover?.target.type === "dryer");
      const cy = y - (on ? 1.5 : 0);
      // Al soltar algo se aplasta y rebota.
      const squash = yard.still ? 0 : Math.sin(kick * Math.PI * 2) * 0.09 * kick;
      stamp(c, `${world}-${second ? "segundo" : "portal"}`, x + dx, cy, CELL, (k) => patch(k, (s) => machine(s, world, second), { tall: 60 }), { sx: 1 + squash, sy: 1 - squash });
      stamp(c, `${world}-remolino`, x + dx, cy + HOLE.y, { ox: 18, oy: 18, w: 36, h: 36 }, (k) => vortex(k, world), { turn: yard.still ? 0 : -time * (0.7 + eager * 5 + kick * 6) - i });
      stamp(c, "cristal", x + dx, cy + HOLE.y, { ox: 18, oy: 18, w: 36, h: 36 }, glass);
      if (p) {
        // Lo que falta, cosido alrededor de la puerta.
        c.save();
        c.translate(x + dx, cy + HOLE.y);
        c.rotate(-Math.PI / 2);
        c.lineCap = "butt";
        for (const [w, tone] of [[4.4, INK], [2.6, BUTTER]] as const) {
          c.lineWidth = w;
          c.strokeStyle = tone;
          c.beginPath();
          c.arc(0, 0, HOLE.r + 2.4, 0, Math.max(0.02, done) * TAU);
          c.stroke();
        }
        c.restore();
      }
      const glow = flash[i] ?? 0;
      if (glow > 0) {
        c.globalAlpha = glow * 0.8;
        dot(c, x + dx, cy + HOLE.y, HOLE.r * (1.1 + (1 - glow) * 0.7), "#ffffff");
        c.globalAlpha = 1;
      }
    }
  }

  function purse({ game, yard, hover }: Show): void {
    const { here } = game;
    const { layout, time } = yard;
    const heap = Math.min(16, Math.floor(Math.log2(here.money + 1) * 1.1));
    const lift = hover?.target.type === "tin" ? -2 : 0;
    // La lata da un brinco mientras entra dinero.
    const gain = yard.still ? 0 : yard.gain;
    const bounce = Math.sin(gain * Math.PI * 3) * 0.07 * gain;
    stamp(c, `lata-${here.def.id}-${heap}`, layout.tin, G + lift, { ox: 50, oy: 60, w: 100, h: 68 }, (k) => patch(k, (p) => tin(p, here.def.id, heap), { tall: 40 }), { sx: 1 + bounce, sy: 1 - bounce });
    const text = formatNumber(yard.money);
    stamp(c, `cuenta-${here.def.id}-${text}`, layout.tin, G - 53, { ox: 76, oy: 32, w: 152, h: 46 }, (k) => {
      const x = -(shoutWidth(k, text, 25) + 24) / 2;
      coin(k, here.def.id, x + 9, -8.4, 9.4);
      shout(k, text, x + 24, 0, 25, "#ffd85e", "left");
    }, { sx: 1 + gain * 0.16, sy: 1 + gain * 0.16 });

    const goal = nextGoal(game);
    if (!goal) return;
    const [tx, ty] = tagRect(yard);
    const on = hover?.target.type === "goal";
    const part = Math.round(clamp(here.money / goal.price!, 0, 1) * 50) / 50;
    // Cuando ya alcanza, el botón se ilumina y bota un poco.
    const hop = goal.can && !on && !yard.still ? Math.max(0, Math.sin(time * 3.4)) * 2.4 : 0;
    stamp(c, `meta-${here.def.id}-${goal.name}-${goal.price}-${goal.can}-${on}-${part}`, tx, ty - hop, { ox: 4, oy: 5, w: TAG.w + 8, h: TAG.h + 14 }, (k) => {
      const y = key(k, 0, 0, TAG.w, TAG.h, goal.can ? "#6fe08f" : "#d9d6ef", on);
      const id = goal.goal.type === "upgrade" ? goal.goal.id : "informantes";
      k.save();
      k.translate(20, y + 19);
      k.scale(0.84, 0.84);
      if (goal.goal.type === "world") vortex(k, here.def.id);
      else if (goal.goal.type === "contact") portrait(k, here.contacts);
      else ware(k, id, here.def.id);
      k.restore();
      write(k, goal.name, 41, y + 14.5, 11.5, INK, { align: "left", fit: TAG.w - 47 });
      k.font = `900 14px ${HEAVY}`;
      k.fillStyle = goal.can ? "#0a5a34" : "#4a4478";
      k.fillText(formatNumber(goal.price!), 41, y + 28.5);
      // Cuánto falta.
      k.fillStyle = INK;
      k.fill(box(6, y + TAG.h - 8, TAG.w - 12, 5.4, 2.7));
      k.fillStyle = goal.can ? "#fff6c2" : BUTTER;
      if (part) k.fill(box(7, y + TAG.h - 7, Math.max(4, (TAG.w - 14) * part), 3.4, 1.7));
    });
  }

  // --- Tendedero ---
  const pose = (h: Hung) => {
    const squash = h.pop > 0 ? Math.sin(h.pop * Math.PI * 2) * 0.14 * h.pop : 0;
    return { sx: 1 + squash, sy: 1 - squash };
  };
  function line({ game, yard, hover }: Show): void {
    const { layout } = yard;
    const [a, b] = layout.posts;
    const world = game.here.def.id;
    still(`cuerda-${a}-${b}`, [a - 18, LINE - 14, b - a + 36, G - LINE + 24], () => {
      for (const x of layout.posts) stamp(c, "poste", x, G, { ox: 16, oy: 146, w: 32, h: 154 }, (k) => patch(k, (p) => post(p, G - LINE + 4), { edge: 1.8 }));
      const rope = new Path2D();
      rope.moveTo(a, LINE);
      for (let i = 1; i <= 24; i++) rope.lineTo(a + ((b - a) * i) / 24, ropeAt(layout, a + ((b - a) * i) / 24));
      for (const [w, tone] of [[5.4, INK], [3.8, SATIN], [1.8, RED]] as const) strokePath(c, rope, tone, w);
    });

    const over = hover?.target.type === "item" ? hover.target.id : hover?.target.type === "join" ? hover.target.id : -1;
    const twins = game.here.find(over);
    const count = (it: Item) => (it.set ? game.here.def.set.size : 1);
    const draw = (item: Item) => {
      const h = yard.hung.get(item.id);
      if (!h) return;
      const s = yard.spot(h);
      const kin = twins && !item.set && !twins.set && item.id !== over && item.seed === twins.seed && item.kind === twins.kind;
      const lift = item.id === over ? -4 : kin ? Math.sin(yard.time * 9) * 2 - 2 : 0;
      if (h.pack > 0) {
        // En el bulto: aquí queda su sombra, por si te arrepientes.
        c.globalAlpha = 0.26;
        drawItem(c, world, item, count(item), s.x, s.y + 4, {});
        c.globalAlpha = 1;
        if (h.pack < 1) {
          const [bx, by] = [waitX(layout, 0) + 16, G - 18];
          const k = h.pack;
          drawItem(c, world, item, count(item), s.x + (bx - s.x) * k, s.y + (by - s.y) * k - Math.sin(k * Math.PI) * 40, { turn: k * 5, sx: 1 - k * 0.75, sy: 1 - k * 0.75 });
        }
      } else {
        const near = item.id === over ? 1.07 : 1;
        drawItem(c, world, item, count(item), s.x, s.y + 4 + lift, { turn: s.turn, sx: pose(h).sx * s.scale * near, sy: pose(h).sy * s.scale * near });
        // Lo raro destella de vez en cuando.
        const beat = (yard.time * 0.42 + hash(item.id)) % 1;
        if (item.kind >= 3 && !h.fly && !yard.still && beat < 0.22) {
          const turnAt = Math.floor(yard.time * 0.42 + hash(item.id));
          glint(c, s.x - 8 + hash(turnAt + item.id) * 22, s.y + 18 + hash(turnAt * 3 + item.id) * 38, Math.sin((beat / 0.22) * Math.PI) * 8);
        }
      }
      // Las ligas y las tapas se cuelgan solas.
      if (!h.fly && (world === "calcetines" || world === "controles")) {
        const color = h.pack > 0 ? "#b8b5d4" : item.kind === 5 ? BUTTER : item.set ? MINT : "#e3b36b";
        stamp(c, `pinza${color}`, s.x, s.y + 1, { ox: 9, oy: 16, w: 18, h: 30 }, (k) => patch(k, (p) => peg(p, color), { edge: 1.2, ink: 0.7 }), { turn: h.turn * 0.3 });
      }
    };
    const { items } = game.here;
    // Lo legendario brilla por detrás de todo lo demás.
    for (const item of items) {
      const h = item.kind === 5 ? yard.hung.get(item.id) : null;
      if (!h || h.pack) continue;
      const s = yard.spot(h);
      stamp(c, "rayos", s.x + 6, s.y + 38, { ox: 60, oy: 60, w: 120, h: 120 }, rays, { turn: yard.still ? 0 : yard.time * 0.5, sx: s.scale, sy: s.scale });
    }
    for (const item of items) if (item.id !== over) draw(item);
    const top = game.here.find(over);
    if (top) draw(top);

    for (const j of joins(game, yard)) {
      const on = hover?.target.type === "join" && hover.target.id === j.id;
      const beat = yard.still ? 1 : 1 + Math.sin(yard.time * 5) * 0.05;
      stamp(c, `alfiler${game.here.def.set.pay}`, j.x, j.y, { ox: 24, oy: 20, w: 48, h: 40 }, (k) => {
        patch(k, (p) => p.fill(box(-15, -11, 30, 22, 11), BUTTER, 0), { edge: 1.6 });
        // Seguro abierto, y lo que vale juntarlos.
        strokePath(k, path("M-9 5.6H9.4A3 3 0 0 0 9.4 -0.4"), INK, 1.5);
        dot(k, -9.6, 5.6, 1.8, INK);
        write(k, `×${game.here.def.set.pay}`, 0, 2.6, 13, INK);
      }, { sx: (on ? 1.16 : 1) * beat, sy: (on ? 1.16 : 1) * beat });
    }
  }

  function signs({ game, yard, hover }: Show): void {
    const x = yard.layout.posts[1];
    const on = hover?.target.type === "route";
    (["calle", "ducto"] as const).forEach((route, i) => {
      const lit = game.here.route === route;
      stamp(c, `ruta-${route}-${lit}`, x + (lit ? 3 : 0) + (on && !lit ? 2 : 0), G - 86 + i * 24, { ox: 38, oy: 16, w: 76, h: 32 }, (k) => patch(k, (p) => routeSign(p, route.toUpperCase(), lit), { edge: 1.6 }));
    });
  }
  /** La calle: suelo con el ducto dentro, farolillos y una cesta donde haya hueco. */
  function place({ game, yard: { layout } }: Show): void {
    const world = game.here.def.id;
    const [from, to] = [layout.posts[1] + 22, layout.stalls.at(-1)! + 20];
    const edge = layout.stalls[0]! - layout.stallWidth / 2;
    const gap = edge - layout.posts[1];
    still(`suelo-${world}-${width}-${from}`, [0, G - 18, width, H - G + 18], () => {
      c.save();
      c.translate(0, G);
      ground(c, world, width, H - G);
      c.restore();
      pipe(c, from, to, G, PIPE);
    });
    if (gap > 150) still(`farolillos-${layout.posts[1]}-${edge}`, [layout.posts[1] - 4, LINE - 34, gap + 12, 112], () => lanterns(c, [layout.posts[1], LINE + 2], [edge + 5, G - STALL.h + 10]));
    if (gap > 430) stamp(c, "cesta", edge - 78, G + 1, { ox: 40, oy: 52, w: 96, h: 60 }, basket);
  }

  // --- Hilo de precios ---
  /** El precio, cosido minuto a minuto; la aguja dice hacia dónde va. */
  function thread(past: number[], now: number, next: number, x: number, y: number, w: number, h: number): void {
    const at = (v: number) => y - clamp(Math.log2(v) / 1.6, -1, 1) * h;
    // Entre minuto y minuto también lo mueven los sucesos y tus ventas.
    const values = [...past.slice(0, -1), now];
    const last = now;
    const color = last >= 1.05 ? UP : last <= 0.95 ? DOWN : MUTED;
    strokePath(c, path(`M${x} ${y}H${x + w}`), "#b9b5d6", 1, [2, 3]);
    const step = w / Math.max(1, values.length - 1);
    const p = new Path2D();
    values.forEach((v, i) => (i ? p.lineTo(x + i * step, at(v)) : p.moveTo(x, at(v))));
    strokePath(c, p, color, 2, [3.6, 1.7]);
    const tilt = clamp(Math.atan2(at(next) - at(last), step * 1.1), -1.15, 1.15);
    needle(c, x + w, at(last), tilt, 15, color);
  }
  /** Lo que vendrá, si hay informantes; si no, por dónde venía. */
  function nextOf(game: Game, market: number, kind: number): number {
    const { past } = game.here.prices.lines[market]![kind]!;
    const now = game.boost(market, kind);
    if (game.here.levels.informantes) return game.boost(market, kind, true);
    return now * (now / (past.at(-2) ?? now)) ** 0.7;
  }

  // --- Puestos ---
  function stalls({ game, yard, hover }: Show): void {
    const { here } = game;
    const { layout } = yard;
    const items = game.packed;
    const w = layout.stallWidth;
    layout.stalls.forEach((x, m) => {
      const open = m < here.contacts;
      const frame = { ox: w / 2 + 8, oy: STALL.h + 8, w: w + 16, h: STALL.h + 14 };
      const thirst = here.def.kinds.map((_, k) => k).slice(0, 5).sort((a, b) => game.boost(m, b) - game.boost(m, a))[0]!;
      if (open) {
        stamp(c, `trastienda${m}`, x, G, frame, (k) => patch(k, (p) => stallBack(p, w, m)));
        // Lo que más quiere ahora cuelga dentro: se ve sin leer nada.
        const sway = yard.still ? 0 : Math.sin(yard.time * 1.3 + m * 2) * 0.05;
        drawItem(c, here.def.id, sample(here.def, thirst), 1, x + w * 0.24, G - STALL.h + 32, { turn: sway, sx: 0.74, sy: 0.74 });
        const cheer = yard.cheer[m]!;
        const hop = yard.still ? 0 : Math.abs(Math.sin(cheer * Math.PI * 3)) * 9 * cheer;
        const breathe = yard.still ? 1 : 1 + Math.sin(yard.time * 1.7 + m * 2) * 0.018;
        const shut = !yard.still && (yard.time + m * 1.37) % 4.3 < 0.17;
        const seen = yard.mouse.y > 0 && yard.mouse.x > -900;
        const mood: Mood = cheer > 0 ? "feliz" : shut ? "parpadea" : seen && Math.abs(yard.mouse.x - x) > 60 ? (yard.mouse.x < x ? "mira-1" : "mira1") : "mira0";
        stamp(c, `tendero${m}${mood}`, x + (m === 2 ? -8 : 0) - w * 0.2, G - STALL.counter - 2 - hop, { ox: 46, oy: 72, w: 92, h: 82 }, (k) => patch(k, (p) => keeper(p, m, mood), { edge: 1.8, tall: 56 }), { sx: 1.1, sy: breathe * 1.1 });
      }
      stamp(c, `puesto${m}${open}${w}`, x, G, frame, (k) => patch(k, (p) => stallFront(p, w, m, open), { tall: STALL.h }));
      const on = hover?.target.type === "stall" && hover.target.market === m;
      const [lx, ly, lw, lh] = [x - w / 2 + 9, G - STALL.counter + 8, w - 18, 34];
      const area: Rect = [lx - 4, ly - 4, lw + 8, lh + 13];
      if (!open) {
        const next = m === here.contacts;
        const can = next && here.money >= here.contactPrice!;
        still(`cerrado${m}|${x}|${w}|${next}|${here.contactPrice}|${can}|${on}`, area, () => {
          if (!next) {
            label(c, lx + 22, ly + 3, lw - 44, lh - 8, { sewn: false, color: "#d9d6ef" });
            write(c, "Cerrado", x, ly + 21, 13, MUTED);
            return;
          }
          const dy = ly + key(c, lx, ly, lw, lh, can ? "#6fe08f" : "#d9d6ef", on);
          write(c, `Conocer a ${MARKETS[m]!.keeper}`, x, dy + 14.5, 11, INK, { fit: lw - 14 });
          c.font = `900 14px ${HEAVY}`;
          c.fillStyle = can ? "#0a5a34" : "#4a4478";
          c.fillText(formatNumber(here.contactPrice!), x, dy + 29);
        });
        return;
      }
      // El precio cambia con cada venta y cada minuto; entre medias, el cartel es el mismo.
      const worth = items.length ? Math.round(game.offer(items, m)) : 0;
      const boosts = here.def.kinds.map((_, k) => `${game.boost(m, k).toFixed(2)}/${nextOf(game, m, k).toFixed(2)}`).join();
      still(`etiqueta${m}|${x}|${w}|${on}|${here.def.id}|${items.map((it) => `${it.kind}${it.set}`).join()}|${worth}|${boosts}|${game.minutes}`, area, () => {
        const live = items.length > 0;
        const dy = live ? ly + key(c, lx, ly, lw, lh, on ? "#ffe07a" : "#fff3b8", on) : ly;
        if (!live) label(c, lx, ly, lw, lh, { thread: TRADE[m]!, sewn: false });
        if (live) {
          // Lo que dan por el bulto, y cómo ha ido.
          const fair = items.reduce((sum, it) => sum + game.normal(it, m), 0);
          const mix = (value: (kind: number) => number) => items.reduce((sum, it) => sum + game.normal(it, m) * value(it.kind), 0) / fair;
          const long = here.prices.lines[m]![0]!.past.length;
          const now = mix((k) => game.boost(m, k));
          coin(c, here.def.id, lx + 14, dy + 13, 6.4);
          c.textAlign = "left";
          c.font = `900 17px ${HEAVY}`;
          c.fillStyle = INK;
          c.fillText(formatNumber(game.offer(items, m)), lx + 24, dy + 19.4, lw * 0.5 - 20);
          trend(now, lx + 10, dy + 30.6, 11);
          thread(Array.from({ length: long }, (_, i) => mix((k) => here.prices.lines[m]![k]!.past[i]!)), now, mix((k) => nextOf(game, m, k)), lx + lw * 0.56, dy + lh / 2, lw * 0.44 - 24, 11);
        } else {
          const now = game.boost(m, thirst);
          trend(now, lx + 9, ly + 24.6, lw < 125 ? 16 : 20);
          thread(here.prices.lines[m]![thirst]!.past, now, nextOf(game, m, thirst), lx + lw * 0.6, ly + lh / 2, lw * 0.4 - 24, 11);
        }
      });
      // En su pico: ahora o nunca.
      const top = game.boost(m, thirst);
      if (top >= 2) {
        const beat = yard.still ? 0 : Math.sin(yard.time * 4.4 + m);
        const said = times(top);
        stamp(c, `pico${said}`, x + w / 2 - 20, G - STALL.h + 2, { ox: 36, oy: 36, w: 72, h: 72 }, (k) => burst(k, said, (t) => {
          k.textAlign = "center";
          k.font = `900 16px ${HEAVY}`;
          k.fillStyle = "#b0171c";
          k.fillText(t, 0, 5.6, 42);
        }), { turn: -0.14 + beat * 0.06, sx: 1 + beat * 0.05, sy: 1 + beat * 0.05 });
      }
    });
  }
  /** «×1,9» con su flecha: verde si pagan de más, rojo si pagan de menos. */
  function trend(now: number, x: number, y: number, size: number): void {
    const tone = now >= 1.05 ? UP : now <= 0.95 ? DOWN : MUTED;
    const s = size * 0.36;
    c.fillStyle = tone;
    if (tone === UP) c.fill(path(`M${x} ${y}h${s * 2}l${-s} ${-s * 1.9}Z`));
    else if (tone === DOWN) c.fill(path(`M${x} ${y - s * 1.9}h${s * 2}l${-s} ${s * 1.9}Z`));
    else c.fill(box(x, y - s * 1.3, s * 2, s * 0.7, s * 0.3));
    c.textAlign = "left";
    c.font = `900 ${size}px ${HEAVY}`;
    c.fillText(times(now), x + s * 2 + size * 0.2, y);
  }

  /** Tablero de un puesto: todos sus precios. */
  function board({ game }: Show, m: number, x: number): void {
    const { here } = game;
    const { def } = here;
    const w = 356;
    const row = 23;
    const h = 28 + def.kinds.length * row + 23;
    const left = clamp(x - w / 2, 8, width - w - 8);
    const top = G - STALL.h - 12 - h;
    label(c, left, top, w, h, { sewn: false });
    ribbon(c, left, top, w, 25, TRADE[m]!);
    write(c, MARKETS[m]!.keeper, left + 12, top + 18, 14.5, "#ffffff", { align: "left", script: true });
    write(c, upper(`suelt${o(def)}`), left + w - 78, top + 17.4, 12, "#ffffff", { align: "right" });
    write(c, upper(def.set.name), left + w - 14, top + 17.4, 12, "#ffffff", { align: "right" });
    def.kinds.forEach((kind, k) => {
      const y = top + 45 + k * row;
      const now = game.boost(m, k);
      const fresh = { id: -1, kind: k, seed: -1, set: false, hung: 0 };
      if (k === game.dayKind(game.env)) {
        c.fillStyle = "#ffe07a";
        c.fill(box(left + 5, y - 16, w - 10, row - 1, 5));
      } else if (k % 2) {
        c.fillStyle = "#e9e7f6";
        c.fill(box(left + 5, y - 16, w - 10, row - 1, 5));
      }
      drawItem(c, def.id, sample(def, k), 1, left + 17, y - 15, { sx: 0.29, sy: 0.29 });
      write(c, kind.name, left + 31, y, 12.5, INK, { align: "left", fit: 86 });
      thread(here.prices.lines[m]![k]!.past, now, nextOf(game, m, k), left + 122, y - 4, 40, 8.5);
      trend(now, left + 184, y, 12);
      const amount = (set: boolean) => formatNumber(game.normal({ ...fresh, set }, m) * now * game.noseBonus);
      write(c, amount(false), left + w - 78, y, 13.5, INK, { align: "right" });
      write(c, amount(true), left + w - 14, y, 13.5, INK, { align: "right" });
    });
    const risk = Math.round(game.risk(m) * 100);
    write(c, `Por ${here.route === "calle" ? "la calle" : "el ducto"}: ${Math.round(game.long(m))} s, riesgo ${risk} %`, left + 12, top + h - 7, 11.5, risk >= 20 ? DOWN : MUTED, { align: "left" });
    write(c, "en amarillo, la moda de hoy", left + w - 12, top + h - 7, 10.5, MUTED, { align: "right", weight: 400 });
  }

  // --- Pelusas y policía ---
  const BALL = { ox: 18, oy: 18, w: 36, h: 36 } as const;
  function runner(yard: Yard, hand: number, x: number, moving: boolean, load: number, back: boolean, hero = false): void {
    const beat = yard.still ? 0 : yard.time * (moving ? 15 : 2.2) + hand * 1.7;
    const hop = moving ? Math.abs(Math.sin(beat)) * 5 : Math.max(0, Math.sin(beat)) * 1.2;
    const y = G - 14 - hop;
    for (const [dx, phase] of [[-4, 0], [4, Math.PI]] as const) {
      const swing = moving ? Math.sin(beat + phase) * 5 : 0;
      for (const [w, tone] of [[4, INK], [2, "#6a5fa0"]] as const) stitch(c, tone, w, [x + dx, y + 9], [x + dx + swing, G - 1 - (moving ? Math.max(0, Math.cos(beat + phase)) * 3 : 0)]);
    }
    if (load) {
      for (const [w, tone] of [[4.4, INK], [2.4, "#c98b4e"]] as const) stitch(c, tone, w, [x - 4, y + 4], [x + 17, y - 13]);
      const size = clamp(load, 1, 8);
      stamp(c, `bulto${size}`, x + 18, y + 2 + size * 1.6, { ox: 26, oy: 50, w: 52, h: 56 }, (k) => patch(k, (p) => bundle(p, size), { edge: 1.5, ink: 0.8, tall: 26 }), { turn: moving ? Math.sin(beat) * 0.1 : 0 });
    }
    stamp(c, `pelusa${hand}`, x, y, BALL, (k) => fluff(k, hand), { sx: back ? -1 : 1, turn: moving ? Math.sin(beat) * 0.08 : 0 });
    if (hero) strokePath(c, path(`M${x - 20} ${y - 4}H${x - 32}M${x - 20} ${y + 4}H${x - 28}`), SATIN, 2);
  }
  function crew({ game, yard, hover }: Show): void {
    const { here } = game;
    yard.waiting(game).reverse().forEach((hand, i, all) => {
      const first = i === all.length - 1;
      runner(yard, hand, waitX(yard.layout, all.length - 1 - i), false, first ? here.bag.length : 0, false);
      if (first && here.bag.length) {
        const [x, y] = [waitX(yard.layout, 0) + 6, G - 40 - here.bag.length * 2.4];
        shout(c, `${here.bag.length} de ${here.bagSize}`, x, y, 14, hover?.target.type === "bag" ? "#ff9c8f" : SATIN);
      }
    });
    for (const courier of here.couriers) {
      const x = yard.courierX(courier);
      const hand = yard.handOf(courier);
      if (courier.route === "ducto" && courier.state === "ida") {
        // Va por dentro: solo se ve el bulto que corre por la manguera.
        stamp(c, "panza", x, PIPE, { ox: 22, oy: 14, w: 44, h: 24 }, (k) => {
          k.fillStyle = INK; k.fill(oval(0, 0, 17.4, 10));
          k.fillStyle = "#c7cbe6"; k.fill(oval(0, 0, 15.8, 8.4));
          strokePath(k, path("M-12 0H12"), "#7f84ae", 13, [2, 4]);
          strokePath(k, path("M-8 -4.6Q0 -7 8 -4.6"), "#ffffff", 1.6);
        }, { sy: 1 + Math.sin(yard.time * 12) * 0.08 });
        continue;
      }
      runner(yard, hand, x, courier.state !== "parada", courier.items.length, courier.state === "vuelta", courier.hero);
    }
    const { cops } = yard;
    if (cops.show > 0.02) {
      const s = ease(cops.show);
      [0, 1].forEach((i) => {
        const hop = yard.still ? 0 : Math.abs(Math.sin(yard.time * (cops.on ? 9 : 5) + i * 1.6)) * (cops.on ? cops.hop * 8 : 3);
        const right = !cops.on && Math.sin(yard.time * 0.22) > 0;
        stamp(c, `agente${i}`, cops.x + i * 42, G - hop, { ox: 32, oy: 42, w: 64, h: 50 }, (k) => patch(k, (p) => agent(p, i), { edge: 1.7, tall: 36 }), { sx: right ? -s : s, sy: s });
      });
    }
  }
  function bubbles({ game, yard, hover }: Show): void {
    for (const courier of game.stopped) {
      const cx = yard.courierX(courier);
      const [x, y, w, h] = bubbleRect(yard, cx);
      label(c, x, y, w, h, { sewn: false });
      ribbon(c, x, y, w, 24, "#2f55b8");
      c.fillStyle = INK;
      c.fill(path(`M${cx + 2} ${y + h + 2}L${cx + 12} ${y + h + 17}L${cx + 24} ${y + h + 2}Z`));
      write(c, "¡Alto! ¿Y su pareja?", x + 12, y + 17.4, 14, "#ffffff", { align: "left", script: true });
      const left = clamp(courier.left / STOP_S, 0, 1);
      c.fillStyle = INK;
      c.fill(box(x + w - 76, y + 8, 66, 9, 4.5));
      c.fillStyle = left < 0.35 ? "#ff6b5e" : BUTTER;
      c.fill(box(x + w - 74, y + 10, Math.max(5, 62 * left), 5, 2.5));
      const { bait } = game;
      const texts: Record<string, [string, string]> = {
        senuelo: bait ? [`Tirarles un${o(game.here.def) === "a" ? "a" : "o"} suelt${o(game.here.def)}`, `pierdes 1`] : ["Tirarles algo suelto", "no tienes"],
        corre: [`Correr: llegan ${RUN.chance * 10} de 10`, `${times(RUN.pay)} o nada`],
        mordida: ["Dar mordida", `−${formatNumber(game.bribe(courier))}`],
      };
      OPTIONS.forEach((how, i) => {
        const ry = y + BUBBLE.head + i * BUBBLE.row;
        const on = hover?.target.type === "escape" && hover.target.how === how && hover.target.courier === courier.id;
        const off = how === "senuelo" && !bait;
        const by = ry + key(c, x + 10, ry + 1, w - 20, BUBBLE.row - 9, off ? "#d9d6ef" : on ? "#ffe07a" : ["#a9e8c4", "#ffd0a3", "#f6b7c6"][i]!, on && !off);
        write(c, texts[how]![0], x + 19, by + 14.6, 13, off ? "#6f6a92" : INK, { align: "left", fit: w - 116 });
        write(c, texts[how]![1], x + w - 19, by + 14.6, 12.5, off ? "#6f6a92" : INK, { align: "right" });
      });
    }
  }

  // --- Famoso ---
  function celeb({ game, yard, hover }: Show): void {
    const it = game.happening?.celeb;
    if (it) lastCeleb = it;
    if (yard.celeb <= 0 || !lastCeleb) return;
    const x = celebX(yard);
    const who = CELEBRITIES[lastCeleb.who]!;
    const up = clamp(ease(yard.celeb), 0, 1.06);
    const base = ropeAt(yard.layout, x);
    c.save();
    c.beginPath();
    c.rect(x - 60, 0, 120, base);
    c.clip();
    const sway = yard.still ? 0 : Math.sin(yard.time * 1.6) * 0.03;
    stamp(c, `famoso-${who.id}`, x, base + 2 + (1 - up) * 96, { ox: 50, oy: 100, w: 100, h: 114 }, (k) => patch(k, (p) => celebrity(p, who.id), { tall: 90 }), { turn: sway });
    c.restore();
    if (!it || yard.celeb < 0.8) return;
    const ready = game.here.items.some((i) => game.fits(i));
    const { def } = game.here;
    const done = it.wants <= 0;
    const says = done ? "¡Eso es! Nadie sabrá de esto" : who.says.replace("{n}", wish(game, it));
    const detail = done ? "" : `${def.kinds[it.kind]!.name} · paga ${formatNumber(game.celebPay())}`;
    const w = Math.max(measure(c, says, 12.5), measure(c, detail, 13) + 18) + 30;
    const [bx, by, bh] = [x + 46, base - 82, done ? 28 : 46];
    const on = hover?.target.type === "celeb";
    if (done) label(c, bx, by, w, bh, { thread: GUM });
    else key(c, bx, by, w, bh, on ? "#ffe07a" : ready ? "#fff3b8" : SATIN);
    c.fillStyle = INK;
    c.fill(path(`M${bx} ${by + 14}L${bx - 9} ${by + 21}L${bx} ${by + 25}Z`));
    write(c, says, bx + 13, by + 18, 12.5, INK, { align: "left" });
    if (!done) {
      coin(c, def.id, bx + 18, by + 34, 5.4);
      write(c, detail, bx + 28, by + 38.5, 13, ready ? UP : MUTED, { align: "left" });
      strokePath(c, path(`M${bx + 10} ${by + bh - 3}H${bx + 10 + (w - 20) * clamp(game.happening!.left / 300, 0, 1)}`), GUM, 3);
    }
  }
  let lastCeleb: Celeb | null = null;

  // --- Fichas ---
  function itemCard({ game, yard }: Show, item: Item, colors: string, origin: string): void {
    const h = yard.hung.get(item.id);
    if (!h || h.fly) return;
    const { here } = game;
    const { def } = here;
    const title = `${def.kinds[item.kind]!.name}`;
    const open = MARKETS.slice(0, here.contacts);
    const packed = here.bag.includes(item.id);
    const twins = here.items.filter((it) => !it.set && it.kind === item.kind && it.seed === item.seed).length;
    const missing = def.set.size - twins;
    const state = item.set ? `${upper(def.set.name)} completo` : missing <= 0 ? `Aquí está su ${def.set.name}` : missing === 1 ? "Falta su gemel" + o(def) : `Faltan ${missing} iguales`;
    const stretch = def.rule.id === "estiron" ? ` · estirón ${times(game.stretch(item))}` : "";
    const second = `${colors} · ${packed ? "en el bulto" : state}${stretch}`;
    const w = Math.max(measure(c, title, 15, { script: true }) + 112, measure(c, second, 12) + 28, measure(c, origin, 11.5, { weight: 400 }) + 28, 80 * open.length + 24, 210);
    const tall = 94;
    const x = clamp(h.x - w / 2, 8, width - w - 8);
    const y = ropeAt(yard.layout, h.x) - 20 - tall;
    label(c, x, y, w, tall, { sewn: false, color: item.kind === 5 ? "#fff6cf" : SATIN });
    ribbon(c, x, y, w, 25, RARITY[item.kind]!);
    write(c, title, x + 12, y + 18, 15, "#ffffff", { align: "left", script: true });
    stars(c, x + w - 14, y + 12.5, item.kind + 1);
    write(c, second, x + 12, y + 41, 12, item.set || missing <= 0 ? UP : INK, { align: "left" });
    write(c, origin, x + 12, y + 56, 11.5, MUTED, { align: "left", weight: 400 });
    const values = open.map((_, m) => game.offer([item], m));
    const top = Math.max(...values);
    values.forEach((value, m) => {
      const step = (w - 12) / open.length;
      const cx = x + 8 + m * step;
      const best = value === top && open.length > 1;
      const short = ["Tianguis", "Rincón", "Muelle"][m]!;
      c.fillStyle = best ? "#c9f3d4" : "#e4e2f3";
      c.fill(box(cx, y + 62, step - 4, 26, 5));
      write(c, short, cx + 6, y + 72.5, 10, best ? "#0a5a34" : MUTED, { align: "left" });
      write(c, formatNumber(value), cx + 6, y + 85, 13.5, best ? "#0a5a34" : INK, { align: "left" });
    });
  }
  function card({ title, text, x, y }: NonNullable<Show["card"]>): void {
    c.font = '400 12.5px "Trebuchet MS"';
    const lines = text ? wrap(c, text, 240) : [];
    const w = Math.ceil(Math.max(measure(c, title, 14.5, { script: true }), ...lines.map((l) => measure(c, l, 12.5, { weight: 400 })))) + 30;
    const h = 28 + lines.length * 16 + (lines.length ? 4 : 0);
    const left = clamp(x - w / 2, 6, width - w - 6);
    const top = Math.max(4, y - h);
    label(c, left, top, w, h);
    write(c, title, left + 15, top + 19.5, 14.5, INK, { align: "left", script: true });
    lines.forEach((line, i) => write(c, line, left + 15, top + 38 + i * 16, 12.5, "#3b3568", { align: "left", weight: 400 }));
  }
  function tip({ text, x, y }: Tip, time: number): void {
    const w = measure(c, text, 13) + 24;
    const left = clamp(x - w / 2, 6, width - w - 6);
    const top = y - 40 + Math.sin(time * 4) * 2.5;
    c.fillStyle = INK;
    c.fill(box(left - 1.2, top - 1.2, w + 2.4, 27.4, 6));
    c.fill(path(`M${x - 8} ${top + 25}L${x} ${top + 36}L${x + 8} ${top + 25}Z`));
    c.fillStyle = BUTTER;
    c.fill(box(left, top, w, 25, 5));
    c.fill(path(`M${x - 6} ${top + 24.4}L${x} ${top + 33.4}L${x + 6} ${top + 24.4}Z`));
    write(c, text, left + w / 2, top + 17, 13, INK);
  }

  function draw(show: Show, describe: (item: Item) => { colors: string; origin: string }): void {
    const { game, yard, hover } = show;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, width, H);
    c.save();
    c.translate(0, yard.drop);
    place(show);
    // Bajada no se puede contestar a nadie: ni famoso ni policía.
    const low = yard.ducked || yard.drop > 40;
    if (!low) celeb(show);
    line(show);
    signs(show);
    portals(show);
    purse(show);
    stalls(show);
    crew(show);
    for (const r of yard.rolls) if (r.wait <= 0) coin(c, game.here.def.id, r.x, G - 8 - r.y, 7.4, r.i);
    for (const b of yard.soap) soap(c, b.x, b.y, b.r, b.age / b.long);
    for (const t of yard.tosses) {
      const { x, y, k } = yard.tossAt(t);
      const s = t.shrink ? 1 - k * 0.6 : 1;
      c.globalAlpha = t.shrink ? clamp((1 - k) * 4, 0, 1) : 1;
      drawItem(c, game.here.def.id, t.item, t.item.set ? game.here.def.set.size : 1, x, y, { turn: t.turns * k * TAU, sx: s, sy: s });
      c.globalAlpha = 1;
    }
    if (!low) {
      bubbles(show);
      if (hover?.target.type === "stall" && hover.target.market < game.here.contacts) board(show, hover.target.market, yard.layout.stalls[hover.target.market]!);
      if (hover?.target.type === "item") {
        const item = game.here.find(hover.target.id);
        if (item) {
          const { colors, origin } = describe(item);
          itemCard(show, item, colors, origin);
        }
      }
    }
    c.restore();
    if (low) raise(show);
    else lower(show);
    if (show.card) card(show.card);
    for (const t of show.tips) tip(t, yard.still ? 0 : yard.time);
    for (const n of yard.notes) {
      const k = n.age / NOTE_S;
      c.globalAlpha = clamp((1 - k) * 4, 0, 1) * clamp(n.age * 9, 0, 1);
      const size = n.size * (yard.still ? 1 : Math.min(1, 0.6 + n.age * 3));
      const half = shoutWidth(c, n.text, n.size * 1.12) / 2 + 8;
      shout(c, n.text, clamp(n.x, half, width - half), n.y - k * 30 + yard.drop * 0.5, size * 1.12, LIT[n.color] ?? n.color);
      c.globalAlpha = 1;
    }
  }
  /** Pestaña para volver a levantarlo. */
  function raise({ yard, hover }: Show): void {
    const [x, y] = [yard.layout.posts[0], LINE + yard.drop - 17];
    stamp(c, `subir${hover?.target.type === "raise"}`, x, y, { ox: 22, oy: 20, w: 44, h: 40 }, (k) => patch(k, (p) => {
      p.fill(box(-15, -12, 30, 24, 5), hover?.target.type === "raise" ? "#ffe07a" : BUTTER, 0);
      p.detail((d) => strokePath(d, path("M-6 4L0 -4L6 4"), INK, 3));
    }));
  }
  function lower({ yard, hover }: Show): void {
    const on = hover?.target.type === "duck";
    stamp(c, `bajar${on}`, yard.layout.posts[0], LINE - 15 + yard.drop, { ox: 18, oy: 16, w: 36, h: 32 }, (k) => patch(k, (p) => {
      p.fill(box(-10, -8, 20, 16, 4), on ? BUTTER : "#d6d3ee", 0);
      p.detail((d) => strokePath(d, path("M-4 -2.6L0 2.6L4 -2.6"), INK, 2.4));
    }, { edge: 1.6 }));
  }
  return { resize, draw };
}
export type Scene = ReturnType<typeof createScene>;
