//! Juegos sin ventana: siempre encima, sin foco, y solo reciben el ratón donde hay dibujo.
//! O una franja al pie de la pantalla, o un objeto suelto que se mueve y se abre.

use std::{
    fs::File,
    sync::{
        atomic::{AtomicBool, AtomicIsize, Ordering::Relaxed},
        Mutex,
    },
    thread,
    time::{Duration, Instant},
};

use tauri::{menu::MenuItem, AppHandle, Manager, Monitor, State, WebviewWindow};
use windows_sys::Win32::{
    Foundation::{HWND, POINT, RECT},
    UI::{Input::KeyboardAndMouse::*, WindowsAndMessaging::*},
};

use crate::{
    build_tray, focus, geometry, open_data, place, request_quit, scaled, seen_rect, startup, tell_hidden, text, trail, turns, usage, window_builder, work_area, Rect, Result, SaveFile, Setup, Shell, Sizes, BROWSER_ARGS,
    MINI, PANEL,
};

/// Dónde hay algo dibujado, en píxeles CSS de la ventana.
#[derive(Clone, Debug, Default)]
pub struct Hits {
    /// Altura a la que empieza el dibujo en cada columna de `step` píxeles.
    pub skyline: Vec<f64>,
    pub step: f64,
    /// Lo que flota por encima: x, y, ancho y alto.
    pub rects: Vec<[f64; 4]>,
}

impl Hits {
    pub fn hit(&self, x: f64, y: f64) -> bool {
        let column = (x / self.step).max(0.0) as usize;
        self.skyline.get(column).or(self.skyline.last()).is_some_and(|top| y >= *top)
            || self.rects.iter().any(|[l, t, w, h]| x >= *l && x < l + w && y >= *t && y < t + h)
    }
}

/// Una ventana maximizada no cuenta: con la barra oculta mide lo mismo que la pantalla.
pub fn is_fullscreen(window: Rect, monitor: Rect, zoomed: bool) -> bool {
    !zoomed
        && window.x <= monitor.x
        && window.y <= monitor.y
        && window.x + window.w >= monitor.x + monitor.w
        && window.y + window.h >= monitor.y + monitor.h
}

/// Partes de Windows que ocupan toda la pantalla sin ser una app: escritorio, barra, inicio y Alt+Tab.
const SYSTEM: [&str; 10] = [
    "Progman",
    "WorkerW",
    "Shell_TrayWnd",
    "Shell_SecondaryTrayWnd",
    "Windows.UI.Core.CoreWindow",
    "XamlExplorerHostIslandWindow",
    "MultitaskingViewFrame",
    "ForegroundStaging",
    // El panel de iconos ocultos de la bandeja: Windows 11 y anteriores.
    "TopLevelWindowForOverflowXamlIsland",
    "NotifyIconOverflowWindow",
];

const TASKBARS: [&str; 2] = ["Shell_TrayWnd", "Shell_SecondaryTrayWnd"];

/// ¿Es una app del usuario, a la que devolver el foco? El menú de la bandeja usa una ventana propia y oculta.
fn had_focus(own: bool, visible: bool, class: &str) -> bool {
    !own && visible && !SYSTEM.contains(&class)
}

/// La ventana que tapa el monitor de la franja, aunque el foco pase a una app de otro monitor. 0 si no hay.
fn next_cover(cover: isize, front: isize, covers: bool, here: bool) -> isize {
    match (covers, here) {
        (true, _) => front,
        (false, true) => 0,
        (false, false) => cover,
    }
}

/// La última barra de tareas entre las ventanas que la franja tiene debajo.
fn bar_below<S: AsRef<str>>(under: impl Iterator<Item = (isize, S)>) -> Option<isize> {
    under.filter(|(_, class)| TASKBARS.contains(&class.as_ref())).last().map(|(bar, _)| bar)
}

/// Las dos van siempre encima, y entre ellas manda la última que subió: sin esto, una barra
/// que se oculta sola saldría por detrás de la franja y no se podría usar.
fn stay_behind_taskbar(hwnd: HWND) {
    let on_top = |w: &HWND| unsafe { GetWindowLongPtrW(*w, GWL_EXSTYLE) } as u32 & WS_EX_TOPMOST != 0;
    let next = |w: &HWND| Some(unsafe { GetWindow(*w, GW_HWNDNEXT) }).filter(|w| !w.is_null());
    let under = std::iter::successors(next(&hwnd), next).take_while(on_top);
    if let Some(bar) = bar_below(under.map(|w| (w as isize, class_of(w)))) {
        unsafe { SetWindowPos(hwnd, bar as HWND, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE) };
    }
}

