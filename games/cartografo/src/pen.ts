export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Los pigmentos del Atlas Catalán: tinta de hierro, verdín, oro, bermellón, malaquita y lapislázuli. */
export const INK = "#1b1a33";
export const PAINT = {
  o: "#dba32e", r: "#c4422b", v: "#4d8b56", a: "#2f5597", b: "#f2ead0", k: INK, t: "#5fa8a0", g: "#a9a795", m: "#8a5a34", p: "#dd8f7d", c: "#f3cf6a", n: "#6d6a75",
} as const;
type Pigment = keyof typeof PAINT;

/**
 * Dibujo compacto: cada pieza es «pigmento trazo». Con `-` delante es solo línea de tinta;
 * con `~`, línea del pigmento que sigue; con `.`, relleno sin contorno.
 */
export type Sketch = readonly string[];
const cache = new Map<string, Path2D>();
const path = (d: string): Path2D => {
  let found = cache.get(d);
  if (!found) cache.set(d, (found = new Path2D(d)));
  return found;
};

/** Dibuja en un cuadro de 32 × 32 con el centro en el origen. */
export function sketch(c: Pen, pieces: Sketch, line = 1.1): void {
  c.save();
  c.translate(-16, -16);
  c.lineJoin = c.lineCap = "round";
  for (const piece of pieces) {
    const mode = piece[0]!;
    if (mode === "-") {
      c.strokeStyle = INK;
      c.lineWidth = line;
      c.stroke(path(piece.slice(1)));
    } else if (mode === "~") {
      c.strokeStyle = PAINT[piece[1] as Pigment];
      c.lineWidth = line * 1.7;
      c.stroke(path(piece.slice(2)));
    } else if (mode === ".") {
      c.fillStyle = PAINT[piece[1] as Pigment];
      c.fill(path(piece.slice(2)));
    } else {
      c.fillStyle = PAINT[mode as Pigment];
      c.fill(path(piece.slice(1)));
      c.strokeStyle = INK;
      c.lineWidth = line;
      c.stroke(path(piece.slice(1)));
    }
  }
  c.restore();
}

export function at(c: Pen, x: number, y: number, size: number, paint: () => void, turn = 0, flip = false): void {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(flip ? -size : size, size);
  paint();
  c.restore();
}

export const HAND = '"Gabriola", "Palatino Linotype", serif';

/** Letra de mapa: tinta con un halo del color de debajo para que se lea sobre cualquier cosa. */
export function lettering(c: Pen, text: string, x: number, y: number, size: number, color: string = INK, halo = "#f2ead0d9"): void {
  c.font = `${size}px ${HAND}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  c.lineWidth = size / 5.5;
  c.strokeStyle = halo;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}
