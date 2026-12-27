//! Ventana de esquina, bandeja y archivo de partida, comunes a todos los juegos.

mod focus;
mod geometry;
mod save_file;
mod startup;
mod strip;
mod trail;
mod turns;
mod usage;

use std::{
    fs,
    fs::File,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    thread,
    time::Duration,
};

use geometry::Rect;
use save_file::SaveFile;
use strip::Strip;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Monitor, PhysicalPosition, PhysicalSize, State, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent, Wry,
};

const MINI: (f64, f64) = (160.0, 160.0);
const PANEL: (f64, f64) = (360.0, 520.0);

/// Los dos primeros grupos son los valores por defecto de wry. El último evita
/// que, oculta, la página despierte solo una vez por minuto.
const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,IntensiveWakeUpThrottling";

type Sizes = [(f64, f64); 2];

type Result<T> = std::result::Result<T, String>;

struct Shell {
    save: SaveFile,
    /// Solo en los juegos sin ventana: la franja y los objetos sueltos.
    strip: Option<Strip>,
    /// Mini y panel, en píxeles CSS.
    sizes: Sizes,
    /// Dónde estaban la mini y el panel al abrirlo. `None` con la mini visible.
    opened: Mutex<Option<(Rect, Rect)>>,
    /// Último sitio a la vista: Windows lleva las ventanas minimizadas a (-32000, -32000).
    seen: Mutex<Rect>,
    _lock: File,
}

fn text(e: impl std::fmt::Display) -> String {
    e.to_string()
}

fn scaled(size: (f64, f64), scale: f64) -> (i32, i32) {
    ((size.0 * scale).round() as i32, (size.1 * scale).round() as i32)
}

fn work_area(monitor: &Monitor) -> Rect {
    let area = monitor.work_area();
    Rect {
        x: area.position.x,
        y: area.position.y,
        w: area.size.width as i32,
        h: area.size.height as i32,
    }
}

fn window_rect(window: &WebviewWindow) -> tauri::Result<Rect> {
    let (p, s) = (window.outer_position()?, window.outer_size()?);
    Ok(Rect { x: p.x, y: p.y, w: s.width as i32, h: s.height as i32 })
}

fn place(window: &WebviewWindow, r: Rect) -> tauri::Result<()> {
    window.set_size(PhysicalSize::new(r.w as u32, r.h as u32))?;
    window.set_position(PhysicalPosition::new(r.x, r.y))
}

/// Dónde está la ventana o, si está minimizada, dónde estaba.
fn seen_rect(window: &WebviewWindow, shell: &Shell) -> Result<Rect> {
    let now = window_rect(window).map_err(text)?;
    let away = window.is_minimized().map_err(text)? || geometry::is_parked(now);
    let mut seen = shell.seen.lock().map_err(text)?;
    if !away {
        *seen = now;
    }
    Ok(*seen)
}

/// La mini que corresponde ahora, aunque el panel esté abierto o se haya movido.
fn mini_rect(window: &WebviewWindow, shell: &Shell, opened: Option<(Rect, Rect)>) -> Result<Rect> {
    let now = seen_rect(window, shell)?;
    Ok(match opened {
        Some((mini, panel)) => Rect { x: mini.x + now.x - panel.x, y: mini.y + now.y - panel.y, ..mini },
        None => now,
    })
}

#[tauri::command]
fn load_save(shell: State<Shell>) -> Result<Option<String>> {
    shell.save.load().map_err(text)
}

#[tauri::command]
fn write_save(window: WebviewWindow, shell: State<Shell>, contents: String) -> Result<()> {
    let mut json: serde_json::Value = serde_json::from_str(&contents).map_err(text)?;
    let (x, y) = match shell.strip.as_ref().filter(|s| s.is_docked()) {
        Some(strip) => strip.at()?,
        None => {
            let mini = mini_rect(&window, &shell, *shell.opened.lock().map_err(text)?)?;
            (mini.x, mini.y)
        }
    };
    json["window"] = serde_json::json!({ "x": x, "y": y });
    shell.save.write(&json.to_string()).map_err(text)
}

#[tauri::command]
fn quarantine_save(shell: State<Shell>) -> Result<()> {
    shell.save.quarantine().map_err(text)
}

#[tauri::command]
fn set_view(window: WebviewWindow, shell: State<Shell>, panel: bool) -> Result<()> {
    let mut opened = shell.opened.lock().map_err(text)?;
    if panel == opened.is_some() {
        return Ok(());
    }
    let monitor = window
        .current_monitor()
        .map_err(text)?
        .or(window.primary_monitor().map_err(text)?)
        .ok_or("No hay ningún monitor")?;
    let (area, scale) = (work_area(&monitor), monitor.scale_factor());
    if panel {
        let mini = window_rect(&window).map_err(text)?;
        let target = geometry::open_panel(mini, geometry::fit(scaled(shell.sizes[1], scale), area), area);
        place(&window, target).map_err(text)?;
        *opened = Some((mini, target));
    } else {
        let mini = mini_rect(&window, &shell, *opened)?;
        let (w, h) = scaled(shell.sizes[0], scale);
        place(&window, geometry::clamp(Rect { w, h, ..mini }, area)).map_err(text)?;
        *opened = None;
    }
    Ok(())
}

