# La torre de Monos: plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** cambiar el panel de pestañas de Monos por una torre en pixel art donde se compra, se atrapa, se recorta y se publica dentro de la escena.

**Architecture:** la distribución de la torre son funciones puras (`tower.ts`). Un canvas de baja resolución dibuja la escena y encima van botones HTML reales, colocados con las mismas coordenadas. Las reglas nuevas viven en `Game`. La ventana grande se vuelve configurable en `corner-shell` sin cambiar los otros juegos.

**Tech Stack:** el de Monos. Sin dependencias nuevas; solo se añade el archivo de la letra «Pixelify Sans» (OFL).

**Spec:** `docs/superpowers/specs/2026-12-21-torre-monos-design.md`. Los dibujos parten de `docs/superpowers/bocetos/2026-12-20-torre-monos.html`.

## Global Constraints

- Sin git: antes de empezar, copia de `games/monos`, `packages/core` y `docs` en el scratchpad (`base-torre/`, sin `node_modules` ni `dist`). Cada tarea termina con `pnpm test` y `pnpm check` en verde, no con un commit.
- `target/release/monos.exe` no se reemplaza hasta la tarea 7: el usuario puede estar jugando. Las compilaciones intermedias usan `CARGO_TARGET_DIR` en el scratchpad.
- En `packages/core` solo se añade; `corner_shell::run(context)` y `createFrame(onChange)` conservan firma y comportamiento. `games/gotas`, `lampara` y `universo` no se tocan.
- Pruebas en la app siempre con `TESTGAMES_DATA_DIR` en una carpeta temporal. Antes de abrir ventanas para medir, avisar al usuario en una línea.
- Vista grande de 800 × 600, fija, ventana normal. Mini de 160 × 160, siempre encima.
- Torre a 15 cuadros por segundo y mini a 8. Meta: CPU < 5 % con la torre, < 2 % en mini; memoria < 160 MB con la torre.
- Hojas: cada 45 a 75 s, duran 10 s, pagan 60 s de producción media, una a la vez. Animar: cuenta como 3 monos durante 10 s y descansa 30 s.
- La partida sigue en la versión 3 y no guarda nada nuevo. Costos y fama no cambian.
- Textos en español, con el tono de los actuales. Sin sonidos ni nada que se abra solo.
- Todo lo que se pulsa es un `<button>` con nombre y foco visible. Con `prefers-reduced-motion` no hay balanceos ni animación al publicar.

## Review Focus

1. El equipo se suspende con un mono animado: la ausencia paga a ritmo normal, no triple. (Tarea 3)
2. Clics seguidos en «Contratar» mientras se inaugura un piso: el botón no se mueve y cada clic compra uno. (Tareas 2 y 4)
3. Clic en una hoja que se acaba de ir, o doble clic: no paga, o paga una sola vez. (Tarea 3)
4. Esc con el álbum abierto cierra el álbum; la torre no se encoge. (Tareas 1 y 5)
5. La ventana pasa a otro monitor con otra escala: el dibujo sigue nítido y los botones, alineados. (Tarea 4)

---

### Tarea 1: la ventana grande

**Files:** Modify `packages/core/native/src/lib.rs`, `packages/core/native/src/geometry.rs`, `packages/core/src/frame.ts`, `games/monos/src-tauri/src/main.rs`; Test `geometry.rs`

**Produces:**
- `pub struct BigView { pub width: f64, pub height: f64, pub as_window: bool }`, con `Default` = 360 × 520 y `false`
- `pub fn run_with(context: tauri::Context, big: BigView)`; `run(context)` llama a `run_with(context, BigView::default())`
- `geometry::fit(size: (i32, i32), area: Rect) -> (i32, i32)`: recorta cada lado al de la zona útil
- En la página: un elemento con `data-no-drag` no arrastra la ventana grande