pub struct Strip {
    /// Alto de la franja en píxeles CSS. `None` en un objeto suelto, que va donde lo dejan.
    height: Option<f64>,
    hits: Mutex<Hits>,
    /// Punto que elige el monitor: la esquina donde estaba la mini.
    at: Mutex<(i32, i32)>,
    /// El usuario la escondió desde la bandeja.
    hidden: AtomicBool,
    /// Con el álbum abierto acepta el teclado.
    focusable: AtomicBool,
    /// La última app que tuvo el foco, para devolvérselo.
    app: AtomicIsize,
}

impl Strip {
    pub fn at(&self) -> Result<(i32, i32)> {
        Ok(*self.at.lock().map_err(text)?)
    }

    pub fn is_docked(&self) -> bool {
        self.height.is_some()
    }

    fn new(height: Option<f64>, mini: Rect) -> Self {
        Strip {
            height,
            hits: Mutex::default(),
            at: Mutex::new((mini.x, mini.y)),
            hidden: AtomicBool::new(false),
            focusable: AtomicBool::new(false),
            app: AtomicIsize::new(0),
        }
    }

    /// El monitor donde va, o el principal si ya no está.
    fn monitor(&self, window: &WebviewWindow) -> Option<Monitor> {
        if !self.is_docked() {
            return window.current_monitor().ok()?.or(window.primary_monitor().ok()?);
        }
        let (x, y) = self.at().ok()?;
        let (w, h) = (MINI.0 as i32, MINI.1 as i32);
        let monitors = window.available_monitors().ok()?;
        let center = Rect { x, y, w, h }.center();
        let found = monitors.into_iter().find(|m| bounds(m).contains(center));
        found.or(window.primary_monitor().ok()?)
    }
}

fn bounds(monitor: &Monitor) -> Rect {
    let (p, s) = (monitor.position(), monitor.size());
    Rect { x: p.x, y: p.y, w: s.width as i32, h: s.height as i32 }
}

fn handle(window: &WebviewWindow) -> HWND {
    window.hwnd().map_or(std::ptr::null_mut(), |h| h.0 as HWND)
}

pub fn rect_of(hwnd: HWND) -> Rect {
    let mut r = RECT { left: 0, top: 0, right: 0, bottom: 0 };
    unsafe { GetWindowRect(hwnd, &mut r) };
    Rect { x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top }
}

fn is_own(hwnd: HWND) -> bool {
    let mut process = 0;
    unsafe { GetWindowThreadProcessId(hwnd, &mut process) };
    process == std::process::id()
}

/// ¿Es la ventana de un programa del usuario? Ni partes de Windows ni otra franja.
pub fn is_user_app(hwnd: HWND) -> bool {
    had_focus(is_own(hwnd), unsafe { IsWindowVisible(hwnd) } != 0, &class_of(hwnd)) && !turns::strips().contains(&hwnd)
}

fn class_of(hwnd: HWND) -> String {
    let mut name = [0u16; 64];
    let length = unsafe { GetClassNameW(hwnd, name.as_mut_ptr(), name.len() as i32) };
    String::from_utf16_lossy(&name[..length.max(0) as usize])
}

/// Cambia los estilos a mano: `tao` volvería a mostrar la ventana, y con eso le quita el foco a otra.
fn set_style(hwnd: HWND, takes_mouse: bool, takes_focus: bool) {
    unsafe {
        let old = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) as u32;
        let mut new = old | WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_NOACTIVATE;
        if takes_mouse {
            new &= !WS_EX_TRANSPARENT;
        }
        if takes_focus {
            new &= !WS_EX_NOACTIVATE;
        }
        if new != old {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, new as isize);
        }
        if old & WS_EX_LAYERED == 0 {
            SetLayeredWindowAttributes(hwnd, 0, 255, LWA_ALPHA);
        }
    }
}

