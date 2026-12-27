import type { TreeLook } from "./art-tree.ts";
import { BRANCH_S } from "./balance.ts";
import type { Garden, Shown, Tree } from "./sim.ts";

/** Un dibujo guardado: solo se repite cuando cambia lo que enseña. */
export class Sprite {
  readonly canvas = document.createElement("canvas");
  private key = "";

  /** `ox` y `oy` son el origen del dibujo dentro del lienzo, en píxeles CSS. */
  update(key: string, w: number, h: number, ox: number, oy: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const full = `${key}/${w}/${h}/${devicePixelRatio}`;
    if (full === this.key) return this.canvas;
    this.key = full;
    this.canvas.width = Math.ceil(w * devicePixelRatio);
    this.canvas.height = Math.ceil(h * devicePixelRatio);
    const ctx = this.canvas.getContext("2d")!;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.translate(ox, oy);
    draw(ctx);
    return this.canvas;
  }
}

export function lookOf(garden: Garden, tree: Tree): TreeLook {
  const { seed, species, pot, leaves, blooming } = tree;
  return { seed, species, pot, leaves, blooming, season: garden.season, nest: garden.bird.tree === seed ? garden.bird.branch : null };
}
export const lookOfShown = ({ seed, species, pot, leaves }: Shown): TreeLook =>
  ({ seed, species, pot, leaves, blooming: species === "cerezo", season: null, nest: null });

/** Cambia cuando el árbol se ve distinto. */
export const treeKey = (tree: Tree, look: TreeLook) =>
  [tree.seed, tree.born, tree.cuts.length, tree.leaves, tree.pot, Math.floor((tree.branchT / BRANCH_S) * 12), look.season, look.blooming, look.nest].join("/");

export interface Mote { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; color: string }

/** Hojas y pétalos que caen meciéndose. */
export function stepMotes(motes: Mote[], dt: number, now: number): void {
  for (const m of motes) {
    m.vy = Math.min(m.vy + 60 * dt, 26);
    m.x += (m.vx + Math.sin(now / 420 + m.size * 40) * 16) * dt;
    m.y += m.vy * dt;
    m.turn += m.spin * dt;
  }
}
export const mote = (x: number, y: number, size: number, color: string): Mote =>
  ({ x, y, size, color, vx: -6 - Math.random() * 14, vy: Math.random() * 12, turn: Math.random() * 6, spin: Math.random() * 4 - 2 });
export const PETALS = ["#f6b9cb", "#fbd7e0", "#ee92b0"];
