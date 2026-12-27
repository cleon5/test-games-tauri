import type { Cloth } from "./cloth.ts";
import { css, rowColor } from "./dyes.ts";
import { clothHeight, DENSE, LOOM } from "./layout.ts";
import { orderOf, type OrderId } from "./orders.ts";
import { clamp } from "./random.ts";

interface Shape {
  /** Silueta en una caja de su ancho real × 144, solo con órdenes absolutas. */
  outline: string;
  /** Costuras. */
  seams?: string;
  /** Flecos: de dónde a dónde y a qué altura. */
  fringe?: [from: number, y: number, to: number][];
}
export const SHAPES: Record<OrderId | "muestra", Shape> = {
  muestra: { outline: "M4 3H32V112L18 126L4 112Z" },
  bufanda: { outline: "M6 6H60Q135 66 210 6H264V120H212V58Q135 122 58 58V120H6Z", fringe: [[8, 120, 56], [214, 120, 262]] },
  gorro: { outline: "M44 20A16 16 0 1 1 76 20A16 16 0 1 1 44 20ZM8 142V98C8 56 30 34 60 34S112 56 112 98V142Z", seams: "M8 108H112" },
  cojin: { outline: "M8 8Q90 24 172 8Q158 72 172 136Q90 120 8 136Q22 72 8 8Z", seams: "M22 21Q90 33 158 21Q148 72 158 123Q90 111 22 123Q32 72 22 21Z" },
  bolsa: { outline: "M12 48H42C42 -12 108 -12 108 48H138L146 140H4ZM54 48H96C96 6 54 6 54 48Z", seams: "M12 60H138" },
  corbata: { outline: "M26 4H49L45 26L58 114L37.5 141L17 114L30 26Z", seams: "M30 26H45" },
  guantes: { outline: "M7 140V52Q7 12 19 12T31 52V72L34 62Q38 54 41 60Q43 64 41 74L31 104V140ZM83 140V52Q83 12 71 12T59 52V72L56 62Q52 54 49 60Q47 64 49 74L59 104V140Z", seams: "M7 114H31M59 114H83" },
  faja: { outline: "M6 26Q52 42 99 26V68Q88 73 78 74L92 116H70L58 82L44 116H22L46 76Q24 75 6 68Z", seams: "M46 38L48 74M66 38L64 74", fringe: [[24, 116, 44], [72, 116, 91]] },
  delantal: { outline: "M44 28C44 0 91 0 91 28L97 62Q118 63 131 70V140H4V70Q17 63 38 62ZM52 28H83C83 9 52 9 52 28Z", seams: "M42 86H93V118H42ZM42 97H93" },
  mantel: { outline: "M8 12H202V122Q189.9 140 177.8 122Q165.6 140 153.5 122Q141.4 140 129.3 122Q117.1 140 105 122Q92.9 140 80.8 122Q68.6 140 56.5 122Q44.4 140 32.3 122Q20.1 140 8 122Z", seams: "M22 26H188V108H22Z" },
  manta: { outline: "M10 8H320V116H10Z", seams: "M10 20H320M10 104H320", fringe: [[12, 116, 318]] },
  poncho: { outline: "M138 4L180 42L222 4L354 112H6Z", seams: "M130 11L180 56L230 11", fringe: [[10, 112, 350]] },
};
/** La silueta de una tela más ancha: igual de larga, y estirada a lo alto. */
export function tallPath(path: string, k: number): string {
  if (k === 1) return path;
  return path.replace(/([A-Z])([^A-Z]*)/g, (_, command: string, list: string) => {
    // En un arco, el alto es el segundo radio y el último número; en lo demás, uno sí y uno no.
    const high = (i: number) => (command === "V" ? true : command === "H" ? false : command === "A" ? i % 7 === 1 || i % 7 === 6 : i % 2 === 1);
    let i = 0;
    return command + list.replace(/-?[\d.]+/g, (n) => (high(i++) ? String(Math.round(Number(n) * k * 100) / 100) : n));
  });
}
/** Cuánto se estiran las siluetas en esa tela. */
export const stretchOf = ({ warps }: Cloth): number => warps / 48;
export const widthOf = (id: OrderId): number => orderOf(id).width * LOOM.cell;

/** Dibujo pequeño de la prenda, en línea. */
export function icon(id: OrderId, height: number): string {
  const { outline, seams } = SHAPES[id];
  const width = widthOf(id);
  return `<svg viewBox="0 0 ${width} 144" width="${(width * height) / 144}" height="${height}" aria-hidden="true"><path d="${outline}" fill="#fff" fill-rule="evenodd" stroke="#1f2d4d" stroke-width="${245 / height}" stroke-linejoin="round"/>${seams ? `<path d="${seams}" fill="none" stroke="#1f2d4d" stroke-width="${144 / height}"/>` : ""}</svg>`;
}

/** La prenda, recortada de verdad del canvas donde está pintada su tela. */
export function sew(source: HTMLCanvasElement, cloth: Cloth, order: OrderId, at: number): HTMLCanvasElement {
  const { outline, seams, fringe = [] } = SHAPES[order];
  const width = widthOf(order);
  const height = clothHeight(cloth.warps);
  const k = stretchOf(cloth);
  const canvas = document.createElement("canvas");
  canvas.width = width * DENSE;
  canvas.height = (height + 2) * DENSE;
  Object.assign(canvas.style, { width: `${width}px`, height: `${height + 2}px` });
  const g = canvas.getContext("2d")!;
  const shape = new Path2D(tallPath(outline, k));
  g.scale(DENSE, DENSE);
  g.save();
  g.clip(shape, "evenodd");
  g.drawImage(source, at * LOOM.cell * DENSE, 0, canvas.width, height * DENSE, 0, 0, width, height);
  g.restore();
  g.lineJoin = "round";
  g.strokeStyle = "#0b1020aa";
  g.lineWidth = 1.5;
  g.stroke(shape);
  if (seams) {
    g.setLineDash([5, 3]);
    g.strokeStyle = "#ffffffcc";
    g.stroke(new Path2D(tallPath(seams, k)));
    g.setLineDash([]);
  }
  g.lineWidth = 2;
  for (const [from, y, to] of fringe) for (let x = from; x <= to; x += 4) {
    const row = clamp(at + Math.floor(x / LOOM.cell), 0, cloth.rows.length - 1);
    g.strokeStyle = css(rowColor(cloth, row));
    g.beginPath();
    g.moveTo(x, y * k);
    g.lineTo(x + Math.sin(x) * 1.5, y * k + 20);
    g.stroke();
  }
  return canvas;
}