fn button_down() -> bool {
    [VK_LBUTTON, VK_RBUTTON].iter().any(|key| unsafe { GetAsyncKeyState(*key as i32) } < 0)
}

/// Vigila el cursor, el monitor, de quién es el turno y si hay algo a pantalla completa.
fn watch(app: AppHandle) {
    let Some(window) = app.get_webview_window("main") else { return };
    let hwnd = handle(&window);
    let shell = app.state::<Shell>();
    let Some(strip) = &shell.strip else { return };
    let mut checked = Instant::now() - Duration::from_secs(9);
    let (mut told, mut last) = (Instant::now(), (f64::MIN, f64::MIN));
    let (mut scale, mut takes_mouse, mut shown, mut cover) = (1.0, false, true, 0);
    let (mut covered, mut strips) = (false, Vec::new());
    loop {
        if checked.elapsed() >= Duration::from_millis(700) {
            checked = Instant::now();
            if strip.is_docked() {
                strips = turns::strips();
            }
            let front = unsafe { GetForegroundWindow() };
            // Otra franja no cuenta: al devolverle el foco podría estar ya escondida.
            let user_app = !front.is_null()
                && !strips.contains(&front)
                && had_focus(is_own(front), unsafe { IsWindowVisible(front) } != 0, &class_of(front));
            if user_app {
                strip.app.store(front as isize, Relaxed);
            }
            // Si algo la minimizó, vuelve al usar una app y no antes: si apareciera sobre el
            // escritorio, Windows ya no sabría restaurar las demás. Win+D no la minimiza.
            if shown && user_app && strip.is_docked() {
                unminimize(&window);
            }
            if let Some(monitor) = strip.monitor(&window) {
                scale = monitor.scale_factor();
                if let Some(height) = strip.height {
                    let target = geometry::strip(bounds(&monitor), work_area(&monitor), scaled((0.0, height), scale).1);
                    if rect_of(hwnd) != target {
                        let _ = place(&window, target);
                    }
                    stay_behind_taskbar(hwnd);
                }
                let screen = bounds(&monitor);
                let covers = |w: HWND| is_fullscreen(rect_of(w), screen, unsafe { IsZoomed(w) } != 0);
                if user_app {
                    cover = next_cover(cover, front as isize, covers(front), screen.contains(rect_of(front).center()));
                }
                let over = cover as HWND;
                let stands = cover != 0 && unsafe { IsWindowVisible(over) != 0 && IsIconic(over) == 0 } && covers(over);
                // Con la bandeja o la propia franja delante se ve: es que la están llamando.
                covered = stands && user_app;
            }
        }
        // En cada vuelta: al cambiar de turno, una se va cuando entra la otra.
        let show = !covered && !strip.hidden.load(Relaxed) && turns::has(hwnd, &strips);
        if show != shown {
            shown = show;
            unsafe { ShowWindow(hwnd, if show { SW_SHOWNOACTIVATE } else { SW_HIDE }) };
            tell_hidden(&window, !show);
        }
        let mut near = false;
        if shown {
            let mut cursor = POINT { x: 0, y: 0 };
            unsafe { GetCursorPos(&mut cursor) };
            let r = rect_of(hwnd);
            let (x, y) = (f64::from(cursor.x - r.x) / scale, f64::from(cursor.y - r.y) / scale);
            near = y > 0.0 && cursor.x >= r.x && cursor.x < r.x + r.w && cursor.y < r.y + r.h;
            // Con un botón pulsado no cambia de manos: ni se suelta un mono ni se corta una selección.
            if !button_down() {
                takes_mouse = near && strip.hits.lock().is_ok_and(|h| h.hit(x, y));
            }
            set_style(hwnd, takes_mouse, strip.focusable.load(Relaxed));
            if told.elapsed() >= Duration::from_millis(100) && (x - last.0).hypot(y - last.1) >= 4.0 {
                (told, last) = (Instant::now(), (x, y));
                let _ = window.eval(format!(
                    "window.dispatchEvent(new CustomEvent('corner:cursor', {{ detail: {{ x: {x:.0}, y: {y:.0} }} }}))"
                ));
            }
        }
        thread::sleep(Duration::from_millis(if near { 16 } else { 33 }));
    }
}