Decisiones:
- Con `as_window`, `set_view(true)` quita «siempre encima» y muestra la barra de tareas; `set_view(false)` lo deshace.
- Minimizar avisa a la página igual que ocultar: `cornerHidden` y `corner:visibility`. Volver a mostrar desde la bandeja también restaura si estaba minimizada.
- `createFrame` ignora Esc si hay un `dialog[open]`. En la mini se arrastra desde cualquier punto, también con `data-no-drag`.

- [x] **Paso 1: prueba que falla**

```rust
#[test]
fn big_view_shrinks_to_the_work_area() {
    assert_eq!(fit((800, 600), AREA), (800, 600));
    assert_eq!(fit((800, 600), Rect { x: 0, y: 0, w: 1366, h: 560 }), (800, 560));
    assert_eq!(fit((800, 600), Rect { x: 0, y: 0, w: 640, h: 480 }), (640, 480));
}
```

- [x] **Paso 2:** `cargo test -p corner-shell` falla por `fit` inexistente.
- [x] **Paso 3:** implementar. Monos llama a `run_with` con 800 × 600 y `as_window: true`.
- [x] **Paso 4:** `cargo test -p corner-shell`, `pnpm test` y `pnpm check` en verde.
- [x] **Paso 5:** en Monos en desarrollo: abre a 800 × 600, sale en la barra de tareas, otra ventana puede taparla, Esc vuelve a la mini en su sitio y la mini queda encima. Minimizar pone `window.cornerHidden` en `true` y restaurar, en `false`. `pnpm gotas` abre su panel de 360 × 520 como siempre.

### Tarea 2: la torre dibujada, y medirla

**Files:** Create `games/monos/src/tower.ts`, `art.ts`, `scene.ts`, `tower.test.ts`; Modify `games/monos/index.html`, `style.css`, `main.ts`

**Produces:**
- `tower.ts`, en píxeles del dibujo, con el suelo en `y = 0` y hacia arriba negativo:
  - `FLOOR_H = 78`, `DESK_W = 62`, `PER_FLOOR = 6`, `WALL = 10`, `TOWER_W = 392`, `ROOF = 44`, `SOIL = 24`
  - `floorsFor(monkeys: number): number`, contando el que tiene el escritorio vacío. La planta baja es el nivel 0 y el ático, `floors + 1`
  - `topOf(level: number): number`
  - `deskAt(index: number): { level: number; desk: number; x: number; y: number }`, con `y` en la línea del suelo de su piso
  - `scaleFor(dpr: number, css: number): number`: píxeles de pantalla por píxel dibujado
  - `cameraRange(viewH: number, floors: number): [min: number, max: number]`
  - `visibleLevels(y: number, viewH: number, floors: number): [low: number, high: number]`
- `scene.ts`:
  - `interface SceneState { monkeys: number; cheered: number | null; books: Book[]; mini: boolean; canPublish: boolean }`
  - `createScene(canvas: HTMLCanvasElement, read: () => SceneState): Scene`, con `draw(now)`, `fps(): number`, `toCss(x, y): { x: number; y: number }`, `unit(): number` (píxeles CSS por píxel dibujado), `pan(dx, dy)`, `goTo(level: number | "attic")`, `visibleDesks(): number[]`, `type(desk: number, golden: boolean)` y `closeUp()`

Decisiones:
- Medidas en CSS: escena de 800 × 556 y cinta de 44 al pie. El contador y los botones van sobre el cielo.
- El canvas tiene el tamaño del dibujo y CSS lo amplía con `image-rendering: pixelated`. Todo el texto es HTML.
- La cámara guarda si está **sujeta al ático**. Sujeta, al inaugurar un piso salta con él en el mismo cuadro: el ático no se mueve en pantalla. Arrastrar o ir a otro nivel la suelta.
- `fps()` da 15 en la torre, 8 en la mini y 60 solo mientras se arrastra o la cámara se desliza.
- Si la ventana es más estrecha que la torre, `pan` también mueve en horizontal.
- Los fondos de cada tipo de piso se pintan una vez en un canvas aparte. La penumbra usa un solo halo ya pintado.

