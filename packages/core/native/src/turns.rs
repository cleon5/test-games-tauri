//! Las franjas se turnan: cada juego es un proceso, y de los que comparten monitor solo se ve
//! el último que se pidió.

use windows_sys::{
    core::{w, BOOL, PCWSTR},
    Win32::{
        Foundation::{HWND, LPARAM},
        Graphics::Gdi::{MonitorFromWindow, MONITOR_DEFAULTTONEAREST},
        UI::WindowsAndMessaging::{EnumWindows, GetPropW, SetPropW},
    },
};

/// Va escrito en la ventana: lo leen los demás juegos y, si uno se cierra de golpe, se va con ella.
const TURN: PCWSTR = w!("testgames.turno");

/// 0 si la ventana no es una franja o ya no existe.
fn turn_of(hwnd: HWND) -> isize {
    unsafe { GetPropW(hwnd, TURN) as isize }
}

/// Las franjas abiertas, también las escondidas.
pub fn strips() -> Vec<HWND> {
    unsafe extern "system" fn add(hwnd: HWND, found: LPARAM) -> BOOL {
        if turn_of(hwnd) != 0 {
            unsafe { (*(found as *mut Vec<HWND>)).push(hwnd) };
        }
        1
    }
    let mut found: Vec<HWND> = Vec::new();
    unsafe { EnumWindows(Some(add), &raw mut found as LPARAM) };
    found
}

/// Pide el turno: las demás se esconden al verlo.
pub fn take(hwnd: HWND) {
    let last = strips().into_iter().map(turn_of).max().unwrap_or(0);
    unsafe { SetPropW(hwnd, TURN, (last + 1) as _) };
}

/// ¿Le toca verse, entre estas franjas?
pub fn has(hwnd: HWND, strips: &[HWND]) -> bool {
    let monitor = |w| unsafe { MonitorFromWindow(w, MONITOR_DEFAULTTONEAREST) };
    let here = monitor(hwnd);
    let others = strips.iter().filter(|w| **w != hwnd && monitor(**w) == here);
    leads((turn_of(hwnd), hwnd as isize), others.map(|w| (turn_of(*w), *w as isize)))
}

/// Turno y ventana. Dos que se abren a la vez empatan: entonces decide la ventana.
fn leads(own: (isize, isize), mut others: impl Iterator<Item = (isize, isize)>) -> bool {
    others.all(|other| other < own)
}

#[cfg(test)]
mod tests {
    use super::*;
    use windows_sys::Win32::UI::WindowsAndMessaging::{CreateWindowExW, DestroyWindow, WS_POPUP};

    #[test]
    fn only_the_last_one_called_is_seen() {
        let (monos, birds, mug) = ((1, 70), (2, 40), (3, 50));
        assert!(leads(mug, [monos, birds].into_iter()));
        assert!(!leads(monos, [birds, mug].into_iter()));
        // Sola en su monitor, siempre se ve.
        assert!(leads(monos, [].into_iter()));
        // Empatadas, una y solo una.
        let twin = (1, 71);
        assert!(leads(twin, [monos].into_iter()) && !leads(monos, [twin].into_iter()));
    }

    #[test]
    fn closing_a_strip_gives_the_turn_back() {
        let hidden = || unsafe {
            let none = std::ptr::null_mut();
            CreateWindowExW(0, w!("STATIC"), w!(""), WS_POPUP, 0, 0, 9, 9, none, none, none, std::ptr::null())
        };
        let (first, second) = (hidden(), hidden());
        take(first);
        take(second);
        let both = strips();
        assert!(both.contains(&first) && both.contains(&second));
        assert!(has(second, &both) && !has(first, &both));
        take(first);
        assert!(has(first, &both) && !has(second, &both));
        // Aunque la lista sea de antes de cerrarla.
        unsafe { DestroyWindow(first) };
        assert!(has(second, &both) && !strips().contains(&first));
        unsafe { DestroyWindow(second) };
    }
}
