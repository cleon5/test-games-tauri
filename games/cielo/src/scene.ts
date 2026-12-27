import { PANO } from "./balance.ts";
import { beastOf, drawBeast, type Beast } from "./art/creature.ts";
import { cloudEdge, drawMoon, MOON_AT, paintNight, phaseOf } from "./art/night.ts";
import { circle, ink, INK, layer, outline, type Ctx } from "./art/pen.ts";
import { paintRoofs, PERCHES } from "./art/roofs.ts";
import { drawStar, RADIUS } from "./art/star.ts";
import { drawCat, drawCradle, drawFallen, drawJar, drawSatellite, drawScope, drawShooter, drawSpool, drawWire } from "./art/things.ts";
import type { Link, Point, Star } from "./figure.ts";
import { clamp } from "./random.ts";
import type { Con, Game } from "./sim.ts";
import { CAT, CRADLE, fit, H, JAR, limitCam, PIVOT, SUNK, within, type Level, type View } from "./view.ts";

/** Lo que hay bajo el ratón. */
export type Target =
  | { kind: "shooter" | "scope" | "cradle" | "cat" | "attic" | "aim" | "moon" }
  | { kind: "star"; star: Star }
  | { kind: "link"; link: Link }
  | { kind: "con"; con: Con }
  | { kind: "fallen"; slot: number };
export type Drag =
  | { kind: "star"; star: Star; over: Star | null; from: Point; moved: boolean }
  | { kind: "aim" }
  | { kind: "pan"; cam: number; x: number };

interface Shooter {
  slot: number | null;
  start: number;
  lasts: number;
  bow: number;
  from: Point;
  to: Point;
}
interface Bit extends Point {
  to: Point;
  start: number;
  lasts: number;
  /** El polvo que lleva al tarro. */
  gives: number;
}

/** Segundos que aguanta el cielo levantado, o los tejados asomados, cuando te vas. */
const STAY_S = { up: 5, near: 1.2 } as const;
/** Lo que tarda en asomarse: pasar de largo hacia la barra de tareas no basta. */
const ARM_S = 0.17;
const TWINKLE_S = 30;
const FLY_S = 1;
const TILT = -0.62;

export class Scene {
  view: View = { k: 1, w: PANO, cx: PANO / 2 };
  now = 0;
  /** De 0 a 2: dormida, asomada y levantada. */
  lift = 0;
  liftTo: Level = 0;
  cam = 0;
  mouse: Point = { x: -999, y: -999 };
  hover: Target | null = null;
  drag: Drag | null = null;
  shooter: Shooter | null = null;
  readonly beasts = new Map<Con, Beast>();
  /** Escribir un nombre o mirar la buhardilla no deja que baje. */
  held: () => boolean = () => false;
  /** El foco avanza: la estrella en formación va despierta. */
  going = false;
  private readonly c: Ctx;
  private readonly game: Game;
  private readonly canvas: HTMLCanvasElement;
  private dpr = 1;
  private roofs: ReturnType<typeof paintRoofs> | null = null;
  private edge = new Path2D();
  private still: HTMLCanvasElement | null = null;
  private stillKey = "";
  private camTo = 0;
  private armed: number | null = null;
  private left = -99;
  private level = 0;
  private bits: Bit[] = [];
  private flights = new Map<Star, number>();
  private drops = new Map<number, number>();
  private sat: Point | null = null;
  private nextSat = 12;
  private nextShot: number | null = null;
  private moonUntil = -1;
  private catAt = -9;

  constructor(game: Game, canvas: HTMLCanvasElement) {
    this.game = game;
    this.canvas = canvas;
    this.c = canvas.getContext("2d")!;
    this.level = game.streak.sum / game.need;
    this.sync();
  }

