import { invoke } from "@tauri-apps/api/core";

export type View = "mini" | "panel";

/** Dónde hay algo dibujado en la franja, en píxeles CSS. */
export interface Hits {
  /** Altura a la que empieza el dibujo en cada columna de `step` píxeles. */
  skyline: number[];
  step: number;
  /** Lo que flota por encima: x, y, ancho y alto. */
  rects: [x: number, y: number, width: number, height: number][];
}

/** Segundos seguidos con el mismo programa delante; sin nombre, el escritorio. `idle`: los que llevaba sin tocarse al acabar. `slept`: los que el equipo durmió justo antes. */
export type Span = [app: string, seconds: number, idle: number, slept: number];

export type FocusMinute = [minute: number, used: number, apps: [name: string, windowed: number, full: number][]];

/** Puente con el crate corner-shell. */
export const shell = {
  loadSave: () => invoke<string | null>("load_save"),
  writeSave: (contents: string) => invoke<void>("write_save", { contents }),
  quarantineSave: () => invoke<void>("quarantine_save"),
  setView: (view: View) => invoke<void>("set_view", { panel: view === "panel" }),
  startDrag: () => invoke<void>("start_drag"),
  quit: () => invoke<void>("quit"),
  onQuitRequested: (fn: () => void) => window.addEventListener("corner:quit", fn),
  // Solo en los juegos sin ventana, la franja y los objetos sueltos:
  setHits: (hits: Hits) => invoke<void>("set_hits", { ...hits }),
  setFocusable: (on: boolean) => invoke<void>("set_focusable", { on }),
  /** Solo con `run_strip_metered`: cada minuto terminado, desde 1970, y sus segundos de uso. Los entrega una vez. */
  takeMinutes: () => invoke<[minute: number, seconds: number][]>("take_minutes"),
  /** Solo con `run_strip_focused`: cada minuto terminado, sus segundos de uso y, por programa, los de ventana y los de pantalla completa. */
  takeFocus: () => invoke<FocusMinute[]>("take_focus"),
  /** Solo con `run_strip_live`: los tramos desde la última vez. Los entrega una vez. */
  takeTrail: () => invoke<Span[]>("take_trail"),
  /** Abrir desde la bandeja. */
  onAlbum: (fn: () => void) => window.addEventListener("corner:album", fn),
  /** El cursor, esté donde esté, unas diez veces por segundo. */
  onCursor: (fn: (x: number, y: number) => void) =>
    window.addEventListener("corner:cursor", (e) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      fn(x, y);
    }),
};
