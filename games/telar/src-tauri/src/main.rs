#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_strip_metered(tauri::generate_context!(), 620.0, "Abrir el muestrario");
}
