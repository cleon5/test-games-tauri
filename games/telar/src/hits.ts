export type Rect = [x: number, y: number, width: number, height: number];

/** Dónde puede hacer clic el ratón: lo que se ve y lleva `data-hit`. El resto deja pasar a la ventana de detrás. */
export function hitRects(root: ParentNode): Rect[] {
  return [...root.querySelectorAll<HTMLElement>("[data-hit]")].flatMap((element): Rect[] => {
    if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return [];
    const { x, y, width, height } = element.getBoundingClientRect();
    return width && height ? [[Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]] : [];
  });
}
