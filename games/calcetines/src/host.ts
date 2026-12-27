/** Dentro de la app hay puente con Windows. En el navegador, al desarrollar, la partida va a `localStorage`. */
export const inApp = !import.meta.env.DEV || "__TAURI_INTERNALS__" in window;

const KEY = "calcetines";
export const browserStorage = {
  loadSave: async () => localStorage.getItem(KEY),
  writeSave: async (contents: string) => localStorage.setItem(KEY, contents),
  quarantineSave: async () => localStorage.removeItem(KEY),
};
