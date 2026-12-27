import { $, setText } from "@testgames/core";
import { FAME_BONUS } from "./balance.ts";
import { create } from "./dom.ts";
import { copyShelf, describeBook, rows, spines } from "./shelf.ts";
import type { Book, Game } from "./sim.ts";

/** Lomos que caben a lo ancho del álbum. */
const PER_ROW = 20;

/** Sección «Libros» del álbum: la fama y todos los lomos. */
export function createLibrary(game: Game) {
  let open: Book | null = null;
  let shelved = -1;

  function drawShelves(): void {
    shelved = game.books.length;
    const all = spines(game.books).map(({ title, color, ink, height }, i) => {
      const book = game.books[i]!;
      const button = create("button", "spine");
      button.type = "button";
      button.style.cssText = `--spine: ${color}; --ink: ${ink}; height: ${height}px`;
      button.setAttribute("aria-pressed", String(book === open));
      button.append(create("span", "", title));
      button.addEventListener("click", () => {
        open = open === book ? null : book;
        for (const other of $("shelf").querySelectorAll(".spine")) other.setAttribute("aria-pressed", String(other === button && !!open));
        drawDetail();
      });
      return button;
    });
    $("shelf").replaceChildren(
      ...rows(all, PER_ROW).map((buttons) => {
        const shelf = create("div", "shelf");
        shelf.append(...buttons);
        return shelf;
      }),
    );
    $("shelf-empty").hidden = game.books.length > 0;
    $("copy-shelf").hidden = game.books.length === 0;
    drawDetail();
  }

  function drawDetail(): void {
    setText($("book-detail"), open ? describeBook(open) : "");
  }

  $("copy-shelf").addEventListener("click", () => {
    const message = $("shelf-message");
    copyShelf(game.books).then(
      () => (message.textContent = "Imagen copiada."),
      (error) => {
        console.error(error);
        message.textContent = "No se pudo copiar la imagen.";
      },
    );
  });

  return {
    draw(): void {
      $("fame").hidden = game.fame === 0;
      setText($("fame-points"), `Fama ${game.fame}`);
      setText($("fame-bonus"), `tinta +${Math.round(game.fame * FAME_BONUS * 100)} %`);
      if (shelved !== game.books.length) drawShelves();
    },
  };
}
