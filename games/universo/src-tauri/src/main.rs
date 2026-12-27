#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/// Lo que WebView2 lee al arrancar, además de los argumentos de la ventana.
const BROWSER_ENV: &str = "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS";

fn main() {
    // Deja que la página pida recoger memoria (`gc` en main.ts). Se añade a lo que ya hubiera, por si se está depurando.
    let given = std::env::var(BROWSER_ENV).unwrap_or_default();
    std::env::set_var(BROWSER_ENV, format!("{given} --js-flags=--expose-gc").trim());
    corner_shell::run_object(tauri::generate_context!(), [(150.0, 145.0), (900.0, 560.0)], "Abrir la caja");
}
