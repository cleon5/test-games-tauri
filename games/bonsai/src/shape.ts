import { seededRandom } from "./random.ts";

/**
 * La forma de un bonsái. Sale entera de la semilla, de cuántas ramas han brotado y de los
 * cortes: con esos tres datos se vuelve a dibujar igual. Medidas en unidades de árbol:
 * 100 es la altura de uno adulto, el origen está en la base del tronco y la `y` sube.
 */
export interface Plan {
  seed: number;
  /** Ramas brotadas desde siempre, también las cortadas. */
  born: number;
  /** Cada corte: la rama y cuántas habían brotado entonces. */
  cuts: [branch: number, at: number][];
}

export type Point = [x: number, y: number];

export interface Branch {
  id: number;
  /** -1 si sale del tronco. */
  parent: number;
  depth: number;
  /** Punto del padre del que sale, de 0 a 1. */
  at: number;
  side: -1 | 1;
  /** Ángulo con la vertical al nacer y cuánto gira hasta la punta. */
  angle: number;
  bend: number;
  length: number;
  wiggle: number;
}

export interface Limb extends Branch {
  points: Point[];
  /** Grosor en la base. */
  width: number;
  /** De 0, recién brotada, a 1. */
  grown: number;
}

export interface Pad {
  /** La rama de la que cuelga, o -1 si es la copa. */
  branch: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface Skeleton {
  trunk: Point[];
  trunkWidth: number;
  height: number;
  limbs: Limb[];
  pads: Pad[];
}

const MAX_DEPTH = 3;
const MAX_CHILDREN = 3;
const TRUNK_BRANCHES = 9;
const SEGMENTS = 7;
const DEG = Math.PI / 180;

const mix = (seed: number, i: number) => seededRandom(Math.imul(seed ^ 0x9e3779b9, 2654435761) + Math.imul(i + 1, 40503));

/** La rama y todo lo que sale de ella. */
export function family(branches: readonly Branch[], id: number): Set<number> {
  const all = new Set([id]);
  // Un hijo siempre brota después que su padre.
  for (const b of branches) if (all.has(b.parent)) all.add(b.id);
  return all;
}

function sprout(seed: number, id: number, alive: Branch[]): Branch {
  const random = mix(seed, id);
  const onTrunk = alive.filter((b) => b.parent < 0);
  const hosts = alive.filter((b) => b.depth < MAX_DEPTH && alive.filter((c) => c.parent === b.id).length < MAX_CHILDREN);
  const wiggle = random() * 6.28;
  if (!hosts.length || onTrunk.length < 3 || (onTrunk.length < TRUNK_BRANCHES && random() < 0.34)) {
    // El hueco más grande del tronco, entre unos cuantos al azar.
    let [at, side, room] = [0.4, 1 as -1 | 1, -1];
    for (let i = 0; i < 7; i++) {
      const [t, s] = [0.3 + random() * 0.6, random() < 0.5 ? -1 as const : 1 as const];
      const free = Math.min(1, ...onTrunk.map((b) => Math.abs(b.at - t) + (b.side === s ? 0 : 0.17)));
      if (free > room) [at, side, room] = [t, s, free];
    }
    return {
      id, parent: -1, depth: 1, at, side, wiggle,
      angle: side * (52 + 26 * (1 - at) + random() * 14) * DEG,
      bend: side * (8 + random() * 22) * DEG,
      length: (56 - 36 * at) * (0.72 + random() * 0.56),
    };
  }
  const weight = (b: Branch) => (b.depth === 1 ? 2 : 1);
  let pick = random() * hosts.reduce((sum, b) => sum + weight(b), 0);
  const host = hosts.find((b) => (pick -= weight(b)) <= 0) ?? hosts[0]!;
  const siblings = alive.filter((b) => b.parent === host.id);
  const last = siblings.at(-1);
  const side = last ? (-last.side as -1 | 1) : random() < 0.5 ? -1 : 1;
  return {
    id, parent: host.id, depth: host.depth + 1, side, wiggle,
    at: 0.42 + random() * 0.5,
    angle: side * (26 + random() * 26) * DEG,
    bend: side * (random() * 24 - 6) * DEG,
    length: host.length * (0.42 + random() * 0.24),
  };
}

/** Repite la vida del árbol y devuelve las ramas que siguen en él. */
export function branchesOf({ seed, born, cuts }: Plan): Branch[] {
  let alive: Branch[] = [];
  let next = 0;
  const prune = (until: number) => {
    for (; next < cuts.length && cuts[next]![1] <= until; next++) {
      const gone = family(alive, cuts[next]![0]);
      alive = alive.filter((b) => !gone.has(b.id));
    }
  };
  for (let id = 0; id < born; id++) {
    prune(id);
    alive.push(sprout(seed, id, alive));
  }
  prune(Infinity);
  return alive;
}

const ease = (t: number) => 1 - (1 - t) ** 3;

/** Punto y dirección a lo largo de una línea. */
function along(points: Point[], at: number): { point: Point; angle: number } {
  const f = Math.min(points.length - 1.001, Math.max(0, at * (points.length - 1)));
  const i = Math.floor(f);
  const [a, b] = [points[i]!, points[i + 1]!];
  const u = f - i;
  return { point: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], angle: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}

/**
 * @param sprouting de 0 a 1, lo que lleva crecida la última rama
 * @param leaves hojas de todo el árbol
 */
export function skeleton(plan: Plan, sprouting: number, leaves: number, branches = branchesOf(plan)): Skeleton {
  const random = mix(plan.seed, -7);
  const age = plan.born - 1 + sprouting;
  const height = 38 + 62 * (1 - Math.exp(-Math.max(0, age) / 12));
  const scale = height / 100;
  const lean = (random() - 0.5) * 56;
  const [amp, phase, waves] = [5 + random() * 11, random() < 0.5 ? 0 : Math.PI, 1.5 + random() * 0.9];
  const trunk: Point[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = lean * t ** 1.3 + amp * Math.sin(t * Math.PI * waves + phase) * Math.min(1, t * 2.2);
    trunk.push([x * scale, t * 100 * scale]);
  }

  const limbs: Limb[] = [];
  const byId = new Map<number, Limb>();
  for (const b of branches) {
    const host = byId.get(b.parent);
    const from = along(host ? host.points : trunk, b.at);
    const grown = Math.min(1, Math.max(0, age - b.id));
    const length = b.length * scale * (0.18 + 0.82 * ease(grown));
    // Las del tronco miden su ángulo con la vertical; las demás, con su rama.
    let angle = b.depth === 1 ? b.angle : from.angle + b.angle;
    if (b.depth > 1) angle = Math.max(-104 * DEG, Math.min(104 * DEG, angle));
    const points: Point[] = [from.point];
    let [x, y] = from.point;
    for (let i = 0; i < SEGMENTS; i++) {
      const u = i / (SEGMENTS - 1);
      // Baja un poco hacia la mitad y se levanta en la punta.
      const a = angle + b.bend * Math.sin(u * Math.PI) - Math.sign(angle) * 0.5 * u * u + Math.sin(u * 5 + b.wiggle) * 0.16;
      x += Math.sin(a) * (length / SEGMENTS);
      y += Math.cos(a) * (length / SEGMENTS);
      points.push([x, Math.max(y, 7)]);
    }
    const limb: Limb = { ...b, points, width: 0, grown };
    limbs.push(limb);
    byId.set(b.id, limb);
  }
  // El grosor sale de lo que lleva encima, como en los árboles de verdad.
  const load = new Map<number, number>();
  for (const limb of [...limbs].reverse()) {
    const area = (1 + 0.9 * limb.grown) ** 2 + (load.get(limb.id) ?? 0);
    limb.width = Math.sqrt(area) * 0.92;
    load.set(limb.parent, (load.get(limb.parent) ?? 0) + area);
  }
  const trunkWidth = Math.min(17, 4.4 + Math.sqrt(load.get(-1) ?? 0) * 0.95);

  const each = leaves / (branches.length + 1);
  const size = 3.4 + 2.5 * Math.sqrt(each);
  const pads: Pad[] = limbs.map((limb) => {
    const [x, y] = limb.points.at(-1)!;
    const r = size * (1.12 - 0.13 * limb.depth) * (0.35 + 0.65 * limb.grown);
    return { branch: limb.id, x, y: y + r * 0.2, rx: r * 1.3, ry: r * 0.78 };
  });
  const [tx, ty] = trunk.at(-1)!;
  pads.push({ branch: -1, x: tx, y: ty, rx: size * 1.35, ry: size * 0.95 });
  return { trunk, trunkWidth, height, limbs, pads };
}

export interface Verdict {
  /** De 0 a 10. */
  form: number;
  balance: number;
  outline: number;
  air: number;
  /** Lo que más le conviene, para quien poda. */
  advice: string;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Lo que mira el jurado: que no se venza, que se estreche hacia arriba y que las copas respiren. */
export function judge({ pads, height }: Skeleton): Verdict {
  let [mass, moment, spread] = [0, 0, 0];
  for (const { x, rx, ry } of pads) {
    const area = rx * ry;
    mass += area;
    moment += area * x;
    spread += area * Math.abs(x);
  }
  // Un poco de asimetría es bonita: solo resta a partir de ahí.
  const tilt = moment / Math.max(spread, mass * 8);
  const balance = clamp(1.25 - Math.abs(tilt) * 1.25);

  const reach = [0, 0, 0];
  for (const { x, y, rx } of pads) {
    const third = Math.min(2, Math.max(0, Math.floor(((y / height) - 0.25) / 0.27)));
    reach[third] = Math.max(reach[third]!, Math.abs(x) + rx);
  }
  const [low, mid, top] = reach as [number, number, number];
  const outline = clamp((low - mid * 0.85) / 14) * 0.5 + clamp((mid - top * 0.85) / 14) * 0.5;

  // Lo que se ve de las copas frente a lo que ocuparían sueltas.
  let [seen, total] = [0, 0];
  const cell = 3;
  const taken = new Set<number>();
  for (const { x, y, rx, ry } of pads) {
    for (let gx = Math.ceil((x - rx) / cell); gx * cell <= x + rx; gx++) {
      for (let gy = Math.ceil((y - ry) / cell); gy * cell <= y + ry; gy++) {
        if (((gx * cell - x) / rx) ** 2 + ((gy * cell - y) / ry) ** 2 > 1) continue;
        total++;
        const key = gx * 4096 + gy;
        if (!taken.has(key)) seen++;
        taken.add(key);
      }
    }
  }
  const air = clamp((seen / Math.max(1, total) - 0.3) / 0.5);

  const form = 10 * (0.4 * balance + 0.3 * outline + 0.3 * air);
  const worst = Math.min(balance, outline, air);
  const advice =
    worst > 0.72 ? "Está para concurso"
    : worst === balance ? (tilt > 0 ? "Se vence hacia la derecha" : "Se vence hacia la izquierda")
    : worst === air ? "Las copas se amontonan"
    : low < mid ? "Le falta falda abajo" : "Es ancho de arriba";
  return { form, balance, outline, air, advice };
}
