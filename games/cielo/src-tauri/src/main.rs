#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_strip_focused(tauri::generate_context!(), 620.0, "Abrir el cielo");
}
