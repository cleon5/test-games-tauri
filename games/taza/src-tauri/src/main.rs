#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_strip_with(tauri::generate_context!(), 500.0, "Abrir el periódico");
}
