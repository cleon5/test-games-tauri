#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_strip(tauri::generate_context!(), 500.0);
}
