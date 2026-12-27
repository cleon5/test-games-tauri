import { formatNumber } from "@testgames/core";
import { AMULET_IDS, UPGRADE_IDS, type AmuletId, type UpgradeId } from "./balance.ts";
import { INKS } from "./brew.ts";
import { BOWLS, charmSpot, clamp, POT, RACK, SCENE, SPOTS, type Point } from "./layout.ts";
import { createLiquid } from "./liquid.ts";
import { createNight } from "./night.ts";
import { COL, HUES, INK } from "./palette.ts";
import { actor, bottlePiece, CAST, drawActor, pose, type Air, type Guest } from "./people.ts";
import { isStill, WITCH_IDS, type Recipe } from "./recipes.ts";
import type { Game } from "./sim.ts";
import { place, put, shade, write } from "./sprites.ts";
import type { Voice } from "./voice.ts";
import type { Bubble, World } from "./world.ts";
import type { Lesson } from "./lesson.ts";

/** Cada cuánto se repinta el líquido: mientras se mueve, de cerca y en reposo. */
const REPAINT_S = { lively: 0.05, awake: 0.2, rest: 0.8 };
/** Para que la luz cambie de color, el nuevo tiene que mandar por esto: si no, parpadearía entre dos. */
const LEAD = 0.08;

/** Lo que hay a la venta ahora mismo. Una vez a la vista, ahí se queda. */
export function createShop(game: Game) {
  const seen = new Set<UpgradeId>(UPGRADE_IDS.filter((id) => game.levels[id]));
  let offered: AmuletId | null = null;
  return {
    /** La leña, cuando puedes pagarla; la despensa, después de la leña. */
    ware(id: UpgradeId): { price: number; can: boolean } | null {
      const price = game.price(id);
      if (game.bottles && game.sparks >= price && (id === "lena" || game.levels.lena)) seen.add(id);
      return seen.has(id) ? { price, can: game.sparks >= price } : null;
    },
    /** El siguiente amuleto, cuando ya has podido pagarlo una vez. */
    amulet(): { id: AmuletId; price: number; can: boolean; at: Point } | null {
      const { offer } = game;
      if (offer && game.sparks >= offer.price) offered = offer.id;
      return offer && offered === offer.id ? { ...offer, can: game.sparks >= offer.price, at: charmSpot(AMULET_IDS.indexOf(offer.id)) } : null;
    },
    forget(): void {
      seen.clear();
      offered = null;
    },
  };
}
export type Shop = ReturnType<typeof createShop>;

