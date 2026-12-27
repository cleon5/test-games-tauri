import { IDLE, STREAK } from "./balance.ts";
import { minuteAt, type Cloth } from "./cloth.ts";
import { LOOM } from "./layout.ts";
import { paintCloth } from "./paint.ts";
import { threadText } from "./words.ts";

export const hourText = (minute: number): string => new Date(minute * 60_000).toLocaleTimeString("es", { hour: "numeric", minute: "2-digit" });

/** Qué hacías en ese minuto, en palabras. */
export function doing(cloth: Cloth, row: number): string {
  const { secs } = cloth.rows[row]!;
  if (secs >= IDLE) return `${secs} s de uso${cloth.rows[row]!.kind === "a" ? `, racha de más de ${STREAK} min` : ""}`;
  let from = row;
  while (from > 0 && cloth.rows[from - 1]!.secs < IDLE) from--;
  const long = row - from + 1;
  return long < 3 ? "Un respiro" : `${long} min de pausa`;
}

/** El cuentahílos: la lupa plegable de los tejedores. Sigue al ratón por encima de una tela. */
export function createLoupe(root: HTMLElement) {
  root.innerHTML = `<div class="frame"><canvas width="216" height="216"></canvas></div><p class="paper"><b></b><br><span></span><br><span></span></p>`;
  const lens = root.querySelector("canvas")!.getContext("2d")!;
  const [hour, use, thread] = root.querySelectorAll<HTMLElement>("b, span");
  return {
    /** `x` e `y`, en píxeles de la escena. */
    show(cloth: Cloth, x: number, y: number): void {
      const row = Math.floor((x - LOOM.x) / LOOM.cell);
      const warp = Math.floor((y - LOOM.y) / LOOM.cell);
      const found = cloth.rows[row];
      root.hidden = !found || row < cloth.trim;
      if (!found || root.hidden) return;
      lens.fillStyle = "#20262f";
      lens.fillRect(0, 0, 216, 216);
      paintCloth(lens, cloth, 24, { rows: [row - 4, row + 5], warps: [warp - 4, warp + 5] });
      root.style.left = `${x - 63}px`;
      root.style.top = `${y - 138}px`;
      root.classList.toggle("left", x > 1300);
      hour!.textContent = hourText(minuteAt(cloth, row));
      use!.textContent = doing(cloth, row);
      thread!.textContent = threadText(cloth, row);
    },
    hide: () => void (root.hidden = true),
  };
}
export type Loupe = ReturnType<typeof createLoupe>;
