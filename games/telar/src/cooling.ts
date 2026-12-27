import type { Rect } from "./hits.ts";

/**
 * El sitio de un botón recién pulsado sigue tapado un momento: el segundo clic de un doble clic no
 * debe caer en lo que haya aparecido debajo, ni en la ventana de detrás si ya no hay nada.
 */
export function createCooling(ms: number) {
  let spots: { rect: Rect; until: number }[] = [];
  const live = (now: number) => (spots = spots.filter((s) => s.until > now));
  return {
    add: (rect: Rect, now: number) => void spots.push({ rect, until: now + ms }),
    covers: (x: number, y: number, now: number): boolean => live(now).some(({ rect: [l, t, w, h] }) => x >= l && x < l + w && y >= t && y < t + h),
    rects: (now: number): Rect[] => live(now).map((s) => s.rect),
  };
}
