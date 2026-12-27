//! Posiciones en píxeles físicos. `area` es la zona útil del monitor.

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

impl Rect {
    pub fn center(&self) -> (i32, i32) {
        (self.x + self.w / 2, self.y + self.h / 2)
    }

    pub fn contains(&self, (x, y): (i32, i32)) -> bool {
        x >= self.x && x < self.x + self.w && y >= self.y && y < self.y + self.h
    }
}

pub fn clamp(r: Rect, area: Rect) -> Rect {
    Rect {
        x: r.x.min(area.x + area.w - r.w).max(area.x),
        y: r.y.min(area.y + area.h - r.h).max(area.y),
        ..r
    }
}

/// Recorta un tamaño para que quepa en la zona útil.
pub fn fit(size: (i32, i32), area: Rect) -> (i32, i32) {
    (size.0.min(area.w), size.1.min(area.h))
}

/// Windows aparca ahí las ventanas minimizadas.
pub fn is_parked(r: Rect) -> bool {
    r.x <= -32000 && r.y <= -32000
}

/// Crece desde la esquina de la mini más cercana al borde, hacia dentro.
pub fn open_panel(mini: Rect, size: (i32, i32), area: Rect) -> Rect {
    let (cx, cy) = mini.center();
    let (ax, ay) = area.center();
    let (w, h) = size;
    let x = if cx >= ax { mini.x + mini.w - w } else { mini.x };
    let y = if cy >= ay { mini.y + mini.h - h } else { mini.y };
    clamp(Rect { x, y, w, h }, area)
}

pub fn default_mini(size: (i32, i32), area: Rect) -> Rect {
    let margin = 16;
    clamp(
        Rect {
            x: area.x + area.w - size.0 - margin,
            y: area.y + area.h - size.1 - margin,
            w: size.0,
            h: size.1,
        },
        area,
    )
}

/// Franja a todo lo ancho, apoyada en la barra de tareas. Si la barra se oculta sola, deja
/// libre el borde de la pantalla, que es donde se la llama. Nunca pasa del 60 % del monitor.
pub fn strip(monitor: Rect, work: Rect, height: i32) -> Rect {
    let floor = work.y + work.h;
    let gap = if floor >= monitor.y + monitor.h { 2 } else { 0 };
    let h = height.min(monitor.h * 6 / 10);
    Rect { x: work.x, y: floor - gap - h, w: work.w, h }
}

/// Posición inicial: la guardada si sigue en algún monitor; si no, la esquina.
pub fn restore_mini(
    saved: Option<(i32, i32)>,
    size: (i32, i32),
    areas: &[Rect],
    primary: Rect,
) -> Rect {
    saved
        .map(|(x, y)| Rect { x, y, w: size.0, h: size.1 })
        .and_then(|r| areas.iter().find(|a| a.contains(r.center())).map(|a| clamp(r, *a)))
        .unwrap_or_else(|| default_mini(size, primary))
}

#[cfg(test)]
mod tests {
    use super::*;

    const AREA: Rect = Rect { x: 0, y: 0, w: 1920, h: 1040 };
    const PANEL: (i32, i32) = (360, 520);

    fn mini(x: i32, y: i32) -> Rect {
        Rect { x, y, w: 160, h: 160 }
    }

    #[test]
    fn panel_grows_inwards_from_every_corner() {
        for (m, x, y) in [
            (mini(0, 0), 0, 0),
            (mini(1760, 0), 1560, 0),
            (mini(0, 880), 0, 520),
            (mini(1760, 880), 1560, 520),
        ] {
            assert_eq!(open_panel(m, PANEL, AREA), Rect { x, y, w: 360, h: 520 });
        }
    }

    #[test]
    fn big_view_shrinks_to_the_work_area() {
        assert_eq!(fit((800, 600), AREA), (800, 600));
        assert_eq!(fit((800, 600), Rect { x: 0, y: 0, w: 1366, h: 560 }), (800, 560));
        assert_eq!(fit((800, 600), Rect { x: 0, y: 0, w: 640, h: 480 }), (640, 480));
    }

    #[test]
    fn minimized_windows_are_parked_far_away() {
        assert!(is_parked(mini(-32000, -32000)));
        assert!(!is_parked(mini(-1920, 300)));
    }

    #[test]
    fn strip_sits_on_the_taskbar_or_leaves_its_edge_free() {
        let screen = Rect { x: 0, y: 0, w: 1920, h: 1080 };
        // Barra oculta: la zona útil es toda la pantalla y quedan 2 px para llamarla.
        assert_eq!(strip(screen, screen, 500), Rect { x: 0, y: 578, w: 1920, h: 500 });
        let work = Rect { h: 1040, ..screen };
        assert_eq!(strip(screen, work, 500), Rect { x: 0, y: 540, w: 1920, h: 500 });
        let small = Rect { x: 1920, y: 0, w: 1366, h: 768 };
        assert_eq!(strip(small, small, 500), Rect { x: 1920, y: 306, w: 1366, h: 460 });
    }

    #[test]
    fn missing_monitor_falls_back_to_primary_corner() {
        let corner = default_mini((160, 160), AREA);
        assert_eq!(corner, mini(1744, 864));
        assert_eq!(restore_mini(Some((-1900, 300)), (160, 160), &[AREA], AREA), corner);
        assert_eq!(restore_mini(None, (160, 160), &[AREA], AREA), corner);
    }

    #[test]
    fn saved_position_is_kept_and_pulled_inside() {
        let second = Rect { x: -1920, ..AREA };
        let areas = [AREA, second];
        assert_eq!(restore_mini(Some((-1900, 300)), (160, 160), &areas, AREA), mini(-1900, 300));
        assert_eq!(restore_mini(Some((1800, 300)), (160, 160), &areas, AREA), mini(1760, 300));
    }
}
