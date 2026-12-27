import type { Hits } from "@testgames/core";

type Box = Hits["rects"][number];

const box = (el: Element): Box => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return [left, top, width, height];
};

/** Una hoja girada, en cuadros a lo largo: su caja entera taparía los huecos del abanico. */
function strips(el: HTMLElement): Box[] {
  const { a, b, c, d } = new DOMMatrix(getComputedStyle(el).transform);
  const { left, top, width, height } = el.getBoundingClientRect();
  const [cx, cy] = [left + width / 2, top + height / 2];
  const fit = shelfScale();
  const [w, h] = [el.offsetWidth, el.offsetHeight];
  const pieces = Math.ceil(h / w);
  const side = w * fit;
  return Array.from({ length: pieces }, (_, i) => {
    const along = ((i + 0.5) / pieces - 0.5) * h;
    const [x, y] = [cx + c * along * fit, cy + d * along * fit];
    // Un cuadrado girado cabe en su caja; se queda un poco por dentro para no comerse el hueco.
    const reach = (side * (Math.abs(a) + Math.abs(b))) / 2;
    return [x - reach, y - reach, 2 * reach, 2 * reach];
  });
}

const shelfScale = (): number => document.getElementById("app")!.getBoundingClientRect().width / document.getElementById("app")!.offsetWidth;

const OPEN = "#board, #lamp > svg:last-of-type path, #glass, #order, #rivet, .jar, #knob, #tin, .hook, #close, #notice";
const MINI = "#lamp > svg path, #ledge, #mini-scrap";

/** Dónde hay objetos: en el resto, el clic es para la ventana de abajo. */
export function objectBoxes(mini: boolean): Box[] {
  const visible = (el: Element) => el.getClientRects().length > 0;
  const boxes = [...document.querySelectorAll(mini ? MINI : OPEN)].filter(visible).map(box);
  if (mini) return boxes;
  return [...boxes, ...[...document.querySelectorAll<HTMLElement>(".blade")].filter(visible).flatMap(strips)];
}
