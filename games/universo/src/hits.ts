import type { Hits } from "@testgames/core";

type Box = Hits["rects"][number];

function box(el: Element): Box {
  const { left, top, width, height } = el.getBoundingClientRect();
  return [left, top, width, height];
}

/** La parte de `inner` que asoma por `outer`. */
function clip([x, y, w, h]: Box, [ox, oy, ow, oh]: Box): Box {
  const [left, top] = [Math.max(x, ox), Math.max(y, oy)];
  return [left, top, Math.max(0, Math.min(x + w, ox + ow) - left), Math.max(0, Math.min(y + h, oy + oh) - top)];
}

const OPEN = "#close, #pull, .thing, .ticket, .carried, #notice";
const MINI = "#open, #notice";

/** Dónde hay objetos: en el resto, el clic es para la ventana de abajo. */
export function objectBoxes(mini: boolean): Box[] {
  const visible = (el: Element) => el.checkVisibility({ visibilityProperty: true });
  const drawer = clip(box(document.getElementById("drawer")!), box(document.getElementById("mouth")!));
  const boxes = [...document.querySelectorAll(mini ? MINI : OPEN)].filter(visible).flatMap((el): Box[] => {
    if (!(el instanceof HTMLElement) || el.dataset.id !== "lupa") return [box(el)];
    // La lupa es un aro y un mango: su caja entera taparía media esquina vacía.
    const [x, y, w, h] = box(el);
    return [[x, y, w * 0.66, h], [x + w * 0.6, y + h * 0.58, w * 0.4, h * 0.3]];
  });
  return [drawer, ...boxes];
}
