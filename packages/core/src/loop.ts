import { isHidden, VISIBILITY_EVENT } from "./visibility.ts";

export interface StepperOptions {
  stepMs?: number;
  maxCatchUpMs?: number;
  /** Recibe el tiempo que pasa del tope, por ejemplo tras suspender el equipo. */
  onSkipped?: (ms: number) => void;
}

/** Convierte tiempo real en pasos fijos. Lo que excede el tope va a `onSkipped`. */
export function createStepper(step: (dtSeconds: number) => void, options: StepperOptions = {}) {
  const { stepMs = 100, maxCatchUpMs = 60_000, onSkipped } = options;
  let pending = 0;
  return {
    advance(elapsedMs: number): number {
      if (!(elapsedMs > 0)) return 0;
      pending += elapsedMs;
      const skipped = pending - maxCatchUpMs;
      if (skipped > 0) {
        pending = maxCatchUpMs;
        onSkipped?.(skipped);
      }
      const steps = Math.floor(pending / stepMs + 1e-9);
      pending = Math.max(0, pending - steps * stepMs);
      for (let i = 0; i < steps; i++) step(stepMs / 1000);
      return steps;
    },
  };
}

/** 10 pasos por segundo; con la ventana oculta despierta una vez por segundo. */
export function startLoop(
  step: (dtSeconds: number) => void,
  draw: () => void,
  onSkipped?: (ms: number) => void,
): () => void {
  const stepper = createStepper(step, { onSkipped });
  let last = performance.now();
  let timer = 0;
  const tick = () => {
    const now = performance.now();
    const steps = stepper.advance(now - last);
    last = now;
    const hidden = isHidden();
    if (steps > 0 && !hidden) draw();
    timer = window.setTimeout(tick, hidden ? 1000 : 100);
  };
  const wake = () => {
    clearTimeout(timer);
    tick();
  };
  window.addEventListener(VISIBILITY_EVENT, wake);
  tick();
  return () => {
    clearTimeout(timer);
    window.removeEventListener(VISIBILITY_EVENT, wake);
  };
}
