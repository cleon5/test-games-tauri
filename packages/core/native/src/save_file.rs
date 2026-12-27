use std::{
    fs::{self, File},
    io::{self, ErrorKind, Write},
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

pub struct SaveFile {
    path: PathBuf,
}

impl SaveFile {
    pub fn new(dir: &Path) -> Self {
        Self { path: dir.join("partida.json") }
    }

    /// `None` si no hay partida. Una dañada llega tal cual: el juego la aparta y avisa al jugador.
    pub fn load(&self) -> io::Result<Option<String>> {
        match fs::read(&self.path) {
            // Un texto vacío tampoco se entiende: sirve para lo que ni siquiera es texto.
            Ok(bytes) => Ok(Some(String::from_utf8(bytes).unwrap_or_default())),
            Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e),
        }
    }

    pub fn write(&self, contents: &str) -> io::Result<()> {
        let tmp = self.path.with_extension("tmp");
        let mut file = File::create(&tmp)?;
        file.write_all(contents.as_bytes())?;
        file.sync_all()?;
        drop(file);
        fs::rename(tmp, &self.path)
    }

    pub fn quarantine(&self) -> io::Result<()> {
        if !self.path.try_exists()? {
            return Ok(());
        }
        let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis());
        fs::rename(&self.path, self.path.with_extension(format!("apartada-{stamp}.json")))
    }
}

/// Mantén vivo el archivo devuelto: el bloqueo dura lo que dure él.
pub fn lock_instance(dir: &Path) -> io::Result<Option<File>> {
    let file = File::options().create(true).truncate(false).write(true).open(dir.join("instancia.lock"))?;
    match file.try_lock() {
        Ok(()) => Ok(Some(file)),
        Err(fs::TryLockError::WouldBlock) => Ok(None),
        Err(fs::TryLockError::Error(e)) => Err(e),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("corner-shell-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn missing_then_round_trip_then_replace() {
        let dir = temp_dir("round");
        let save = SaveFile::new(&dir);
        assert_eq!(save.load().unwrap(), None);
        save.quarantine().unwrap();
        save.write("{\"a\":1}").unwrap();
        save.write("{\"a\":2}").unwrap();
        assert_eq!(save.load().unwrap().as_deref(), Some("{\"a\":2}"));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn damaged_save_reaches_the_game_and_is_set_aside_intact() {
        for (name, bytes, text) in [("cut", &b"{\"tinta\":12"[..], "{\"tinta\":12"), ("binary", &[0xff, 0, 0xfe][..], ""), ("empty", b"", "")] {
            let dir = temp_dir(name);
            fs::write(dir.join("partida.json"), bytes).unwrap();
            let save = SaveFile::new(&dir);
            // Leerla no la mueve: la posición de la ventana se busca antes de que cargue el juego.
            for _ in 0..2 {
                assert_eq!(save.load().unwrap().as_deref(), Some(text));
            }
            save.quarantine().unwrap();
            assert_eq!(save.load().unwrap(), None);
            let files: Vec<_> = fs::read_dir(&dir).unwrap().map(|f| f.unwrap().path()).collect();
            assert_eq!(files.len(), 1);
            assert!(files[0].to_string_lossy().contains("apartada-"));
            assert_eq!(fs::read(&files[0]).unwrap(), bytes);
            fs::remove_dir_all(dir).unwrap();
        }
    }

    #[test]
    fn second_instance_is_refused() {
        let dir = temp_dir("lock");
        let first = lock_instance(&dir).unwrap();
        assert!(first.is_some());
        assert!(lock_instance(&dir).unwrap().is_none());
        drop(first);
        assert!(lock_instance(&dir).unwrap().is_some());
        fs::remove_dir_all(dir).unwrap();
    }
}
