import { $, setText } from "@testgames/core";
import type { Game } from "./sim.ts";

interface Options {
  exportText(): string;
  /** Lanza si el texto no sirve. */
  prepareImport(text: string): () => Promise<void>;
  changed(): void;
  toggled(): void;
}

/** La buhardilla: qué programas cuentan como trabajo, y la partida como texto. */
export function createAttic(game: Game, { exportText, prepareImport, changed, toggled }: Options) {
  const sheet = $("attic");
  const area = $<HTMLTextAreaElement>("save-text");
  let pending: (() => Promise<void>) | null = null;

  function choice(text: string, on: boolean, says: [yes: string, no: string], act: () => void): HTMLElement {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-pressed", String(on));
    b.append(Object.assign(document.createElement("span"), { textContent: text }), Object.assign(document.createElement("b"), { textContent: says[on ? 0 : 1] }));
    b.addEventListener("click", () => {
      act();
      changed();
      draw();
    });
    return b;
  }
  function draw(): void {
    const apps = [...game.apps].sort(([, a], [, b]) => b.minute - a.minute);
    const top = $("apps").scrollTop;
    $("apps").replaceChildren(...apps.map(([name, app]) => {
      const item = document.createElement("li");
      item.append(choice(name, !app.no, ["Cuenta", "No cuenta"], () => game.setApp(name, "no", !app.no)));
      if (app.sawFull && !app.no) item.append(choice("A pantalla completa", app.full, ["También", "No"], () => game.setApp(name, "full", !app.full)));
      return item;
    }));
    $("apps").scrollTop = top;
    $("no-apps").hidden = apps.length > 0;
  }

  function unarm(): void {
    pending = null;
    setText($("import"), "Usar este texto");
  }
  const say = (text: string) => setText($("save-message"), text);
  area.addEventListener("input", unarm);
  $("export").addEventListener("click", () => {
    unarm();
    area.value = exportText();
    area.select();
    navigator.clipboard.writeText(area.value).then(() => say("Copiada."), () => say("Selecciona el texto y cópialo con Ctrl+C."));
  });
  $("import").addEventListener("click", () => {
    if (pending) {
      pending().catch((error) => {
        console.error(error);
        unarm();
        say("No se pudo reemplazar. Tu partida sigue igual.");
      });
      return;
    }
    try {
      pending = prepareImport(area.value);
      setText($("import"), "Sí, reemplazar mi cielo");
      say("El de ahora quedará apartado en la carpeta de datos. Pulsa otra vez para confirmar.");
    } catch (error) {
      console.error(error);
      say("Ese texto no es una partida de este juego.");
    }
  });
  $("attic-close").addEventListener("click", () => close());

  function open(): void {
    draw();
    area.value = "";
    $<HTMLDetailsElement>("save").open = false;
    say("");
    unarm();
    sheet.hidden = false;
    toggled();
  }
  function close(): void {
    if (sheet.hidden) return;
    sheet.hidden = true;
    toggled();
  }
  return {
    open,
    close,
    get active() {
      return !sheet.hidden;
    },
  };
}
