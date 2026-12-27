import type { Actions } from "./actions.ts";
import { UPGRADE_IDS } from "./balance.ts";
import { SAME_CLICK, targetAt, type Action, type Hand, type Stage, type Target } from "./hits.ts";
import { H, UNIT, type View } from "./layout.ts";
import type { World } from "./world.ts";

/** Lo que hay que mover la mano para que sea agarrar y no un clic. */
const SLACK = 3;
/** Se pueden usar muchas veces seguidas; lo demás desaparece o abre algo con el primer clic. */
const REPEAT: Action[] = [...UPGRADE_IDS, "ink", "left", "right"];
const TRACK_MS = 90;
/** Hasta dónde se estiran la cuerda y el cordón de la campanilla, y cuánto con un simple clic. */
const STRETCH = { duck: 16, pull: 9 };
const TUG = 0.7;
/** Lo que se queda estirado tras soltarlo, para que se vea el tirón. */
const TUG_MS = 140;

type Held = { kind: "monkey"; index: number } | { kind: "banana" | "duck" | "pull" };

/** El ratón sobre la franja: cazar, agarrar y lanzar, dar plátanos, tirar de las cuerdas y usar los carteles. */
export function createPointer(
  { stage, world, view, actions, use }: {
    stage: () => Stage; world: World; view: View; actions: Actions;
    /** Compras, botones y carteles. */
    use: (action: Action) => void;
  },
) {
  let pressed: (Held & { x: number; y: number; moved: boolean }) | null = null;
  let track: { at: number; x: number; y: number }[] = [];
  let cashed = { at: -1e9, x: 0, y: 0 };
  let tugged: { kind: "duck" | "pull"; until: number } | null = null;

  /** De la ventana al dibujo. La franja está pegada al borde de abajo. */
  const place = (clientX: number, clientY: number) => ({ x: clientX / UNIT, y: H - (innerHeight - clientY) / UNIT - view.drop });

  const move = (e: PointerEvent) => {
    const { x, y } = place(e.clientX, e.clientY);
    view.point(x, y);
    if (!pressed) return;
    // Se soltó donde no llegaba el aviso.
    if (!(e.buttons & 1)) return release();
    if (!pressed.moved && Math.hypot(x - pressed.x, y - pressed.y) > SLACK) {
      pressed.moved = true;
      if (pressed.kind === "monkey") world.grab(pressed.index);
    }
    track.push({ at: performance.now(), x, y });
  };

  /** Con qué impulso sale lo que se suelta. */
  function fling(): { vx: number; vy: number } {
    const now = performance.now();
    const recent = track.filter((p) => p.at > now - TRACK_MS);
    const [first, end] = [recent[0], recent.at(-1)];
    if (!first || !end) return { vx: 0, vy: 0 };
    const dt = Math.max(0.016, (now - first.at) / 1000);
    return { vx: (end.x - first.x) / dt, vy: (end.y - first.y) / dt };
  }

  function release(): void {
    if (!pressed) return;
    const held = pressed;
    pressed = null;
    view.busy = false;
    const { x, y } = view.mouse;
    if (held.kind === "monkey") {
      if (!held.moved) return actions.poke(held.index);
      const { vx, vy } = fling();
      world.release(vx, vy);
    } else if (held.kind === "banana") actions.throwBanana(x + view.cam, y, held.moved ? fling() : null);
    else {
      tugged = { kind: held.kind, until: performance.now() + TUG_MS };
      // Lo que se quita de en medio no deja pasar el segundo clic a la ventana de abajo.
      cashed = { at: performance.now(), x, y };
      use(held.kind);
    }
  }

  function press(target: Target, x: number, y: number): void {
    const now = performance.now();
    if (now - cashed.at < SAME_CLICK.ms && Math.hypot(x - cashed.x, y - cashed.y) < SAME_CLICK.far) return;
    const cash = () => (cashed = { at: now, x, y });
    const hold = (held: Held) => {
      pressed = { ...held, x, y, moved: false };
      track = [];
      view.busy = true;
    };
    if (target.type === "raise") {
      view.duck(false);
      cash();
    } else if (target.type === "thief") {
      cash();
      actions.catchThief(false);
    } else if (target.type === "bubble") {
      cash();
      actions.catchBubble(target.bubble, false);
    } else if (target.type === "gap") {
      cash();
      actions.unhang(target.gap);
    } else if (target.type === "parrot") actions.pokeParrot();
    else if (target.type === "monkey") hold({ kind: "monkey", index: target.index });
    else if (target.type === "action") {
      const { action } = target;
      if (action === "duck" || action === "pull") hold({ kind: action });
      else if (action === "bananas" && stage().bananas) hold({ kind: "banana" });
      else if (action === "bananas") actions.throwBanana(x + view.cam, y, null);
      else {
        if (!REPEAT.includes(action)) cash();
        use(action);
      }
    }
  }

  addEventListener("pointermove", move);
  addEventListener("pointerdown", (e) => {
    if (e.button || (e.target as Element).closest("dialog, .paper")) return;
    const { x, y } = place(e.clientX, e.clientY);
    view.point(x, y);
    const target = targetAt(stage(), x, y);
    if (target) press(target, x, y);
  });
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  addEventListener("blur", release);
  // El menú sirve para pegar una partida; en lo demás sobra.
  addEventListener("contextmenu", (e) => {
    if (!(e.target as Element).closest("textarea")) e.preventDefault();
  });
  addEventListener("wheel", (e) => {
    if (!(e.target as Element).closest("dialog, .paper")) view.scroll((e.deltaY || e.deltaX) * 0.9, world.monkeys.length);
  }, { passive: true });

  return {
    place,
    /** Dónde se cobró hace un instante. */
    cashed: () => (performance.now() - cashed.at < SAME_CLICK.ms ? cashed : null),
    /** Lo que se lleva en la mano, para dibujarlo; los monos se dibujan solos. */
    hand(): Hand | null {
      const { x, y } = view.mouse;
      if (pressed?.kind === "banana") return { kind: "banana", x, y, pull: 0 };
      if (pressed?.kind === "duck" || pressed?.kind === "pull") {
        return { kind: pressed.kind, x, y, pull: Math.max(0, Math.min(STRETCH[pressed.kind], y - pressed.y)) };
      }
      if (tugged && performance.now() < tugged.until) return { kind: tugged.kind, x, y, pull: STRETCH[tugged.kind] * TUG };
      return null;
    },
    /** El mono que se lleva en la mano sigue al ratón también cuando se mueve la vista. */
    step(): void {
      if (pressed?.kind === "monkey" && pressed.moved) world.dragTo(view.mouse.x + view.cam, view.mouse.y);
    },
    /** Al publicar o al abrir un cuaderno, la mano se abre: un mono cae y lo demás vuelve a su sitio. */
    drop(): void {
      if (pressed?.kind === "monkey" && pressed.moved) release();
      pressed = tugged = null;
      view.busy = false;
    },
    cursor(target: Target | null): string {
      if (pressed && (pressed.moved || pressed.kind !== "monkey")) return "grabbing";
      if (!target || target.type === "trunk") return "default";
      return target.type === "monkey" || (target.type === "action" && target.action === "bananas") ? "grab" : "pointer";
    },
  };
}
