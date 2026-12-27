//! Qué programa se estaba usando en cada minuto, por su nombre. No lee títulos de ventana ni teclas.

use std::{
    collections::{BTreeMap, VecDeque},
    ffi::c_void,
    sync::Mutex,
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use tauri::{AppHandle, Manager, State};
use windows_sys::Win32::{
    Foundation::{CloseHandle, HWND},
    Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST},
    Storage::FileSystem::{GetFileVersionInfoSizeW, GetFileVersionInfoW, VerQueryValueW},
    System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION},
    UI::WindowsAndMessaging::{FindWindowExW, GetForegroundWindow, GetWindowThreadProcessId, IsZoomed},
};

use crate::{geometry::Rect, strip, usage};

/// Con menos segundos medidos, un minuto no dice nada.
const ENOUGH_S: u32 = 30;
/// Dos días de minutos, por si la página no los recoge.
const KEPT: usize = 2880;

/// Lo que se está usando en un segundo.
#[derive(Clone, Debug, PartialEq)]
pub struct Seen {
    pub app: String,
    pub full: bool,
}

/// El minuto desde 1970, sus segundos de uso y, por programa, los de ventana y los de pantalla completa.
pub type Minute = (u64, u32, Vec<(String, u32, u32)>);

/// Junta segundos en minutos. Los que el equipo pasó dormido no se cuentan ni se inventan.
#[derive(Default)]
pub struct FocusMeter {
    last: Option<u64>,
    sampled: u32,
    used: u32,
    apps: BTreeMap<String, (u32, u32)>,
    closed: VecDeque<Minute>,
}

impl FocusMeter {
    /// `now_s` son segundos desde 1970. `seen` es `None` si nadie usa el equipo; con un nombre vacío,
    /// se usa pero no en un programa: el escritorio, la barra de tareas.
    pub fn tick(&mut self, now_s: u64, seen: Option<Seen>) {
        // El hilo puede saltarse un segundo. Un hueco mayor es que el equipo durmió.
        let step = match self.last {
            Some(last) if last == now_s => return,
            Some(last) if last + 2 == now_s => 2,
            _ => 1,
        };
        if let Some(last) = self.last.filter(|last| last / 60 != now_s / 60) {
            self.close(last / 60);
        }
        self.last = Some(now_s);
        self.sampled += step;
        let Some(Seen { app, full }) = seen else { return };
        self.used += step;
        if !app.is_empty() {
            let (window, whole) = self.apps.entry(app).or_default();
            *(if full { whole } else { window }) += step;
        }
    }

    fn close(&mut self, minute: u64) {
        let sampled = std::mem::take(&mut self.sampled);
        let used = std::mem::take(&mut self.used);
        let apps = std::mem::take(&mut self.apps);
        if sampled < ENOUGH_S {
            return;
        }
        let whole = |s: u32| ((s * 60 + sampled / 2) / sampled).min(60);
        self.closed.push_back((minute, whole(used), apps.into_iter().map(|(app, (w, f))| (app, whole(w), whole(f))).collect()));
        if self.closed.len() > KEPT {
            self.closed.pop_front();
        }
    }

    pub fn take(&mut self) -> Vec<Minute> {
        self.closed.drain(..).collect()
    }
}

fn process_of(hwnd: HWND) -> u32 {
    let mut id = 0;
    unsafe { GetWindowThreadProcessId(hwnd, &mut id) };
    id
}

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain([0]).collect()
}

/// Las apps de la Tienda viven dentro de una ventana ajena: la suya es la de dentro.
fn owner_of(hwnd: HWND) -> u32 {
    let inner = unsafe { FindWindowExW(hwnd, std::ptr::null_mut(), wide("Windows.UI.Core.CoreWindow").as_ptr(), std::ptr::null()) };
    process_of(if inner.is_null() { hwnd } else { inner })
}

