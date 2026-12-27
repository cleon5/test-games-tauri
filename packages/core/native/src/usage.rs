//! Cuántos segundos de cada minuto se usó el equipo. No sabe qué teclas, ni en qué programa.

use std::{
    collections::VecDeque,
    sync::Mutex,
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use tauri::{AppHandle, Manager, State};
use windows_sys::Win32::{
    System::SystemInformation::GetTickCount,
    UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO},
};

/// Un segundo cuenta como usado si la última entrada fue hace menos de esto.
const MARGIN_MS: u32 = 3000;
/// Con menos segundos medidos, un minuto no dice nada.
const ENOUGH_S: u32 = 30;
/// Dos días de minutos, por si la página no los recoge.
const KEPT: usize = 2880;

/// Junta segundos en minutos. Los que el equipo pasó dormido no se cuentan ni se inventan.
#[derive(Default)]
pub struct Meter {
    last: Option<u64>,
    sampled: u32,
    used: u32,
    closed: VecDeque<(u64, u8)>,
}

impl Meter {
    /// `now_s` son segundos desde 1970.
    pub fn tick(&mut self, now_s: u64, used: bool) {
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
        self.used += if used { step } else { 0 };
    }

    fn close(&mut self, minute: u64) {
        if self.sampled >= ENOUGH_S {
            let seconds = (self.used * 60 + self.sampled / 2) / self.sampled;
            self.closed.push_back((minute, seconds.min(60) as u8));
            if self.closed.len() > KEPT {
                self.closed.pop_front();
            }
        }
        (self.sampled, self.used) = (0, 0);
    }

    /// Los minutos terminados: cuál, desde 1970, y sus segundos de uso.
    pub fn take(&mut self) -> Vec<(u64, u8)> {
        self.closed.drain(..).collect()
    }
}

/// Las dos horas vienen del contador de Windows, que vuelve a cero cada 49 días.
fn was_used(now_ms: u32, last_input_ms: u32) -> bool {
    now_ms.wrapping_sub(last_input_ms) < MARGIN_MS
}

pub fn in_use() -> bool {
    let mut info = LASTINPUTINFO { cbSize: size_of::<LASTINPUTINFO>() as u32, dwTime: 0 };
    unsafe { GetLastInputInfo(&mut info) != 0 && was_used(GetTickCount(), info.dwTime) }
}

/// Milisegundos desde la última tecla o el último gesto del ratón.
pub fn idle_ms() -> Option<u32> {
    let mut info = LASTINPUTINFO { cbSize: size_of::<LASTINPUTINFO>() as u32, dwTime: 0 };
    unsafe { (GetLastInputInfo(&mut info) != 0).then(|| GetTickCount().wrapping_sub(info.dwTime)) }
}

#[derive(Default)]
pub struct Usage(Mutex<Meter>);

/// Mide una vez por segundo mientras dure la app, aunque la ventana esté escondida.
pub fn start(app: AppHandle) {
    thread::spawn(move || loop {
        if let (Ok(now), Ok(mut meter)) = (SystemTime::now().duration_since(UNIX_EPOCH), app.state::<Usage>().0.lock()) {
            meter.tick(now.as_secs(), in_use());
        }
        thread::sleep(Duration::from_secs(1));
    });
}

/// Vacía en los juegos que no miden.
#[tauri::command]
pub fn take_minutes(usage: State<Usage>) -> crate::Result<Vec<(u64, u8)>> {
    Ok(usage.0.lock().map_err(crate::text)?.take())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(meter: &mut Meter, from: u64, seconds: u64, used: impl Fn(u64) -> bool) {
        (from..from + seconds).for_each(|s| meter.tick(s, used(s)));
    }

    #[test]
    fn a_minute_is_handed_over_once_it_ends() {
        let mut m = Meter::default();
        run(&mut m, 600, 60, |s| s < 620);
        assert!(m.take().is_empty());
        m.tick(660, false);
        assert_eq!(m.take(), vec![(10, 20)]);
        assert!(m.take().is_empty());
    }

    #[test]
    fn a_skipped_second_still_counts() {
        let mut m = Meter::default();
        (600..=660).step_by(2).for_each(|s| m.tick(s, true));
        assert_eq!(m.take(), vec![(10, 60)]);
    }

    #[test]
    fn a_half_measured_minute_is_scaled_or_dropped() {
        let mut m = Meter::default();
        run(&mut m, 640, 21, |_| true);
        assert!(m.take().is_empty());
        let mut m = Meter::default();
        run(&mut m, 630, 31, |s| s < 645);
        assert_eq!(m.take(), vec![(10, 30)]);
    }

    #[test]
    fn sleeping_invents_nothing() {
        let mut m = Meter::default();
        run(&mut m, 600, 60, |_| true);
        run(&mut m, 7800, 61, |_| false);
        assert_eq!(m.take(), vec![(10, 60), (130, 0)]);
    }

    #[test]
    fn it_keeps_two_days_at_most() {
        let mut m = Meter::default();
        run(&mut m, 0, 2900 * 60 + 1, |_| false);
        let kept = m.take();
        assert_eq!((kept.len(), kept[0].0), (2880, 20));
    }

    #[test]
    fn a_clock_set_back_does_not_break_it() {
        let mut m = Meter::default();
        run(&mut m, 600, 60, |_| true);
        run(&mut m, 60, 61, |_| true);
        assert_eq!(m.take(), vec![(10, 60), (1, 60)]);
    }

    #[test]
    fn idle_time_survives_the_tick_counter_wrapping() {
        assert!(was_used(500, u32::MAX - 499));
        assert!(!was_used(5000, 1000));
        assert!(was_used(5000, 2001));
    }
}