#[tauri::command]
fn set_hits(shell: State<Shell>, skyline: Vec<f64>, step: f64, rects: Vec<[f64; 4]>) -> Result<()> {
    let strip = shell.strip.as_ref().ok_or("No hay franja")?;
    *strip.hits.lock().map_err(text)? = Hits { skyline, step, rects };
    Ok(())
}

/// Con `on` la franja recibe el teclado; sin él, vuelve a la app que lo tenía.
#[tauri::command]
fn set_focusable(window: WebviewWindow, shell: State<Shell>, on: bool) -> Result<()> {
    let strip = shell.strip.as_ref().ok_or("No hay franja")?;
    if strip.focusable.swap(on, Relaxed) == on {
        return Ok(());
    }
    let hwnd = handle(&window);
    if on {
        set_style(hwnd, true, true);
        window.set_focus().map_err(text)?;
    } else {
        let app = strip.app.load(Relaxed) as HWND;
        if unsafe { GetForegroundWindow() } == hwnd && !app.is_null() {
            unsafe { SetForegroundWindow(app) };
        }
    }
    Ok(())
}

/// Sin botón en la barra, minimizada no habría forma de recuperarla. Dice si lo estaba.
fn unminimize(window: &WebviewWindow) -> bool {
    let hwnd = handle(window);
    let minimized = unsafe { IsIconic(hwnd) } != 0;
    if minimized {
        unsafe { ShowWindow(hwnd, SW_SHOWNOACTIVATE) };
    }
    minimized
}

fn with_strip(app: &AppHandle, act: impl FnOnce(&Strip)) {
    if let Some(strip) = &app.state::<Shell>().strip {
        act(strip);
    }
}

fn next_monitor(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else { return };
    with_strip(app, |strip| {
        let (Some(now), Ok(all)) = (strip.monitor(&window), window.available_monitors()) else { return };
        let index = all.iter().position(|m| m.position() == now.position()).unwrap_or(0);
        let next = &all[(index + 1) % all.len()];
        let corner = geometry::default_mini(scaled(MINI, next.scale_factor()), work_area(next));
        if let Ok(mut at) = strip.at.lock() {
            *at = (corner.x, corner.y);
        }
        turns::take(handle(&window));
    });
}

/// Un clic en la bandeja: la que espera pide el turno, y la que ya lo tiene se esconde o vuelve.
fn toggle(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else { return };
    let hwnd = handle(&window);
    let waiting = !turns::has(hwnd, &turns::strips());
    let minimized = unminimize(&window);
    with_strip(app, |strip| {
        if waiting {
            turns::take(hwnd);
            strip.hidden.store(false, Relaxed);
        } else if !minimized {
            strip.hidden.fetch_xor(true, Relaxed);
        }
    });
}

fn setup(app: &mut tauri::App, height: f64, open: &str, at_startup: Option<bool>) -> Setup<()> {
    let (dir, lock, save, mini): (_, File, SaveFile, Rect) = open_data(app, MINI)?;
    let strip = Strip::new(Some(height), mini);
    app.manage(Shell { save, strip: Some(strip), sizes: [MINI, PANEL], opened: Mutex::new(None), seen: Mutex::new(mini), _lock: lock });
    // La franja dibuja sin parar: con menos sitio para basura, V8 la recoge antes y ahorra unos 25 MB.
    let args = format!("{BROWSER_ARGS} --js-flags=--max-semi-space-size=2");
    let window = window_builder(app, &dir).additional_browser_args(&args).inner_size(600.0, height).focusable(false).build()?;
    set_style(handle(&window), false, false);
    turns::take(handle(&window));

    let closing = app.handle().clone();
    window.on_window_event(move |event| {
        if let tauri::WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            request_quit(&closing);
        }
    });
    let album = MenuItem::with_id(app, "album", open, true, None::<&str>)?;
    let other = MenuItem::with_id(app, "monitor", "Pasar a la otra pantalla", true, None::<&str>)?;
    let several = app.available_monitors()?.len() > 1;
    let extra = if several { vec![album, other] } else { vec![album] };
    let menu = build_tray(app, &extra, |app, id| match id {
        "toggle" => toggle(app),
        "album" => {
            with_strip(app, |s| s.hidden.store(false, Relaxed));
            if let Some(window) = app.get_webview_window("main") {
                turns::take(handle(&window));
                unminimize(&window);
                let _ = window.eval("window.dispatchEvent(new Event('corner:album'))");
            }
        }
        "monitor" => next_monitor(app),
        _ => {}
    })?;
    if let Some(by_default) = at_startup {
        startup::add_to(app, &menu, &dir, by_default)?;
    }
    let app = app.handle().clone();
    thread::spawn(move || watch(app));
    Ok(())
}

