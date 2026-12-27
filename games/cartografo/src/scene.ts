import { BEACON_ART, BOTTLE_ART, CASTLE_ART, CHEST_ART, CREATURE_ART, GHOST_ART, MERCHANT_ART, ORDER_ART, SHIP_ART, WONDER_ART } from "./art.ts";
import { LENS } from "./balance.ts";
import { timeText } from "./dom.ts";
import { FogArt } from "./draw-fog.ts";
import { copyWorld, paintWorld, roseSpots, SEA } from "./draw-map.ts";
import { cellAt, centerOf, deltaX, distance, H, wrap, type Point } from "./grid.ts";
import { cutAt, pointAlong } from "./path.ts";
import { at, HAND, INK, lettering, PAINT, sketch } from "./pen.ts";
import { hash } from "./random.ts";
import { printWorld } from "./print.ts";
import type { Game, Plan, Rumor } from "./sim.ts";
import { ROLL, type View } from "./view.ts";
import { CREATURES, WONDERS } from "./wonders.ts";
import type { Island } from "./world.ts";

export type Target =
  | { type: "ship"; index: number }
  | { type: "port" | "island"; island: Island }
  | { type: "rumor"; rumor: Rumor }
  | { type: "wonder" | "creature"; id: string; x: number; y: number }
  | { type: "drifter" }
  /** Una maravilla que se rumorea y queda fuera de la vista. */
  | { type: "far"; rumor: Rumor }
  | { type: "order"; island: Island; text: string }
  /** Con el catalejo en la mano, todo es mirar. */
  | { type: "lens"; at: Point }
  | { type: "sea" | "mist"; at: Point };

/** Botella o barco fantasma que cruza la vista. */
export interface Drifter {
  kind: "bottle" | "ghost";
  x: number;
  y: number;
  /** Unidades por segundo. */
  speed: number;
  left: number;
}

/** Una mirada con el catalejo. */
export interface Lens {
  /** Segundos que quedan. */
  left: number;
  /** Ya se ha apuntado algo en esta mirada. */
  jotted: boolean;
  /** Lo que flota escondido en la niebla. */
  finds: Point[];
}

export interface Overlay {
  /** El viaje que se está pensando y el ancho que aclararía. */
  plan: Plan | null;
  sight: number;
  /** Puerto desde el que se traza una ruta. */
  linking: Island | null;
  drifter: Drifter | null;
  hover: Target | null;
  lens: Lens | null;
}

interface Note extends Point {
  text: string;
  since: number;
}

const NOTE_S = 3.2;
/** Lo que se aparta del borde la señal de una maravilla que no se ve. */
const EDGE = 30;
const GIVES = { madera: "Da madera", piedra: "Da piedra", especias: "Da especias" };
const SAILS = [PAINT.r, PAINT.a, PAINT.v, PAINT.o, PAINT.p, PAINT.t, PAINT.n, PAINT.m] as const;