fn path_of(process: u32) -> Option<String> {
    let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, process) };
    if handle.is_null() {
        return None;
    }
    let mut path = [0u16; 1024];
    let mut length = path.len() as u32;
    let found = unsafe { QueryFullProcessImageNameW(handle, 0, path.as_mut_ptr(), &mut length) } != 0;
    unsafe { CloseHandle(handle) };
    found.then(|| String::from_utf16_lossy(&path[..length as usize]))
}

/// El nombre que enseña Windows, como «Visual Studio Code».
fn described(path: &str) -> Option<String> {
    let file = wide(path);
    let size = unsafe { GetFileVersionInfoSizeW(file.as_ptr(), std::ptr::null_mut()) };
    if size == 0 {
        return None;
    }
    let mut data = vec![0u8; size as usize];
    if unsafe { GetFileVersionInfoW(file.as_ptr(), 0, size, data.as_mut_ptr().cast()) } == 0 {
        return None;
    }
    let read = |key: &str| {
        let (mut at, mut length): (*mut c_void, u32) = (std::ptr::null_mut(), 0);
        let found = unsafe { VerQueryValueW(data.as_ptr().cast(), wide(key).as_ptr(), &mut at, &mut length) } != 0;
        (found && !at.is_null() && length > 0).then_some((at.cast::<u16>().cast_const(), length as usize))
    };
    // El idioma y la página de códigos del primer texto que traiga.
    let (pair, _) = read("\\VarFileInfo\\Translation")?;
    let (language, codepage) = unsafe { (*pair, *pair.add(1)) };
    let (name, length) = read(&format!("\\StringFileInfo\\{language:04x}{codepage:04x}\\FileDescription"))?;
    let name = String::from_utf16_lossy(unsafe { std::slice::from_raw_parts(name, length) });
    let name = name.trim_matches(|c: char| c == '\0' || c.is_whitespace());
    (!name.is_empty()).then(|| name.chars().take(60).collect())
}

fn name_of(path: &str) -> String {
    described(path).unwrap_or_else(|| {
        let file = path.rsplit('\\').next().unwrap_or(path);
        file.strip_suffix(".exe").or(file.strip_suffix(".EXE")).unwrap_or(file).into()
    })
}

fn fills_screen(hwnd: HWND) -> bool {
    let mut info: MONITORINFO = unsafe { std::mem::zeroed() };
    info.cbSize = size_of::<MONITORINFO>() as u32;
    if unsafe { GetMonitorInfoW(MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST), &mut info) } == 0 {
        return false;
    }
    let r = info.rcMonitor;
    let screen = Rect { x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top };
    strip::is_fullscreen(strip::rect_of(hwnd), screen, unsafe { IsZoomed(hwnd) } != 0)
}

/// Mira la ventana de delante. Recuerda el último programa para no abrir su archivo cada segundo.
#[derive(Default)]
pub struct Watcher {
    known: Option<(u32, String)>,
}

impl Watcher {
    fn look(&mut self) -> Option<Seen> {
        usage::in_use().then(|| self.front())
    }

    /// El programa de delante, aunque nadie esté tocando el equipo.
    pub fn front(&mut self) -> Seen {
        let nobody = Seen { app: String::new(), full: false };
        let front = unsafe { GetForegroundWindow() };
        if front.is_null() || !strip::is_user_app(front) {
            return nobody;
        }
        let process = owner_of(front);
        if self.known.as_ref().is_none_or(|(id, _)| *id != process) {
            self.known = path_of(process).map(|path| (process, name_of(&path)));
        }
        let Some((_, app)) = &self.known else { return nobody };
        Seen { app: app.clone(), full: fills_screen(front) }
    }
}

#[derive(Default)]
pub struct Focus(Mutex<FocusMeter>);

/// Mide una vez por segundo mientras dure la app, aunque la ventana esté escondida.
pub fn start(app: AppHandle) {
    thread::spawn(move || {
        let mut watcher = Watcher::default();
        loop {
            let seen = watcher.look();
            if let (Ok(now), Ok(mut meter)) = (SystemTime::now().duration_since(UNIX_EPOCH), app.state::<Focus>().0.lock()) {
                meter.tick(now.as_secs(), seen);
            }
            thread::sleep(Duration::from_secs(1));
        }
    });
}

