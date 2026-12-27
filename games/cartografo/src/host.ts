import { shell, type Hits } from "@testgames/core";

/** En la app, la ventana la pone corner-shell. En un navegador, el juego vive en la página y guarda ahí. */
export const inApp = "__TAURI_INTERNALS__" in window;
const KEY = "cartografo";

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
