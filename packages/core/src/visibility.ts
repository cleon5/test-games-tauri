declare global {
  interface Window {
    /** Lo pone corner-shell: al ocultar la ventana, WebView2 no avisa a la página. */
    cornerHidden?: boolean;
  }
}

export const VISIBILITY_EVENT = "corner:visibility";

export const isHidden = (): boolean => document.hidden || window.cornerHidden === true;