- [x] **Paso 1: pruebas que fallan**

```ts
it("cada mono tiene su escritorio y siempre queda uno vacío", () => {
  expect([1, 5, 6, 12, 120].map(floorsFor)).toEqual([1, 1, 2, 3, 21]);
  expect([0, 5, 6, 199].map(deskAt)).toEqual([
    { level: 1, desk: 0, x: 10, y: -78 },
    { level: 1, desk: 5, x: 320, y: -78 },
    { level: 2, desk: 0, x: 10, y: -156 },
    { level: 34, desk: 1, x: 72, y: -2652 },
  ]);
});
it("la cámara no se sale y el ático queda quieto al crecer", () => {
  expect(cameraRange(278, 1)).toEqual([-278, -254]);
  expect(cameraRange(278, 20)).toEqual([-1760, -254]);
  expect(cameraRange(900, 1)).toEqual([-876, -876]);
  const attic = (floors: number) => topOf(floors + 1) - cameraRange(278, floors)[0];
  expect(attic(2)).toBe(attic(1));
});
it("solo se dibuja lo que se ve", () => {
  expect(visibleLevels(-278, 278, 1)).toEqual([0, 2]);
  expect(visibleLevels(-1760, 278, 20)).toEqual([19, 21]);
});
it("cada píxel del dibujo ocupa píxeles enteros", () => {
  expect([1, 1.25, 1.5, 1.75, 2].map((dpr) => scaleFor(dpr, 2))).toEqual([2, 2, 3, 3, 4]);
});
```

- [x] **Paso 2:** `pnpm --filter monos test` falla por `tower.ts` inexistente.
- [x] **Paso 3:** implementar `tower.ts`; pruebas en verde.
- [x] **Paso 4:** llevar los dibujos del boceto a `art.ts`, con el ático nuevo: pizarra, cafetera, barril y cartel «Se buscan monos». `scene.ts` dibuja solo `visibleLevels`. En `main.ts`, `startPainter(scene.draw, scene.fps)`. El panel de hoy queda oculto en la vista grande hasta la tarea 4.
- [x] **Paso 5: medir.** Compilación de lanzamiento en el scratchpad, partida de 120 monos, tres muestras de 20 s: torre quieta en el ático, torre a media altura y mini. Anotar CPU y memoria.

  **Puerta:** si la torre pasa del 5 % o de 160 MB, bajar a 10 cuadros; si sigue, quitar la penumbra; si sigue, **parar y contárselo al usuario** antes de la tarea 3.

### Tarea 3: hojas doradas y animar

**Files:** Modify `games/monos/src/balance.ts`, `sim.ts`, `scripts/rapido.ts`, `scripts/simular.ts`; Test `monos.test.ts`

**Produces:**
- `SHEET = { every: [45, 75], lasts: 10, pays: 60 }`, `CHEER = { lasts: 10, rest: 30, monkeys: 2 }`
- En `Game`:
  - `sheet: { word: string; left: number } | null`, `get sheetInk(): Decimal`
  - `drift(dtSeconds: number, words: string[], random: () => number): void`. La página lo llama en cada paso **solo con la torre abierta**, con las palabras que acaba de enseñar la cinta
  - `catchSheet(): Decimal | null`
  - `cheer(): boolean`, `cheerLeft: number`, `cheerRest: number`

Decisiones:
- `lettersPerSecond` incluye al mono animado. `away` y `sheetInk` usan el ritmo sin animar.
- El sorteo es `45 + 30 × random()` y vuelve a empezar cuando la hoja se va o se atrapa.
- `publish` pone todo esto a cero. Nada llega a `toSave`.

- [x] **Paso 1: pruebas que fallan** (con `always = () => 0`, el intervalo es 45 s; tasa 1, un mono: 2 de tinta por segundo)

