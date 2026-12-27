import { drawBanner, drawBasin, drawFullMoon, drawIsland, drawLantern, drawPetal, BASIN, LANTERN } from "./art-garden.ts";
import { drawBird, drawTree, INK, nestSpot, POT_SIZE } from "./art-tree.ts";
import { isFullMoon, PATIENCE } from "./balance.ts";
import type { Garden, Tree } from "./sim.ts";
import { lookOf, type Mote, mote, PETALS, Sprite, stepMotes, treeKey } from "./sprite.ts";

/** Alto del lienzo en reposo, en píxeles CSS. */
const H = 230;
const FLOOR = H - 7;
const K = 1.1;
const GAP = { tree: 122, lantern: 64, basin: 74, banner: 26 };
const BOX = { w: 230, h: 176, soil: 150 };
/** Lo que asoma del farol con el jardín escondido. */
const PEEK = 22;
const MAX_FALLEN = 70;
/** Alta lo justo para que el halo quepa en el lienzo. */
const MOON = { r: 46, y: FLOOR - 100 };

export type Box = [x: number, y: number, width: number, height: number];
export interface Spot {
  kind: "tree" | "lantern" | "basin";
  tree: Tree | null;
  x: number;
  /** Donde se puede mirar, en píxeles CSS de la ventana. */
  look: Box;
  /** Donde se puede tocar. El resto deja pasar el clic. */
  grab: Box;
}

const inside = ([x, y, w, h]: Box, px: number, py: number) => px >= x && px < x + w && py >= y && py < y + h;
const potHeight = (tree: Tree) => (POT_SIZE[tree.pot]![2] + (tree.pot === 2 || tree.pot === 3 ? 3 : 0)) * K;

