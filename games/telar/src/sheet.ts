/** Una hoja abierta se cierra también pulsando fuera de ella. */
export function closeOutside(dialog: HTMLDialogElement): void {
  dialog.addEventListener("pointerdown", (e) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)) dialog.close();
  });
}
