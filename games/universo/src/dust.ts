import {
  CELL, COLS, FINGER, GRAVITY_REACH, HIGH, HOT_SECONDS, MAGNET, MAX_GRAINS, NEBULA_GRAINS, PULL, ROWS,
} from "./balance.ts";

export interface Spot {
  x: number;
  y: number;
}
/** El dedo que aprieta, y hacia dónde va en unidades por segundo. */
export interface Finger extends Spot {
  vx: number;
  vy: number;
}

/** Lo que mueve el polvo además de su propio peso. */
export interface Forces {
  width: number;
  finger: Finger | null;
  magnet: Spot | null;
  random: () => number;
}

const FRICTION = 0.25;
const BOUNCE = 0.5;
/** Cuánto se agita el polvo dentro de una nebulosa en una décima. Con 2, la primera estrella puede tardar más de dos minutos. */
const STIR = 1;
/** Suaviza el tirón de cerca, para que el polvo no salga disparado. */
const SOFTENING = 9;

const clamp = (v: number, top: number) => Math.min(top - 1, Math.max(0, Math.floor(v / CELL)));
export const colOf = (x: number): number => clamp(x, COLS);
export const rowOf = (y: number): number => clamp(y, ROWS);
export const cellOf = (x: number, y: number): number => rowOf(y) * COLS + colOf(x);

/** Mezcla el valor de las cuatro celdas que rodean un punto. */
const sample = (f: Float32Array, k: number, s: number, t: number): number =>
  (f[k]! * (1 - s) + f[k + 1]! * s) * (1 - t) + (f[k + COLS]! * (1 - s) + f[k + COLS + 1]! * s) * t;

/** Las cuatro celdas cuyos centros rodean un punto: la primera, y cuánto se acerca a las otras. */
function between(x: number, y: number) {
  const u = Math.min(COLS - 1.001, Math.max(0, x / CELL - 0.5));
  const v = Math.min(ROWS - 1.001, Math.max(0, y / CELL - 0.5));
  const col = Math.floor(u);
  const row = Math.floor(v);
  return { k: row * COLS + col, s: u - col, t: v - row };
}

/** Tirón de una unidad de masa sobre cada celda cercana: se calcula una vez. */
const PULLS = (() => {
  const list: { dx: number; dy: number; fx: number; fy: number }[] = [];
  for (let dy = -GRAVITY_REACH; dy <= GRAVITY_REACH; dy++) {
    for (let dx = -GRAVITY_REACH; dx <= GRAVITY_REACH; dx++) {
      const cells = Math.hypot(dx, dy);
      if (!cells || cells > GRAVITY_REACH) continue;
      const force = PULL / ((cells * CELL) ** 2 + SOFTENING) / cells;
      list.push({ dx, dy, fx: -force * dx, fy: -force * dy });
    }
  }
  return list;
})();

/** Granos en arreglos planos: son miles y se recorren diez veces por segundo, o treinta mientras aprietas. */
export class Dust {
  count = 0;
  x = new Float32Array(MAX_GRAINS);
  y = new Float32Array(MAX_GRAINS);
  vx = new Float32Array(MAX_GRAINS);
  vy = new Float32Array(MAX_GRAINS);
  /** Segundos que le quedan de calor. */
  hot = new Float32Array(MAX_GRAINS);
  /** Dónde estaba en el movimiento anterior, para dibujarlo. */
  fromX = new Float32Array(MAX_GRAINS);
  fromY = new Float32Array(MAX_GRAINS);

  add(x: number, y: number, vx: number, vy: number, hot = 0): void {
    if (this.count >= MAX_GRAINS) return;
    const i = this.count++;
    this.x[i] = this.fromX[i] = x;
    this.y[i] = this.fromY[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.hot[i] = hot;
  }

  /** El último ocupa su lugar: al borrar varios hay que recorrerlos desde el final. */
  remove(i: number): void {
    const last = --this.count;
    for (const list of [this.x, this.y, this.vx, this.vy, this.hot, this.fromX, this.fromY]) list[i] = list[last]!;
  }

  /** Echa polvo caliente en todas direcciones: es lo que deja una estrella. */
  throwFrom({ x, y }: Spot, grains: number, random: () => number): void {
    for (let i = 0; i < grains; i++) {
      const angle = random() * 2 * Math.PI;
      const speed = 4 + 10 * random();
      this.add(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, HOT_SECONDS);
    }
  }

  /** Los granos fríos a menos de `reach` de un punto, del último al primero. */
  coldNear({ x, y }: Spot, reach: number): number[] {
    const found: number[] = [];
    for (let i = this.count - 1; i >= 0; i--) {
      if (!this.hot[i] && (this.x[i]! - x) ** 2 + (this.y[i]! - y) ** 2 < reach * reach) found.push(i);
    }
    return found;
  }

  /** Quita los granos de `list`, que va del último al primero, y dice dónde estaba su centro. */
  gather(list: number[]): Spot {
    const center = { x: 0, y: 0 };
    for (const i of list) {
      center.x += this.x[i]! / list.length;
      center.y += this.y[i]! / list.length;
    }
    for (const i of list) this.remove(i);
    return center;
  }
}

/** La rejilla: cuánto polvo hay en cada celda y hacia dónde tira. Nada de comparar cada par de granos. */
export class Field {
  /** Granos en cada celda la última vez que se contó. */
  readonly density = new Uint16Array(ROWS * COLS);
  private readonly weight = new Float32Array(ROWS * COLS);
  private readonly pullX = new Float32Array(ROWS * COLS);
  private readonly pullY = new Float32Array(ROWS * COLS);

