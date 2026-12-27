import { formatNumber } from "@testgames/core";
import { PUBLISH } from "./balance.ts";
import type { Book } from "./sim.ts";

export const PALETTE = [
  { color: "#8fc7bd", ink: "#2b1613" },
  { color: "#e2a93f", ink: "#2b1613" },
  { color: "#e58a6d", ink: "#2b1613" },
  { color: "#b7a3cf", ink: "#2b1613" },
  { color: "#ead9b0", ink: "#2b1613" },
  { color: "#9c3a34", ink: "#fff1cf" },
  { color: "#3f6b3d", ink: "#fff1cf" },
  { color: "#35607f", ink: "#fff1cf" },
];

export const SPINE_WIDTH = 26;
export const SPINE_GAP = 3;
export const PER_ROW = 10;
const LOW = 96;
const HIGH = 140;
const TALLEST_AT = 100_000;

export interface Spine {
  title: string;
  color: string;
  ink: string;
  height: number;
}

const day = new Intl.DateTimeFormat("es", { dateStyle: "medium" });

export const describeBook = ({ title, at, words, longest, fame }: Book): string =>
  `«${title}», ${day.format(at)}. ${formatNumber(words)} palabras; la más larga, ${longest}. +${fame} de fama.`;

/** El color sale del título y el alto, de las palabras. */
export function spines(books: Book[]): Spine[] {
  return books.map(({ title, words }) => {
    let hash = 0;
    for (const letter of title) hash = (hash * 31 + letter.codePointAt(0)!) >>> 0;
    const filled = Math.min(1, Math.max(0, (words - PUBLISH.minWords) / (TALLEST_AT - PUBLISH.minWords)));
    return { title, ...PALETTE[hash % PALETTE.length]!, height: Math.round(LOW + (HIGH - LOW) * filled) };
  });
}

export function rows<T>(items: T[], perRow: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / perRow) }, (_, i) => items.slice(i * perRow, (i + 1) * perRow));
}

/** Colores de la imagen que se copia, los de siempre: de noche. */
const THEME = { surface: "#10213a", text: "#f6ecd2", muted: "#b9c6d8", edge: "#3d5878" };
const SCALE = 2;
const PADDING = 22;
const HEADER = 48;
const BOARD = 6;
const ROW = HIGH + BOARD + 20;

function fit(context: CanvasRenderingContext2D, text: string, width: number): string {
  if (context.measureText(text).width <= width) return text;
  let end = text.length;
  while (end > 1 && context.measureText(`${text.slice(0, end)}…`).width > width) end--;
  return `${text.slice(0, end).trimEnd()}…`;
}

/** La estantería como imagen, al doble de resolución. */
export function drawShelf(books: Book[]): HTMLCanvasElement {
  const shelves = rows(spines(books), PER_ROW);
  const inner = PER_ROW * (SPINE_WIDTH + SPINE_GAP) - SPINE_GAP;
  const width = inner + PADDING * 2;
  const height = HEADER + shelves.length * ROW + PADDING;
  const canvas = document.createElement("canvas");
  canvas.width = width * SCALE;
  canvas.height = height * SCALE;
  const context = canvas.getContext("2d")!;
  const font = (size: number, weight = 400) => `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;

  context.scale(SCALE, SCALE);
  context.fillStyle = THEME.surface;
  context.fillRect(0, 0, width, height);
  context.textBaseline = "middle";
  context.fillStyle = THEME.text;
  context.font = font(14, 600);
  context.fillText("Biblioteca de los monos", PADDING, HEADER / 2 + 4);
  context.fillStyle = THEME.muted;
  context.font = font(12);
  context.textAlign = "right";
  context.fillText(books.length === 1 ? "1 libro" : `${books.length} libros`, width - PADDING, HEADER / 2 + 4);
  context.textAlign = "left";

  shelves.forEach((shelf, row) => {
    const floor = HEADER + row * ROW + HIGH;
    shelf.forEach((spine, i) => {
      const x = PADDING + i * (SPINE_WIDTH + SPINE_GAP);
      context.fillStyle = spine.color;
      context.beginPath();
      context.roundRect(x, floor - spine.height, SPINE_WIDTH, spine.height, [3, 3, 0, 0]);
      context.fill();
      context.save();
      context.translate(x + SPINE_WIDTH / 2, floor - 8);
      context.rotate(-Math.PI / 2);
      context.fillStyle = spine.ink;
      context.font = font(12, 600);
      context.fillText(fit(context, spine.title, spine.height - 16), 0, 0);
      context.restore();
    });
    context.fillStyle = THEME.edge;
    context.fillRect(PADDING - 8, floor, inner + 16, BOARD);
  });
  return canvas;
}

/** Copia la estantería al portapapeles. Se llama dentro de un clic: el permiso dura lo que el gesto. */
export async function copyShelf(books: Book[]): Promise<void> {
  const png = new Promise<Blob>((resolve, reject) =>
    drawShelf(books).toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo dibujar la estantería"))), "image/png"),
  );
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
}
