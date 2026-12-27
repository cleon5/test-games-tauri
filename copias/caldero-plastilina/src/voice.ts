import { $, setText } from "@testgames/core";
import { plate as slab, put, slate } from "./clay.ts";
import type { Actor } from "./people.ts";
import type { WitchId } from "./recipes.ts";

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
/** Las placas se hornean hasta de cinco líneas. */
const ROWS = 5;
/** Lo ancho que puede ser una placa; las frases largas, más. */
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

/** Hablan en placas de plastilina, de uno en uno. */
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
      ruler.font = `700 ${SIZE}px Rotulo`;
      const lines = wrap(ruler, text);
      const [w, h] = [Math.ceil(Math.max(...lines.map((line) => ruler.measureText(line).width))) + 58, Math.min(ROWS, lines.length) * ROW + 36];
      const c = slate(w, h + 24);
      put(c, "pico", w / 2, h - 8);
      c.drawImage(slab(w, Math.min(ROWS, lines.length)), 0, 0, w, h);
      c.font = ruler.font;
      c.textAlign = "center";
      lines.forEach((line, i) => {
        const y = 37 + i * ROW;
        c.fillStyle = "#fffdf6";
        c.fillText(line, w / 2 + 0.8, y + 1.3);
        c.fillStyle = "#4a2a22";
        c.fillText(line, w / 2, y);
      });
      if (plates.size >= KEPT) plates.delete(plates.keys().next().value!);
      const plate = { canvas: c.canvas, w, h: h + 24 };
      plates.set(text, plate);
      return plate;
    },
  };
}
export type Voice = ReturnType<typeof createVoice>;
