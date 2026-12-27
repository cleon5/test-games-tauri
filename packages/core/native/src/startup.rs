//! Abrir el juego al iniciar sesión en Windows, con su casilla en la bandeja.

use std::{
    env, fs,
    io::{self, ErrorKind},
    path::{Path, PathBuf},
    ptr,
};

use tauri::{
    menu::{CheckMenuItem, Menu},
    App, Wry,
};
use windows_sys::Win32::{
    Foundation::{ERROR_FILE_NOT_FOUND, ERROR_PATH_NOT_FOUND, ERROR_SUCCESS},
    System::Registry::*,
};

use crate::Setup;

const WINDOWS: &str = r"Software\Microsoft\Windows\CurrentVersion";
/// Con una partida de prueba, el registro también es de prueba.
const TESTING: &str = r"Software\testgames-prueba";

struct Startup {
    /// Lo que Windows abre al iniciar sesión.
    run: Vec<u16>,
    /// Lo que el usuario apagó desde el Administrador de tareas o Configuración.
    approved: Vec<u16>,
    name: Vec<u16>,
    command: Vec<u16>,
    /// Existe si el usuario quitó la casilla: un juego que viene encendido ya no se apunta solo.
    refused: PathBuf,
    /// Existe si el usuario la marcó. Va con la partida porque actualizar el juego borra la entrada de Windows.
    asked: PathBuf,
}

impl Startup {
    fn new(root: &str, name: &str, exe: &Path, dir: &Path) -> Self {
        Startup {
            run: wide(&format!(r"{root}\Run")),
            approved: wide(&format!(r"{root}\Explorer\StartupApproved\Run")),
            name: wide(name),
            command: wide(&format!("\"{}\"", exe.display())),
            refused: dir.join("sin-arranque"),
            asked: dir.join("con-arranque"),
        }
    }

    /// Lo que hará Windows, no lo que se pidió. Un primer byte impar significa apagado.
    fn is_on(&self) -> bool {
        let listed = read(&self.run, &self.name).is_some_and(|v| v == bytes(&self.command));
        let off = read(&self.approved, &self.name).is_some_and(|v| v.first().is_some_and(|b| b & 1 == 1));
        listed && !off
    }

    /// Se apunta, o corrige la ruta si el ejecutable cambió de sitio.
    fn list(&self) -> io::Result<()> {
        let data = bytes(&self.command);
        done(unsafe {
            RegSetKeyValueW(HKEY_CURRENT_USER, self.run.as_ptr(), self.name.as_ptr(), REG_SZ, data.as_ptr().cast(), data.len() as u32)
        })
    }

    /// Al abrirse el juego. `by_default` lo apunta sin preguntar; si no, solo si el usuario ya lo pidió.
    fn opened(&self, by_default: bool) -> io::Result<()> {
        if self.refused.exists() || !(by_default || self.asked.exists()) {
            return Ok(());
        }
        self.list()
    }

    fn set(&self, on: bool) -> io::Result<()> {
        let (now, before) = if on { (&self.asked, &self.refused) } else { (&self.refused, &self.asked) };
        fs::write(now, "")?;
        match fs::remove_file(before) {
            Err(e) if e.kind() != ErrorKind::NotFound => return Err(e),
            _ => {}
        }
        if !on {
            return remove(&self.run, &self.name);
        }
        remove(&self.approved, &self.name)?;
        self.list()
    }
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain([0]).collect()
}

fn bytes(s: &[u16]) -> Vec<u8> {
    s.iter().flat_map(|c| c.to_le_bytes()).collect()
}

fn done(code: u32) -> io::Result<()> {
    if code == ERROR_SUCCESS { Ok(()) } else { Err(io::Error::from_raw_os_error(code as i32)) }
}

fn read(key: &[u16], name: &[u16]) -> Option<Vec<u8>> {
    let mut data = vec![0u8; 4096];
    let mut size = data.len() as u32;
    let code = unsafe {
        RegGetValueW(HKEY_CURRENT_USER, key.as_ptr(), name.as_ptr(), RRF_RT_ANY, ptr::null_mut(), data.as_mut_ptr().cast(), &mut size)
    };
    data.truncate(size as usize);
    (code == ERROR_SUCCESS).then_some(data)
}

fn remove(key: &[u16], name: &[u16]) -> io::Result<()> {
    match unsafe { RegDeleteKeyValueW(HKEY_CURRENT_USER, key.as_ptr(), name.as_ptr()) } {
        ERROR_FILE_NOT_FOUND | ERROR_PATH_NOT_FOUND => Ok(()),
        code => done(code),
    }
}

