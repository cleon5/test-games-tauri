import { PANO } from "./balance.ts";
import { MOON_AT } from "./art/night.ts";
import { PERCHES } from "./art/roofs.ts";
import type { Link, Point, Star } from "./figure.ts";
import { clamp } from "./random.ts";
import type { Scene, Target } from "./scene.ts";
import type { Game } from "./sim.ts";
import { ATTIC, CAT, CRADLE, HORIZON, PIVOT, SUNK, toScene } from "./view.ts";

/** Distancia de un punto a una línea. */
export function away({ x, y }: Point, [a, b]: Link): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const u = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(a.x + dx * u - x, a.y + dy * u - y);
}

export interface HandEvents {
  /** Cambió la partida: hay que guardarla y repasar los carteles. */
  changed(): void;
  attic(): void;
  cradle(): void;
  /** Pulsó en otro sitio con algo abierto. Devuelve si había algo que cerrar. */
  dismiss(): boolean;
}

/** El ratón sobre el lienzo: qué hay debajo, y qué pasa al pulsarlo o arrastrarlo. */
export function createHand(game: Game, scene: Scene, hit: HTMLElement, on: HandEvents) {
  /** Para unir pulsando una y luego otra. */
  let chosen: Star | null = null;
  let scopeAt = -9;

  function nearest(p: Point, within: number): Star | null {
    let best: Star | null = null;
    let close = within;
    for (const star of game.stars) {
      const d = Math.hypot(star.x - p.x, star.y - p.y);
      if (d < close && !game.closed(star)) [best, close] = [star, d];
    }
    return best;
  }

  function pick(p: Point): Target | null {
    const { view: { cx }, lift, cam } = scene;
    const near = (x: number, y: number, r: number) => Math.hypot(x - p.x, y - p.y) < r;
    if (scene.shooter) {
      const at = scene.shootingAt();
      if (near(at.x, at.y, 48)) return { kind: "shooter" };
    }
    const sunk = (1 - clamp(lift, 0, 1)) * SUNK;
    if (near(cx + PIVOT.x, PIVOT.y + sunk, 40)) return { kind: "scope" };
    if (near(cx + CRADLE.x, CRADLE.y + sunk, 26)) return { kind: "cradle" };
    if (lift < 0.8) return null;
    const slot = game.fallen.find((s) => near(cx + PERCHES[s]!.x, PERCHES[s]!.y - 9, 20));
    if (slot !== undefined) return { kind: "fallen", slot };
    if (game.have.has("cat") && near(cx + CAT.x, CAT.y - 22, 30)) return { kind: "cat" };
    if (Math.abs(p.x - cx - ATTIC.x) < 34 && p.y > 540) return { kind: "attic" };
    if (lift < 1.7 || p.y > HORIZON + 6) return null;

    const q = { x: p.x + cam, y: p.y };
    const star = nearest(q, 27);
    if (star) return { kind: "star", star };
    const base = (game.months - 1) * PANO;
    const toAim = Math.hypot(base + game.aim.x - q.x, game.aim.y - q.y);
    if (toAim < 24) return { kind: "aim" };
    const link = game.links.find((l) => away(q, l) < 9);
    if (link) return { kind: "link", link };
    for (const { con, head } of scene.beasts.values()) if (Math.hypot(head.x - q.x, head.y - q.y) < 36 || con.links.some((l) => away(q, l) < 18)) return { kind: "con", con };
    if (Math.hypot(base + MOON_AT.x - q.x, MOON_AT.y - q.y) < MOON_AT.r) return { kind: "moon" };
    return toAim < 60 ? { kind: "aim" } : null;
  }

  function cursor(): string {
    const { hover } = scene;
    if (hover) return hover.kind === "aim" ? "move" : "pointer";
    if (scene.liftTo < 2 || scene.mouse.y > HORIZON) return "default";
    return game.wish === "placing" ? "crosshair" : "grab";
  }

  function move(x: number, y: number): void {
    scene.point(x, y);
    const { drag, mouse, cam } = scene;
    if (drag?.kind === "star") {
      const over = nearest({ x: mouse.x + cam, y: mouse.y }, 34);
      drag.over = over === drag.star ? null : over;
      drag.moved ||= Math.hypot(mouse.x - drag.from.x, mouse.y - drag.from.y) > 8;
    } else if (drag?.kind === "aim") {
      game.aimAt(mouse.x + cam - (game.months - 1) * PANO, mouse.y);
      game.aimed = true;
    } else if (drag) scene.pan(drag.cam + drag.x - mouse.x);
    else {
      scene.hover = scene.lift < 0.5 ? null : pick(mouse);
      if (scene.hover?.kind === "con") scene.rouse(scene.hover.con);
      hit.style.cursor = cursor();
    }
  }

  function press(target: Target | null): void {
    const { mouse, cam } = scene;
    switch (target?.kind) {
      case "shooter":
        scene.catch();
        game.caught();
        return on.changed();
      case "scope":
        // Un doble clic no debe subirlo y bajarlo.
        if (scene.now - scopeAt < 0.5) return;
        scopeAt = scene.now;
        return scene.liftTo === 2 ? scene.lower() : scene.raise();
      case "cradle":
        return on.cradle();
      case "fallen": {
        const { x, y } = PERCHES[target.slot]!;
        if (!game.pick(target.slot)) return;
        scene.gain(1, [{ x: scene.view.cx + x, y: y - 9 }]);
        return on.changed();
      }
      case "cat":
        return scene.pokeCat();
      case "attic":
        return on.attic();
      case "moon":
        return scene.pokeMoon();
      case "star":
        scene.drag = { kind: "star", star: target.star, over: null, from: mouse, moved: false };
        return;
      case "aim":
        if (game.wish !== "placing") {
          scene.drag = { kind: "aim" };
          return;
        }
        break;
      case "link":
        game.cut(target.link);
        scene.hover = null;
        return on.changed();
      case "con":
        return scene.poke(target.con);
    }
    if (scene.liftTo < 2 || mouse.y > HORIZON + 6) return;
    if (game.wish === "placing") {
      if (game.place(mouse.x + cam, mouse.y)) on.changed();
      return;
    }
    scene.drag = { kind: "pan", cam, x: mouse.x };
  }

  function release(): void {
    const { drag } = scene;
    scene.drag = null;
    if (drag?.kind === "aim") return on.changed();
    if (drag?.kind !== "star") return;
    const { star, over, moved } = drag;
    if (over) {
      chosen = null;
      if (game.join(star, over)) on.changed();
    } else if (!moved) {
      if (chosen && chosen !== star && game.join(chosen, star)) {
        chosen = star;
        on.changed();
      } else {
        chosen = chosen === star ? null : star;
        if (star.fresh) {
          star.fresh = false;
          on.changed();
        }
      }
    }
  }

  const at = (e: PointerEvent) => toScene(scene.view, e.clientX, e.clientY, innerHeight);
  hit.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const p = at(e);
    move(p.x, p.y);
    if (on.dismiss()) return;
    hit.setPointerCapture(e.pointerId);
    press(pick(scene.mouse));
  });
  addEventListener("pointermove", (e) => {
    const p = at(e);
    move(p.x, p.y);
  });
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", () => (scene.drag = null));

  return { move, pick };
}