export function createPainter(game: Game, world: World, voice: Voice, shop: Shop, options: { calm: () => boolean; hovered: () => string | null; lesson: () => Lesson | null }) {
  const { calm, hovered, lesson } = options;
  const liquid = createLiquid();
  const night = createNight();
  let liquidAt = -Infinity;
  /** Lo que está bajo la mano crece un poco. */
  const big = (id: string): number => (hovered() === id ? 1.07 : 1);

  function tag(c: CanvasRenderingContext2D, text: string, x: number, y: number, on: boolean, k = 1): void {
    put(c, on ? "tag-on" : "tag", x, y, { k: k * 0.9 });
    c.globalAlpha = on ? 1 : 0.75;
    write(c, text, x + 5 * k, y + 6 * k, (text.length > 6 ? 15 : 18) * k);
    c.globalAlpha = 1;
  }
  const price = (c: CanvasRenderingContext2D, ware: { price: number; can: boolean }, at: Point, k: number): void => {
    tag(c, formatNumber(Math.ceil(ware.price)), at.x, at.y, ware.can, k);
    put(c, "coin", at.x - 42 * k, at.y, { k: 0.95 * k, a: ware.can ? 1 : 0.7 });
  };
  function bubble(c: CanvasRenderingContext2D, b: Bubble): void {
    if (b.hue) {
      c.globalAlpha = 0.6;
      c.fillStyle = HUES[b.hue]!;
      c.beginPath();
      c.arc(b.x, b.y, 30 * b.k, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
    put(c, "bubble", b.x, b.y, { k: b.k });
  }

  // --- El caldero ---
  /** El color que alumbra: el que más hay dentro. Vacío, el fuego. */
  function shine(): void {
    if (game.brew.filled < 0.06) return night.turn(0);
    const shares = game.brew.shares();
    const top = shares.indexOf(Math.max(...shares));
    if (shares[top]! > (shares[night.hue - 1] ?? 0) + LEAD) night.turn(top + 1);
  }
  function pot(c: CanvasRenderingContext2D, t: number): void {
    night.pool(c);
    // Se bambolea por la base.
    place(c, POT.x, 412, world.wobble.sq * 0.012, 1, 1, () => place(c, -POT.x, -412, 0, 1, 1, () => cauldron(c, t)));
    const logs = Math.min(4, Math.ceil(game.levels.lena / 3));
    for (let i = 0; i < logs; i++) put(c, "logs", POT.x + [-54, 58, -20, 30][i]!, 440 - Math.floor(i / 2) * 10, { k: 0.8, sx: i & 1 ? -1 : 1 });
    put(c, "logs", POT.x, 442, { k: 1.1 });
    const heat = 0.12 + game.heat;
    [-96, -58, -20, 18, 56, 94].forEach((x, i) => {
      const k = 0.46 + heat * 0.6 + Math.sin(t * 9 + i * 2.1) * 0.06;
      put(c, i % 2 ? "flame2" : "flame", POT.x + x, 440, { k: k * 1.1, sx: 1.1 + Math.sin(t * 11 + i) * 0.08, r: Math.sin(t * 6 + i) * 0.1 });
    });
  }
  function cauldron(c: CanvasRenderingContext2D, t: number): void {
    const { spoon } = world;
    c.fillStyle = "#0d1238";
    c.beginPath();
    c.ellipse(POT.x, POT.y, 186, 57, 0, 0, 7);
    c.fill();
    const every = !world.awake ? REPAINT_S.rest : game.stirring || game.pouring ? REPAINT_S.lively : REPAINT_S.awake;
    if (world.now - liquidAt >= every || world.now < liquidAt) {
      liquid.paint(game.brew, game.broth);
      shine();
      liquidAt = world.now;
    }
    // Solo para el líquido: con las piezas, la gráfica copiaría su hoja entera en cada cuadro (250 MB más en reposo).
    c.imageSmoothingQuality = "high";
    c.drawImage(liquid.canvas, POT.x - POT.rx - 5, POT.y + 3 - POT.ry, POT.rx * 2 + 10, POT.ry * 2 + 4);
    c.imageSmoothingQuality = "low";
    c.lineCap = "round";
    c.strokeStyle = "rgba(255,255,255,.42)";
    c.lineWidth = 5;
    for (const [q, from, to] of [[0.84, 3.4, 4.3], [0.6, 3.7, 4.4], [0.86, 0.4, 1]] as const) {
      c.beginPath();
      c.ellipse(POT.x, POT.y + 2, POT.rx * q, POT.ry * q, 0, from + Math.sin(t * 0.4) * 0.1, to);
      c.stroke();
    }
    c.strokeStyle = "rgba(255,255,255,.75)";
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(spoon.x, spoon.y, 24, 9, 0, 0.4, 5);
    c.stroke();
    // Lo que queda bajo el líquido no se ve.
    c.save();
    c.beginPath();
    c.rect(-200, -400, SCENE.w + 400, spoon.y + 401);
    c.clip();
    put(c, "spoon", spoon.x, spoon.y + 6, { r: (spoon.x - POT.x) * 0.0016 + 0.02, k: hovered() === "spoon" ? 1.03 : 1 });
    c.restore();
    for (const b of world.bubbles) if (b.y > POT.y - 34) bubble(c, b);
    put(c, "pot", POT.x, POT.y);
    // Lo que valdría ahora mismo.
    const stars = game.result?.stars ?? 0;
    for (let i = 0; i < 3; i++) put(c, i < stars ? "star" : "star0", SPOTS.stars.x + (i - 1) * 30, SPOTS.stars.y + (i === 1 ? 0 : -1.5), { k: i < stars ? 0.82 + Math.sin(t * 5 + i) * 0.05 : 0.6 });
    const swing = world.charms.sq * 0.25;
    for (const id of game.amulets) {
      const at = charmSpot(AMULET_IDS.indexOf(id));
      put(c, `charm-${id}`, at.x, at.y, { r: swing + Math.sin(t * 1.3 + at.x) * 0.05, k: 0.8 * big(`charm-${id}`) });
    }
    const offer = shop.amulet();
    if (offer && world.awake) put(c, `charm-${offer.id}`, offer.at.x, offer.at.y, { k: 0.8 * big("amulet"), a: 0.5, r: Math.sin(t * 2) * 0.08 });
  }

  // --- Lo que piden ---
  /** Lo que falta de cada comida en cada tanda, contando lo que ya hay dentro. */
  function missing(recipe: Recipe): number[][] {
    // Ya está embotellada: solo queda dársela.
    if (world.items.some((it) => it.bottle?.recipe === recipe)) return recipe.steps.map((batch) => batch.map(() => 0));
    const inside = INKS.map((ink) => Math.round(game.inks[ink]));
    return recipe.steps.map((batch) => batch.map((n, i) => {
      const used = Math.min(n, inside[i]!);
      inside[i]! -= used;
      return n - used;
    }));
  }
  function wish(c: CanvasRenderingContext2D, g: Guest, first: boolean, t: number, sway: number, beside = 0): void {
    const { wish: recipe } = g;
    if (!recipe) return;
    const y = g.y - CAST[g.kind].tall * (CAST[g.kind].size ?? 1) - 14 + Math.sin(t * 2 + sway) * 3;
    if (!first) {
      // Sin que la nube grande la tape.
      const x = clamp(Math.max(g.x + 6, beside), 0, SCENE.w - 44);
      put(c, "thought", x, y, { k: 0.5 });
      return put(c, `potion-${recipe.id}`, x, y - 16, { k: 0.42 });
    }
    const rows = recipe.steps.length > 1;
    /** Con tres comidas, más ancha. */
    const crowd = recipe.steps.some((batch) => batch.filter(Boolean).length > 2);
    const half = (crowd ? 264 : 226) / 2;
    const x = clamp(g.x + 26, half + 12, SCENE.w - half - 4);
    put(c, rows ? (crowd ? "thought-both" : "thought-rows") : crowd ? "thought-crowd" : "thought-row", x, y);
    const middle = y - 22 - (rows ? 53 : 41);
    const start = x - half + 84;
    put(c, `potion-${recipe.id}`, x - half + 42, middle + 26, { k: 0.66, r: Math.sin(t * 2.4) * 0.05 });
    if (game.pinned) put(c, "star", x - half + 14, middle - 30, { k: 0.7 });
    missing(recipe).forEach((batch, row) => {
      const inks = recipe.steps[row]!.flatMap((n, i) => (n ? [i] : []));
      const wide = 46;
      const line = middle + (rows ? row * 38 - 19 : 0);
      inks.forEach((i, at) => {
        const [px, left] = [start + at * wide, batch[i]!];
        put(c, `food${i + 1}`, px + 18, line, { k: 0.52, a: left ? 1 : 0.35 });
        if (left) write(c, String(left), px - 3, line + 7, 21, COL.wine);
        else put(c, "check", px + 18, line, { k: 0.8 });
      });
      // La cuchara, o que ni la toques.
      const end = start + inks.length * wide + 3;
      if (recipe.kind === "pura") return;
      put(c, "spoon", end, line + 14, { k: 0.17, r: 0.35 });
      if (isStill(recipe)) put(c, "cross", end + 3, line, { k: 0.55 });
    });
  }

  // --- La mano que enseña ---
  function hand(c: CanvasRenderingContext2D): void {
    const step = lesson();
    if (!step?.on || world.hand || world.idle < 1.4 || calm()) return;
    const t = (world.now % 2.2) / 2.2;
    const go = (from: Point, to: Point, up: number) => {
      const k = clamp((t - 0.2) / 0.55, 0, 1);
      const s = k * k * (3 - 2 * k);
      put(c, "hand", from.x + (to.x - from.x) * s, from.y + (to.y - from.y) * s - Math.sin(s * Math.PI) * up, { a: Math.min(1, t * 8, (1 - t) * 10) * 0.95, k: 0.95 });
    };
    // Lo de abajo se señala desde arriba: si no, la mano quedaría fuera de la pantalla.
    const tap = (at: Point) => (at.y > 400 ? put(c, "hand", at.x, at.y - 16 - Math.abs(Math.sin(world.now * 3.5)) * 10, { k: 0.95, sy: -1 }) : put(c, "hand", at.x, at.y + Math.abs(Math.sin(world.now * 3.5)) * 10, { k: 0.95 }));
    const [guest, bottle] = [world.waiting()[0], world.items.find((it) => it.bottle)];
    const ink = Number(step.on.slice(5));
    if (step.on.startsWith("bowl")) go({ x: BOWLS[ink - 1]!.x, y: BOWLS[ink - 1]!.y - 14 }, { x: 640, y: 236 }, 110);
    else if (step.on === "flask") go({ x: RACK[1]!.x, y: RACK[1]!.y - 36 }, { x: 770, y: 256 }, 90);
    else if (step.on === "guest" && guest && bottle) go({ x: bottle.x, y: bottle.y - 30 }, { x: guest.x, y: guest.y - 100 }, 60);
    else if (step.on === "spoon") put(c, "hand", POT.x + Math.cos(world.now * 4) * 100, POT.y + Math.sin(world.now * 4) * 26);
    else if (step.on === "bellows") tap({ x: SPOTS.bellows.x, y: SPOTS.bellows.y - 66 });
    else if (step.on === "lena") tap({ x: SPOTS.lena.x, y: SPOTS.lena.y - 4 });
    else if (step.on === "moon") tap(SPOTS.moon);
  }

  // --- El aquelarre ---
  function sky(c: CanvasRenderingContext2D, air: Air): void {
    const t = world.coven!;
    WITCH_IDS.forEach((id, i) => {
      const s = clamp((t - i * 0.25) / 4.6, 0, 1);
      const home = world.witches[id];
      const [out, back] = [s < 0.5, (s - 0.5) * 2];
      const x = out ? home.x + (s * 2) ** 2 * (SCENE.w + 300 - home.x) : -300 + (1 - (1 - back) ** 2) * (home.x + 300);
      const y = (out ? home.y - Math.sin(s * Math.PI) * 330 : home.y - (1 - back) * 330) - 20;
      c.save();
      c.translate(x, y);
      c.rotate(-0.16 + Math.sin(air.now * 5 + i) * 0.05);
      put(c, "broom", 0, 0, { k: 1.1 });
      c.scale(0.6, 0.6);
      drawActor(c, { ...actor(id, 6, 20), blink: 1, mood: "laugh" }, { ...air, look: { x: 400, y: -60 } });
      c.restore();
    });
  }

  /** Todo, en las medidas de la escena. */
  return function paint(c: CanvasRenderingContext2D, seconds: number): void {
    const t = pose(world.now);
    const { witches, cat, awake } = world;
    const air: Air = { now: calm() ? 0 : world.now, look: awake ? world.pointer : null, calm: calm(), boss: game.boss, brew: night.hue };
    const away = world.coven !== null;
    night.paint(c, seconds, t, awake, calm());

    if (awake && game.bottles) {
      const at = { x: SPOTS.moon.x, y: SPOTS.moon.y + world.moon.dy };
      const visiting = world.everyone().some((a) => a.fx?.id === "luna");
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(at.x, 0);
      c.lineTo(at.x, at.y - 38);
      c.stroke();
      if (game.goal.ready || game.leaderless) put(c, "rays", at.x, at.y, { r: t * 0.5, k: 0.68 + Math.sin(t * 4) * 0.03 });
      if (!visiting) put(c, `moon${game.moon}`, at.x, at.y, { r: Math.sin(t * 0.9) * 0.06, k: 0.94 * big("moon") });
    }
    if (world.lamp) for (const [r, a] of [[74, 0.16], [46, 0.26]] as const) {
      c.fillStyle = `rgba(255,214,102,${a})`;
      c.beginPath();
      c.arc(SPOTS.lantern.x, SPOTS.lantern.y, r + Math.sin(t * 2.2) * 2, 0, 7);
      c.fill();
    }
    if (!away) drawActor(c, witches.centella, air);
    put(c, "ground", 0, 362);
    put(c, "hut", SPOTS.hut.x, SPOTS.hut.y, { sx: 1 + world.hut.sq * 0.3, sy: 1 - world.hut.sq * 0.3, k: big("hut") > 1 ? 1.015 : 1 });
    put(c, "lamp", SPOTS.lamp.x, SPOTS.lamp.y, { k: big("lamp") > 1 ? 1.27 : 1.25 });
    if (world.bolt) put(c, "bolt", world.bolt.x, world.bolt.y, { k: 1.05, a: 1 - world.bolt.t });
    pot(c, t);

    // Las manos de Centella, por delante del borde.
    const { centella } = witches;
    if (!away && !centella.fx) put(c, "centella-grip", centella.x, 210, { k: 0.9, sy: 1 - centella.sq * 0.2 });

    // Retama y su mesa
    put(c, "table", SPOTS.table.x, SPOTS.table.y);
    for (const bowl of BOWLS) {
      const [full, k] = [Math.floor(game.jars[bowl.ink] + 1e-9), big(`bowl-${bowl.ink}`)];
      const PILE = [[0, -44], [-17, -27], [17, -27], [0, -24], [-15, -9], [15, -9]] as const;
      // De atrás adelante: la última es la que se coge.
      for (const [dx, dy] of PILE.slice(-Math.min(full, 6) || 6)) put(c, `food${bowl.ink}`, bowl.x + dx, bowl.y + dy, { k: 0.8 * k });
      put(c, "bowl", bowl.x, bowl.y, { k: 0.86 });
      // Lo que le falta a la siguiente, cuando no queda ninguna.
      if (!full && awake) write(c, `${Math.ceil((1 - game.jars[bowl.ink]) * game.recharge)} s`, bowl.x, bowl.y - 10, 19, COL.paper, true);
    }
    if (!away) drawActor(c, witches.retama, air);
    const [larder, wood] = [shop.ware("despensa"), shop.ware("lena")];
    if (larder && awake) price(c, larder, SPOTS.despensa, big("despensa"));

    if (!away) drawActor(c, witches.bruma, air);
    put(c, "stump", SPOTS.stump.x, SPOTS.stump.y, { k: 1.12 });
    for (const [i, { x, y }] of RACK.entries()) if (!(i === 1 && world.flights.some((f) => f.piece === "bottle0"))) put(c, "bottle0", x, y, { k: 0.62 * big("rack") });
    for (const g of [...world.guests].reverse()) drawActor(c, g, air);
    shade(c, SPOTS.bellows.x + 4, SPOTS.bellows.y + 2, 52);
    put(c, "bellows", SPOTS.bellows.x, SPOTS.bellows.y, { sx: -big("bellows"), sy: (1 - world.bellows * 0.38) * big("bellows") });
    world.shrooms.forEach((s, i) => put(c, "shroom", s.x, s.y, { k: s.k * big(`shroom-${i}`), sx: 1 + s.sq * 0.4, sy: 1 - s.sq * 0.4 }));
    if (wood && awake) price(c, wood, SPOTS.lena, big("lena"));

    // El cartel y el libro
    put(c, "sign", SPOTS.sign.x, SPOTS.sign.y, { sy: 1 - world.sign.sq * 0.12 });
    const rate = game.production();
    write(c, formatNumber(Math.max(0, game.sparks - world.floating())), SPOTS.sign.x, SPOTS.sign.y - (rate > 0 ? 52 : 45), 25, "#fff");
    if (rate > 0) write(c, `+${rate < 100 ? rate.toFixed(rate < 1 ? 2 : 1).replace(".", ",") : formatNumber(rate)}/s`, SPOTS.sign.x, SPOTS.sign.y - 34, 14, "#ffe27a");
    if (game.bottles) put(c, "book", SPOTS.book.x, SPOTS.book.y, { k: 0.8 * big("book"), sy: 1 - world.book.sq * 0.3, r: world.book.sq * 0.12 });
    if (awake) tag(c, "Bajar", SPOTS.duck.x, SPOTS.duck.y, false, 0.72 * big("duck"));

    if (cat.state !== "held") drawActor(c, cat, air);
    const offer = shop.amulet();
    if (offer && awake) price(c, offer, { x: offer.at.x, y: offer.at.y + 34 }, 0.8 * big("amulet"));
    const queue = awake && !away ? world.waiting().filter((g) => g.state === "wait" && g.drink <= 0) : [];
    if (queue.length) {
      queue.slice(1).forEach((g, i) => wish(c, g, false, t, i + 1, i ? 0 : queue[0]!.x + 170));
      if (queue[0]) wish(c, queue[0], true, t, 0);
    }
    for (const m of world.money) put(c, m.star ? "star" : "coin", m.x, m.y, m.star ? { k: 0.8 } : { sx: Math.cos(pose(m.t) * 7) * 0.35 + 0.65 });
    for (const it of world.items) {
      if (!it.held) shade(c, it.x, 440, 14, 0.12);
      const s = it.sq * 0.6;
      const at = it.held ? it : { x: it.x, y: it.y };
      put(c, it.type === "food" ? `food${it.ink}` : bottlePiece(it.bottle), at.x, at.y, { r: it.r, k: it.type === "food" ? 1 : 0.8, sx: 1 + s, sy: 1 - s });
    }
    for (const f of world.flights) {
      const [s, to] = [Math.min(1, f.t), f.to()];
      put(c, f.piece, f.from.x + (to.x - f.from.x) * s, f.from.y + (to.y - f.from.y) * s - Math.sin(s * Math.PI) * f.up, { k: f.k + (0.78 - f.k) * s * (f.piece.startsWith("food") ? 0 : 1), r: s * 4 * (f.piece.startsWith("food") ? 1 : 0.25) });
    }
    for (const b of world.bubbles) if (b.y <= POT.y - 34) bubble(c, b);
    for (const b of world.bits) {
      const [k, a] = [b.k * (1 + b.t * b.grow), Math.min(1, (b.life - b.t) * 4)];
      if ("piece" in b.look) put(c, b.look.piece, b.x, b.y, { r: b.r, k, a });
      else if ("text" in b.look) {
        c.globalAlpha = Math.max(0, a);
        write(c, b.look.text, b.x, b.y, 26, "#ffe27a", true);
        c.globalAlpha = 1;
      } else {
        const r = "flake" in b.look ? 4 * k : 6 * k;
        c.fillStyle = "flake" in b.look ? "#fff" : b.look.drop;
        c.beginPath();
        c.arc(b.x, b.y, r, 0, 7);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.6;
        c.stroke();
      }
    }
    const { bat } = world;
    if (bat) {
      put(c, "bat", bat.x, bat.y, { sy: 0.8 + Math.sin(t * 22) * 0.35, r: bat.hit ? bat.t * 5 : 0, k: big("bat") });
      for (const s of [-1, 1]) for (const [r, color, d] of [[6.5, INK, 0], [4.6, "#fff3cf", 0], [2.6, INK, 1]] as const) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(bat.x + s * 6 + d, bat.y - 3 + d, r, 0, 7);
        c.fill();
      }
      if (bat.food && !bat.hit) put(c, `food${bat.food}`, bat.x, bat.y + 30, { k: 0.8 });
    }
    if (cat.state === "held") drawActor(c, cat, air);
    if (away) sky(c, air);
    hand(c);
    const heard = awake ? voice.current(performance.now()) : null;
    if (!heard) return;
    const { who } = heard;
    const asking = queue.indexOf(who as Guest);
    const k = CAST[who.kind];
    const plate = voice.plate(heard.text);
    const grown = Math.min(1, 0.7 + (performance.now() - heard.born) / 400);
    const perch = k.perch ?? 0;
    /** Lo que le crece o le mengua la figura con lo que ha bebido. */
    const raised = { estira: 80, volador: 92, plumas: 0, luna: 10, brote: 0, pez: 0, encoge: perch - k.tall * 0.5, plano: perch - k.tall * 0.55, sapo: perch + 190 - k.tall }[who.fx?.id as string] ?? 0;
    // Los de la cola ya tienen su nube encima: hablan por encima de ella.
    const cloud = asking < 0 ? 0 : asking ? 62 : 112;
    const foot = Math.max(plate.h - 4, who.y + clamp(who.lifted, -300, 0) - k.tall * (k.size ?? 1) - 6 - raised - cloud);
    const [w, h] = [plate.w * (calm() ? 1 : grown), plate.h * (calm() ? 1 : grown)];
    c.drawImage(plate.canvas, clamp(who.x + (k.faceX ?? 0), plate.w / 2 + 4, SCENE.w - plate.w / 2 - 4) - w / 2, foot - h, w, h);
  };
}
