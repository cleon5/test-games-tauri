/** Dibujo animado: color plano, una sombra dura y contorno de tinta, más grueso por fuera. */
export const INK = "#2b1638";
/** Grosor del contorno. Se cambia entre grupos de dibujos. */
export const pen = { width: 3.2 };
let uid = 0;

const outline = (o: number): string => `<filter id="g" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${o}"/><feComponentTransfer result="a"><feFuncA type="linear" slope="9" intercept="-.6"/></feComponentTransfer><feFlood flood-color="${INK}"/><feComposite in2="a" operator="in" result="ink"/><feMerge><feMergeNode in="ink"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
// --- Los dibujos, como imágenes ---
// Cada uno es una clase con su fondo. Primero es un SVG; `bake` lo cambia por una imagen ya pintada,
// porque el navegador volvería a trazar el SVG entero, filtro incluido, cada vez que algo se mueve cerca.
interface Drawing {
  url: string;
  w: number;
  h: number;
  rule: CSSStyleRule;
}
const sheet = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
const known = new Map<string, number>();
let raw: Drawing[] = [];
/** Se guardan para que el navegador no las tire. */
const baked: HTMLImageElement[] = [];
let scale = 0;
let queued = 0;
async function paint({ url, w, h, rule }: Drawing): Promise<void> {
  const source = new Image();
  source.src = url;
  await source.decode();
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [Math.ceil(w * scale), Math.ceil(h * scale)];
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok));
  if (!blob) return;
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  await image.decode();
  baked.push(image);
  rule.style.backgroundImage = `url("${image.src}")`;
}
/** Pinta lo que falte, a `density` píxeles por punto. Lo que se dibuje después se pinta solo. */
export async function bake(density = scale): Promise<void> {
  scale = density;
  const list = raw;
  raw = [];
  // Si una falla, se queda en SVG: se ve igual.
  await Promise.all(list.map((d) => paint(d).catch(console.error)));
}
/** Un dibujo de `w` × `h`, mostrado a `size`. */
export function pic(w: number, h: number, body: string, filter = true, size: readonly [number, number] = [w, h], style = ""): string {
  // Los recortes se numeran al dibujar: sin renumerar, el mismo dibujo parecería otro cada vez.
  const ids = new Map<string, number>();
  const tidy = body.replace(/(id="|url\(#)c(\d+)/g, (_, before: string, id: string) => {
    if (!ids.has(id)) ids.set(id, ids.size);
    return `${before}c${ids.get(id)}`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${filter ? outline(Math.max(w, h) > 90 ? 1.5 : 0.9) : ""}</defs><g ${filter ? 'filter="url(#g)"' : ""}>${tidy}</g></svg>`;
  let n = known.get(svg);
  if (n === undefined) {
    n = known.size;
    known.set(svg, n);
    const url = `data:image/svg+xml,${encodeURIComponent(svg).replaceAll("'", "%27")}`;
    const at = sheet.insertRule(`.p${n}{background-image:url("${url}")}`, sheet.cssRules.length);
    raw.push({ url, w, h, rule: sheet.cssRules[at] as CSSStyleRule });
    if (scale && !queued) queued = window.setTimeout(() => {
      queued = 0;
      void bake();
    });
  }
  return `<i class="pic p${n}" style="width:${size[0]}px;height:${size[1]}px;${style}"></i>`;
}
/** El mismo dibujo, a otro tamaño. */
export const resize = (html: string, w: number, h: number): string => html.replace(/width:[\d.]+px;height:[\d.]+px/, `width:${w}px;height:${h}px`);

/** Elipse, como trazo. */
export const el = (cx: number, cy: number, rx: number, ry = rx): string => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
export const box = (x: number, y: number, w: number, h: number, r = 6): string => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
/** Relleno sin contorno. */
export const p = (d: string, fill: string, more = ""): string => `<path d="${d}" fill="${fill}" ${more}/>`;
export const ln = (d: string, color: string, w = 3, more = ""): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
/** Línea de color con su borde de tinta. */
export const wire = (d: string, color: string, w: number, edge = 4): string => ln(d, INK, w + edge) + ln(d, color, w);
/** Forma plana con contorno. */
export const ot = (d: string, fill: string, w = pen.width): string => p(d, fill, `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`);
/** Forma con contorno y sombra: `dark` es la sombra y `light`, el color, corrido hacia la luz. */
export function vol(d: string, dark: string, light: string, dx = -7, dy = -6, extra = "", w = pen.width): string {
  const id = `c${++uid}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>${p(d, dark)}<g clip-path="url(#${id})"><path d="${d}" fill="${light}" transform="translate(${dx} ${dy})"/>${extra}</g>${ln(d, INK, w)}`;
}
export const dots = (list: readonly (readonly [number, number])[], r: number, fill: string): string => list.map(([x, y]) => p(el(x, y, r), fill)).join("");
export const star = (x: number, y: number, r: number, color: string): string =>
  p(`M${Array.from({ length: 10 }, (_, i) => {
    const [a, q] = [-1.57 + i * 0.628, i % 2 ? r * 0.45 : r];
    return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
  }).join("L")}Z`, color);
export const poly = (points: readonly (readonly [number, number])[]): string => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
