import { $ } from "@testgames/core";
import { carved, PAPER, shape, svg } from "./pen.ts";
import { SCENE } from "./layout.ts";
import type { EffectId, WitchId } from "./recipes.ts";
import { WITCHES } from "./witches.ts";

export interface Line {
  who: WitchId;
  text: string;
}
/** Dónde acaba la cinta de cada una, justo encima del sombrero. */
const FOOT: Record<WitchId, number> = { retama: 56, centella: -10, bruma: -20 };

/** Lo que sube la cinta cuando el efecto crece por encima del sombrero. */
const RAISED: Partial<Record<EffectId, number>> = { estira: 88, volador: 92, plumas: 38, cohete: 66, luna: 20, brote: 60 };

/** El margen de los lados, con algo de aire para que no salte de línea. */
const PADDING = 54;

/** Las brujas hablan en una cinta, como las de los grabados. Solo una a la vez. */
export function createVoice() {
  let shown = "";
  let said: (Line & { until: number }) | null = null;
  let tip: Line | null = null;
  let guide: Line | null = null;
  const wearing: Partial<Record<WitchId, EffectId | null>> = {};

  function show(line: Line | null): void {
    const lift = (line && RAISED[wearing[line.who]!]) || 0;
    const key = line ? line.who + line.text + lift : "";
    if (key === shown) return;
    shown = key;
    const box = $("say");
    box.hidden = !line;
    if (!line) return;
    box.textContent = line.text.replaceAll(" %", "\u00a0%");
    box.style.width = "";
    // Con dos líneas, la cinta se queda en lo que ocupa el texto.
    const range = document.createRange();
    range.selectNodeContents(box);
    const share = range.getBoundingClientRect().width / box.getBoundingClientRect().width;
    box.style.width = `${Math.ceil(share * box.offsetWidth) + PADDING}px`;
    const [w, h] = [box.offsetWidth, box.offsetHeight];
    const { x } = WITCHES[line.who];
    const left = Math.max(12, Math.min(SCENE.w - 12 - w, x - w * (line.who === "retama" ? 0.4 : 0.55)));
    const tip = x - left;
    Object.assign(box.style, { left: `${left}px`, top: `${FOOT[line.who] - lift - h}px` });
    box.insertAdjacentHTML("beforeend", svg(w, h, carved(
      shape(`M4 8L-22 16L-10 ${h / 2 + 6}L-22 ${h + 6}L10 ${h - 2}ZM${w - 4} 8L${w + 22} 16L${w + 10} ${h / 2 + 6}L${w + 22} ${h + 6}L${w - 10} ${h - 2}Z`, "var(--paper-dark)", 3)
      + shape(`M0 4Q${w / 2} -6 ${w} 4V${h - 2}Q${w / 2} ${h - 10} ${tip + 12} ${h - 5}L${tip} ${h + 14}L${tip - 10} ${h - 5}Q${w * 0.1} ${h - 6} 0 ${h - 2}Z`, PAPER))));
  }
  return {
    /** Lo dice y se calla solo. Manda sobre lo demás. */
    say(who: WitchId, text: string, seconds: number): void {
      said = { who, text, until: performance.now() + seconds * 1000 };
    },
    /** El efecto que lleva cada una. */
    wear(who: WitchId, fx: EffectId | null): void {
      wearing[who] = fx;
    },
    /** Lo que cuenta de lo que hay bajo el ratón. */
    set tip(line: Line | null) {
      tip = line;
    },
    /** Lo que toca hacer. Se queda hasta que se haga. */
    set guide(line: Line | null) {
      guide = line;
    },
    draw(now: number): void {
      if (said && now > said.until) said = null;
      show(tip ?? said ?? guide);
    },
  };
}
export type Voice = ReturnType<typeof createVoice>;