/** El jardín en reposo: una isla de musgo con el farol, los árboles y el cuenco. */
export function createStrip(canvas: HTMLCanvasElement, garden: Garden, calm: () => boolean) {
  const ctx = canvas.getContext("2d")!;
  const sprites = new WeakMap<Tree, Sprite>();
  const island = new Sprite();
  let motes: Mote[] = [];
  let fallen: Mote[] = [];
  let level = 0;
  /** 0 a la vista, 1 escondido; y lo mismo mientras la estampa está abierta. */
  let [down, away] = [0, 0];
  let flight: { from: [number, number]; to: [number, number]; t: number } | null = null;
  let nested = garden.bird.tree;
  let spots: Spot[] = [];
  let banner = 0;
  /** 0 bajo tierra, 1 en lo alto. */
  let moon = isFullMoon(Date.now()) ? 1 : 0;

  function resize(): void {
    canvas.width = Math.ceil(innerWidth * devicePixelRatio);
    canvas.height = Math.ceil(H * devicePixelRatio);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${H}px`;
  }

  /** Reparte el jardín alrededor de `garden.place` sin salirse de la pantalla. */
  function layout(flag: boolean) {
    const trees = garden.trees.length * GAP.tree;
    const width = GAP.lantern + trees + GAP.basin + (flag ? GAP.banner : 0);
    const scale = Math.min(1, (innerWidth - 24) / width);
    const left = Math.max(12, Math.min(innerWidth - 12 - width * scale, garden.place * innerWidth - (width * scale) / 2));
    return { left, right: left + width * scale, scale, flag };
  }

  function place(at: ReturnType<typeof layout>): void {
    const top = innerHeight - H;
    const box = (x: number, y: number, w: number, h: number): Box => [x, top + y, w, h];
    let x = at.left + (at.flag ? GAP.banner * at.scale : 0);
    const next = (gap: number) => {
      x += gap * at.scale;
      return x - (gap * at.scale) / 2;
    };
    const lantern = next(GAP.lantern);
    const hidden = down > 0.5;
    const tall = hidden ? PEEK : LANTERN.h;
    spots = [{
      kind: "lantern", tree: null, x: lantern,
      look: box(lantern - 25, FLOOR - tall, 50, tall + 7), grab: box(lantern - LANTERN.w / 2, FLOOR - tall, LANTERN.w, tall + 7),
    }];
    if (hidden) return;
    for (const tree of garden.trees) {
      const at = next(GAP.tree);
      const [half, pot] = [POT_SIZE[tree.pot]![0] * K, potHeight(tree)];
      const height = pot + garden.skeleton(tree).height * K + 12;
      spots.push({
        kind: "tree", tree, x: at, look: box(at - 52, FLOOR - height, 104, height + 7),
        grab: box(at - half - 3, FLOOR - pot - 16, half * 2 + 6, pot + 23),
      });
    }
    const basin = next(GAP.basin);
    spots.push({ kind: "basin", tree: null, x: basin, look: box(basin - 30, FLOOR - BASIN.h, 62, BASIN.h + 7), grab: box(basin - 28, FLOOR - 24, 56, 31) });
  }

  const soilOf = (tree: Tree) => FLOOR - 3 - potHeight(tree);
  function nestAt(seed: number, branch: number): [number, number] | null {
    const spot = spots.find((s) => s.tree?.seed === seed);
    const point = spot?.tree && nestSpot(garden.skeleton(spot.tree), branch);
    return point ? [spot!.x + point[0] * K, soilOf(spot!.tree!) - point[1] * K - 5] : null;
  }

  /** El pájaro llega o se va volando cuando cambia el nido. */
  function watchBird(): void {
    if (garden.bird.tree === nested) return;
    const edge: [number, number] = [innerWidth + 30, 20];
    if (garden.bird.tree !== null) {
      const to = nestAt(garden.bird.tree, garden.bird.branch);
      flight = to && { from: edge, to, t: 0 };
    } else {
      const x = spots.find((s) => s.tree?.seed === nested)?.x;
      flight = x === undefined ? null : { from: [x, 80], to: [-30, 10], t: 0 };
    }
    nested = garden.bird.tree;
    if (calm()) flight = null;
  }

  function draw(now: number, dt: number, state: { open: boolean; ducked: boolean; contest: boolean }): void {
    const still = calm();
    const toward = (value: number, goal: number, speed: number) => (still ? goal : value + Math.sign(goal - value) * Math.min(Math.abs(goal - value), dt * speed));
    down = toward(down, state.ducked ? 1 : 0, 3.2);
    away = toward(away, state.open ? 1 : 0, 4.5);
    banner = toward(banner, state.contest ? 1 : 0, 2);
    moon = toward(moon, isFullMoon(Date.now()) ? 1 : 0, 0.25);
    const at = layout(state.contest);
    place(at);
    watchBird();
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.clearRect(0, 0, innerWidth, H);
    if (away >= 1) return;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const gone = ease(away) * (H + 30);
    const sunk = gone + ease(down) * (H + 10);
    ctx.lineJoin = ctx.lineCap = "round";
    const winter = garden.season === "invierno";

    if (moon > 0) {
      const [x, y] = [(at.left + at.right) / 2, MOON.y + (1 - ease(moon)) * (H + MOON.r) + sunk];
      drawFullMoon(ctx, x, y, MOON.r);
      // Sin borde se pierde sobre una ventana blanca.
      ctx.beginPath();
      ctx.arc(x, y, MOON.r, 0, 6.29);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    const [left, right] = [at.left - 70, at.right + 70];
    const w = Math.round(right - left);
    const ground = island.update(`${w}/${garden.season}`, w, 40, 0, 0, (c) => {
      c.lineJoin = c.lineCap = "round";
      drawIsland(c, 2, w - 2, 38, garden.season);
    });
    ctx.drawImage(ground, left, H - 38 + ease(down) * 7 + gone, w, 40);

    let x = at.left + (at.flag ? GAP.banner * at.scale : 0);
    const next = (gap: number) => {
      x += gap * at.scale;
      return x - (gap * at.scale) / 2;
    };
    if (banner > 0) drawBanner(ctx, at.left + 4, FLOOR + sunk + (1 - ease(banner)) * 90, still ? 0 : Math.sin(now / 700));
    const glow = (garden.patience - 1) / (PATIENCE.max - 1);
    drawLantern(ctx, next(GAP.lantern), FLOOR - 2 + gone + ease(down) * (LANTERN.h - PEEK), still ? glow : glow * (0.95 + 0.05 * Math.sin(now / 260)), winter);
    if (sunk < H) {
      garden.trees.forEach((tree, i) => {
        const at = next(GAP.tree);
        const look = lookOf(garden, tree);
        // Mientras el pájaro viene de camino, el nido espera.
        if (flight && garden.bird.tree === tree.seed) look.nest = null;
        let sprite = sprites.get(tree);
        if (!sprite) sprites.set(tree, (sprite = new Sprite()));
        const image = sprite.update(treeKey(tree, look), BOX.w, BOX.h, BOX.w / 2, BOX.soil, (c) => drawTree(c, garden.skeleton(tree), look, K));
        const sway = still ? 0 : (Math.sin(now / 1500 + i * 1.9) + 0.4 * Math.sin(now / 610 + i)) * 0.011;
        const soil = soilOf(tree) + sunk;
        ctx.save();
        // Se mece desde la tierra; la maceta, recortada aparte, no se mueve.
        ctx.beginPath();
        ctx.rect(at - BOX.w / 2 - 6, soil - BOX.soil, BOX.w + 12, BOX.soil);
        ctx.clip();
        ctx.transform(1, 0, -sway, 1, sway * soil, 0);
        ctx.drawImage(image, at - BOX.w / 2, soil - BOX.soil, BOX.w, BOX.h);
        ctx.restore();
        const cut = BOX.soil * devicePixelRatio;
        ctx.drawImage(image, 0, cut, image.width, image.height - cut, at - BOX.w / 2, soil, BOX.w, BOX.h - BOX.soil);
        if (tree.blooming && !still && Math.random() < dt * 5) {
          const pads = garden.skeleton(tree).pads;
          const pad = pads[Math.floor(Math.random() * pads.length)]!;
          motes.push(mote(at + pad.x * K, soil - pad.y * K, 2 + Math.random() * 1.4, PETALS[Math.floor(Math.random() * 3)]!));
        }
      });
      const rate = garden.baseRate(Date.now());
      level += (1 - Math.exp(-garden.bowl / (rate * 12_000 + 1e-9)) - level) * Math.min(1, dt * 3);
      drawBasin(ctx, next(GAP.basin), FLOOR - 1 + sunk, level, still ? 1 : ((now / 1000) % 4) / 0.55);
    }

    stepMotes(motes, dt, now);
    const landed = motes.filter((m) => m.y > FLOOR - 1);
    if (landed.length) {
      fallen = [...fallen, ...landed.map((m) => ({ ...m, y: FLOOR - 3 + Math.random() * 6 }))].slice(-MAX_FALLEN);
      motes = motes.filter((m) => m.y <= FLOOR - 1);
    }
    // Se los va llevando el viento.
    if (fallen.length && !garden.trees.some((t) => t.blooming) && Math.random() < dt * 0.1) fallen.shift();
    if (sunk < 6) for (const m of [...fallen, ...motes]) drawPetal(ctx, m.x, m.y, m.turn, m.size, m.color);

    if (flight) {
      flight.t += dt / 2.6;
      const t = ease(Math.min(1, flight.t));
      const [a, b] = [flight.from, flight.to];
      drawBird(ctx, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 24 + sunk, 13, Math.sin(now / 45), b[0] < a[0] ? -1 : 1);
      if (flight.t >= 1) flight = null;
    }
  }

  return {
    resize, draw,
    spots: () => spots,
    at: (x: number, y: number, touch: boolean) => spots.find((s) => inside(touch ? s.grab : s.look, x, y)) ?? null,
    /** Algo se mueve deprisa. */
    lively: () => flight !== null || motes.length > 0 || (moon > 0 && moon < 1) || (down > 0 && down < 1) || (away > 0 && away < 1),
  };
}