  measure(dust: Dust): void {
    this.density.fill(0);
    for (let i = 0; i < dust.count; i++) this.density[cellOf(dust.x[i]!, dust.y[i]!)]!++;
  }

  /** Cada celda con masa tira de las que tiene cerca. */
  attract(masses: readonly { x: number; y: number; mass: number }[]): void {
    const { weight, pullX, pullY } = this;
    weight.set(this.density);
    for (const { x, y, mass } of masses) {
      // Repartida entre las cuatro celdas cercanas: en una sola, tiraría del polvo hacia el centro de la celda y no hacia ella.
      const { k, s, t } = between(x, y);
      weight[k]! += mass * (1 - s) * (1 - t);
      weight[k + 1]! += mass * s * (1 - t);
      weight[k + COLS]! += mass * (1 - s) * t;
      weight[k + COLS + 1]! += mass * s * t;
    }
    pullX.fill(0);
    pullY.fill(0);
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const mass = weight[row * COLS + col]!;
        if (!mass) continue;
        for (const { dx, dy, fx, fy } of PULLS) {
          const c = col + dx;
          const r = row + dy;
          if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
          pullX[r * COLS + c]! += mass * fx;
          pullY[r * COLS + c]! += mass * fy;
        }
      }
    }
  }

  move(dust: Dust, dt: number, { width, finger, magnet, random }: Forces): void {
    const { density, pullX, pullY } = this;
    // Sin objetos intermedios: son miles de granos por movimiento y cada uno sería basura.
    const keep = 1 - FRICTION * dt;
    // Con pasos más cortos hay más empujones al azar: cada uno, menor, para que la nube quede igual de ancha.
    const stir = STIR * Math.sqrt(dt / 0.1);
    for (let i = 0; i < dust.count; i++) {
      let x = dust.x[i]!;
      let y = dust.y[i]!;
      dust.fromX[i] = x;
      dust.fromY[i] = y;
      // Mezcla el tirón de las cuatro celdas más cercanas: así no se nota la rejilla.
      const u = Math.min(COLS - 1.001, Math.max(0, x / CELL - 0.5));
      const v = Math.min(ROWS - 1.001, Math.max(0, y / CELL - 0.5));
      const col = Math.floor(u);
      const row = Math.floor(v);
      const k = row * COLS + col;
      const s = u - col;
      const t = v - row;
      let vx = dust.vx[i]! + sample(pullX, k, s, t) * dt;
      let vy = dust.vy[i]! + sample(pullY, k, s, t) * dt;
      if (finger) {
        const dx = finger.x - x;
        const dy = finger.y - y;
        const away = Math.sqrt(dx * dx + dy * dy);
        if (away < FINGER.reach) {
          const grip = Math.min(1, dt * 9 * (1 - away / FINGER.reach));
          vx += (finger.vx + dx * 2.4 - vx) * grip;
          vy += (finger.vy + dy * 2.4 - vy) * grip;
        }
      }
      if (magnet) {
        const dx = magnet.x - x;
        const dy = magnet.y - y;
        const away = Math.sqrt(dx * dx + dy * dy) || 0.1;
        if (away < MAGNET.reach) {
          const force = (MAGNET.force / (away * away + 40)) * (1 - away / MAGNET.reach) * dt;
          vx += (dx / away) * force;
          vy += (dy / away) * force;
        }
      }
      vx *= keep;
      vy *= keep;
      // El polvo apretado se agita: la nebulosa queda como nube y no se aplasta en un punto.
      if (density[cellOf(x, y)]! >= NEBULA_GRAINS) {
        vx += (random() - 0.5) * stir;
        vy += (random() - 0.5) * stir;
      }
      x += vx * dt;
      y += vy * dt;
      if (x < 0 || x > width) {
        vx *= -BOUNCE;
        x = Math.min(width, Math.max(0, x));
      }
      if (y < 0 || y > HIGH) {
        vy *= -BOUNCE;
        y = Math.min(HIGH, Math.max(0, y));
      }
      dust.x[i] = x;
      dust.y[i] = y;
      dust.vx[i] = vx;
      dust.vy[i] = vy;
      dust.hot[i] = Math.max(0, dust.hot[i]! - dt);
    }
  }
}