```ts
it("hoja: sale con la siguiente palabra dorada, de una en una, y se va a los 10 s", () => {
  const game = new Game(assets(["sol"]));
  game.drift(44, ["mariposa"], always);
  expect(game.sheet).toBeNull();
  game.drift(1, ["sol"], always);
  expect(game.sheet).toBeNull();
  game.drift(0.1, ["mariposa"], always);
  expect(game.sheet).toEqual({ word: "mariposa", left: 10 });
  game.drift(5, ["elefante"], always);
  expect(game.sheet).toEqual({ word: "mariposa", left: 5 });
  game.drift(5, [], always);
  expect([game.sheet, game.catchSheet()]).toEqual([null, null]);
});
it("hoja: paga un minuto de producción media, una sola vez", () => {
  const game = new Game(assets(["sol"]));
  game.drift(45, ["mariposa"], always);
  game.cheer();
  expect(game.catchSheet()!.toNumber()).toBe(120);
  expect(game.catchSheet()).toBeNull();
  expect(game.ink.toNumber()).toBe(120);
});
it("animar: cuenta como tres durante 10 s y descansa 30", () => {
  const game = new Game(assets(["sol"]));
  expect([game.cheer(), game.lettersPerSecond, game.cheer()]).toEqual([true, 6, false]);
  game.step(10, always);
  expect([game.lettersPerSecond, game.cheer()]).toEqual([2, false]);
  game.step(30, always);
  expect(game.cheer()).toBe(true);
});
it("una ausencia con un mono animado paga a ritmo normal", () => {
  const game = new Game(assets(["sol"]));
  game.cheer();
  expect(game.away(100, always, 0).ink.toNumber()).toBe(200);
});
```

  En «publicar»: con hoja y mono animado, tras `publish` quedan `sheet === null` y `lettersPerSecond === 2`, y `cheer()` vuelve a dar `true`.
- [x] **Paso 2:** fallan por `drift` inexistente.
- [x] **Paso 3:** implementar; pruebas en verde.
- [x] **Paso 4:** `simular --activo`: suma `0.8 × dt / 60 × 60 s de producción media` y medio mono de más (2 × 10 / 40), solo en horas con la app abierta.
- [x] **Paso 5:** a la vez, `simular --partidas=4` con y sin `--activo` (tarda unos 2 min), y `simular --comprobar`. Esperado: sin la opción, los tiempos de hoy (Gran lectura, 17,2 a 17,8 h); con ella, entre un 10 y un 30 % antes; «Coinciden».

### Tarea 4: jugar dentro de la escena

**Files:** Create `games/monos/src/shop.ts`, `spots.ts`, `floating.ts`, `public/fuentes/PixelifySans.ttf` y su `OFL.txt`; Modify `sheet.ts`, `main.ts`, `panel.ts`, `index.html`, `style.css`; Test `monos.test.ts`, `sheet.test.ts`

**Consumes:** `Scene`, `deskAt`, `Game.drift`, `catchSheet`, `cheer`.

**Produces:**
- `shop.ts`: `offer(game: Game, id: UpgradeId): { name: string; effect: string; level: string; price: number | null }`, sacado de `panel.ts`
- `spots.ts`: `createSpots(layer: HTMLElement, game: Game, scene: Scene, onChange: () => void): { place(): void; cheered(): number | null }`
- `floating.ts`: `createFloating(layer: HTMLElement, game: Game, scene: Scene): { word(text: string, golden: boolean): void; gain(ink: Decimal, at: HTMLElement): void; place(now: number): void }`
- `Sheet.tape(columns: number, now: number): string`: las últimas `columns` letras en una línea que se desliza, con el mismo resaltado y el mismo HTML seguro que `html()`