#[tauri::command]
fn start_drag(window: WebviewWindow) -> Result<()> {
    window.start_dragging().map_err(text)
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

/// Pide a la página que guarde. Si no responde en 2 segundos, cierra igual.
fn request_quit(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.eval("window.dispatchEvent(new Event('corner:quit'))");
    }
    let app = app.clone();
    thread::spawn(move || {
        thread::sleep(Duration::from_secs(2));
        app.exit(0);
    });
}

fn toggle(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let minimized = window.is_minimized().unwrap_or(false);
        let hide = window.is_visible().unwrap_or(false) && !minimized;
        let _ = if hide { window.hide() } else { window.show() };
        if minimized {
            let _ = window.unminimize();
        }
        tell_hidden(&window, hide);
    }
}

/// WebView2 no se entera de que su ventana se ocultó: sin esto seguiría dibujando.
fn tell_hidden(window: &WebviewWindow, hidden: bool) {
    let _ = window.eval(format!(
        "window.cornerHidden = {hidden}; window.dispatchEvent(new Event('corner:visibility'))"
    ));
}

fn saved_position(save: &SaveFile) -> Option<(i32, i32)> {
    let json: serde_json::Value = serde_json::from_str(&save.load().ok()??).ok()?;
    let axis = |k: &str| json["window"][k].as_i64().and_then(|v| i32::try_from(v).ok());
    Some((axis("x")?, axis("y")?))
}

/// Icono de la bandeja. `act` recibe «toggle», al hacer clic en él, y los `extra`.
fn build_tray(app: &tauri::App, extra: &[MenuItem<Wry>], act: fn(&AppHandle, &str)) -> tauri::Result<Menu<Wry>> {
    let show = MenuItem::with_id(app, "toggle", "Mostrar/Ocultar", true, None::<&str>)?;
    let exit = MenuItem::with_id(app, "quit", "Salir", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show])?;
    for item in extra {
        menu.append(item)?;
    }
    menu.append(&exit)?;
    let mut tray = TrayIconBuilder::new()
        .tooltip(app.package_info().name.clone())
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "quit" => request_quit(app),
            id => act(app, id),
        })
        .on_tray_icon_event(move |tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                act(tray.app_handle(), "toggle");
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(menu)
}

type Setup<T> = std::result::Result<T, Box<dyn std::error::Error>>;

/// Carpeta de datos, cerrojo, partida y dónde va la mini.
fn open_data(app: &tauri::App, mini: (f64, f64)) -> Setup<(PathBuf, File, SaveFile, Rect)> {
    // TESTGAMES_DATA_DIR permite probar sin tocar la partida real.
    let dir = match std::env::var_os("TESTGAMES_DATA_DIR") {
        Some(dir) => PathBuf::from(dir),
        None => app.path().app_data_dir()?,
    };
    fs::create_dir_all(&dir)?;
    let Some(lock) = save_file::lock_instance(&dir)? else {
        // Ya hay una abierta: dos a la vez se pisarían la partida.
        std::process::exit(0);
    };
    let save = SaveFile::new(&dir);

    let primary = app
        .primary_monitor()?
        .or(app.available_monitors()?.into_iter().next())
        .ok_or("No hay ningún monitor")?;
    let areas: Vec<Rect> = app.available_monitors()?.iter().map(work_area).collect();
    let saved = saved_position(&save);
    let mini = geometry::restore_mini(
        saved,
        scaled(mini, primary.scale_factor()),
        &areas,
        work_area(&primary),
    );
    Ok((dir, lock, save, mini))
}

fn window_builder<'a>(app: &'a tauri::App, dir: &Path) -> WebviewWindowBuilder<'a, Wry, tauri::App> {
    WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
        .title(app.package_info().name.clone())
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .maximizable(false)
        .always_on_top(true)
        .skip_taskbar(true)
        // Nace visible a propósito: con un `show()` posterior, tao ignora `focused(false)`
        // y le quita el foco al usuario. Es transparente hasta que carga, no parpadea.
        .focused(false)
        .data_directory(dir.join("webview"))
        .additional_browser_args(BROWSER_ARGS)
}

fn setup(app: &mut tauri::App) -> Setup<()> {
    let (dir, lock, save, mini) = open_data(app, MINI)?;
    app.manage(Shell { save, strip: None, sizes: [MINI, PANEL], opened: Mutex::new(None), seen: Mutex::new(mini), _lock: lock });
    let window = window_builder(app, &dir).inner_size(MINI.0, MINI.1).build()?;
    place(&window, mini)?;

    let handle = app.handle().clone();
    let watched = window.clone();
    let was_minimized = AtomicBool::new(false);
    window.on_window_event(move |event| match event {
        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            request_quit(&handle);
        }
        WindowEvent::Moved(_) => {
            let _ = seen_rect(&watched, &watched.state::<Shell>());
        }
        WindowEvent::Resized(_) => {
            let minimized = watched.is_minimized().unwrap_or(false);
            if was_minimized.swap(minimized, Ordering::Relaxed) != minimized {
                tell_hidden(&watched, minimized);
            }
        }
        _ => {}
    });
    build_tray(app, &[], |app, id| {
        if id == "toggle" {
            toggle(app);
        }
    })?;
    Ok(())
}

pub use strip::{run_object, run_strip, run_strip_focused, run_strip_live, run_strip_metered, run_strip_with, run_strip_with_startup, run_strip_with_startup_off};

pub fn run(context: tauri::Context) {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            load_save,
            write_save,
            quarantine_save,
            set_view,
            start_drag,
            quit
        ])
        .setup(|app| setup(app))
        .run(context)
        .expect("no se pudo iniciar la app");
}
