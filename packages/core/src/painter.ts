import { isHidden, VISIBILITY_EVENT } from "./visibility.ts";

/** Margen para no perder el cuadro de la pantalla por un temporizador que llega tarde. */
const EARLY_MS = 4;

/**
 * Dibuja a `fps` como máximo y nada si la ventana está oculta. Espera con un temporizador:
 * pedir cuadros sin pausa despertaría al equipo tantas veces como hercios tenga la pantalla.
 */
export function startPainter(draw: (now: number) => void, fps: () => number): void {
  let due = performance.now();
  const schedule = () => {
    setTimeout(() => requestAnimationFrame(frame), Math.max(0, due - performance.now() - EARLY_MS));
  };
  const frame = (now: number) => {
    if (isHidden()) {
      window.addEventListener(VISIBILITY_EVENT, schedule, { once: true });
      return;
    }
    due = Math.max(due + 1000 / fps(), performance.now());
    draw(now);
    schedule();
  };
  schedule();
}
