/** Herramientas de grabado: todo el dibujo sale de aquí. */

export const INK = "var(--ink)";
export const PAPER = "var(--paper)";

/** Un corte de gubia: dos puntas, ancho y curva. */
export type Cut = readonly [x1: number, y1: number, x2: number, y2: number, width?: number, bend?: number];

/** Fino en las puntas y ancho en medio. */
export function lens([x1, y1, x2, y2, w = 2.4, bend = 0]: Cut): string {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const l = Math.hypot(dx, dy) || 1;
  const at = (o: number) => `${((x1 + x2) / 2 - (dy / l) * o).toFixed(1)} ${((y1 + y2) / 2 + (dx / l) * o).toFixed(1)}`;
  const [from, to] = [`${x1.toFixed(1)} ${y1.toFixed(1)}`, `${x2.toFixed(1)} ${y2.toFixed(1)}`];
  return `M${from}Q${at(bend * 2 + w)} ${to}Q${at(bend * 2 - w)} ${from}Z`;
}
export const cuts = (list: readonly Cut[], color = PAPER): string => `<path d="${list.map(lens).join("")}" fill="${color}"/>`;
export const shape = (d: string, fill: string, width = 3.4): string => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"/>`;
export const line = (d: string, width = 3, color = INK): string => `<path d="${d}" class="ink" style="stroke:${color};stroke-width:${width}"/>`;
export const dot = (x: number, y: number, r: number, fill = INK, width = 0): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ""}/>`;
export const svg = (w: number, h: number, body: string, extra = ""): string => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" ${extra}>${body}</svg>`;
/** Pasa el dibujo por la gubia: borde irregular y filo de papel. */
export const carved = (body: string): string => `<g filter="url(#cut)">${body}</g>`;
export const put = (x: number, y: number, body: string, more = ""): string => `<g transform="translate(${x} ${y})${more}">${body}</g>`;

export function star(x: number, y: number, r: number, attrs: string): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const far = i % 2 ? r * 0.45 : r;
    return `${(x + far * Math.cos(angle)).toFixed(1)} ${(y + far * Math.sin(angle)).toFixed(1)}`;
  });
  return `<path d="M${points.join("L")}Z" ${attrs}/>`;
}

/** Las tramas de cada color y el filtro. Va una vez en la página. */
export const DEFS = `<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <defs>
    <filter id="cut" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="7" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" result="art" />
      <feMorphology in="art" operator="dilate" radius="2.6" result="fat" />
      <feFlood flood-color="#f0dfb6" /><feComposite in2="fat" operator="in" result="edge" />
      <feMerge><feMergeNode in="edge" /><feMergeNode in="art" /></feMerge>
    </filter>
    <g id="s"><path d="M-3 9L9 -3M3 15L15 3" stroke-width="2.2" /></g>
    <g id="d"><circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="9" r="1.5" /></g>
    <g id="w"><path d="M-1 4q3.500 -4 7 0t7 0M-1 10q3.500 -4 7 0t7 0" stroke-width="1.8" fill="none" /></g>
    <pattern id="h0" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#2b241d" /></pattern>
    <pattern id="h1" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#cf3a24" /><use href="#s" stroke="#ea7a62" /></pattern>
    <pattern id="h2" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#ecb62b" /><use href="#d" fill="#fbe39a" /></pattern>
    <pattern id="h3" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#245394" /><use href="#w" stroke="#7aa0d2" /></pattern>
    <pattern id="h4" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#de7320" /><use href="#s" stroke="#cf3a24" /><use href="#d" fill="#ecb62b" /></pattern>
    <pattern id="h5" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#3f8448" /><use href="#w" stroke="#245394" /><use href="#d" fill="#ecb62b" /></pattern>
    <pattern id="h6" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#6b3a7c" /><use href="#s" stroke="#cf3a24" /><use href="#w" stroke="#245394" /></pattern>
    <pattern id="h7" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fff3c9" /><use href="#d" fill="#ecb62b" /></pattern>
  </defs>
</svg>`;
