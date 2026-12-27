import Decimal from "break_infinity.js";
import { BASE_WIDTH, COLS, HIGH, HOLE_SECONDS, MAX_GRAINS, NARROWEST, ROWS, UPGRADE_IDS, UPGRADES, WIDEST, widest } from "./balance.ts";
import type { UpgradeId } from "./balance.ts";

/** Partida guardada, versión 3. */
export interface GameData {
  mass: string;
  energy: string;
  elements: string;
  levels: Record<UpgradeId, number>;
  /** Estrellas nacidas en toda la partida. */
  born: number;
  supernovas: number;
  planetsOpen: boolean;
  /** x, y, vx, vy y segundos de calor, en décimas; todos los granos seguidos. */
  grains: number[];
  /** x, y, masa, vida gastada, clavada */
  stars: number[][];
  /** posición de su estrella en la lista o -1, x, y, preso */
  planets: number[][];
  hole: number[] | null;
  /** Dónde está sobre la caja, o `null` si descansa en la mesa. */
  magnet: number[] | null;
  lens: number[] | null;
  /** Cuánto está abierto el cajón. */
  width: number;
  /** Lo ganado en los últimos minutos, sin el efecto de Materia densa: segundos, masa, energía, elementos de supernovas. */
  recent: number[][];
  /** Lo mismo, solo de los minutos en los que no metiste la mano. */
  calm: number[][];
  savedAt: number | null;
}

/** Datos por grano. */
export const FIELDS = 5;
export const RECENT_MINUTES = 10;

/** Partida de la versión 1: sin elementos, planetas ni diales. */
export function fromPrototype(data: unknown): unknown {
  const old = data as { mass: string; levels: Record<"polvo" | "gravedad" | "nuclear", number>; stars: number[][] };
  const { polvo, gravedad, nuclear } = old.levels;
  // Antes no tenía tope: se devuelve lo pagado por encima.
  let mass = new Decimal(old.mass);
  for (let level = UPGRADES.polvo.max; level < polvo; level++) mass = mass.add(Math.ceil(15 * 1.3 ** level - 1e-9));
  return {
    ...old,
    mass: mass.toString(),
    elements: "0",
    levels: { polvo: Math.min(polvo, UPGRADES.polvo.max), denso: 0, gravedad, nuclear, oscura: 0, planeta: 0, estable: 0 },
    dials: { gravedad, nuclear, oscura: 0 },
    supernovas: 0,
    planetsOpen: false,
    stars: old.stars.map((star) => [...star, 0]),
    planets: [],
    hole: null,
    recent: [],
    savedAt: null,
  };
}

/** Partida de la versión 2, la del panel: una caja de 100 × 100 y tres diales. */
export function fromPanel(data: unknown): unknown {
  const { dials, ...old } = data as Omit<GameData, "magnet" | "lens" | "width" | "calm"> & {
    dials: Record<"gravedad" | "nuclear" | "oscura", number>;
  };
  const width = widest(dials.oscura);
  const [across, down] = [width / 100, HIGH / 100];
  const middle = (dial: number) => (dial > 0 ? [width / 2, HIGH / 2] : null);
  return {
    ...old,
    grains: old.grains.map((n, i) => (i % FIELDS === 0 ? Math.round(n * across) : i % FIELDS === 1 ? Math.round(n * down) : n)),
    stars: old.stars.map(([x, y, ...rest]) => [x! * across, y! * down, ...rest]),
    planets: old.planets.map(([star, x, y, held]) => [star, x! * across, y! * down, held]),
    hole: old.hole && [old.hole[0]! * across, old.hole[1]! * down, old.hole[2]],
    magnet: middle(dials.gravedad),
    lens: middle(dials.nuclear),
    width,
    calm: old.recent.filter(([seconds]) => seconds! >= 60 - 1e-6),
  };
}

/** Comprueba una partida guardada. Lanza si algo no se entiende. */
export function readSave(data: unknown): GameData {
  const d = data as Partial<GameData> | null;
  const isAmount = (text: unknown) => {
    const value = typeof text === "string" && /^\d/.test(text) ? new Decimal(text) : null;
    return !!value && Number.isFinite(value.mantissa) && Number.isFinite(value.exponent);
  };
  const inside = (n: unknown, top: number, least = 0) => Number.isFinite(n) && (n as number) >= least && (n as number) <= top;
  const isCount = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
  const isStar = (s: unknown) =>
    Array.isArray(s) && s.length === 5 && inside(s[0], WIDEST) && inside(s[1], HIGH) && Number.isInteger(s[2]) && s[2] > 0 && inside(s[3], 1) && (s[4] === 0 || s[4] === 1);
  const isPlanet = (p: unknown) =>
    Array.isArray(p) && p.length === 4 && Number.isInteger(p[0]) && p[0] >= -1 && p[0] < d!.stars!.length && inside(p[1], WIDEST) && inside(p[2], HIGH);
  const isRow = (row: unknown) => Array.isArray(row) && row.length === 4 && row.every((n) => inside(n, Infinity));
  const isHistory = (rows: unknown) => Array.isArray(rows) && rows.length <= RECENT_MINUTES && rows.every(isRow);
  const isTool = (spot: unknown, level: number) =>
    spot === null || (level > 0 && Array.isArray(spot) && spot.length === 2 && inside(spot[0], WIDEST) && inside(spot[1], HIGH));
  const levels = d?.levels;
  const grains = d?.grains;
  if (
    !d || !isAmount(d.mass) || !isAmount(d.energy) || !isAmount(d.elements) ||
    !levels || !UPGRADE_IDS.every((id) => isCount(levels[id]) && levels[id] <= UPGRADES[id].max) ||
    !isCount(d.supernovas) || typeof d.planetsOpen !== "boolean" || !isCount(d.born) ||
    !Array.isArray(grains) || grains.length % FIELDS || grains.length > MAX_GRAINS * FIELDS || !grains.every(Number.isFinite) ||
    !grains.every((n, i) => (i % FIELDS === 0 ? inside(n, WIDEST * 10 + 1) : i % FIELDS === 1 ? inside(n, HIGH * 10 + 1) : true)) ||
    !Array.isArray(d.stars) || d.stars.length > ROWS * COLS || !d.stars.every(isStar) ||
    !Array.isArray(d.planets) || d.planets.length !== levels.planeta || !d.planets.every(isPlanet) ||
    !(d.hole === null || (Array.isArray(d.hole) && d.hole.length === 3 && inside(d.hole[0], WIDEST) && inside(d.hole[1], HIGH) && inside(d.hole[2], HOLE_SECONDS))) ||
    !isTool(d.magnet, levels.gravedad) || !isTool(d.lens, levels.nuclear) ||
    !inside(d.width, Math.max(BASE_WIDTH, widest(levels.oscura)) + 1e-3, NARROWEST) ||
    !isHistory(d.recent) || !isHistory(d.calm) || !(d.savedAt === null || Number.isFinite(d.savedAt))
  ) {
    throw new Error("La partida tiene datos que no se entienden");
  }
  return d as GameData;
}