  resize(width: number, height: number, dpr: number): void {
    this.view = fit(width, height);
    this.dpr = Math.min(2, dpr || 1);
    const { k, w, cx } = this.view;
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(H * k * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${H * k}px`;
    this.roofs = paintRoofs(w, cx, k * this.dpr);
    this.edge = cloudEdge(w);
    this.stillKey = "";
    this.home(true);
  }
  /** Lleva la vista a la mira, en el mes de ahora. */
  home(now = false): void {
    this.camTo = limitCam((this.game.months - 1) * PANO + this.game.aim.x - this.view.w / 2, this.game.months, this.view.w);
    if (now) this.cam = this.camTo;
  }
  pan(cam: number): void {
    this.cam = this.camTo = limitCam(cam, this.game.months, this.view.w);
  }
  /** Un bicho por constelación cerrada. */
  sync(): void {
    this.game.cons.forEach((con, i) => {
      if (!this.beasts.has(con)) this.beasts.set(con, beastOf(con, i));
    });
  }

  // --- Lo que pasa ---
  raise(): void {
    if (this.liftTo === 2) return;
    this.liftTo = 2;
    this.left = this.now;
    this.home(this.lift < 1.1);
  }
  lower(): void {
    this.liftTo = 0;
    this.drag = this.hover = null;
    this.armed = null;
    // La fugaz que estuviera pasando cae ya.
    if (this.shooter) this.land();
    this.nextShot = null;
  }
  born(star: Star): void {
    this.flights.set(star, this.now);
    this.level = 0;
  }
  dropped(slot: number): void {
    this.drops.set(slot, this.now);
  }
  hatch(con: Con): Beast {
    this.sync();
    const beast = this.beasts.get(con)!;
    beast.born = this.now;
    beast.wake = 1;
    beast.until = this.now + 9;
    return beast;
  }
  poke(con: Con): void {
    const beast = this.beasts.get(con)!;
    beast.poked = this.now;
    beast.until = this.now + 6;
  }
  rouse(con: Con, seconds = 1.5): void {
    const beast = this.beasts.get(con)!;
    beast.until = Math.max(beast.until, this.now + seconds);
  }
  pokeMoon(): void {
    this.moonUntil = this.now + 1.6;
  }
  pokeCat(): void {
    this.catAt = this.now;
  }
  /** Manda polvo al tarro desde unos puntos de la pantalla. Ya está cobrado: aquí solo vuela. */
  gain(amount: number, from: readonly Point[]): void {
    const parts = Math.min(amount, Math.max(from.length, 6));
    const to = { x: this.view.cx + JAR.x, y: JAR.y };
    for (let i = 0; i < parts; i++) {
      const at = from[i % from.length]!;
      const near = from.length > 1 ? 0 : 20;
      this.bits.push({ x: at.x + (Math.random() - 0.5) * near, y: at.y + (Math.random() - 0.5) * near, to, start: this.now + i * 0.06, lasts: 0.8, gives: Math.floor(amount / parts) + (i < amount % parts ? 1 : 0) });
    }
  }
  /** El polvo que se ve: sin lo que aún vuela. */
  get dust(): number {
    return this.game.dust - this.bits.reduce((t, b) => t + b.gives, 0);
  }
  /** Has alcanzado la fugaz. */
  catch(): void {
    const p = this.shootingAt();
    this.shooter = null;
    for (let i = 0; i < 6; i++) this.bits.push({ ...p, to: { x: p.x + Math.cos(i) * 60, y: p.y + Math.sin(i) * 60 }, start: this.now, lasts: 0.5, gives: 0 });
  }
  shootingAt(back = 0): Point {
    const { from, to, start, lasts, bow } = this.shooter!;
    const e = clamp((this.now - start) / lasts + back, 0, 1) ** 1.35;
    return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(e * Math.PI) * bow };
  }
  private shoot(): void {
    const { cx, w } = this.view;
    const slot = this.game.landing();
    const perch = slot === null ? null : PERCHES[slot]!;
    const to = perch ? { x: cx + perch.x, y: perch.y - 9 } : { x: Math.random() < 0.5 ? -120 : w + 120, y: 380 };
    this.game.waiting = false;
    this.shooter = { slot, start: this.now, lasts: 3.4, bow: 40, from: { x: to.x > cx ? cx - 620 : cx + 620, y: 70 + Math.random() * 90 }, to };
  }
  private land(): void {
    const { slot } = this.shooter!;
    this.shooter = null;
    if (slot !== null) this.game.fall(slot);
  }

  // --- El ratón ---
  point(x: number, y: number): void {
    this.mouse = { x, y };
  }
  get inside(): boolean {
    return within(this.liftTo, this.view, this.mouse.x, this.mouse.y);
  }

  // --- El tiempo ---
  /** Cuántos cuadros por segundo merece lo que se ve. */
  get fps(): number {
    const moving = this.lift !== this.liftTo || this.cam !== this.camTo || this.armed !== null || this.drag || this.shooter || this.bits.length || this.flights.size || this.drops.size;
    if (moving) return 60;
    if (this.lift > 0) return 30;
    return this.now % TWINKLE_S < 1.8 ? 24 : 1;
  }
  tick(dt: number): void {
    this.now += dt;
    const { now, game } = this;
    const inside = this.inside;
    if (inside || this.drag || this.held()) this.left = now;
    if (this.liftTo === 0) {
      if (!inside) this.armed = null;
      else if (this.armed === null) this.armed = now;
      else if (now - this.armed >= ARM_S) {
        this.armed = null;
        this.liftTo = 1;
      }
    } else if (now - this.left > (this.liftTo === 2 ? STAY_S.up : STAY_S.near)) this.lower();

    const ease = (from: number, to: number, speed: number, close: number) => (Math.abs(to - from) < close ? to : from + (to - from) * (1 - Math.exp(-dt * speed)));
    this.lift = ease(this.lift, this.liftTo, this.liftTo > this.lift ? 8 : 6, 0.004);
    this.cam = ease(this.cam, this.camTo, 7, 0.4);
    this.level = ease(this.level, game.resting ? 0 : Math.min(1, game.streak.sum / game.need), 3, 0.002);
    for (const beast of this.beasts.values()) beast.wake = ease(beast.wake, beast.until > now ? 1 : 0, 6, 0.01);
    for (const [star, at] of this.flights) if (now - at >= FLY_S) this.flights.delete(star);
    for (const [slot, at] of this.drops) if (now - at >= 0.9) this.drops.delete(slot);
    this.bits = this.bits.filter((b) => now - b.start < b.lasts);
    if (this.shooter && now - this.shooter.start > this.shooter.lasts) this.land();

    if (this.lift < 2) return;
    // Con el cielo arriba pasa la fugaz que esperaba.
    if (game.waiting && !this.shooter && !this.held() && game.wish === "none") {
      this.nextShot ??= now + 4 + Math.random() * 3;
      if (now >= this.nextShot) {
        this.nextShot = null;
        this.shoot();
      }
    }
    if (this.sat) {
      this.sat = { x: this.sat.x + dt * 95, y: this.sat.y + dt * 9 };
      if (this.sat.x > this.view.w + 40) this.sat = null;
    } else if (now > this.nextSat) {
      this.sat = { x: -40, y: 90 + Math.random() * 120 };
      this.nextSat = now + TWINKLE_S;
    }
  }

  // --- El dibujo ---
  draw(): void {
    const { c, view: { k, w } } = this;
    c.setTransform(k * this.dpr, 0, 0, k * this.dpr, 0, 0);
    c.clearRect(0, 0, w + 2, H + 2);
    if (this.lift > 1.001) this.drawSky();
    this.drawRoofs();
    this.drawFlying();
  }

  /** Noche, meses y bichos dormidos: se pintan una vez y se reutilizan hasta que algo cambia. */
  private stillLayer(): HTMLCanvasElement {
    const { view: { k, w }, cam, game } = this;
    const asleep = [...this.beasts.values()].filter((b) => b.wake === 0 && b.at.x > cam - 700 && b.at.x < cam + w + 700);
    const key = `${cam.toFixed(1)}|${game.months}|${asleep.map((b) => b.con.id).join()}`;
    if (!this.still || key !== this.stillKey) {
      const scale = k * this.dpr;
      if (!this.still || this.still.width !== Math.ceil(w * scale) || this.still.height !== Math.ceil(H * scale)) [this.still] = layer(w * scale, H * scale);
      const c = this.still.getContext("2d")!;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.clearRect(0, 0, w + 2, H + 2);
      paintNight(c, this.edge, w, cam, game.months, game.start.month, () => {
        for (const beast of asleep) drawBeast(c, beast, this.now, beast.at);
      });
      outline(c, this.edge, 5);
      this.stillKey = key;
    }
    return this.still;
  }

  private drawSky(): void {
    const { c, view, cam, now, game, drag, hover } = this;
    const { w, cx } = view;
    const seen = (x: number, margin: number) => x > cam - margin && x < cam + w + margin;
    c.save();
    c.translate(0, (2 - this.lift) * (H + 40));
    c.drawImage(this.stillLayer(), 0, 0, w, H);

    // El haz del telescopio y su mira.
    const base = (game.months - 1) * PANO;
    const aim = { x: base + game.aim.x - cam, y: game.aim.y };
    const pivot = { x: cx + PIVOT.x, y: PIVOT.y };
    const angle = Math.atan2(aim.y - pivot.y, aim.x - pivot.x);
    const [nx, ny] = [-Math.sin(angle), Math.cos(angle)];
    const hot = hover?.kind === "aim" || drag?.kind === "aim";
    c.fillStyle = hot ? "#ffffff2e" : "#ffffff17";
    c.beginPath();
    c.moveTo(pivot.x + nx * 9, pivot.y + ny * 9);
    c.lineTo(aim.x + nx * 60, aim.y + ny * 60);
    c.arc(aim.x, aim.y, 60, angle + Math.PI / 2, angle - Math.PI / 2, true);
    c.lineTo(pivot.x - nx * 9, pivot.y - ny * 9);
    c.fill();
    drawMoon(c, base + MOON_AT.x - cam, this.moonUntil > now, phaseOf(new Date()));

    c.save();
    c.translate(-cam, 0);
    const look = { x: this.mouse.x + cam, y: this.mouse.y };
    for (const beast of [...this.beasts.values()].sort((a, b) => a.wake - b.wake)) if (beast.wake > 0 && seen(beast.at.x, 700)) drawBeast(c, beast, now, look);
    for (const link of game.links) drawWire(c, ...link, hover?.kind === "link" && hover.link === link ? "#ff8b7a" : "#ffe27a");
    if (!game.links.length && !game.cons.length && !drag) this.drawGuide();
    if (drag?.kind === "star") {
      this.dashes("#ffffff66", 2.5, [10, 10], drag.star, game.reach);
      drawWire(c, drag.star, drag.over ?? look, drag.over && game.refusal(drag.star, drag.over) ? "#ff6a5a" : "#fff6d8");
    }
    const closed = new Set(game.cons.flatMap((con) => con.stars));
    for (const star of game.stars) {
      if (closed.has(star) || this.flights.has(star) || !seen(star.x, 40)) continue;
      const held = drag?.kind === "star" ? drag : null;
      const can = held && held.star !== star && !game.refusal(held.star, star);
      const big = (hover?.kind === "star" && hover.star === star) || held?.star === star || held?.over === star;
      const r = RADIUS[star.grade];
      if (can) {
        c.strokeStyle = "#fff";
        c.lineWidth = 3;
        c.stroke(circle(star.x, star.y, r + 11));
      }
      if (star.fresh) this.dashes("#ffe27a", 3, [5, 8], star, r + 13, -now * 14);
      drawStar(c, star.x, star.y, star.grade, { size: (big ? 1.3 : can ? 1.16 : 1) * (star.grade ? 1 : 1 + 0.16 * Math.sin(now * 2.2 + star.id)), t: now + star.id });
    }
    c.restore();

    // La mira va encima, para poder cogerla.
    this.dashes("#fff", hot ? 4 : 3, [12, 10], aim, 60);
    c.beginPath();
    for (const [x, y] of [[-13, 0], [13, 0], [0, -13], [0, 13]] as const) {
      c.moveTo(aim.x + x * 0.4, aim.y + y * 0.4);
      c.lineTo(aim.x + x, aim.y + y);
    }
    c.stroke();
    if (this.sat) drawSatellite(c, this.sat, now);
    c.restore();
  }
  private dashes(color: string, width: number, pattern: number[], at: Point, r: number, shift = 0): void {
    const { c } = this;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "butt";
    c.setLineDash(pattern);
    c.lineDashOffset = shift;
    c.stroke(circle(at.x, at.y, r));
    c.setLineDash([]);
    c.lineDashOffset = 0;
  }
  /** La primera vez, un punto enseña el gesto de unir. */
  private drawGuide(): void {
    const { c, game: { stars: [a, b] } } = this;
    if (!a || !b) return;
    c.setLineDash([3, 13]);
    c.strokeStyle = "#fff";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    c.setLineDash([]);
    const u = (this.now * 0.55) % 1;
    ink(c, circle(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 7), "#ffffff");
  }

  private get sunk(): number {
    return (1 - clamp(this.lift, 0, 1)) * SUNK;
  }
  private drawRoofs(): void {
    const { c, view: { w, cx }, game, now, hover } = this;
    const roofs = this.roofs!;
    c.save();
    c.translate(0, this.sunk);
    c.drawImage(roofs.image, 0, roofs.top, w, H - roofs.top);
    if (game.have.has("cat")) drawCat(c, cx + CAT.x, CAT.y, now, now - this.catAt, this.lift > 0 ? this.mouse : { x: cx, y: 300 });
    drawJar(c, cx + JAR.x, this.dust);
    if (game.have.has("thread")) drawSpool(c, cx);
    const pivot = { x: cx + PIVOT.x, y: PIVOT.y };
    const aim = Math.atan2(game.aim.y - pivot.y, (game.months - 1) * PANO + game.aim.x - this.cam - pivot.x);
    drawScope(c, pivot, TILT + (aim - TILT) * clamp(this.lift - 1, 0, 1), game.have.has("brass"), hover?.kind === "scope");
    drawCradle(c, { x: cx + CRADLE.x, y: CRADLE.y }, this.level, game.coming, this.going && !game.resting, now);
    for (const slot of game.fallen) if (!this.drops.has(slot)) drawFallen(c, cx + PERCHES[slot]!.x, PERCHES[slot]!.y, hover?.kind === "fallen" && hover.slot === slot);
    c.restore();
  }

  private drawFlying(): void {
    const { c, view: { cx }, now } = this;
    if (this.shooter) {
      const [p, q] = [this.shootingAt(), this.shootingAt(-0.09)];
      drawShooter(c, p, Math.atan2(p.y - q.y, p.x - q.x), now);
    }
    // Las que caen sin que mires solo rebotan en las tejas.
    for (const [slot, start] of this.drops) {
      const u = (now - start) / 0.9;
      const perch = PERCHES[slot]!;
      const height = u < 0.45 ? 60 * (1 - (u / 0.45) ** 2) : 16 * Math.sin(((u - 0.45) / 0.55) * Math.PI);
      drawFallen(c, cx + perch.x, perch.y + this.sunk - height, false);
    }
    // Las que nacen vuelan de la azotea al cielo, o dan un salto si no lo miras.
    for (const [star, start] of this.flights) {
      const u = (now - start) / FLY_S;
      const e = 1 - (1 - u) ** 3;
      const up = this.lift > 1.5;
      const from = { x: cx + CRADLE.x, y: CRADLE.y + this.sunk };
      const to = up ? { x: star.x - this.cam, y: star.y } : { x: from.x, y: from.y - 40 };
      drawStar(c, from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - (up ? Math.sin(u * Math.PI) * 70 : 0), star.grade, { size: up ? 1 + Math.sin(u * Math.PI) * 0.6 : 1 - e, t: now });
    }
    for (const b of this.bits) {
      const u = clamp((now - b.start) / b.lasts, 0, 1);
      if (u <= 0) continue;
      const e = u * u * (3 - 2 * u);
      drawStar(c, b.x + (b.to.x - b.x) * e, b.y + (b.to.y - b.y) * e - Math.sin(u * Math.PI) * 60, 0, { size: 1.1 });
    }
    c.strokeStyle = INK;
  }
}