fn setup_object(app: &mut tauri::App, sizes: Sizes, open: &str) -> Setup<()> {
    let (dir, lock, save, mini): (_, File, SaveFile, Rect) = open_data(app, sizes[0])?;
    let strip = Strip::new(None, mini);
    app.manage(Shell { save, strip: Some(strip), sizes, opened: Mutex::new(None), seen: Mutex::new(mini), _lock: lock });
    let window = window_builder(app, &dir).inner_size(sizes[0].0, sizes[0].1).focusable(false).build()?;
    set_style(handle(&window), false, false);
    place(&window, mini)?;

    let watched = window.clone();
    window.on_window_event(move |event| match event {
        tauri::WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            request_quit(watched.app_handle());
        }
        tauri::WindowEvent::Moved(_) => _ = seen_rect(&watched, &watched.state::<Shell>()),
        _ => {}
    });
    let open = MenuItem::with_id(app, "open", open, true, None::<&str>)?;
    build_tray(app, &[open], |app, id| {
        let Some(window) = app.get_webview_window("main") else { return };
        let minimized = unminimize(&window);
        match id {
            "toggle" if !minimized => with_strip(app, |s| _ = s.hidden.fetch_xor(true, Relaxed)),
            "open" => {
                with_strip(app, |s| s.hidden.store(false, Relaxed));
                let _ = window.eval("window.dispatchEvent(new Event('corner:album'))");
            }
            _ => {}
        }
    })?;
    let app = app.handle().clone();
    thread::spawn(move || watch(app));
    Ok(())
}

/// Un objeto suelto: `sizes` son recogido y abierto, en píxeles CSS, y `open` el texto que lo abre desde la bandeja.
pub fn run_object(context: tauri::Context, sizes: [(f64, f64); 2], open: &'static str) {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            crate::load_save,
            crate::write_save,
            crate::quarantine_save,
            crate::set_view,
            crate::start_drag,
            crate::quit,
            set_hits,
            set_focusable
        ])
        .setup(move |app| setup_object(app, sizes, open))
        .run(context)
        .expect("no se pudo iniciar la app");
}

/// Un juego que vive en una franja de `height` píxeles CSS al pie de la pantalla.
pub fn run_strip(context: tauri::Context, height: f64) {
    run_strip_with(context, height, "Abrir álbum");
}

/// Como `run_strip`, con otro texto en la bandeja para lo que se abre.
pub fn run_strip_with(context: tauri::Context, height: f64, open: &'static str) {
    launch(context, height, open, None, None);
}

/// Como `run_strip_with`, y además se abre con Windows. Se quita desde la bandeja.
pub fn run_strip_with_startup(context: tauri::Context, height: f64, open: &'static str) {
    launch(context, height, open, Some(true), None);
}

/// Como `run_strip`, con la casilla «Abrir con Windows» en la bandeja, apagada hasta que el usuario la marque.
pub fn run_strip_with_startup_off(context: tauri::Context, height: f64) {
    launch(context, height, "Abrir álbum", Some(false), None);
}

/// Como `run_strip_with_startup`, y además mide cuánto se usa el equipo: ver `usage.rs`.
pub fn run_strip_metered(context: tauri::Context, height: f64, open: &'static str) {
    launch(context, height, open, Some(true), Some(usage::start));
}

/// Como `run_strip_with_startup_off`, y además mide en qué programa se usa el equipo: ver `focus.rs`.
pub fn run_strip_focused(context: tauri::Context, height: f64, open: &'static str) {
    launch(context, height, open, Some(false), Some(focus::start));
}

/// Como `run_strip_with_startup_off`, y además dice qué programa está delante segundo a segundo: ver `trail.rs`.
pub fn run_strip_live(context: tauri::Context, height: f64, open: &'static str) {
    launch(context, height, open, Some(false), Some(trail::start));
}

