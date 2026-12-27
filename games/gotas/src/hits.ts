import type { Hits } from "@testgames/core";

const OPEN = "#rod, #sill, #frame, #close, .thing svg, .tape, .pot, #notice";
const MINI = "#frame";

/** Dónde hay objetos: en el resto, el clic es para la ventana de abajo. */
export function objectBoxes(mini: boolean): Hits["rects"] {
  return [...document.querySelectorAll(mini ? MINI : OPEN)]
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return [left, top, width, height];
    });
}
