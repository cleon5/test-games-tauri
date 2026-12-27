#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_object(tauri::generate_context!(), [(110.0, 215.0), (790.0, 600.0)], "Abrir la repisa");
}
