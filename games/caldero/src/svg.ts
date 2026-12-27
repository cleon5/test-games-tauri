/** Pinta algo en un lienzo; `light`, el color que alumbra. */
export type Paint = (c: CanvasRenderingContext2D, light: string) => void;

/** Convierte en trazos de lienzo el SVG de `pieces.ts`. Así lo dibuja la gráfica, sin imágenes que guardar en memoria. */
export function readSvg(body: string): Paint {
  const root = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`, "image/svg+xml").documentElement;
  return paintAll(root, root);
}
const paintAll = (parent: Element, root: Element): Paint => {
  const kids = [...parent.children].filter((el) => el.tagName !== "clipPath").map((el) => paintOne(el, root));
  return (c, light) => {
    for (const kid of kids) kid(c, light);
  };
};
function paintOne(el: Element, root: Element): Paint {
  const get = (name: string): string | null => el.getAttribute(name);
  const matrix = (el as SVGGraphicsElement).transform.baseVal.consolidate()?.matrix;
  const cut = get("clip-path") && root.querySelector(get("clip-path")!.slice(4, -1))!.firstElementChild!;
  const clip = cut && ([outline(cut), (cut.getAttribute("clip-rule") ?? "nonzero") as CanvasFillRule] as const);
  const kids = paintAll(el, root);
  const path = el.tagName === "g" ? null : outline(el);
  const [fill, stroke] = [get("fill") ?? "#000", get("stroke")];
  const [thick, cap, join, alpha] = [Number(get("stroke-width") ?? 1), (get("stroke-linecap") ?? "butt") as CanvasLineCap, (get("stroke-linejoin") ?? "miter") as CanvasLineJoin, Number(get("opacity") ?? get("fill-opacity") ?? 1)];
  return (c, light) => {
    c.save();
    if (matrix) c.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    if (clip) c.clip(...clip);
    if (path && fill !== "none") {
      c.fillStyle = fill === "LUZ" ? light : fill;
      const was = c.globalAlpha;
      c.globalAlpha = was * alpha;
      c.fill(path);
      c.globalAlpha = was;
    }
    if (path && stroke) {
      c.strokeStyle = stroke === "LUZ" ? light : stroke;
      [c.lineWidth, c.lineCap, c.lineJoin] = [thick, cap, join];
      c.stroke(path);
    }
    kids(c, light);
    c.restore();
  };
}
function outline(el: Element): Path2D {
  const n = (name: string): number => Number(el.getAttribute(name) ?? 0);
  if (el.tagName === "path") return new Path2D(el.getAttribute("d")!);
  const path = new Path2D();
  if (el.tagName === "rect") path.rect(n("x"), n("y"), n("width"), n("height"));
  else path.ellipse(n("cx"), n("cy"), n("rx") || n("r"), n("ry") || n("r"), 0, 0, 7);
  return path;
}