Decisiones:
- `place()` se llama desde el mismo cuadro que `scene.draw`, para que botones y dibujo no se separen.
- Los botones de los monos solo existen para escritorios visibles y se reutilizan. El escritorio vacío contrata pero tiene `tabindex="-1"`: para el teclado basta el cartel del ático.
- Orden de tabulación: contador, álbum, encoger, cuatro compras, monos visibles, imprenta, recortar.
- El cartel lleva nombre, precio y línea de progreso. La ficha con efecto y nivel sale con `:hover` y `:focus-visible`, y va en `aria-describedby`.
- Como mucho 6 palabras flotando. Se mueven con el cuadro del dibujo, no con animaciones CSS, que despiertan la pantalla sin parar.
- La hoja sale de un mono visible y no se sale de la escena. Es un botón con la palabra y «Atrapar» en su nombre accesible. No roba el foco.
- Un clic en un mono mientras `cheer()` da `false` solo lo hace saludar.
- La letra se descarga del repositorio `google/fonts`, carpeta `ofl/pixelifysans`.

- [x] **Paso 1: pruebas que fallan**

```ts
it("oferta: con todos los peldaños comprados no hay precio", () => {
  const game = new Game(assets(["sol"]));
  expect(offer(game, "escritura")).toEqual({ name: "Teclado español", effect: "Más e, a y o: más palabras", level: "0/5", price: 150 });
  game.levels.escritura = 5;
  expect(offer(game, "escritura")).toEqual({ name: "Casi español", effect: "Ya no les queda nada por aprender", level: "5/5", price: null });
  expect(offer(game, "mono")).toEqual({ name: "Contratar mono", effect: "+1 mono", level: "×0", price: 10 });
});
```

  En `sheet.test.ts`: tras escribir «xxsolyy» con «sol» detectada, `tape(5, now)` da `<b class="lit">sol</b>yy` y `tape(4, now)`, `<b class="lit">ol</b>yy`. Sin nada escrito, `""`.
- [x] **Paso 2:** fallan. **Paso 3:** implementar `shop.ts` y `tape`; en verde.
- [x] **Paso 4:** `spots.ts` y `floating.ts`; cinta, frase y contador en la página. Rueda, arrastre, flechas, Inicio, Fin y ▲▼ mueven la cámara.
- [x] **Paso 5:** en la app en desarrollo, con ratón real por CDP:
  - Diez clics seguidos en «Contratar» sin mover el ratón, cruzando un piso nuevo: 10 monos más y el botón en el mismo sitio.
  - Comprar las otras tres mejoras, animar, atrapar una hoja y recortar. La tinta sube lo que dice cada botón.
  - Con escalas 1, 1,25 y 1,5 emuladas y cambiadas con la torre abierta: el centro de cada botón cae sobre su dibujo.

### Tarea 5: el álbum y publicar

**Files:** Create `games/monos/src/album.ts`, `publish.ts`; Modify `library.ts`, `main.ts`, `scene.ts`, `index.html`, `style.css`; Delete `panel.ts` (queda en `base-torre/`)

**Consumes:** `Game.publish`, `Scene.closeUp`, `copyShelf`.

**Produces:**
- `album.ts`: `createAlbum(game: Game, assets: Assets, actions: AlbumActions): { open(tab?: "coleccion" | "tablon" | "libros" | "partida"): void; waitForRoom(phrase: BoardPhrase): void; fillGap(): void; draw(): void }`. `waitForRoom` pone en la cola la frase que `clip()` no pudo guardar y abre «Tablón»; `fillGap` pasa la primera de la cola al hueco que deja el título
- `publish.ts`: `createPublish(game: Game, onPublish: (book: Book) => void): { open(): void; draw(): void }`
- `library.ts`: solo estante y ficha; `describeBook(book: Book): string` la usan el álbum y los lomos de la escena

