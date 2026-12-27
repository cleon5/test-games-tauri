/** Medidas de la franja, en unidades del dibujo: 1 u = 2 px CSS. */
export const UNIT = 2;
export const H = 250;
export const TAPE = 11;
export const FLOOR = H - TAPE;
/** Altura media del borde de arriba del tronco. */
export const TOP = 189;
/** Ancho de cada hueco del tronco. */
export const HOLLOW = 112;
/** Compras hasta aquí; luego, el estante de publicados y los escritorios. */
export const SHELF_X = 336;
export const DESKS_X = 448;
export const PITCH = 56;

/** Hasta dónde se puede uno apartar del tronco sin que la franja se duerma. */
const NEAR = 88;
const SLEEP_S = 1.5;
/** Lo que asoma agachada: el musgo y las coronillas. */
const PEEK = 15;
const DUCK_S = 0.25;

/** El borde de arriba del tronco sube y baja: no es una caja. */
export const topAt = (x: number): number => TOP + 1.5 + 4.5 * Math.cos((2 * Math.PI * x) / HOLLOW) + 1.8 * Math.sin(x / 31);

/** Centro del mono `index`, sentado. La mesa va de −24 a +32 alrededor. */
export const homeOf = (index: number): number => DESKS_X + 24 + index * PITCH;

/** Las compras, los monos, la mesa vacía y un margen. */
export const worldWidth = (monkeys: number): number => DESKS_X + (monkeys + 1) * PITCH + 16;

export const maxCam = (monkeys: number, width: number): number => Math.max(0, worldWidth(monkeys) - width);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Cuánto baja el dibujo, agachado. */
const LOWEST = H - TOP - PEEK;

/** Qué parte de la biblioteca se ve y en qué estado está la franja. */
export class View {
  width = 960;
  /** Primera unidad visible, y hacia dónde va. */
  cam = 0;
  goal = 0;
  awake = false;
  ducked = false;
  /** Cuánto baja el dibujo al agacharse. */
  drop = 0;
  /** El ratón, en unidades de la ventana, sin contar `drop`. */
  mouse = { x: -999, y: -999 };
  /** Se lleva algo en la mano. */
  busy = false;
  /** Hay un cuaderno abierto encima. */
  covered = false;
  /** Alguien lee la frase: no se duerme a medias. */
  reading = false;
  private left = 0;

  /** La vista se está moviendo. */
  get sliding(): boolean {
    return Math.abs(this.goal - this.cam) > 0.5 || this.drop !== (this.ducked ? LOWEST : 0);
  }

  point(x: number, y: number): void {
    this.mouse = { x, y };
  }

  overTrunk(x: number, y: number): boolean {
    return x >= 0 && x <= this.width && y <= H && y >= topAt(x + this.cam);
  }

  duck(on: boolean): void {
    this.ducked = on;
    if (on) this.awake = false;
  }

  scroll(units: number, monkeys: number): void {
    this.goal = clamp(this.goal + units, 0, maxCam(monkeys, this.width));
  }

  step(dt: number, monkeys: number): void {
    const { x, y } = this.mouse;
    if (this.ducked || this.covered) this.awake = false;
    else if (this.busy || this.reading || this.overTrunk(x, y)) {
      this.awake = true;
      this.left = SLEEP_S;
    } else if (this.awake && x >= 0 && x <= this.width && y <= H && y >= TOP - NEAR) this.left = SLEEP_S;
    else if ((this.left -= dt) <= 1e-9) this.awake = false;

    this.goal = clamp(this.goal, 0, maxCam(monkeys, this.width));
    this.cam += (this.goal - this.cam) * Math.min(1, dt * 10);
    this.drop = clamp(this.drop + ((this.ducked ? 1 : -1) * LOWEST * dt) / DUCK_S, 0, LOWEST);
  }
}

/** Dónde está cada compra; la imprenta cierra la fila. */
export const PLACES = {
  escritura: { x: 12, w: 62 },
  cafe: { x: 92, w: 38 },
  tinta: { x: 148, w: 32 },
  mono: { x: 196, w: 62 },
  press: { x: 278, w: 56 },
} as const;
