import { shell, type FocusMinute, type Hits } from "@testgames/core";

/** En la app, la ventana y el foco los pone corner-shell. En un navegador, el juego vive en la página. */
export const inApp = "__TAURI_INTERNALS__" in window;
const KEY = "cielo";

export const storage = inApp ? shell : {
  loadSave: async () => localStorage.getItem(KEY),
  writeSave: async (text: string) => localStorage.setItem(KEY, text),
  quarantineSave: async () => {
    const old = localStorage.getItem(KEY);
    if (old !== null) localStorage.setItem(`${KEY}-apartada-${Date.now()}`, old);
    localStorage.removeItem(KEY);
  },
};

export function setHits(rects: Hits["rects"]): void {
  if (inApp) shell.setHits({ skyline: [], step: 16, rects }).catch(console.error);
}
export function setFocusable(on: boolean): void {
  if (inApp) shell.setFocusable(on).catch(console.error);
}

/** El temporizador del navegador: lo enciendes y apagas tú. `?prisa=60` son 60 minutos por minuto. */
export const manual = { on: false };
const hurry = inApp ? 1 : Math.max(1, Number(new URLSearchParams(location.search).get("prisa")) || 1);
export const ASK_EVERY_MS = inApp ? 5000 : Math.max(50, 5000 / hurry);

/** Los minutos terminados, con los segundos de cada programa. */
export function focusSource(last: number | null): () => Promise<FocusMinute[]> {
  if (inApp) return shell.takeFocus;
  let minute = Math.max(last ?? 0, Math.floor(Date.now() / 60_000) - 1) + 1;
  let owed = 0;
  let asked = performance.now();
  return async () => {
    const now = performance.now();
    owed += ((now - asked) / 60_000) * hurry;
    asked = now;
    const out: FocusMinute[] = [];
    for (; owed >= 1; owed--) out.push([minute++, manual.on ? 60 : 0, manual.on ? [["Temporizador", 60, 0]] : []]);
    return out;
  };
}
