import { $, formatNumber, setText } from "@testgames/core";
import { BOARD_SIZE, LONG_WORD } from "./balance.ts";
import { withoutAccents } from "./dictionary.ts";
import { create } from "./dom.ts";
import { codeOf } from "./letters.ts";
import { createLibrary } from "./library.ts";
import { createMarket } from "./market.ts";
import type { Assets, BoardPhrase, Game } from "./sim.ts";

const TABS = ["compras", "coleccion", "tablon", "libros", "partida"] as const;
export type Tab = (typeof TABS)[number];

export interface AlbumActions {
  exportText: () => string;
  /** Valida el texto y devuelve cómo aplicarlo. Lanza si no sirve. */
  prepareImport: (text: string) => () => Promise<void>;
  market: Parameters<typeof createMarket>[1];
}

/** El cuaderno: compras, colección, tablón, libros y partida. Los monos siguen trabajando debajo. */
export function createAlbum(game: Game, assets: Assets, actions: AlbumActions) {
  const dialog = $<HTMLDialogElement>("album");
  let tab: Tab = "compras";
  /** Frases ya cobradas que esperan sitio en el tablón, por orden. */
  const queue: BoardPhrase[] = [];

  const display = (plain: string): string => {
    const index = assets.dictionary.find([...plain].map(codeOf), 0, plain.length);
    return index < 0 ? plain : assets.dictionary.display(plain.length, index);
  };

  // --- Pestañas ---
  function select(next: Tab): void {
    tab = next;
    for (const id of TABS) {
      const active = id === tab;
      $(`tab-${id}`).setAttribute("aria-selected", String(active));
      $(`tab-${id}`).tabIndex = active ? 0 : -1;
      $(`panel-${id}`).hidden = !active;
    }
    // La frase pudo recortarse desde «Compras», con el álbum ya abierto.
    drawBoard();
    draw();
  }
  for (const [i, id] of TABS.entries()) {
    $(`tab-${id}`).addEventListener("click", () => select(id));
    $(`tab-${id}`).addEventListener("keydown", (e) => {
      const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!move) return;
      const next = TABS[(i + move + TABS.length) % TABS.length]!;
      select(next);
      $(`tab-${next}`).focus();
    });
  }

  // --- Colección ---
  const groups = game.categories.map((progress, i) => {
    const box = create("details", "category");
    const summary = create("summary");
    const bar = create("span", "bar");
    const count = create("span", "count");
    summary.append(create("span", "", progress.name), bar, count);
    const list = create("p", "words");
    box.append(summary, list);
    $("categories").append(box);
    const group = { progress, words: assets.categories[i]?.words ?? null, box, bar, count, list, drawn: -1 };
    box.addEventListener("toggle", () => drawCollection());
    return group;
  });

  function drawCollection(): void {
    for (const group of groups) {
      const { found, goal, complete } = group.progress;
      setText(group.count, complete ? "+10 %" : `${found}/${goal}`);
      group.box.classList.toggle("complete", complete);
      group.bar.style.setProperty("--progress", Math.min(1, found / goal).toFixed(3));
      if (!group.box.open || group.drawn === found) continue;
      group.drawn = found;
      const items = group.words
        ? group.words.map((w) => (game.found.has(withoutAccents(w)) ? create("span", "", w) : create("span", "missing", "·".repeat(w.length))))
        : [...game.found].filter((w) => w.length >= LONG_WORD.length).slice(-LONG_WORD.goal).reverse().map((w) => create("span", "", display(w)));
      group.list.replaceChildren(...(items.length ? items : [create("span", "missing", "Todavía ninguna")]));
    }
    setText($("words"), formatNumber(game.found.size));
    setText($("longest"), game.longest || "ninguna");
    setText($("longest-phrase"), game.longestPhrase ? `«${game.longestPhrase.text}»` : "ninguna");
    const recent = $<HTMLDetailsElement>("recent");
    if (recent.open && recent.dataset.drawn !== String(game.found.size)) {
      recent.dataset.drawn = String(game.found.size);
      $("recent-words").replaceChildren(...[...game.found].slice(-50).reverse().map((w) => create("span", "", display(w))));
    }
  }
  $("recent").addEventListener("toggle", () => drawCollection());

  // --- Tablón ---
  function drawBoard(): void {
    const waiting = queue[0];
    const list = $("board");
    const items = game.board.map((phrase, i) => {
      const item = create("li");
      const button = create("button", waiting ? "swap" : "remove", waiting ? "Cambiar" : "×");
      button.type = "button";
      button.setAttribute("aria-label", waiting ? `Cambiar «${phrase.text}»` : `Quitar «${phrase.text}»`);
      button.addEventListener("click", () => {
        if (waiting) game.board[i] = queue.shift()!;
        else game.board.splice(i, 1);
        drawBoard();
      });
      item.append(create("span", "", `«${phrase.text}»`), button);
      return item;
    });
    list.replaceChildren(...items);
    const help = $("board-help");
    if (waiting) {
      const skip = create("button", "link", "No guardarla");
      skip.type = "button";
      skip.addEventListener("click", () => {
        queue.shift();
        drawBoard();
      });
      help.replaceChildren(`Tablón lleno. ¿Cuál sale para poner «${waiting.text}»? `, skip);
    } else if (game.board.length) {
      help.textContent = `${game.board.length} de ${BOARD_SIZE} frases`;
    } else {
      help.textContent =
        game.levels.escritura < 2
          ? "Compra la barra espaciadora y los monos empezarán a formar frases."
          : "Cuando salga una frase junto a la imprenta, recórtala y aparecerá aquí.";
    }
  }

  // --- Compras y libros ---
  const market = createMarket(game, actions.market);
  const library = createLibrary(game);

  // --- Exportar e importar ---
  const text = $<HTMLTextAreaElement>("save-text");
  const message = $("save-message");
  $("export").addEventListener("click", () => {
    text.value = actions.exportText();
    text.select();
    navigator.clipboard.writeText(text.value).then(
      () => (message.textContent = "Partida copiada."),
      () => (message.textContent = "Copia el texto seleccionado."),
    );
  });
  $("import").addEventListener("click", () => {
    let apply: () => Promise<void>;
    try {
      apply = actions.prepareImport(text.value);
    } catch (error) {
      console.warn(error);
      message.textContent = "Ese texto no es una partida válida.";
      return;
    }
    const confirm = create("button", "link", "Reemplazar");
    const cancel = create("button", "link", "Cancelar");
    confirm.type = cancel.type = "button";
    confirm.addEventListener("click", () => {
      apply().catch((error) => {
        console.error(error);
        message.textContent = "No se pudo importar. Sigues con tu partida.";
      });
    });
    cancel.addEventListener("click", () => (message.textContent = ""));
    message.replaceChildren("Reemplaza tu partida actual, que quedará apartada sin borrarse. ", confirm, " ", cancel);
    cancel.focus();
  });

  $("album-close").addEventListener("click", () => dialog.close());
  // Un clic en el fondo cierra. No cuentan el segundo de un doble clic en «Álbum»
  // ni soltar fuera el ratón tras seleccionar texto.
  const outside = (e: MouseEvent) => {
    const box = dialog.getBoundingClientRect();
    return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => (pressedOutside = outside(e)));
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog && e.detail === 1 && pressedOutside && outside(e)) dialog.close();
  });

  function draw(): void {
    if (!dialog.open) return;
    if (tab === "compras") market.draw();
    if (tab === "coleccion") drawCollection();
    if (tab === "libros") library.draw();
  }

  function open(next: Tab = tab): void {
    if (!dialog.open) dialog.showModal();
    select(next);
    $(`tab-${tab}`).focus();
  }

  return {
    open,
    close: () => dialog.close(),
    draw,
    /** Una frase ya cobrada que no cupo en el tablón: hay que elegir cuál sale. */
    waitForRoom(phrase: BoardPhrase): void {
      queue.push(phrase);
      open("tablon");
    },
    /** El título de un libro dejó un hueco: lo ocupa la primera frase que esperaba. */
    fillGap(): void {
      if (queue.length && game.board.length < BOARD_SIZE) game.board.push(queue.shift()!);
    },
  };
}