/// Pone la casilla encima de «Salir». Con `by_default` viene marcada, salvo que el usuario la quitara.
pub fn add_to(app: &App, menu: &Menu<Wry>, dir: &Path, by_default: bool) -> Setup<()> {
    // En desarrollo la página la sirve Vite: abierto por Windows saldría vacío.
    if cfg!(debug_assertions) {
        return Ok(());
    }
    let root = if env::var_os("TESTGAMES_DATA_DIR").is_some() { TESTING } else { WINDOWS };
    let startup = Startup::new(root, &app.config().identifier, &env::current_exe()?, dir);
    // Si falla, la casilla sale sin marcar y el juego sigue.
    let _ = startup.opened(by_default);
    let item = CheckMenuItem::with_id(app, "startup", "Abrir con Windows", true, startup.is_on(), None::<&str>)?;
    menu.insert(&item, menu.items()?.len().saturating_sub(1))?;
    app.on_menu_event(move |_, event| {
        if event.id() == item.id() {
            let _ = startup.set(item.is_checked().unwrap_or(false));
            let _ = item.set_checked(startup.is_on());
        }
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_checkbox_says_what_windows_will_do() {
        let root = format!(r"{TESTING}-{}", std::process::id());
        let dir = env::temp_dir().join(format!("testgames-arranque-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let startup = Startup::new(&root, "juego", Path::new(r"C:\Mis juegos\bonsái.exe"), &dir);

        assert!(!startup.is_on());
        startup.list().unwrap();
        assert!(startup.is_on());
        assert_eq!(read(&startup.run, &startup.name), Some(bytes(&wide("\"C:\\Mis juegos\\bonsái.exe\""))));

        // Movido de carpeta, la entrada vieja no vale hasta corregirla.
        let moved = Startup::new(&root, "juego", Path::new(r"D:\bonsái.exe"), &dir);
        assert!(!moved.is_on());
        moved.list().unwrap();
        assert!(moved.is_on());

        // Apagado desde el Administrador de tareas: apuntarse otra vez no lo enciende; marcar la casilla, sí.
        let off = [3u8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        done(unsafe {
            RegSetKeyValueW(HKEY_CURRENT_USER, moved.approved.as_ptr(), moved.name.as_ptr(), REG_BINARY, off.as_ptr().cast(), 12)
        })
        .unwrap();
        moved.list().unwrap();
        assert!(!moved.is_on());
        moved.set(true).unwrap();
        assert!(moved.is_on());

        moved.set(false).unwrap();
        assert!(!moved.is_on() && moved.refused.exists());
        moved.set(false).unwrap();
        moved.set(true).unwrap();
        assert!(moved.is_on() && !moved.refused.exists());

        fs::remove_dir_all(&dir).unwrap();
        done(unsafe { RegDeleteTreeW(HKEY_CURRENT_USER, wide(&root).as_ptr()) }).unwrap();
    }

    #[test]
    fn a_game_that_starts_off_waits_for_the_checkbox() {
        let root = format!(r"{TESTING}-apagado-{}", std::process::id());
        let dir = env::temp_dir().join(format!("testgames-apagado-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let game = |exe: &str| Startup::new(&root, "juego", Path::new(exe), &dir);

        let first = game(r"C:\Descargas\pájaros.exe");
        first.opened(false).unwrap();
        assert!(!first.is_on(), "abrirlo no lo apunta");

        first.set(true).unwrap();
        // Ya apuntado, abrirlo desde otra carpeta corrige la ruta.
        let installed = game(r"C:\Juegos\pájaros.exe");
        assert!(!installed.is_on());
        installed.opened(false).unwrap();
        assert!(installed.is_on());

        // Actualizar desinstala la versión vieja y borra la entrada: al abrir la nueva, vuelve.
        remove(&installed.run, &installed.name).unwrap();
        installed.opened(false).unwrap();
        assert!(installed.is_on(), "actualizar no pierde lo que pidió");

        installed.set(false).unwrap();
        installed.opened(false).unwrap();
        assert!(!installed.is_on(), "sin casilla, no vuelve");
        installed.opened(true).unwrap();
        assert!(!installed.is_on(), "ni en los que vienen encendidos");

        fs::remove_file(&installed.refused).unwrap();
        installed.opened(true).unwrap();
        assert!(installed.is_on(), "los que vienen encendidos se apuntan solos");

        fs::remove_dir_all(&dir).unwrap();
        done(unsafe { RegDeleteTreeW(HKEY_CURRENT_USER, wide(&root).as_ptr()) }).unwrap();
    }
}
