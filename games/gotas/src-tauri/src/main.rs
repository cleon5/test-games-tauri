#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_object(tauri::generate_context!(), [(200.0, 140.0), (790.0, 590.0)], "Abrir la ventana");
}
