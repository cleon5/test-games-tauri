import { deltaX, H, wrap, type Point } from "./grid.ts";

export type Mode = "rolled" | "rest" | "open";
/** Cuánto mapa asoma en cada estado, en píxeles CSS. */
export const TALL: Record<Mode, number> = { rolled: 7, rest: 112, open: H };
/** Lo que sobresale el rollo por encima del mapa. */
export const ROLL = 15;
const LEAVE_S = 7;

/** Qué parte del mundo se ve y cuánto está desenrollado el mapa. */
export class View {
  width = 1920;
  height = 560;
  mode: Mode = "rest";
  tall: number = TALL.rest;
  /** Centro de la vista. Puede pasarse del borde del mundo: lo que cuenta es `wrap`. */
  mid = 0;
  goal = 0;
  /** Altura a la que se mira en reposo, donde solo cabe una parte. */
  private restY = 0;
  private restGoal = 0;
  private left = LEAVE_S;
  /** El ratón, en la ventana. */
  mouse = { x: -999, y: -999 };

  get top(): number {
    return this.height - this.tall;
  }
  /** Primera fila del mundo que se ve. */
  get skip(): number {
    return Math.max(0, Math.min(H - this.tall, this.restY));
  }
  get moving(): boolean {
    return this.tall !== TALL[this.mode] || Math.abs(this.goal - this.mid) > 0.4;
  }

  screenX(x: number): number {
    return this.width / 2 + deltaX(wrap(this.mid), x);
  }
  screenY(y: number): number {
    return this.top + y - this.skip;
  }
  world(sx: number, sy: number): Point {
    return { x: wrap(this.mid + sx - this.width / 2), y: sy - this.top + this.skip };
  }
  overMap(x: number, y: number): boolean {
    return x >= 0 && x <= this.width && y >= this.top - ROLL && y <= this.height;
  }
  sees(x: number, margin = 40): boolean {
    const at = this.screenX(x);
    return at > -margin && at < this.width + margin;
  }

  set(mode: Mode): void {
    this.mode = mode;
    this.left = LEAVE_S;
  }
  stay(): void {
    this.left = LEAVE_S;
  }
  /** Lleva la vista a un punto. Sin `soft`, solo si no se ve bien ya. */
  lookAt({ x, y }: Point, soft = false): void {
    this.restGoal = Math.max(0, Math.min(H - TALL.rest, y - TALL.rest / 2));
    const off = deltaX(wrap(this.goal), x);
    const room = soft ? this.width * 0.36 : 0;
    if (Math.abs(off) > room) this.goal += soft ? off - Math.sign(off) * room : off;
  }
  jumpTo(point: Point): void {
    this.lookAt(point);
    this.mid = this.goal;
    this.restY = this.restGoal;
  }
  pan(units: number): void {
    this.goal += units;
  }

  /** `busy`: hay un papel abierto. Devuelve si el mapa se ha recogido solo. */
  step(dt: number, busy: boolean, still: boolean): boolean {
    const ease = still ? 1 : Math.min(1, dt * 9);
    this.mid += (this.goal - this.mid) * ease;
    if (Math.abs(this.goal - this.mid) < 0.3) this.mid = this.goal;
    this.restY += (this.restGoal - this.restY) * (still ? 1 : Math.min(1, dt * 4));
    const goal = TALL[this.mode];
    const step = still ? 1e9 : Math.max(60, Math.abs(goal - this.tall) * 9) * dt;
    this.tall = Math.abs(goal - this.tall) <= step ? goal : this.tall + Math.sign(goal - this.tall) * step;
    if (this.mode !== "open") return false;
    if (busy || this.overMap(this.mouse.x, this.mouse.y)) this.left = LEAVE_S;
    else if ((this.left -= dt) <= 0) {
      this.set("rest");
      return true;
    }
    return false;
  }
}
