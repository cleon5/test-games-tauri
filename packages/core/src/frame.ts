import { $ } from "./dom.ts";
import { shell, type View } from "./window.ts";

const DRAG_PX = 4;
/** El segundo clic de un doble clic en la mini cae sobre lo que se acaba de abrir. */
const DOUBLE_CLICK_MS = 500;

/**
 * Mini que se abre con un clic, se encoge con Esc y se arrastra.
 * La página necesita `#app.mini`, `#open` y `#close`.
 */
export async function createFrame(onChange: (view: View) => void) {
  const app = $("app");
  let view: View = "mini";
  // Tras importar, la página se recarga con la ventana aún abierta como panel.
  await shell.setView("mini").catch(console.error);

  async function show(next: View): Promise<void> {
    if (next === view) return;
    const apply = () => {
      view = next;
      app.classList.toggle("mini", view === "mini");
      onChange(view);
    };
    if (next === "mini") apply();
    await shell.setView(next).catch(console.error);
    if (next === "panel") {
      apply();
      deafUntil = performance.now() + DOUBLE_CLICK_MS;
    }
    (next === "panel" ? $("close") : $("open")).focus({ preventScroll: true });
  }

  let deafUntil = 0;
  for (const type of ["pointerdown", "click"] as const) {
    window.addEventListener(type, (e) => {
      // `detail` es 0 en los clics de teclado.
      if (performance.now() >= deafUntil || (type === "click" && e.detail === 0)) return;
      e.stopPropagation();
      e.preventDefault();
    }, true);
  }

  let pressed: { x: number; y: number } | null = null;
  let dragged = false;
  app.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragged = false;
    const grabbable = view === "mini" || !(e.target as Element).closest("button, summary, textarea, dialog, .tab, [data-no-drag]");
    pressed = grabbable ? { x: e.screenX, y: e.screenY } : null;
  });
  app.addEventListener("pointermove", (e) => {
    if (!pressed || Math.hypot(e.screenX - pressed.x, e.screenY - pressed.y) < DRAG_PX) return;
    pressed = null;
    dragged = true;
    shell.startDrag().catch(console.error);
  });
  app.addEventListener("pointerup", () => (pressed = null));
  app.addEventListener("click", (e) => {
    if (view !== "mini" || dragged) return;
    e.stopPropagation();
    void show("panel");
  });
  $("close").addEventListener("click", (e) => {
    e.stopPropagation();
    void show("mini");
  });
  window.addEventListener("keydown", (e) => {
    // Con un diálogo abierto, Esc es suyo.
    if (e.key === "Escape" && !document.querySelector("dialog[open]")) void show("mini");
  });
  window.addEventListener("contextmenu", (e) => e.preventDefault());

  return { isMini: () => view === "mini", open: () => show("panel") };
}
