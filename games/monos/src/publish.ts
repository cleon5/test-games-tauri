import { $, formatNumber, setText } from "@testgames/core";
import { nextPointAt, PUBLISH } from "./balance.ts";
import { create } from "./dom.ts";
import type { Book, BoardPhrase, Game } from "./sim.ts";

/** Hoja de la imprenta: cómo va el libro, elegir título y publicar. */
export function createPublish(game: Game, onPublish: (book: Book) => void) {
  const dialog = $<HTMLDialogElement>("press");
  const accept = $<HTMLButtonElement>("publish-yes");
  let chosen: BoardPhrase | null = null;
  let offered: BoardPhrase[] = [];

  function drawTitles(): void {
    offered = [...game.board];
    if (chosen && !offered.includes(chosen)) chosen = null;
    $("titles").replaceChildren(
      ...offered.map((phrase) => {
        const label = create("label");
        const input = create("input");
        input.type = "radio";
        input.name = "title";
        input.checked = phrase === chosen;
        input.addEventListener("change", () => {
          chosen = phrase;
          draw();
        });
        label.append(input, create("span", "", `«${phrase.text}»`));
        return label;
      }),
    );
  }

  // El segundo clic de un doble clic en la imprenta cae sobre esta hoja: ni elige ni confirma nada.
  $("titles").addEventListener("click", (e) => {
    if (e.detail > 1) e.preventDefault();
  });
  accept.addEventListener("click", (e) => {
    if (e.detail > 1) return;
    const book = game.publish(Date.now(), chosen ? game.board.indexOf(chosen) : undefined);
    if (!book) return;
    dialog.close();
    onPublish(book);
  });
  $("publish-no").addEventListener("click", () => dialog.close());

  function draw(): void {
    if (!dialog.open) return;
    const words = game.bookWords.size;
    const gain = game.fameOnPublish;
    setText($("book-name"), `Libro ${game.books.length + 1}`);
    setText($("book-count"), `${formatNumber(words)} de ${formatNumber(PUBLISH.minWords)} palabras`);
    $("book-bar").style.setProperty("--progress", Math.min(1, words / PUBLISH.minWords).toFixed(3));
    setText($("book-longest"), game.bookLongest || "ninguna");
    setText(
      $("book-help"),
      gain
        ? `Siguiente punto de fama con ${formatNumber(nextPointAt(words))} palabras.`
        : `Con ${formatNumber(PUBLISH.minWords)} palabras distintas podrás publicarlo.`,
    );
    $("publish-confirm").hidden = !gain;
    // El tablón puede cambiar con la hoja abierta.
    if (offered.length !== game.board.length || offered.some((p, i) => p !== game.board[i])) drawTitles();
    setText($("titles-help"), offered.length ? "Elige el título entre las frases de tu tablón:" : `Sin frases en el tablón, se titulará «${game.bookLongest}».`);
    setText(accept, gain ? `Publicar libro: +${gain} de fama` : "Publicar libro");
    accept.disabled = !gain || (offered.length > 0 && !chosen);
  }

  return {
    open(): void {
      if (dialog.open) return;
      chosen = null;
      drawTitles();
      dialog.showModal();
      draw();
      $("publish-no").focus();
    },
    draw,
  };
}
