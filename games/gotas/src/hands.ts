import { $, setText } from "@testgames/core";
import { chainBonus, GLASS, PATH_TOP } from "./balance.ts";
import { extend, type Points } from "./channel.ts";
import type { Game } from "./sim.ts";
import type { createGlassView } from "./view.ts";

/** Lo que tarda la gota en alcanzar el dedo. */
const FOLLOW_S = 0.045;
const PICK_MARGIN = 6;
const KEY_MARGIN = 60;
const KEY_STEP = 16;
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

interface Options {
  game: Game;
  view: ReturnType<typeof createGlassView>;
  asleep: () => boolean;
  onReleased: () => void;
  onDrawn: () => void;
  onSlipped: () => void;
}

/** Todo lo que se hace sobre el cristal, con ratón o con teclado. Las posiciones son las del cristal inicial. */
export function createHands({ game, view, asleep, onReleased, onDrawn, onSlipped }: Options) {
  const glass = $<HTMLCanvasElement>("glass");
  let finger = { x: GLASS.width / 2, y: GLASS.height / 2 };
  let pressed = false;
  /** El dedo del teclado. */
  let keys = false;
  let pen: Points | null = null;
  let last = performance.now();
  let hovering = false;

  const spot = (e: PointerEvent) => {
    const box = glass.getBoundingClientRect();
    return { x: ((e.clientX - box.left) * GLASS.width) / box.width, y: ((e.clientY - box.top) * GLASS.height) / box.height };
  };
  const speak = (text: string) => setText($("spoken"), text);

  function letGo(): void {
    if (!game.held) return;
    game.release();
    onReleased();
  }
  /** Lleva el trazo hasta el dedo; arriba no, que están los números. */
  const draw = () => extend((pen ??= []), finger.x, Math.max(PATH_TOP, finger.y));
  function finishPath(): void {
    if (pen && game.addChannel(pen)) onDrawn();
    pen = null;
  }
  function stop(): void {
    pressed = false;
    glass.classList.remove("hold");
  }

  glass.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || asleep()) return;
    glass.setPointerCapture(e.pointerId);
    keys = false;
    pen = null;
    letGo();
    finger = spot(e);
    pressed = true;
    const drop = view.pick(finger.x, finger.y, PICK_MARGIN);
    if (drop) {
      game.grab(drop);
      glass.classList.add("hold");
    } else draw();
  });
  glass.addEventListener("pointermove", (e) => {
    if (asleep()) return;
    if (!pressed) {
      if (!keys) finger = spot(e);
      hovering = true;
      return;
    }
    for (const move of pen ? (e.getCoalescedEvents?.() ?? [e]) : [e]) {
      finger = spot(move);
      if (pen) draw();
    }
  });
  glass.addEventListener("pointerleave", () => (hovering = false));
  glass.addEventListener("pointerup", () => {
    if (!pressed) return;
    letGo();
    finishPath();
    stop();
  });
  // Si Windows corta el gesto, la gota cae y el trazo a medias no cuenta.
  glass.addEventListener("pointercancel", () => {
    letGo();
    pen = null;
    stop();
  });

  glass.addEventListener("focus", () => (keys = glass.matches(":focus-visible")));
  glass.addEventListener("blur", () => {
    if (keys) reset();
  });
  glass.addEventListener("keydown", (e) => {
    const arrow = ARROWS[e.key];
    const cancels = e.key === "Escape" && (game.held || pen);
    if (!arrow && e.key !== "Enter" && e.key !== " " && !cancels) return;
    e.preventDefault();
    e.stopPropagation(); // Con algo en la mano, Escape lo suelta; si no, recoge la ventana.
    if (pressed) return;
    keys = true;
    if (cancels) {
      letGo();
      pen = null;
      speak("Suelto");
    } else if (arrow) {
      const far = KEY_STEP * (e.shiftKey ? 3 : 1);
      finger = {
        x: Math.max(0, Math.min(GLASS.width, finger.x + arrow[0] * far)),
        y: Math.max(0, Math.min(GLASS.height, finger.y + arrow[1] * far)),
      };
      if (pen) draw();
      // Tras moverse, cuenta cuánto lleva.
      else if (game.held) speak(`Cadena de ${Math.round(game.held.chain)}, por ${chainBonus(game.held.chain).toFixed(1).replace(".", ",")}`);
    } else if (e.key === "Enter") {
      if (pen || e.repeat) return;
      if (game.held) {
        letGo();
        return speak("Soltada");
      }
      const drop = view.pick(finger.x, finger.y, KEY_MARGIN);
      if (!drop) return speak("No hay ninguna gota cerca");
      game.grab(drop);
      finger = { x: drop.x / game.scale, y: drop.y / game.scale };
      speak("Gota agarrada");
    } else if (!game.held && !e.repeat) {
      if (pen) {
        finishPath();
        speak("Camino terminado");
      } else {
        draw();
        speak("Camino empezado");
      }
    }
  });

  function reset(): void {
    letGo();
    pen = null;
    keys = hovering = false;
    stop();
  }

  return {
    reset,
    /** Con algo en la mano el dibujo va más fino. */
    busy: (): boolean => game.held !== null || pen !== null,
    pen: () => pen,
    draw(now: number): void {
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { held } = game;
      if (held) {
        const part = 1 - Math.exp(-seconds / FOLLOW_S);
        const { scale } = game;
        if (!game.drag(held.x + (finger.x * scale - held.x) * part, held.y + (finger.y * scale - held.y) * part)) {
          stop();
          onSlipped();
        }
      }
      const over = hovering && !pressed && view.pick(finger.x, finger.y, PICK_MARGIN) !== null;
      if (glass.classList.contains("over") !== over) glass.classList.toggle("over", over);
      const dot = $("finger");
      if (dot.classList.contains("on") !== keys) dot.classList.toggle("on", keys);
      if (keys) dot.setAttribute("transform", `translate(${finger.x.toFixed(1)} ${finger.y.toFixed(1)})`);
    },
    slipped: stop,
  };
}
