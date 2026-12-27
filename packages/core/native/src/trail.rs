//! Qué programa está delante, segundo a segundo, y cuánto hace que nadie toca el equipo.
//! Como `focus.rs`, solo sabe el nombre: ni títulos de ventana ni teclas.

use std::{
    collections::VecDeque,
    sync::Mutex,
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use serde_json::{json, Value};
use tauri::{AppHandle, Manager, State};

use crate::{focus::Watcher, usage};

/// Con menos segundos quieto se cuenta como usándolo, y los tramos se juntan.
const STILL_S: u32 = 5;
/// Un hueco mayor entre dos medidas es que el equipo durmió.
const SLEPT_S: u64 = 10;
/// Por si la página no los recoge.
const KEPT: usize = 4000;

/// Segundos seguidos con el mismo programa delante.
#[derive(Clone, Debug, PartialEq)]
pub struct Span {
    /// Vacío si no hay ninguno: el escritorio, la barra de tareas, otra franja.
    pub app: String,
    pub seconds: u32,
    /// Segundos sin tocar el equipo al acabar el tramo.
    pub idle: u32,
    /// Segundos que el equipo pasó dormido justo antes.
    pub slept: u64,
}

#[derive(Default)]
pub struct Trail {
    last: Option<u64>,
    spans: VecDeque<Span>,
}

impl Trail {
    /// `now_s` son segundos desde 1970.
    pub fn tick(&mut self, now_s: u64, app: &str, idle: u32) {
        let gap = match self.last.replace(now_s) {
            Some(last) if last == now_s => return,
            // Con el reloj atrasado no se sabe cuánto pasó: vale un segundo.
            Some(last) => now_s.checked_sub(last).unwrap_or(1),
            None => 1,
        };
        let (seconds, slept) = if gap > SLEPT_S { (1, gap - 1) } else { (gap as u32, 0) };
        if let Some(span) = self.spans.back_mut().filter(|s| slept == 0 && s.app == app) {
            let busy = span.idle < STILL_S && idle < STILL_S;
            if busy || idle > span.idle {
                span.seconds += seconds;
                span.idle = idle;
                return;
            }
        }
        self.spans.push_back(Span { app: app.into(), seconds, idle, slept });
        if self.spans.len() > KEPT {
            self.spans.pop_front();
        }
    }

    pub fn take(&mut self) -> Vec<Span> {
        self.spans.drain(..).collect()
    }
}

#[derive(Default)]
pub struct Live(Mutex<Trail>);

/// Mide una vez por segundo mientras dure la app, aunque la ventana esté escondida.
pub fn start(app: AppHandle) {
    thread::spawn(move || {
        let mut watcher = Watcher::default();
        loop {
            let front = watcher.front();
            let idle = usage::idle_ms().unwrap_or(0) / 1000;
            if let (Ok(now), Ok(mut trail)) = (SystemTime::now().duration_since(UNIX_EPOCH), app.state::<Live>().0.lock()) {
                trail.tick(now.as_secs(), &front.app, idle);
            }
            thread::sleep(Duration::from_secs(1));
        }
    });
}

/// Los tramos desde la última vez. Vacía en los juegos que no miden.
#[tauri::command]
pub fn take_trail(live: State<Live>) -> crate::Result<Vec<Value>> {
    let spans = live.0.lock().map_err(crate::text)?.take();
    Ok(spans.into_iter().map(|s| json!([s.app, s.seconds, s.idle, s.slept])).collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn span(app: &str, seconds: u32, idle: u32, slept: u64) -> Span {
        Span { app: app.into(), seconds, idle, slept }
    }

    #[test]
    fn seconds_in_the_same_program_are_one_span() {
        let mut t = Trail::default();
        (100..110).for_each(|s| t.tick(s, "Código", 0));
        (110..113).for_each(|s| t.tick(s, "Correo", 0));
        assert_eq!(t.take(), vec![span("Código", 10, 0, 0), span("Correo", 3, 0, 0)]);
        assert!(t.take().is_empty());
        // Al seguir después de recoger, no se pierde ni se repite ningún segundo.
        t.tick(113, "Correo", 0);
        assert_eq!(t.take(), vec![span("Correo", 1, 0, 0)]);
    }

    #[test]
    fn a_skipped_second_counts_and_a_repeated_one_does_not() {
        let mut t = Trail::default();
        [100, 100, 102, 103].into_iter().for_each(|s| t.tick(s, "Código", 0));
        assert_eq!(t.take(), vec![span("Código", 4, 0, 0)]);
    }

    #[test]
    fn going_still_and_coming_back_are_apart() {
        let mut t = Trail::default();
        (0..60).for_each(|s| t.tick(s, "Código", s as u32));
        t.tick(60, "Código", 0);
        assert_eq!(t.take(), vec![span("Código", 60, 59, 0), span("Código", 1, 0, 0)]);
    }

    #[test]
    fn sleeping_is_told_and_not_counted() {
        let mut t = Trail::default();
        t.tick(100, "Código", 0);
        t.tick(3700, "Código", 0);
        assert_eq!(t.take(), vec![span("Código", 1, 0, 0), span("Código", 1, 0, 3599)]);
    }

    #[test]
    fn a_clock_set_back_counts_one_second() {
        let mut t = Trail::default();
        t.tick(5000, "Código", 0);
        t.tick(100, "Código", 0);
        assert_eq!(t.take(), vec![span("Código", 2, 0, 0)]);
    }

    #[test]
    fn it_does_not_grow_without_limit() {
        let mut t = Trail::default();
        (0..10_000).for_each(|s| t.tick(s, if s % 2 == 0 { "a" } else { "b" }, 0));
        assert_eq!(t.take().len(), KEPT);
    }
}