/// Vacía en los juegos que no miden.
#[tauri::command]
pub fn take_focus(focus: State<Focus>) -> crate::Result<Vec<Minute>> {
    Ok(focus.0.lock().map_err(crate::text)?.take())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn on(app: &str) -> Option<Seen> {
        Some(Seen { app: app.into(), full: false })
    }
    fn run(meter: &mut FocusMeter, from: u64, seconds: u64, seen: impl Fn(u64) -> Option<Seen>) {
        (from..from + seconds).for_each(|s| meter.tick(s, seen(s)));
    }

    #[test]
    fn a_minute_is_split_between_the_programs_used() {
        let mut m = FocusMeter::default();
        run(&mut m, 600, 60, |s| if s < 640 { on("Código") } else { on("Correo") });
        assert!(m.take().is_empty());
        m.tick(660, None);
        assert_eq!(m.take(), vec![(10, 60, vec![("Correo".into(), 20, 0), ("Código".into(), 40, 0)])]);
        assert!(m.take().is_empty());
    }

    #[test]
    fn fullscreen_is_counted_apart() {
        let mut m = FocusMeter::default();
        run(&mut m, 600, 61, |s| Some(Seen { app: "Vídeo".into(), full: s >= 615 }));
        assert_eq!(m.take(), vec![(10, 60, vec![("Vídeo".into(), 15, 45)])]);
    }

    #[test]
    fn the_desktop_is_use_but_no_program() {
        let mut m = FocusMeter::default();
        run(&mut m, 600, 61, |s| if s < 630 { on("") } else { None });
        assert_eq!(m.take(), vec![(10, 30, vec![])]);
    }

    #[test]
    fn a_skipped_second_still_counts() {
        let mut m = FocusMeter::default();
        (600..=660).step_by(2).for_each(|s| m.tick(s, on("Código")));
        assert_eq!(m.take(), vec![(10, 60, vec![("Código".into(), 60, 0)])]);
    }

    #[test]
    fn a_half_measured_minute_is_scaled_or_dropped() {
        let mut m = FocusMeter::default();
        run(&mut m, 640, 21, |_| on("Código"));
        assert!(m.take().is_empty());
        let mut m = FocusMeter::default();
        run(&mut m, 630, 31, |s| if s < 645 { on("Código") } else { None });
        assert_eq!(m.take(), vec![(10, 30, vec![("Código".into(), 30, 0)])]);
    }

    #[test]
    fn sleeping_invents_nothing() {
        let mut m = FocusMeter::default();
        run(&mut m, 600, 60, |_| on("Código"));
        run(&mut m, 7800, 61, |_| None);
        assert_eq!(m.take(), vec![(10, 60, vec![("Código".into(), 60, 0)]), (130, 0, vec![])]);
    }

    #[test]
    fn it_keeps_two_days_at_most() {
        let mut m = FocusMeter::default();
        run(&mut m, 0, 2900 * 60 + 1, |_| None);
        let kept = m.take();
        assert_eq!((kept.len(), kept[0].0), (2880, 20));
    }

    #[test]
    fn a_real_program_has_the_name_windows_shows() {
        let path = path_of(std::process::id()).unwrap();
        assert!(path.to_lowercase().ends_with(".exe"));
        // Las pruebas no llevan descripción: queda el nombre del archivo.
        assert!(!name_of(&path).to_lowercase().ends_with(".exe"));
        let explorer = format!("{}\\explorer.exe", std::env::var("WINDIR").unwrap());
        assert!(described(&explorer).unwrap().len() > 3);
        assert_eq!(described("C:\\no\\existe.exe"), None);
        assert_eq!(name_of("C:\\no\\existe.exe"), "existe");
    }
}