export class Scene {
  private canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  private map: ImageBitmap | null = null;
  /** El mapa de este mundo, en cuanto esté pintado. */
  painted!: Promise<ImageBitmap>;
  fogArt!: FogArt;
  readonly scale: number;
  private notes: Note[] = [];
  private labels = new Map<string, HTMLCanvasElement>();
  private seed = -1;
  private placed: { key: string; list: { text: string; x: number; y: number; size: number }[] } = { key: "", list: [] };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d")!;
    this.scale = Math.min(2, Math.max(1, devicePixelRatio));
  }

  resize(view: View): void {
    view.width = innerWidth;
    view.height = innerHeight;
    this.canvas.width = Math.round(innerWidth * this.scale);
    this.canvas.height = Math.round(innerHeight * this.scale);
    this.canvas.style.width = `${innerWidth}px`;
    this.canvas.style.height = `${innerHeight}px`;
  }

  /** Pinta el mundo si ha cambiado de era. */
  prepare(game: Game): void {
    if (this.seed === game.world.seed) return;
    const { seed, kind } = game.world;
    this.seed = seed;
    this.map?.close();
    this.map = null;
    this.painted = printWorld({ seed, kind: kind.id, scale: this.scale }).catch((error) => {
      // Sin el hilo se pinta aquí: tarda y se nota, pero un mapa sin islas no se puede jugar.
      console.error(error);
      return paintWorld(game.world, this.scale).transferToImageBitmap();
    });
    this.painted.then((map) => (this.seed === seed ? (this.map = map) : map.close()), console.error);
    if (this.fogArt) this.fogArt.reset(game.fog);
    else this.fogArt = new FogArt(game.fog, this.scale);
  }

  note(text: string, { x, y }: Point): void {
    this.notes.push({ text, x, y, since: performance.now() });
  }

  get lively(): boolean {
    return this.fogArt.busy || this.notes.length > 0;
  }

  /** Un rótulo ya pintado. */
  private label(text: string, size: number, color: string, halo: string): HTMLCanvasElement {
    const key = `${size}${color}${halo}${text}`;
    let found = this.labels.get(key);
    if (!found) {
      found = document.createElement("canvas");
      const c = found.getContext("2d")!;
      c.font = `${size}px ${HAND}`;
      const w = c.measureText(text).width + size;
      found.width = Math.ceil(w * this.scale);
      found.height = Math.ceil(size * 1.7 * this.scale);
      c.scale(this.scale, this.scale);
      lettering(c, text, w / 2, size * 1.05, size, color, halo);
      if (this.labels.size > 300) this.labels.clear();
      this.labels.set(key, found);
    }
    return found;
  }
  private write(text: string, x: number, y: number, size: number, color: string = INK, halo = "#f2ead0d9"): void {
    const image = this.label(text, size, color, halo);
    const [w, h] = [image.width / this.scale, image.height / this.scale];
    this.c.drawImage(image, x - w / 2, y - size * 1.05, w, h);
  }

  /** Los nombres de las islas, apartados para no pisarse. Se recoloca al descubrir o fundar algo. */
  private names(game: Game): { text: string; x: number; y: number; size: number }[] {
    const { s, world } = game;
    const key = `${s.seed}/${s.found.length}/${s.ports.length}/${game.fog.count}`;
    if (this.placed.key === key) return this.placed.list;
    const list: { text: string; x: number; y: number; size: number }[] = [];
    // El nombre del mar ya está pintado en el mapa: los de las islas se apartan de él.
    const seas = roseSpots(world).filter((_, i) => i % 2).map(({ x, y }) => ({ text: world.name, x, y: y + 8, size: 34 }));
    const islands = s.found.map((id) => world.islands[id]!).sort((a, b) => Number(s.ports.includes(b.id)) - Number(s.ports.includes(a.id)) || b.cells.length - a.cells.length);
    for (const island of islands) {
      const home = s.ports.includes(island.id);
      const size = island.cells.length > 420 ? 25 : island.cells.length > 60 || home ? 20 : 17;
      const at = home ? { x: island.port.x, y: island.port.y + 21 } : this.middle(game, island);
      const wide = (text: string, big: number) => text.length * big * 0.21;
      const free = [0, 14, -16, 28, -30].map((dy) => at.y + dy).find((y) => y > 16 && y < H - 12 && [...seas, ...list].every((o) => Math.abs(y - o.y) > (size + o.size) * 0.36 || distance({ x: at.x, y: 0 }, { x: o.x, y: 0 }) > wide(island.name, size) + wide(o.text, o.size)));
      list.push({ text: island.name, x: at.x, y: free ?? at.y, size });
    }
    this.placed = { key, list };
    return list;
  }

  /** El centro de lo que se ve de una isla: su nombre no puede quedar en la niebla. */
  private middle({ fog }: Game, island: Island): Point {
    const seen = island.cells.filter((cell) => fog.seen[cell]).map(centerOf);
    if (seen.length > island.cells.length * 0.9) return { x: island.x, y: island.y + (island.ruin ? 20 : 6) };
    const x = wrap(island.x + seen.reduce((sum, p) => sum + deltaX(island.x, p.x), 0) / seen.length);
    const middle = { x, y: seen.reduce((sum, p) => sum + p.y, 0) / seen.length };
    // Entre dos costas vistas puede haber niebla: se engancha a la casilla vista más próxima.
    const spot = seen.reduce((best, p) => (distance(p, middle) < distance(best, middle) ? p : best));
    return { x: spot.x, y: spot.y + 6 };
  }

  /** Dónde se dibuja cada barco: los que están en puerto se ponen en fila. */
  shipSpot(game: Game, index: number): Point & { heading: number; docked: boolean } {
    const ship = game.s.ships[index]!;
    const spot = game.positionOf(ship);
    const docked = !ship.trip || game.isBack(ship);
    if (!docked) return { ...spot, docked };
    const port = ship.trip?.port ?? game.s.ports[0]!;
    const row = game.s.ships.slice(0, index).filter((s) => (!s.trip || game.isBack(s)) && (s.trip?.port ?? game.s.ports[0]!) === port).length;
    return { x: spot.x + 22 + (row % 3) * 21, y: spot.y + 5 + Math.floor(row / 3) * 15, heading: 0, docked };
  }

  draw(now: number, game: Game, view: View, over: Overlay, still: boolean): void {
    const { c, scale } = this;
    const t = still ? 0 : now / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    const { top, width, tall, height, skip } = view;
    const left = view.mid - width / 2;
    c.save();
    c.beginPath();
    c.rect(0, top, width, tall);
    c.clip();
    // A píxeles enteros, para que el mapa no se emborrone al moverse.
    const snap = Math.round(left * scale) / scale;
    const from = Math.round(skip * scale) / scale;
    c.fillStyle = SEA;
    c.fillRect(0, top, width, tall);
    if (this.map) copyWorld(c, this.map, scale, snap, from, width, Math.min(tall, H - from), 0, top);
    copyWorld(c, this.fogArt.canvas, scale, snap, from, width, Math.min(tall, H - from), 0, top);
    // El cristal va debajo de las señales: lo que ya está apuntado se sigue viendo.
    const lens = view.overMap(view.mouse.x, view.mouse.y) ? over.lens : null;
    if (lens) this.glass(t, game, view, lens, snap, from);
    if (tall > 20) this.things(t, game, view, over);
    if (lens) this.rim(view, lens);
    this.neatline(view);
    const shade = c.createLinearGradient(0, top, 0, top + 16);
    shade.addColorStop(0, "rgba(16,14,40,.5)");
    shade.addColorStop(1, "rgba(16,14,40,0)");
    c.fillStyle = shade;
    c.fillRect(0, top, width, 16);
    c.restore();
    this.roll(view, snap);

    this.notes = this.notes.filter((n) => now - n.since < NOTE_S * 1000);
    for (const n of this.notes) {
      const age = (now - n.since) / 1000 / NOTE_S;
      c.globalAlpha = Math.min(1, (1 - age) * 3);
      this.write(n.text, view.screenX(n.x), Math.min(height - 14, view.screenY(n.y)) - 22 - (still ? 10 : age * 30), 23, "#8e2413", "#fff6da");
      c.globalAlpha = 1;
    }
  }

  private trace(view: View, points: readonly Point[]): void {
    const { c } = this;
    if (points.length < 2) return;
    // La ruta cuenta la `x` sin saltos: basta con llevar al sitio el primer punto.
    const shift = view.screenX(points[0]!.x) - points[0]!.x;
    c.beginPath();
    for (const p of points) c.lineTo(p.x + shift, view.screenY(p.y));
    c.stroke();
  }
  private dashes(view: View, points: readonly Point[], color: string, width: number, dash: number[], offset = 0): void {
    const { c } = this;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.setLineDash(dash);
    c.lineDashOffset = offset;
    c.strokeStyle = "rgba(27,26,51,.55)";
    c.lineWidth = width + 1.8;
    this.trace(view, points);
    c.strokeStyle = color;
    c.lineWidth = width;
    this.trace(view, points);
    c.setLineDash([]);
  }

  private things(t: number, game: Game, view: View, over: Overlay): void {
    const { c } = this;
    const { s, world } = game;
    const X = (p: Point) => view.screenX(p.x), Y = (p: Point) => view.screenY(p.y);

    // Rutas comerciales y sus mercantes
    for (const route of s.routes) {
      this.dashes(view, route.path, "#f6e3a4", 1.5, [1, 6]);
      const lap = (t * 16 + route.a * 90) % (route.length * 2);
      const spot = pointAlong(route.path, lap < route.length ? lap : route.length * 2 - lap);
      if (!view.sees(spot.x)) continue;
      const west = Math.cos(spot.heading) < 0 !== lap > route.length;
      at(c, X(spot), Y(spot) - 5, 0.5, () => sketch(c, MERCHANT_ART, 1.6), 0, west);
    }

    // Lo descubierto
    for (const { id, x, y } of s.placed.lairs) {
      if (!s.done.includes(id) || !view.sees(x)) continue;
      at(c, view.screenX(x), view.screenY(y) + Math.sin(t * 1.1 + x) * 1.6, 1.2, () => sketch(c, CREATURE_ART[id]!), Math.sin(t * 0.7 + x) * 0.04);
    }
    for (const { id, x, y } of s.placed.wonders) if (s.done.includes(id) && view.sees(x)) at(c, view.screenX(x), view.screenY(y) - 4, 1.25, () => sketch(c, WONDER_ART[id]!));

    for (const { island: id } of s.lights) {
      const island = world.islands[id]!;
      if (view.sees(island.x)) at(c, X(island) + 15, Y(island) - 11, 0.72, () => sketch(c, BEACON_ART, 1.3));
    }
    for (const id of s.ports) {
      const { port } = world.islands[id]!;
      if (view.sees(port.x)) at(c, X(port), Y(port) - 7, 0.78, () => sketch(c, CASTLE_ART, 1.3));
    }
    for (const { text, x, y, size } of this.names(game)) if (view.sees(x, 90)) this.write(text, view.screenX(x), view.screenY(y), size);

    // Rumbos en marcha
    s.ships.forEach((ship, index) => {
      const { trip } = ship;
      if (!trip || game.isBack(ship)) return;
      const done = trip.progress * trip.length, goal = trip.goalAt * trip.length;
      const color = SAILS[index % SAILS.length]!;
      if (done < goal) this.dashes(view, cutAt(trip.path, goal), "rgba(255,248,222,.55)", 1.1, [1, 7]);
      this.dashes(view, cutAt(trip.path, Math.min(done, goal)), color, 1.8, [5, 5]);
      if (done < goal) this.cross(X(pointAlong(trip.path, goal)), Y(pointAlong(trip.path, goal)), color);
    });

    for (const rumor of s.rumors) {
      if (!view.sees(rumor.x)) continue;
      const lit = over.hover?.type === "rumor" && over.hover.rumor === rumor;
      this.question(X(rumor), Y(rumor) + Math.sin(t * 1.6 + rumor.id) * 1.5, rumor.kind === "maravilla", lit);
    }

    for (const { island, x, y } of this.pleas(game)) {
      if (view.sees(x)) at(c, view.screenX(x), view.screenY(y) + Math.sin(t * 1.5 + island.id) * 1.2, over.hover?.type === "order" && over.hover.island === island ? 0.8 : 0.68, () => sketch(c, ORDER_ART, 1.5));
    }
    for (const { rumor, x, y, east } of this.far(game, view)) {
      this.question(x, y, true, over.hover?.type === "far" && over.hover.rumor === rumor);
      c.fillStyle = PAINT.o;
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      const tip = east ? 1 : -1, nod = Math.sin(t * 3) * 1.5;
      c.beginPath();
      c.moveTo(x + tip * (26 + nod), y);
      c.lineTo(x + tip * (18 + nod), y - 6);
      c.lineTo(x + tip * (18 + nod), y + 6);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // El viaje que se está pensando
    if (over.plan) {
      const { path } = over.plan;
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = "rgba(246,214,120,.24)";
      c.lineWidth = over.sight * 2;
      this.trace(view, path);
      this.dashes(view, path, "#ffe08a", 2.2, [6, 6], -t * 14);
      this.cross(X(path.at(-1)!), Y(path.at(-1)!), PAINT.r, 1.3);
    }
    if (over.linking) {
      const from = over.linking.port;
      c.setLineDash([5, 5]);
      c.strokeStyle = "#ffe08a";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(X(from), Y(from));
      c.lineTo(view.mouse.x, view.mouse.y);
      c.stroke();
      c.setLineDash([]);
      for (const id of s.ports) {
        const { port } = world.islands[id]!;
        if (id === over.linking.id || !view.sees(port.x)) continue;
        c.strokeStyle = "#ffe08a";
        c.beginPath();
        c.arc(X(port), Y(port) - 6, 17 + Math.sin(t * 4) * 1.5, 0, 7);
        c.stroke();
      }
    }

    // Barcos
    s.ships.forEach((ship, index) => {
      const spot = this.shipSpot(game, index);
      if (!view.sees(spot.x)) return;
      const [x, y] = [X(spot), Y(spot)];
      const west = Math.cos(spot.heading) < -0.05;
      const size = spot.docked ? 0.72 : 1;
      at(c, x, y - 7 * size + Math.sin(t * 1.8 + index) * 0.9, size, () => {
        sketch(c, SHIP_ART, 1.2);
        c.fillStyle = SAILS[index % SAILS.length]!;
        c.fillRect(-2.4, -8.6, 2.4, 7.4);
        c.fillRect(-5, -6.2, 7.6, 2.4);
        c.beginPath();
        c.moveTo(-1, -14);
        c.lineTo(-8 + Math.sin(t * 3 + index), -12.4);
        c.lineTo(-1, -10.6);
        c.fill();
      }, Math.sin(t * 1.3 + index * 2) * 0.05, west);
      if (game.isBack(ship)) this.seal(x, y - 31 * size - 3 + Math.abs(Math.sin(t * 2.4)) * -4, "!");
      else if (game.asking(ship)) this.seal(x, y - 33 + Math.abs(Math.sin(t * 2.4)) * -4, "?");
    });

    const { drifter } = over;
    if (drifter && view.sees(drifter.x)) {
      const [x, y] = [X(drifter), Y(drifter)];
      if (drifter.kind === "ghost") {
        c.globalAlpha = Math.min(0.92, drifter.left / 4, 0.75 + Math.sin(t * 2) * 0.17);
        at(c, x, y - 8, 1.6, () => sketch(c, GHOST_ART), Math.sin(t) * 0.05, drifter.speed < 0);
        c.globalAlpha = 1;
      } else at(c, x, y + Math.sin(t * 1.7) * 2, 0.95, () => sketch(c, BOTTLE_ART, 1.3), 0.5 + Math.sin(t * 1.2) * 0.25);
    }
  }

  /** Los encargos cuelgan junto a la isla que los pide. */
  private pleas({ s, world }: Game): { island: Island; text: string; x: number; y: number }[] {
    return s.orders.map((order) => {
      const island = world.islands[order.island]!;
      return { island, text: order.text, x: wrap(island.x - 20), y: Math.max(24, island.y - 20) };
    });
  }
  /** Las maravillas que se rumorean fuera de la vista, pegadas al borde por el que se va antes. */
  private far({ s }: Game, view: View): { rumor: Rumor; x: number; y: number; east: boolean }[] {
    if (view.mode !== "open") return [];
    return s.rumors.filter((r) => r.kind === "maravilla" && !view.sees(r.x, -10)).map((rumor) => {
      const east = deltaX(wrap(view.mid), rumor.x) > 0;
      return { rumor, east, x: east ? view.width - EDGE : EDGE, y: Math.max(view.top + 34, Math.min(view.height - 130, view.screenY(rumor.y))) };
    });
  }

  /** El círculo del catalejo: el mapa sin niebla, lo que nadie ha visto y lo que flota. */
  private glass(t: number, game: Game, view: View, { finds }: Lens, x0: number, y0: number): void {
    const { c } = this, { x, y } = view.mouse, r = LENS.radius;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.clip();
    c.fillStyle = SEA;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    if (this.map) copyWorld(c, this.map, this.scale, x0, y0, view.width, Math.min(view.tall, H - y0), 0, view.top);
    for (const lair of game.s.placed.lairs) {
      if (view.sees(lair.x)) at(c, view.screenX(lair.x), view.screenY(lair.y) + Math.sin(t * 1.4) * 2, 1.2, () => sketch(c, CREATURE_ART[lair.id]!));
    }
    for (const find of finds) at(c, view.screenX(find.x), view.screenY(find.y) + Math.sin(t * 2 + find.x) * 2, 0.9, () => sketch(c, CHEST_ART, 1.3), Math.sin(t * 1.3 + find.y) * 0.12);
    // El cristal: un reflejo y el borde más oscuro.
    const glass = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    for (const [stop, color] of [[0, "rgba(255,250,225,.22)"], [0.55, "rgba(255,250,225,0)"], [1, "rgba(16,14,40,.5)"]] as const) glass.addColorStop(stop, color);
    c.fillStyle = glass;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  /** El aro se gasta: es el tiempo que queda. */
  private rim(view: View, { left }: Lens): void {
    const { c } = this, { x, y } = view.mouse, r = LENS.radius;
    for (const [width, color, share] of [[11, INK, 1], [8, "#8a5a34", 1], [8, PAINT.o, left / LENS.seconds]] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = "butt";
      c.beginPath();
      c.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
      c.stroke();
    }
  }

  private cross(x: number, y: number, color: string, size = 1): void {
    const { c } = this, r = 5 * size;
    for (const [w, ink] of [[4.6, INK], [2.4, color]] as const) {
      c.strokeStyle = ink;
      c.lineWidth = w * size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x - r, y - r);
      c.lineTo(x + r, y + r);
      c.moveTo(x + r, y - r);
      c.lineTo(x - r, y + r);
      c.stroke();
    }
  }

  private question(x: number, y: number, wonder: boolean, lit: boolean): void {
    const { c } = this, r = lit ? 13 : 11;
    c.lineWidth = 1.3;
    c.strokeStyle = INK;
    c.fillStyle = PAINT.o;
    if (wonder) {
      c.beginPath();
      for (let i = 0; i < 24; i++) {
        const far = i % 2 ? r + 0.5 : r + 5, turn = (i / 24) * Math.PI * 2;
        c.lineTo(x + Math.sin(turn) * far, y - Math.cos(turn) * far);
      }
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.fillStyle = lit ? "#fff0b8" : PAINT.c;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.font = `600 ${lit ? 19 : 17}px "Sitka Text", Georgia, serif`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText("?", x, y + 6);
  }

  /** Sello de lacre: algo espera respuesta. */
  private seal(x: number, y: number, mark: string): void {
    const { c } = this;
    c.fillStyle = PAINT.r;
    c.strokeStyle = INK;
    c.lineWidth = 1.3;
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const turn = (i / 20) * Math.PI * 2, far = 10 + hash(i % 20) * 2;
      c.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#fff3d2";
    c.font = '700 15px "Sitka Text", Georgia, serif';
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillText(mark, x, y + 5.4);
  }

  /** La escala de los portulanos: una tira de tramos con puntos, al pie. */
  private neatline(view: View): void {
    const { c } = this, y = view.height - 8, step = 48;
    c.fillStyle = "#ecd9a0";
    c.fillRect(0, y, view.width, 8);
    const first = Math.floor((view.mid - view.width / 2) / step);
    for (let i = first; i * step < view.mid + view.width / 2; i++) {
      const x = i * step - view.mid + view.width / 2;
      c.fillStyle = ((i % 2) + 2) % 2 ? PAINT.r : INK;
      if (((i % 2) + 2) % 2) c.fillRect(x, y + 2.2, step, 3.8);
      else for (let d = 1; d < 5; d++) {
        c.beginPath();
        c.arc(x + (d * step) / 5, y + 4, 1.1, 0, 7);
        c.fill();
      }
      c.fillStyle = INK;
      c.fillRect(x - 0.5, y, 1, 8);
    }
    c.fillRect(0, y - 0.6, view.width, 1.2);
  }

  /** El rollo de lino en el que se recoge el mapa. No es una línea recta: sube, baja y tiene mellas. */
  private roll(view: View, left: number): void {
    const { c } = this, { top, width } = view;
    // Al desenrollar, las vetas giran.
    const spin = view.tall * 0.35;
    const wave = (x: number) => Math.sin(x / 97) * 1.5 + Math.sin(x / 41 + 2) * 0.9 + Math.sin(x / 13) * 0.3;
    const high = (x: number) => top - ROLL + 2.6 + wave(x) + (hash(Math.floor((x + 5e4) / 37)) > 0.9 ? 1.6 : 0);
    const low = (x: number) => top + 2.4 + wave(x + 300) * 0.7;
    const shape = new Path2D();
    shape.moveTo(-4, low(left));
    for (let x = -4; x <= width + 4; x += 6) shape.lineTo(x, high(x + left));
    for (let x = width + 4; x >= -4; x -= 6) shape.lineTo(x, low(x + left));
    shape.closePath();
    const body = c.createLinearGradient(0, top - ROLL, 0, top + 4);
    for (const [stop, color] of [[0, "#a8813f"], [0.24, "#e3c37b"], [0.42, "#f0d897"], [0.72, "#bd9550"], [1, "#6f5128"]] as const) body.addColorStop(stop, color);
    c.fillStyle = body;
    c.fill(shape);
    c.save();
    c.clip(shape);
    c.lineWidth = 0.9;
    for (let i = 0; i < 3; i++) {
      const turn = ((spin / 14 + i / 3) % 1 + 1) % 1;
      const y = top - ROLL + 4 + turn * (ROLL - 3);
      c.strokeStyle = `rgba(94,62,24,${0.42 * Math.sin(turn * Math.PI)})`;
      c.setLineDash([60 + i * 23, 9, 17, 12]);
      c.lineDashOffset = left + i * 77;
      c.beginPath();
      for (let x = 0; x <= width; x += 12) c.lineTo(x, y + wave(x + left) * 0.8);
      c.stroke();
    }
    c.setLineDash([]);
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 1.3;
    c.stroke(shape);
  }

  /** Qué hay en ese punto de la ventana. */
  pick(game: Game, view: View, over: Overlay, sx: number, sy: number): Target | null {
    if (!view.overMap(sx, sy) || sy < view.top) return null;
    const p = view.world(sx, sy);
    const { s, world, fog } = game;
    const near = (q: Point, r: number) => distance(p, q) < r;
    if (over.lens) return { type: "lens", at: p };
    const far = this.far(game, view).find((f) => Math.hypot(f.x - sx, f.y - sy) < 24);
    if (far && !over.linking) return { type: "far", rumor: far.rumor };
    if (over.drifter && near(over.drifter, 26)) return { type: "drifter" };
    const owner = world.owner[cellAt(p.x, p.y)]!;
    if (over.linking) {
      // Al trazar una ruta manda el puerto: ni un barco amarrado ni tocar la isla en vez del castillo la cancelan.
      const ports = s.ports.map((id) => world.islands[id]!);
      const goal = ports.find((i) => near(i.port, 24)) ?? ports.find((i) => i.id === owner);
      if (goal) return { type: "port", island: goal };
    }
    const boats = s.ships.map((_, index) => ({ index, spot: this.shipSpot(game, index) })).filter(({ spot }) => near({ x: spot.x, y: spot.y - 9 }, spot.docked ? 12 : 19));
    // El que espera algo va primero.
    const urgent = boats.find(({ index }) => game.isBack(s.ships[index]!) || game.asking(s.ships[index]!)) ?? boats[0];
    if (urgent) return { type: "ship", index: urgent.index };
    const rumor = s.rumors.find((r) => near(r, 16));
    if (rumor) return { type: "rumor", rumor };
    const plea = over.linking ? undefined : this.pleas(game).find((o) => near(o, 13));
    if (plea) return { type: "order", island: plea.island, text: plea.text };
    const port = s.ports.map((id) => world.islands[id]!).find((i) => near({ x: i.port.x, y: i.port.y - 6 }, 15));
    if (port) return { type: "port", island: port };
    const wonder = s.placed.wonders.find((w) => s.done.includes(w.id) && near(w, 19));
    if (wonder) return { type: "wonder", ...wonder };
    const lair = s.placed.lairs.find((w) => s.done.includes(w.id) && near(w, 19));
    if (lair) return { type: "creature", ...lair };
    const cell = cellAt(p.x, p.y);
    if (owner >= 0 && fog.seen[cell] && game.isFound(owner)) return { type: "island", island: world.islands[owner]! };
    return { type: fog.seen[cell] ? "sea" : "mist", at: p };
  }

  /** Nombre y nota de lo que hay bajo el ratón. `trip`: cuánto se tarda en ir. */
  static describe(target: Target, game: Game, trip: string): { title: string; text: string } | null {
    if (target.type === "wonder") {
      const wonder = WONDERS.find((w) => w.id === target.id)!;
      return { title: wonder.name, text: wonder.note };
    }
    if (target.type === "creature") {
      const creature = CREATURES.find((w) => w.id === target.id)!;
      return { title: creature.name, text: creature.note };
    }
    if (target.type === "rumor") return { title: "Un rumor", text: [target.rumor.text, trip && `${trip}.`].filter(Boolean).join(" ") };
    if (target.type === "far") return { title: "Una maravilla", text: "Se rumorea que está por allí. Toca para ir a verla en el mapa." };
    if (target.type === "order") return { title: `Encargo de ${target.island.name}`, text: target.text };
    if (target.type === "mist") return trip ? { title: "Aguas por dibujar", text: trip } : null;
    if (target.type === "port" || target.type === "island") {
      const { name, good, id } = target.island;
      return { title: name, text: `${GIVES[good]}${game.s.ports.includes(id) ? " y tiene puerto tuyo" : ""}` };
    }
    if (target.type === "ship") {
      const ship = game.s.ships[target.index]!;
      const text = !ship.trip ? "En puerto, esperando rumbo" : game.isBack(ship) ? "Ha vuelto: abre su cuaderno" : game.asking(ship) ? "La tripulación pregunta algo" : `Vuelve en ${timeText(game.secondsLeft(ship))}`;
      return { title: ship.name, text };
    }
    return null;
  }
}
