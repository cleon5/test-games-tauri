import { CLOSE, FULL, PANO, PER_STAR, SHAPES, VALUE, type Grade, type ShapeId } from "./balance.ts";

export interface Star {
  id: number;
  x: number;
  y: number;
  grade: Grade;
  /** El minuto en que nació, desde 1970. Las débiles no son tuyas y no lo llevan. */
  minute: number | null;
  /** Aún no la has tocado. */
  fresh: boolean;
}
export type Link = readonly [Star, Star];
export interface Figure {
  stars: Star[];
  links: Link[];
}
export interface Point {
  x: number;
  y: number;
}

const side = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
/** Compartir una estrella no es cruzarse. */
export function crosses([a, b]: Link, [c, d]: Link): boolean {
  if (a === c || a === d || b === c || b === d) return false;
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
export const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const other = ([a, b]: Link, star: Star): Star | null => (a === star ? b : b === star ? a : null);

/** Cada grupo de estrellas unidas entre sí. */
export function groups(links: readonly Link[]): Figure[] {
  const seen = new Set<Star>();
  const out: Figure[] = [];
  for (const [start] of links) {
    if (seen.has(start)) continue;
    seen.add(start);
    const stars = [start];
    for (const star of stars) for (const link of links) {
      const next = other(link, star);
      if (next && !seen.has(next)) {
        seen.add(next);
        stars.push(next);
      }
    }
    out.push({ stars, links: links.filter(([a]) => stars.includes(a)) });
  }
  return out;
}

export const degree = (links: readonly Link[], star: Star): number => links.filter((l) => l.includes(star)).length;

export function shapeOf({ stars, links }: Figure): ShapeId {
  const loops = links.length - stars.length + 1;
  const branches = stars.some((s) => degree(links, s) > 2);
  if (loops > 1) return "glasses";
  if (loops === 1) return branches ? "comet" : "loop";
  return branches ? "branch" : "path";
}

/** Las vueltas cerradas, cada una como sus estrellas en orden. */
export function loopsOf({ stars, links }: Figure): Star[][] {
  const parent = new Map<Star, Star | null>([[stars[0]!, null]]);
  const queue = [stars[0]!];
  const tree = new Set<Link>();
  for (const star of queue) for (const link of links) {
    const next = other(link, star);
    if (next && !parent.has(next)) {
      parent.set(next, star);
      tree.add(link);
      queue.push(next);
    }
  }
  const climb = (star: Star): Star[] => {
    const path: Star[] = [];
    for (let s: Star | null = star; s; s = parent.get(s) ?? null) path.push(s);
    return path;
  };
  return links.filter((l) => !tree.has(l)).map(([a, b]) => {
    const [up, down] = [climb(a), climb(b)];
    const meet = up.find((s) => down.includes(s))!;
    return [...up.slice(0, up.indexOf(meet) + 1), ...down.slice(0, down.indexOf(meet)).reverse()];
  });
}

export const middle = (stars: readonly Point[]): Point => ({
  x: stars.reduce((t, s) => t + s.x, 0) / stars.length,
  y: stars.reduce((t, s) => t + s.y, 0) / stars.length,
});
export const monthOf = (stars: readonly Point[]): number => Math.max(0, Math.floor(middle(stars).x / PANO));

/** El polvo que da al cerrarla. `big`: es la grande de su mes. */
export function worth(figure: Figure, big: boolean): number {
  const n = figure.stars.length;
  const size = 1 + PER_STAR * (Math.min(n, FULL) - CLOSE);
  return Math.round(figure.stars.reduce((t, s) => t + VALUE[s.grade], 0) * SHAPES[shapeOf(figure)].times * size * (big ? 2 : 1));
}