Decisiones:
- Álbum y publicación son `<dialog>` con `showModal()`: dan foco, Esc y fondo inerte sin código propio. Un clic en el fondo cierra el álbum, no la confirmación.
- El contenido, la cola de frases (`queue`) y los textos de hoy se conservan tal cual.
- Todo botón que aparece bajo un clic anterior ignora `e.detail > 1`: confirmar, título, fondo y lomos.
- Al confirmar: `game.publish`, guardar, y solo después `scene.closeUp()`. Entre medias, `album.fillGap()`, como hoy.
- El cartel de la imprenta muestra «43,6 K de 60 K palabras» o, dorado, «Publicar: +12 de fama». Sin llegar al mínimo, su clic abre el diálogo con el progreso y el botón apagado.
- La escena enseña los últimos 10 libros, con botones de lomo.

- [x] **Paso 1: prueba que falla.** En `shelf.test.ts`: `describeBook` de un libro con título «sol mono», 60 000 palabras, la más larga «constantemente» y fama 5 contiene `«sol mono»`, `60 K palabras`, `constantemente` y `+5 de fama`.
- [x] **Paso 2:** falla. **Paso 3:** implementar y mover el resto; `panel.ts` desaparece y todo queda en verde.
- [x] **Paso 4:** en la app en desarrollo, con partida lista para publicar:
  - Esc con el álbum abierto lo cierra y la ventana sigue a 800 × 600; otro Esc encoge.
  - Dos frases recortadas con el tablón lleno: el álbum pide sitio para las dos.
  - Doble clic en la imprenta: queda la confirmación abierta y 0 libros. Doble clic en confirmar: 1 libro.
  - Cerrar la app durante la animación y reabrir: el libro está, la torre tiene un piso y la fama subió.
  - Exportar, importar y copiar la imagen siguen funcionando.

### Tarea 6: la mini, el teclado y los detalles

**Files:** Modify `games/monos/src/scene.ts`, `main.ts`, `index.html`, `style.css`

- [x] **Paso 1:** la mini: el mono del primer escritorio a escala `scaleFor(dpr, 3)`, la cinta en una línea (`tape(17, now)`) y la tinta. Palabra dorada: lámpara y borde encendidos. El resumen «+12,4 K» sigue hasta que se abre la torre.
- [x] **Paso 2:** avisos como nota bajo el contador, con el texto y la vida de hoy. Al publicar se quita el de ausencia.
- [x] **Paso 3:** con movimiento reducido emulado: sin balanceos, sin parpadeo y publicar cambia la escena de golpe.
- [x] **Paso 4:** recorrido solo con teclado: abrir desde la mini, las cuatro compras, animar, atrapar una hoja, recortar, álbum, publicar y encoger. El foco siempre se ve y nunca se pierde en un botón que desaparece.
- [x] **Paso 5:** capturas de la mini, la torre con 1, 7 y 121 monos, el álbum y la confirmación, con escalas 1, 1,25 y 1,5. Contraste de 4,5 o más en carteles, fichas y cinta.

### Tarea 7: comprobación final

**Files:** Modify `docs/superpowers/specs/2026-12-21-torre-monos-design.md` (resultado y estado), `README.md` (`--activo`)

- [x] **Paso 1:** `pnpm test`, `pnpm check` y `cargo test -p corner-shell` en verde.
- [x] **Paso 2:** con Monos cerrado, `pnpm --filter monos app:build`. Si el usuario lo tiene abierto, pedirle que lo cierre.
- [x] **Paso 3:** en `target/release/monos.exe`, con una copia de una partida de la versión 3: el recorrido completo del punto 4 de «Cómo se sabe que está terminado», más cerrar y reabrir.
- [x] **Paso 4:** medir CPU y memoria con 12 libros, 137 000 palabras y 6 000 letras por segundo, en mini y con la torre abierta, sin compilaciones en marcha.
- [x] **Paso 5:** `pnpm gotas`, `pnpm lampara` y `pnpm universo` abren mini y panel como antes.
- [x] **Paso 6:** un revisor independiente lee el diff contra `base-torre/`, con el diseño, este plan y el Review Focus. Los fallos importantes se reproducen con una prueba antes de arreglarlos.
- [x] **Paso 7:** escribir los resultados medidos en el diseño y borrar las carpetas temporales propias.
