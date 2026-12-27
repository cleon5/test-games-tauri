import { $, setText } from "@testgames/core";
import { INK } from "./palette.ts";
import type { Actor } from "./people.ts";
import type { WitchId } from "./recipes.ts";
import { slate, write } from "./sprites.ts";

export interface Line {
  who: WitchId;
  text: string;
}
interface Spoken {
  who: Actor;
  text: string;
  /** Desde cuándo se ve. */
  born: number;
}
export interface Plate {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}
const [SIZE, ROW] = [20, 24];
/** Lo ancho que puede ser un bocadillo; las frases largas, más. */
const [MOST, WIDER] = [300, 420];
const KEPT = 30;

/** Parte la frase para que quepa, con las líneas parecidas. */
function wrap(c: CanvasRenderingContext2D, text: string): string[] {
  const { width } = c.measureText(text);
  const goal = width / Math.ceil(width / (width > MOST * 3 ? WIDER : MOST));
  const lines = [""];
  for (const word of text.replaceAll(" %", "\u00a0%").split(" ")) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && c.measureText(longer).width > goal * 1.12) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

/** Un bocadillo de `w` × `h` con el pico abajo, dibujado a pulso: ningún lado sale recto del todo. */
function balloon(w: number, h: number): Path2D {
  const [l, t, r, b, m] = [5, 5, w - 5, h - 3, w / 2];
  return new Path2D(`M${l + 16} ${t + 3}Q${m} ${t - 3} ${r - 16} ${t + 1}Q${r} ${t + 1} ${r - 1} ${t + 18}Q${r + 3} ${(t + b) / 2} ${r - 2} ${b - 16}Q${r - 2} ${b} ${r - 18} ${b}L${m + 15} ${b}Q${m + 6} ${b + 10} ${m - 5} ${b + 21}Q${m - 4} ${b + 8} ${m - 9} ${b}L${l + 17} ${b - 1}Q${l} ${b - 1} ${l + 1} ${b - 18}Q${l - 3} ${(t + b) / 2} ${l + 1} ${t + 18}Q${l + 1} ${t + 3} ${l + 16} ${t + 3}Z`);
}
/** Hablan en bocadillos, de uno en uno. */
export function createVoice(witch: (id: WitchId) => Actor) {
  const plates = new Map<string, Plate>();
  const ruler = document.createElement("canvas").getContext("2d")!;
  let said: (Spoken & { until: number }) | null = null;
  let tip: { who: Actor; text: string } | null = null;
  let guide: { who: Actor; text: string } | null = null;
  let shown: Spoken | null = null;
  const lineOf = (line: Line | { who: Actor; text: string } | null) => line && { text: line.text, who: typeof line.who === "string" ? witch(line.who) : line.who };

  return {
    /** Lo dice y se calla solo. Manda sobre lo que toca hacer. */
    say(who: WitchId | Actor, text: string, seconds: number): void {
      const now = performance.now();
      said = { who: typeof who === "string" ? witch(who) : who, text, until: now + seconds * 1000, born: now };
    },
    get busy(): boolean {
      return said !== null;
    },
    /** Lo que cuenta de lo que hay bajo la mano. */
    set tip(line: Line | { who: Actor; text: string } | null) {
      tip = lineOf(line);
    },
    /** Lo que toca hacer. Se queda hasta que se haga. */
    set guide(line: Line | null) {
      guide = lineOf(line);
    },
    /** Lo que se oye ahora. */
    current(now: number): Spoken | null {
      if (said && now > said.until) said = null;
      const line = tip ?? said ?? guide;
      if (!line) shown = null;
      else if (shown?.text !== line.text || shown.who !== line.who) shown = { ...line, born: now };
      setText($("say"), shown?.text ?? "");
      return shown;
    },
    plate(text: string): Plate {
      const old = plates.get(text);
      if (old) return old;
      ruler.font = `800 ${SIZE}px Rotulo`;
      const lines = wrap(ruler, text);
      const [w, h] = [Math.ceil(Math.max(...lines.map((line) => ruler.measureText(line).width))) + 46, lines.length * ROW + 30];
      const c = slate(w, h + 24);
      const shape = balloon(w, h);
      c.fillStyle = "#fff";
      c.fill(shape);
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.lineJoin = "round";
      c.stroke(shape);
      lines.forEach((line, i) => write(c, line, w / 2, 34 + i * ROW, SIZE));
      if (plates.size >= KEPT) plates.delete(plates.keys().next().value!);
      const plate = { canvas: c.canvas, w, h: h + 24 };
      plates.set(text, plate);
      return plate;
    },
  };
}
export type Voice = ReturnType<typeof createVoice>;