/// `at_startup`: sin casilla «Abrir con Windows», o con ella y si viene marcada. `measure` arranca lo que se mida.
fn launch(context: tauri::Context, height: f64, open: &'static str, at_startup: Option<bool>, measure: Option<fn(AppHandle)>) {
    tauri::Builder::default()
        .manage(usage::Usage::default())
        .manage(focus::Focus::default())
        .manage(trail::Live::default())
        .invoke_handler(tauri::generate_handler![
            crate::load_save,
            crate::write_save,
            crate::quarantine_save,
            crate::quit,
            usage::take_minutes,
            focus::take_focus,
            trail::take_trail,
            set_hits,
            set_focusable
        ])
        .setup(move |app| {
            setup(app, height, open, at_startup)?;
            if let Some(measure) = measure {
                measure(app.handle().clone());
            }
            Ok(())
        })
        .run(context)
        .expect("no se pudo iniciar la app");
}

#[cfg(test)]
mod tests {
    use super::*;

    const SCREEN: Rect = Rect { x: 0, y: 0, w: 1920, h: 1080 };

    #[test]
    fn clicks_only_land_where_something_is_drawn() {
        let hits = Hits { skyline: vec![380.0, 370.0], step: 16.0, rects: vec![[100.0, 200.0, 50.0, 20.0]] };
        assert!(hits.hit(4.0, 380.0) && !hits.hit(4.0, 379.0));
        assert!(hits.hit(20.0, 371.0));
        assert!(hits.hit(120.0, 210.0) && !hits.hit(151.0, 210.0));
        // Más allá de la última columna vale la última.
        assert!(hits.hit(500.0, 370.0) && !hits.hit(500.0, 300.0));
        // Antes de que la página diga nada, todo pasa.
        assert!(!Hits::default().hit(10.0, 499.0));
    }

    #[test]
    fn focus_goes_back_only_to_the_app_that_had_it() {
        assert!(had_focus(false, true, "Notepad"));
        // El menú de la bandeja pone delante una ventana oculta de la propia app.
        assert!(!had_focus(true, false, "tray_icon_app"));
        assert!(!had_focus(true, true, "Tauri Window"));
        assert!(!had_focus(false, false, "Notepad"));
        assert!(!had_focus(false, true, "Shell_TrayWnd"));
        // El panel de iconos ocultos de Windows 11, y el de antes.
        assert!(!had_focus(false, true, "TopLevelWindowForOverflowXamlIsland"));
        assert!(!had_focus(false, true, "NotifyIconOverflowWindow"));
    }

    #[test]
    fn the_strip_stays_behind_the_taskbar() {
        let (note, bar, other) = ((3, "Notepad"), (5, "Shell_TrayWnd"), (6, "Shell_SecondaryTrayWnd"));
        // La barra está debajo de la franja: hay que pasar detrás de ella.
        assert_eq!(bar_below([note, bar, note].into_iter()), Some(5));
        // Con dos monitores hay dos barras: detrás de la última.
        assert_eq!(bar_below([bar, note, other].into_iter()), Some(6));
        assert_eq!(bar_below([note].into_iter()), None);
    }

    #[test]
    fn a_video_keeps_the_strip_hidden_from_the_other_monitor() {
        let (video, chat) = (7, 9);
        assert_eq!(next_cover(0, video, true, true), video);
        // Clic en una app del otro monitor: el vídeo sigue tapando este.
        assert_eq!(next_cover(video, chat, false, false), video);
        // Otra ventana encima del vídeo: ya no manda él.
        assert_eq!(next_cover(video, chat, false, true), 0);
        assert_eq!(next_cover(video, chat, true, true), chat);
    }

    #[test]
    fn only_real_fullscreen_hides_the_strip() {
        assert!(is_fullscreen(SCREEN, SCREEN, false));
        // Maximizada con la barra oculta mide lo mismo, pero no es pantalla completa.
        assert!(!is_fullscreen(SCREEN, SCREEN, true));
        assert!(!is_fullscreen(Rect { x: -8, y: -8, w: 1936, h: 1096 }, SCREEN, true));
        assert!(!is_fullscreen(Rect { h: 1000, ..SCREEN }, SCREEN, false));
        assert!(!is_fullscreen(SCREEN, Rect { x: 1920, ..SCREEN }, false));
    }
}
