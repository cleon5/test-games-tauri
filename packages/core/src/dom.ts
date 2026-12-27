export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Solo toca la página si el texto cambió. */
export function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
