import { $, setText } from "@testgames/core";
import { ROWS } from "./balance.ts";
import type { Cloth } from "./cloth.ts";
import { summary, weeks } from "./diary.ts";
import { clothHeight, LOOM } from "./layout.ts";
import { hourText } from "./loupe.ts";
import { orderOf } from "./orders.ts";
import { paintCloth } from "./paint.ts";
import { SHAPES, stretchOf, tallPath } from "./pieces.ts";
import { make } from "./scene.ts";
import { closeOutside } from "./sheet.ts";
import type { Game } from "./sim.ts";
import { lasting } from "./words.ts";

interface Options {
  exportText(): string;
  prepareImport(text: string): () => Promise<void>;
}
type Tab = "telas" | "partida";

/** Píxeles por cruce. */
const CELL = 2;
const date = (at: Date, options: Intl.DateTimeFormatOptions): string => at.toLocaleDateString("es", options);

/** «Semana del 21 al 27 de diciembre», con el año solo si no es este. */
export function weekText(monday: Date, today = new Date()): string {
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const month = { day: "numeric", month: "long" } as const;
  const from = monday.getMonth() === sunday.getMonth() ? String(monday.getDate()) : date(monday, month);
  return `Semana del ${from} al ${date(sunday, month)}${sunday.getFullYear() === today.getFullYear() ? "" : ` de ${sunday.getFullYear()}`}`;
}

/** El muestrario: tu diario en telas, por semanas, y la partida como texto. */
export function createSampler(game: Game, { exportText, prepareImport }: Options) {
  const dialog = $<HTMLDialogElement>("sampler");
  /** 0 es la más reciente. */
  let week = 0;

  function show(tab: Tab): void {
    for (const id of ["telas", "partida"] as const) {
      const button = $(`tab-${id}`);
      button.setAttribute("aria-selected", String(id === tab));
      button.tabIndex = id === tab ? 0 : -1;
      $(`panel-${id}`).hidden = id !== tab;
    }
  }

  function draw(): void {
    const { day } = game;
    const all = weeks(day.resting ? game.finished() : [...game.finished(), day.cloth]);
    week = Math.max(0, Math.min(week, all.length - 1));
    const now = all[week];
    setText($("week"), now ? weekText(now.monday) : "Aún no hay telas");
    $<HTMLButtonElement>("older").disabled = week >= all.length - 1;
    $<HTMLButtonElement>("newer").disabled = week === 0;
    $("days").replaceChildren(...(now ? now.cloths.map(entry) : [make(`<p>La primera fila sale al acabar este minuto.</p>`)]));
    $("days").scrollTop = 0;
  }

  function entry(cloth: Cloth): HTMLElement {
    const { used, paused, from, to, out } = summary(cloth);
    const outlines = (cloth.sold?.pieces ?? []).map((p) => `<path d="${tallPath(SHAPES[p.order].outline, stretchOf(cloth))}" transform="translate(${p.at * LOOM.cell} 0)"><title>${orderOf(p.order).name}</title></path>`).join("");
    const item = make(`<article class="day"><div class="strip"><canvas width="${ROWS * CELL}" height="${cloth.warps * CELL}" role="img"></canvas><svg viewBox="0 0 ${ROWS * LOOM.cell} ${clothHeight(cloth.warps)}" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="5">${outlines}</g><g fill="none" stroke="#1f2d4d" stroke-width="2" stroke-dasharray="8 5">${outlines}</g></svg></div><div><h3></h3><p></p><p></p><p class="out"></p></div></article>`);
    paintCloth(item.querySelector("canvas")!.getContext("2d")!, cloth, CELL, { rows: [0, cloth.rows.length] });
    const title = date(new Date(from * 60_000), { weekday: "long", day: "numeric" });
    const lines = item.querySelectorAll("p");
    item.querySelector("h3")!.textContent = title[0]!.toUpperCase() + title.slice(1);
    lines[0]!.textContent = `De ${hourText(from)} a ${hourText(to)}`;
    lines[1]!.textContent = `${lasting(used)} de uso, ${lasting(paused)} de pausas`;
    lines[2]!.textContent = cloth === game.day.cloth && !game.day.resting ? "Aún en el telar" : out;
    item.querySelector("canvas")!.setAttribute("aria-label", `Tela del ${title}`);
    return item;
  }

  for (const [id, step] of [["older", 1], ["newer", -1]] as const) $(id).addEventListener("click", () => {
    week += step;
    draw();
  });
  for (const id of ["telas", "partida"] as const) {
    const button = $(`tab-${id}`);
    button.addEventListener("click", () => show(id));
    button.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const other = id === "telas" ? "partida" : "telas";
      show(other);
      $(`tab-${other}`).focus();
    });
  }
  $("sampler-close").addEventListener("click", () => dialog.close());
  closeOutside(dialog);

  // --- La partida ---
  const area = $<HTMLTextAreaElement>("save-text");
  const message = (text: string) => setText($("save-message"), text);
  let pending: (() => Promise<void>) | null = null;
  function unarm(): void {
    pending = null;
    setText($("import"), "Usar este texto");
  }
  area.addEventListener("input", unarm);
  $("export").addEventListener("click", () => {
    unarm();
    area.value = exportText();
    area.select();
    navigator.clipboard.writeText(area.value).then(() => message("Copiada."), () => message("Selecciona el texto y cópialo con Ctrl+C."));
  });
  $("import").addEventListener("click", () => {
    if (pending) {
      pending().catch((error) => {
        console.error(error);
        unarm();
        message("No se pudo reemplazar. Tu partida sigue igual.");
      });
      return;
    }
    try {
      pending = prepareImport(area.value);
      setText($("import"), "Sí, reemplazar mi partida");
      message("La de ahora quedará apartada en la carpeta de datos. Pulsa otra vez para confirmar.");
    } catch (error) {
      console.error(error);
      message("Ese texto no es una partida de este juego.");
    }
  });

  return {
    open(): void {
      if (dialog.open) return;
      week = 0;
      area.value = "";
      message("");
      unarm();
      show("telas");
      draw();
      dialog.showModal();
    },
    get active() {
      return dialog.open;
    },
  };
}
