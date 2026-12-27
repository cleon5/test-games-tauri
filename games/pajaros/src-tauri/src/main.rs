#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    corner_shell::run_strip_with_startup_off(tauri::generate_context!(), 560.0);
}
