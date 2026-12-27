import { shell, type Hits } from "@testgames/core";
import { inventDay } from "./invent.ts";

/** En la app, la ventana y los minutos los pone corner-shell. En un navegador, el juego vive en la página. */
export const inApp = "__TAURI_INTERNALS__" in window;
const KEY = "telar";
const params = new URLSearchParams(location.search);

export const storage = inApp ? shell : {
  loadSave: async () => localStorage.getItem(KEY),
  writeSave: async (text: string) => localStorage.setItem(KEY, text),
  quarantineSave: async () => {
    const old = localStorage.getItem(KEY);
    if (old !== null) localStorage.setItem(`${KEY}-apartada-${Date.now()}`, old);
    localStorage.removeItem(KEY);
  },
};

export function setHits(hits: Hits): void {
  if (inApp) shell.setHits(hits).catch(console.error);
}
export function setFocusable(on: boolean): void {
  if (inApp) shell.setFocusable(on).catch(console.error);
}

/** Cada cuánto se piden los minutos. */
export const ASK_EVERY_MS = inApp ? 5000 : 50;

/**
 * Los minutos terminados. En el navegador son días inventados, seguidos de su noche: cuatro por
 * segundo, o los que diga `?prisa=`.
 */
export function minuteSource(last: number | null): () => Promise<[minute: number, secs: number][]> {
  if (inApp) return shell.takeMinutes;
  const pace = Number(params.get("prisa") ?? 4);
  let minute = (last ?? Math.floor(new Date().setHours(9, 0, 0, 0) / 60_000) - 1) + 1;
  let day = Number(params.get("dia") ?? 1);
  let left = inventDay(day);
  let asked = performance.now();
  let owed = 0;
  return async () => {
    const now = performance.now();
    owed += Math.min(1, (now - asked) / 1000) * pace;
    asked = now;
    const out: [number, number][] = [];
    for (; owed >= 1; owed--) {
      if (!left.length) {
        left = inventDay(++day);
        minute += 960;
      }
      out.push([minute++, left.shift()!]);
    }
    return out;
  };
}
