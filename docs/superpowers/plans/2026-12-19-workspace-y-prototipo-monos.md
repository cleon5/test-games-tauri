# Workspace y prototipo de Monos: plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Ejecución nativa, en una sola sesión.

**Goal:** `pnpm monos` abre «Biblioteca de los monos» como app de escritorio jugable, sobre un `core` compartido.

**Architecture:** Workspace pnpm + workspace Cargo. `packages/core` aporta TypeScript (loop, guardado, formato, ventana) y un crate Rust (`corner-shell`: ventana, bandeja, archivo). `games/monos` aporta simulación pura, interfaz y un `src-tauri` mínimo.

**Tech Stack:** TypeScript, Vite, Vitest, Tauri 2, break_infinity.js, an-array-of-spanish-words.

**Spec:** `docs/superpowers/specs/2026-12-19-workspace-y-prototipo-monos-design.md`

## Global Constraints

- Un juego importa solo de `@testgames/core` y de sus propias dependencias.
- Sin React, sin git, sin carpetas vacías para los otros juegos.
- Mini 160 × 160, panel 360 × 520. 10 pasos por segundo. Guardado cada 30 s y al salir.
- Solo se comprueba en Windows 11.

## Review Focus

1. Abrir la app dos veces: la segunda se cierra y no pisa la partida (Tarea 2).
2. Partida de una versión futura o con forma inválida: se aparta, nunca se sobrescribe (Tarea 1).
3. Muchísimas letras por segundo: se limita el muestreo y se escala el premio, sin congelar la ventana (Tarea 4).
4. Suspensión o reloj raro: un salto nunca produce más de 60 s ni tiempo negativo (Tarea 1).
5. Monitor desconectado: la mini reaparece dentro de una pantalla visible (Tarea 2).

### Tarea 1: workspace y core en TypeScript

**Files:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `packages/core/{package.json,tsconfig.json}`, `packages/core/src/{format,loop,save,window,index}.ts`, pruebas `packages/core/src/*.test.ts`

**Produces:**
- `formatNumber(n: DecimalSource): string`
- `createStepper(step: (dt: number) => void, opts?): { advance(elapsedMs: number): number }` (100 ms por paso, tope 60 000 ms)
- `encodeSave(version, data): string`; `decodeSave(raw, version, migrations): unknown` (lanza si es inválida o futura)
- `shell`: `loadSave`, `writeSave`, `quarantineSave`, `setView(view)`, `startDrag`, `quit`, `onQuitRequested(fn)`

- [x] Pruebas: `0→"0"`, `999→"999"`, `1200→"1,2 K"`, `3.4e6→"3,4 M"`, `5.6e9→"5,6 B"`, `999999→"999,9 K"`, `1.5e18→"1,5e18"`; 250 ms dan 2 pasos y guardan 50 ms; 10 min dan 600 pasos; −5 ms da 0; ida y vuelta del guardado; migración 1→2; versión futura y JSON sin `version` lanzan.
- [x] Implementar. `pnpm test` en verde.

### Tarea 2: crate `corner-shell`

**Files:** `Cargo.toml`, `packages/core/native/Cargo.toml`, `packages/core/native/src/{lib,geometry,save_file}.rs`

**Produces:** `corner_shell::run(context: tauri::Context)`; comandos `load_save`, `write_save`, `quarantine_save`, `set_view`, `start_drag`, `quit`.

- `geometry`: `open_panel(mini, panel_size, area) -> Rect` crece hacia dentro; `clamp(rect, area) -> Rect`; `default_mini(size, area) -> Rect` abajo a la derecha.
- `save_file`: temporal y reemplazo; `load` devuelve `None` si no existe, aparta si no es JSON y da error si no se puede leer.
- Una sola instancia con `File::try_lock` sobre `instancia.lock`.
- La posición se guarda en el mismo JSON, en `window: {x, y}`, y la añade Rust al escribir.
- Salir: avisa a la página, espera `quit` y, si no llega en 2 s, cierra.
- `TESTGAMES_DATA_DIR` cambia la carpeta de datos, para probar sin tocar la partida real.

- [x] Pruebas de geometría: cuatro esquinas, monitor ausente. Pruebas de archivo: no existe, ida y vuelta, reemplazo, JSON dañado apartado con su contenido, segundo bloqueo rechazado.
- [x] Implementar. `cargo test -p corner-shell` en verde.

### Tarea 3: diccionario y detector

**Files:** `games/monos/scripts/preparar-diccionario.ts`, `games/monos/diccionario/bloqueadas.txt`, `games/monos/src/{letters,dictionary,detector}.ts`, pruebas junto a cada uno

**Produces:**
- `encodeDictionary(words: Iterable<string>, blocked: string[]): Uint8Array`
- `class Dictionary { constructor(bytes); size; find(codes, start, length): number; display(length, index): string }`
- `class Detector { push(code): Match | null }` con `Match { start, length, word, display, pay, first }`
- Formato: 13 conteos `uint32` (longitudes 3 a 15), luego registros ordenados de L letras + 1 byte con la posición de la tilde (4 bits) y de la diéresis (4 bits).

- [x] Pruebas: «murcielago» encuentra «murciélago»; «año» no es «ano»; «publico» se muestra sin tilde si esa forma existe; bloqueadas con `*` final; «mar»→«mariposa» paga 1 y luego 2 999; solape parcial no paga; primera vez ×10; lo pagado nunca es negativo.
- [x] Implementar y generar `games/monos/public/diccionario.bin`.

### Tarea 4: economía y simulador

**Files:** `games/monos/src/{balance,sim}.ts`, `games/monos/scripts/simular.ts`, pruebas

**Produces:** `prize(length)`, `UPGRADES`, `cost(id, level)`, `newGame()`, `step(state, dt, rng): Match[]`, `buy(state, id): boolean`, `toSave(state)`, `fromSave(data)` (lanza si la forma es inválida).

- [x] Pruebas: premios 3→1 … 9→15 000, 11→375 000; costos del diseño; no se compra sin tinta ni dos veces la única; ida y vuelta de la partida; con velocidad extrema un paso procesa como mucho 5 000 letras y escala el premio.
- [x] `pnpm --filter monos simular`: 1 000 partidas comprando siempre lo más barato. Mediana de primera compra < 30 s y de «Teclado español» < 120 s. Ajustar primero el costo del teclado y luego el del mono.

### Tarea 5: interfaz y app

**Files:** `games/monos/{index.html,vite.config.ts}`, `games/monos/src/{main,view}.ts`, `games/monos/src/style.css`, `games/monos/src-tauri/*`

- [x] Hoja con líneas de ancho fijo, para que el texto no salte al avanzar; últimas 200 letras; palabra iluminada con sus tildes y dorada desde 7.
- [x] Clic abre, `Esc` o cerrar encogen, arrastrar mueve a partir de 4 px.
- [x] Error al leer la partida: se muestra y no se guarda encima.
- [x] `pnpm monos` abre la app.

### Tarea 6: verificación

- [x] Pruebas, tipos y compilación de release.
- [x] App de release: abre, produce, compra, reabre con la misma partida, segunda instancia se cierra, no toma el foco, crece y encoge.
- [x] CPU y memoria en reposo, sin nada más ejecutándose.
