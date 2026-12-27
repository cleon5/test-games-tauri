# La franja de Monos: plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cambiar la mini y la torre de Monos por una franja ilustrada, siempre encima, al pie de la pantalla, donde se cazan palabras, se cumplen encargos y se lanzan monos.

**Architecture:** `corner-shell` gana una ventana de franja: transparente, sin foco y que solo recibe el ratón donde la página dice que hay algo. En la página, un único canvas dibuja con curvas. Las reglas (`play.ts`, `orders.ts`) y el movimiento (`world.ts`) son código puro con pruebas; la escena solo dibuja. Álbum, imprenta y avisos siguen siendo HTML.

**Tech Stack:** el de Monos. Se añaden dos letras (OFL) y, en `corner-shell`, `windows-sys` 0.61, que ya está en `Cargo.lock`.

**Spec:** `docs/superpowers/specs/2026-12-23-franja-monos-design.md`. Los dibujos parten del boceto; sus fuentes están en `docs/superpowers/bocetos/franja/` (`art3.ts`, los dibujos; `main3.ts`, la escena y el movimiento).

## Global Constraints

- Sin git. Antes de empezar: `copias/monos-torre-2026-12-23.zip` con `games/monos`, `packages/core` y `docs` (sin `node_modules`, `dist` ni `target`), y `copias/monos-torre.exe`. Cada tarea termina con `pnpm test` y `pnpm check` en verde, no con un commit.
- `target/release/monos.exe` no se reemplaza hasta la tarea 8. Las compilaciones intermedias usan `CARGO_TARGET_DIR` en el scratchpad.
- `corner_shell::run(context)` y `createFrame(onChange)` conservan firma y comportamiento. `games/gotas`, `lampara` y `universo` no se tocan: hay otra sesión trabajando en ellos.
- Pruebas en la app siempre con `TESTGAMES_DATA_DIR` en una carpeta temporal. Antes de abrir ventanas o mover el ratón de verdad, avisar al usuario en una línea.
- Unidad del dibujo: 1 u = 2 px CSS. Ventana de 500 px CSS de alto, o el 60 % del monitor si es menos.
- Cuadros por segundo: 12 en reposo, 30 despierta, 60 solo con algo en el aire o en la mano.
- Límites: CPU < 2 % en reposo y < 5 % despierta; memoria < 220 MB.
- La partida sigue en la versión 3 y no guarda nada nuevo. Costos y fama no cambian.
- La franja nunca recibe el foco del teclado, salvo con el álbum o la imprenta abiertos.
- Textos en español, con el tono de los actuales y contraste de 4,5 o más. Con `prefers-reduced-motion` no hay balanceos.
- Letras: «Courier Prime» Bold para lo que escriben los monos y «Grandstander» para el resto, servidas desde `public/fuentes`.

## Review Focus

1. Soltar un mono fuera de la pantalla o sobre otra ventana: el mono vuela y los clics vuelven a pasar. (Tarea 4)
2. Cambia la resolución, la escala o la barra de tareas con la franja abierta: se recoloca sola. (Tarea 1)
3. Publicar con un mono en la mano, otro en el aire y un encargo a medias: queda un mono, en su mesa, y nada cobra dos veces. (Tarea 5)
4. El equipo se suspende con un mono en frenesí y la lora esperando: la ausencia paga a ritmo normal y el encargo no caduca. (Tarea 3)
5. Doble clic en una palabra, o clic en una que se está yendo: paga una vez y el segundo clic no lanza un plátano ni compra. (Tarea 4)

---

### Tarea 1: la ventana, que es lo que puede fallar

**Files:** Create `packages/core/native/src/strip.rs`; Modify `packages/core/native/src/lib.rs`, `geometry.rs`, `Cargo.toml`, `packages/core/src/window.ts`, `index.ts`, `games/monos/src-tauri/src/main.rs`; Test `geometry.rs`, `strip.rs`

**Produces:**
- `pub fn run_strip(context: tauri::Context, height: f64)`
- `geometry::strip(monitor: Rect, work: Rect, height: i32) -> Rect`
- `strip::Hits { skyline: Vec<f64>, step: f64, rects: Vec<[f64; 4]>, all: bool }` con `fn hit(&self, x: f64, y: f64) -> bool`, en px CSS de la ventana. `skyline[i]` es la altura del borde del tronco en la columna `i`
- `strip::is_fullscreen(window: Rect, monitor: Rect, zoomed: bool) -> bool`
- En la página: `shell.setHits(hits: { skyline: number[]; step: number; rects: [number, number, number, number][]; all: boolean })` y `shell.setFocusable(on: boolean)`. Eventos `corner:cursor` (`detail: { x, y }` en px CSS) y `corner:album`

Decisiones:
- La ventana nace con `focusable(false)`, transparente, siempre encima y fuera de la barra de tareas.
- Un hilo mira el cursor cada 16 ms cerca de la franja y cada 100 ms lejos. Solo llama a `set_ignore_cursor_events` cuando cambia la respuesta. `all: true` mientras se arrastra algo.
- `corner:cursor` se manda como mucho 10 veces por segundo y solo si se movió 4 px: es para la mirada de los monos.
- El mismo hilo comprueba una vez por segundo el monitor, su zona útil, su escala y si la ventana activa está a pantalla completa. El escritorio (`Progman`, `WorkerW`) y la barra de tareas no cuentan.
- Se ve si el usuario la quiere **y** no hay pantalla completa. Ocultar avisa a la página como hoy (`cornerHidden`).
- `setFocusable(true)` recuerda qué ventana estaba activa y le quita el sitio; `false` se lo devuelve.
- `window.x/y` de la partida solo sirve ya para elegir monitor. Se conserva tal cual, salvo al «Pasar a la otra pantalla», que guarda la esquina de la nueva. Así la torre guardada en `copias` sigue abriéndose bien.
- Bandeja: Mostrar/Ocultar, Abrir álbum, Pasar a la otra pantalla (si hay más de un monitor) y Salir.

- [x] **Paso 1: pruebas que fallan**

```rust
const SCREEN: Rect = Rect { x: 0, y: 0, w: 1920, h: 1080 };

#[test]
fn strip_sits_on_the_taskbar_or_leaves_its_edge_free() {
    // Barra oculta: la zona útil es toda la pantalla y quedan 2 px para llamarla.
    assert_eq!(strip(SCREEN, SCREEN, 500), Rect { x: 0, y: 578, w: 1920, h: 500 });
    let work = Rect { h: 1040, ..SCREEN };
    assert_eq!(strip(SCREEN, work, 500), Rect { x: 0, y: 540, w: 1920, h: 500 });
    let small = Rect { x: 1920, y: 0, w: 1366, h: 768 };
    assert_eq!(strip(small, small, 500), Rect { x: 1920, y: 306, w: 1366, h: 460 });
}

#[test]
fn clicks_only_land_where_something_is_drawn() {
    let hits = Hits { skyline: vec![380.0, 370.0], step: 16.0, rects: vec![[100.0, 200.0, 50.0, 20.0]], all: false };
    assert!(hits.hit(4.0, 380.0) && !hits.hit(4.0, 379.0));
    assert!(hits.hit(20.0, 371.0));
    assert!(hits.hit(120.0, 210.0) && !hits.hit(151.0, 210.0));
    // Más allá de la última columna vale la última.
    assert!(hits.hit(500.0, 370.0) && !hits.hit(500.0, 300.0));
    assert!(Hits { all: true, ..hits }.hit(500.0, 10.0));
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
```

- [x] **Paso 2:** `cargo test -p corner-shell` falla por funciones inexistentes.
- [x] **Paso 3:** implementar; pruebas en verde. Monos llama a `run_strip(context, 500.0)` con una página provisional que pinta el tronco del boceto, tres papeles flotantes y un registro de clics.
- [x] **Paso 4: probarlo con ratón y ventanas reales.** Debajo, una ventana propia que anota clics y teclas:
  - Clic a 1 px por encima del tronco y entre dos papeles: lo recibe la de abajo. Clic en el tronco y en un papel: lo recibe la franja. 50 clics alternados, 0 equivocados.
  - Escribir en la de abajo, hacer clic en la franja y seguir escribiendo: no se pierde ninguna tecla.
  - Llevar el ratón al borde inferior: sale la barra de tareas y se puede usar. Al irse, la franja sigue encima.
  - Ventana maximizada: la franja se ve. Navegador con F11: desaparece en menos de 2 s y vuelve al salir.
  - Cambiar la escala de Windows no se prueba sola (es un ajuste del usuario): se simula moviendo la ventana de sitio y comprobando que se recoloca en 1 s.
- [x] **Paso 5: puerta.** Si los clics no pasan bien o la franja quita el foco, parar y contárselo al usuario con lo medido. No seguir con la tarea 2.

### Tarea 2: la franja dibujada, y medirla

**Files:** Create `games/monos/src/layout.ts`, `layout.test.ts`, `art-monkey.ts`, `art-trunk.ts`, `art-things.ts`, `public/fuentes/Grandstander.ttf`, `CourierPrime-Bold.ttf`, `OFL-Grandstander.txt`, `OFL-CourierPrime.txt`; Rewrite `scene.ts`, `index.html`, `style.css`, `main.ts`; Modify `sheet.ts`, `ticker.ts`, `sheet.test.ts`, `ticker.test.ts`

**Produces:**
- `layout.ts`, en unidades: `H = 250`, `TAPE = 11`, `FLOOR = 239`, `TOP = 189`, `HOLLOW = 112`, `SHELF_X = 336`, `DESKS_X = 448`, `PITCH = 56`, y
  - `topAt(x: number): number` = `TOP + 1.5 + 4.5·cos(2πx/112) + 1.8·sin(x/31)`
  - `homeOf(index: number): number`, el centro del mono sentado; `worldWidth(monkeys: number): number`; `maxCam(monkeys: number, width: number): number`
- `Sheet.letters(count: number, now: number): { ch: string; state: "" | "lit" | "golden" }[]`; desaparece `tape()`
- `scene.ts`: `createScene(canvas, read: () => SceneState): Scene` con `draw(now)`, `fps()`, `width(): number`, `cam(): number`, `scroll(units: number)`, `goHome()`

Decisiones:
- La franja se recorre así: compras (0–336), estante de publicados (336–448) y escritorios. A 1920 px caben nueve monos.
- Cada hueco del tronco se pinta una vez en un canvas aparte y se repite. Los estantes se llenan con `bookWords.size / PUBLISH.minWords`, en 20 escalones.
- La cinta va a 8 letras por segundo: a 20 distrae en el borde de la pantalla. `Ticker` recibe la velocidad.
- Los textos del canvas esperan a que carguen las letras.

- [x] **Paso 1: pruebas que fallan**

```ts
it("los monos se sientan en fila y siempre queda una mesa vacía", () => {
  expect([0, 1, 8].map(homeOf)).toEqual([472, 528, 920]);
  expect([1, 9, 150].map(worldWidth)).toEqual([576, 1024, 8920]);
});
it("la vista no se sale de la biblioteca", () => {
  expect(maxCam(1, 960)).toBe(0);
  expect(maxCam(9, 960)).toBe(64);
  expect(maxCam(150, 960)).toBe(7960);
});
it("ni en los valles baja el tronco hasta la cara de un mono sentado", () => {
  // Los ojos quedan 34 u por encima del suelo y las cejas, 40.
  for (let x = 0; x < 9000; x += 7) expect(topAt(x)).toBeLessThanOrEqual(FLOOR - 42);
});
```

  En `sheet.test.ts`, los cuatro casos actuales pasan a `letters()`: últimas letras, tilde al iluminar, palabra larga sobre corta y tope de 200.
- [x] **Paso 2:** `pnpm --filter monos test` falla por `layout.ts` inexistente. **Paso 3:** implementar `layout.ts` y `letters()`; en verde.
- [x] **Paso 4:** descargar las dos letras y sus licencias de `github.com/google/fonts` (183 y 73 KB; aprobado con el diseño).
- [x] **Paso 5:** pasar los dibujos del boceto a los tres `art-*.ts` y dibujar la partida real en reposo: monos, compras, estantes, libros publicados y cinta. Una captura junto al boceto, sin diferencias que se noten.
- [x] **Paso 6: medir.** Compilación de lanzamiento en el scratchpad, partida de 150 monos y 137 000 palabras, tres muestras de 20 s en reposo y a 30 cuadros. Si pasa del límite, por este orden: cabezas y cuerpos en imágenes ya pintadas; repintar solo las columnas con movimiento; 8 cuadros en reposo. Medir después de cada paso.

### Tarea 3: las reglas de jugar

**Files:** Create `games/monos/src/play.ts`, `orders.ts`, `play.test.ts`; Modify `sim.ts`, `balance.ts`, `monos.test.ts`, `scripts/simular.ts`, `scripts/rapido.ts`

**Produces:**
- En `balance.ts`, en lugar de `SHEET` y `CHEER`:

```ts
export const BUBBLE = { every: 1.5, lives: 5.5, pays: 0.1 };
export const STREAK = { lasts: 3, max: 5 };
export const ORDER = { every: 180, monkeys: 5, lasts: 50, words: 3, share: 0.35, pays: 45, bananas: 2 };
export const THIEF = { every: [120, 180], crosses: 9, pays: 30 } as const;
export const NAP = { every: [60, 120], pays: 5 } as const;
export const BANANA = { max: 5, start: 3, refill: 20, frenzy: 12, monkeys: 2 };
/** Lo que toca un mono lanzado vale el doble. */
export const THROWN = 2;
```

- `Game.reward(seconds: number, least?: number): Decimal` suma y devuelve `seconds` de producción media, sin plátanos y nunca menos de `least`. `Game.boost: number`, monos de más por frenesí. Desaparecen `sheet`, `drift`, `catchSheet`, `cheer` y sus campos
- `orders.ts`: `type Order = { kind: "starts" | "ends"; letter: string } | { kind: "long"; length: number } | { kind: "theme"; name: string; words: string[] }`, `fits(order, word): boolean`, `say(order): string` y `chooseOrder(recent: string[], themes: Category[], random): Order`
- `play.ts`: `class Play(game: Game, themes: Category[], random)` con
  - `step(dt: number, written: string[], awake: boolean): PlayEvent[]`; `PlayEvent` es `{ type: "bubble"; text; copied } | { type: "order"; order } | { type: "gaveUp" } | { type: "thief" } | { type: "nap" }`
  - `catchWord(text: string, thrown: boolean): { ink: Decimal; streak: number; fits: boolean; done: Decimal | null }`
  - `catchThief(thrown: boolean): Decimal`, `wake(): Decimal`, `throwBanana(): boolean`, `eat(): void`, `reset(): void`
  - `streak`, `bananas`, `order: { order: Order; got: number; left: number } | null`

Decisiones:
- Las palabras que flotan salen de **todo** lo escrito desde la anterior, no solo de la cinta: con la cinta más lenta faltarían. Se elige la más larga. Con un encargo activo, el 35 % de las veces se elige una que sirva, si la hay; en los de tema, una de la lista.
- `chooseOrder`: con `random() < 0.5`, o con menos de 20 palabras recientes, un tema. Si no, una regla que cumplan entre el 10 y el 40 % de las 100 últimas; si ninguna, un tema.
- El reloj del encargo solo corre despierta. Los del ladrón, la siesta y la lora corren siempre que la franja se vea. Ausencia y suspensión no pasan por `Play`.
- La lora espera a tener 5 monos. Cazar paga al menos 1 de tinta × racha, para que al principio se note.
- Una palabra copiada no toca `found`, `bookWords` ni las categorías. Dormir a un mono no baja `lettersPerSecond`.

- [x] **Paso 1: pruebas que fallan** (`setup(levels)` crea `Game` y `Play` con tasa 1 y `random` fijo; con `mono = 9` y café 0 son 20 de tinta por segundo. `zero = () => 0`; `themes` son las categorías reales)

```ts
it("la racha sube hasta ×5 y se pierde a los 3 segundos", () => {
  const { play } = setup({ mono: 9 });
  const streaks = Array.from({ length: 6 }, () => (play.step(1, [], true), play.catchWord("casa", false).streak));
  expect(streaks).toEqual([1, 2, 3, 4, 5, 5]);
  play.step(3.1, [], true);
  expect(play.catchWord("casa", false).streak).toBe(1);
});
it("cazar paga una décima de segundo por racha, y el doble con un mono", () => {
  const { play, game } = setup({ mono: 9 });
  expect(play.catchWord("casa", false).ink.toNumber()).toBeCloseTo(2);
  expect(play.catchWord("casa", true).ink.toNumber()).toBeCloseTo(8);
  expect(game.ink.toNumber()).toBeCloseTo(10);
});
it("el encargo se cumple con tres que sirvan y las copiadas no entran en el libro", () => {
  const { play, game } = setup({ mono: 9 });
  play.order = { order: { kind: "theme", name: "Animales", words: ["gato", "foca"] }, got: 0, left: 50 };
  play.bananas = 4;
  expect(play.catchWord("mesa", false).fits).toBe(false);
  play.catchWord("gato", false);
  play.catchWord("foca", false);
  expect(play.catchWord("gato", false).done!.toNumber()).toBeCloseTo(900);
  expect([play.order, play.bananas, game.found.size, game.bookWords.size]).toEqual([null, 5, 0, 0]);
});
it("el reloj del encargo se detiene si la franja no está despierta", () => {
  const { play } = setup({ mono: 9 });
  play.order = { order: { kind: "starts", letter: "m" }, got: 0, left: 1 };
  expect(play.step(60, [], false)).toEqual(expect.not.arrayContaining([{ type: "gaveUp" }]));
  expect(play.step(1.1, [], true)).toContainEqual({ type: "gaveUp" });
});
it("la lora pide lo que ya sale a menudo", () => {
  const recent = [...Array(20).fill("mar"), ...Array(80).fill("sol")];
  const order = chooseOrder(recent, themes, () => 0.9);
  expect(recent.filter((w) => fits(order, w)).length).toBe(20);
  expect(chooseOrder(["mar"], themes, () => 0.9).kind).toBe("theme");
  expect(fits({ kind: "starts", letter: "a" }, "águila")).toBe(true);
});
it("un plátano triplica a un mono 12 segundos y una ausencia no lo nota", () => {
  const { play, game } = setup({ mono: 0 });
  play.eat();
  expect(game.lettersPerSecond).toBe(6);
  expect(game.away(10, zero, 0).ink.toNumber()).toBeCloseTo(20);
  play.step(12.1, [], true);
  expect(game.lettersPerSecond).toBe(2);
});
it("los plátanos se acaban y se reponen cada 20 segundos", () => {
  const { play } = setup({ mono: 0 });
  expect([1, 2, 3, 4].map(() => play.throwBanana())).toEqual([true, true, true, false]);
  play.step(20.1, [], false);
  expect(play.bananas).toBe(1);
});
```

  Además: el ladrón paga 600 y 1200; despertar paga 100; no hay más de una palabra cada 1,5 s; `reset()` deja la racha, el encargo y el frenesí a cero.
- [x] **Paso 2:** fallan por `play.ts` inexistente. **Paso 3:** implementar y quitar las pruebas de hojas y ánimo; en verde.
- [x] **Paso 4: equilibrar.** `simular --activo` suma, con acierto del 80 %, `0,8 × dt × (0,1 × 4 / 1,5 + 45/180 + 1,33 × 30/150 + 5/90)` segundos de producción media y `0,8 × 2 × 12/20` monos de más. A la vez, `--partidas=4` con y sin `--activo`, y `--comprobar`. Esperado: sin la opción, 6,3 / 17,6 / 24,1 h como hoy; con ella, «Gran lectura» entre 8,8 y 11,7 h (entre el doble y vez y media de rápido). Si no entra, escalar todos los `pays` por el mismo factor y repetir. Anotar los valores finales en el diseño.

### Tarea 4: el mundo que se toca

**Files:** Create `games/monos/src/world.ts`, `world.test.ts`, `pointer.ts`, `hits.ts`; Modify `scene.ts`, `main.ts`

**Produces:**
- `world.ts`: `class World` con `monkeys: Walker[]`, `bubbles`, `fruit`, `thief`, `parrot`, `bits`, `notes` y
  - `step(dt: number, view: { cam: number; width: number }): WorldEvent[]`; `WorldEvent` es `{ type: "hit"; bubble } | { type: "hitThief" } | { type: "ate"; index }`
  - `setCrew(count: number)`, `grab(index)`, `dragTo(x, y)`, `release(vx, vy)`, `dropBanana(x, y)`, `spawnBubble(text, copied)`, `nap()`, `reset()`
- `Walker.mode`: `"desk" | "walk" | "held" | "fly" | "eat"`; `Walker.asleep: boolean`
- `hits.ts`: `targetAt(x, y): Target | null` y `outline(): Hits` para `shell.setHits`, con la misma lista de zonas para las dos
- `pointer.ts`: `createPointer(element, world, play, scene)`; despierta, agarra, lanza, caza, da plátanos y compra

Decisiones:
- Despierta al tocar el tronco; vuelve a reposo 1,5 s después de salir de la zona de 140 px sobre él. En reposo no flotan palabras, pero ladrón y lora se ven y el ladrón se puede pillar.
- `setHits` se manda solo cuando cambia, como mucho 10 veces por segundo; con algo en la mano, `all: true`.
- El arrastre termina con `pointerup`, `pointercancel`, `lostpointercapture` o un `pointermove` sin botón.
- Tras cobrar algo, 400 ms en los que otro clic a menos de 12 px no hace nada.
- Las palabras no salen sobre las compras ni sobre la lora, y no se solapan entre sí.
- Un mono recién contratado cae del cielo sobre su mesa.
- La mano agarra 20 u por encima del centro del cuerpo. Un mono en el aire toca lo que esté a menos de 24 u de ese centro.

- [x] **Paso 1: pruebas que fallan** (`view = { cam: 0, width: 960 }`; `crew(n)` crea un `World` con `n` monos y `run(world, s)` lo avanza y junta los avisos)

```ts
it("un mono lanzado con cualquier fuerza vuelve a su mesa sin salirse", () => {
  for (const [vx, vy] of [[520, -420], [-520, -420], [0, 300], [900, 0]]) {
    const world = crew(9);
    world.grab(4);
    world.dragTo(700, 100);
    world.release(vx, vy);
    for (let t = 0; t < 20; t += 0.05) {
      world.step(0.05, view);
      expect(world.monkeys[4].x).toBeGreaterThanOrEqual(view.cam);
      expect(world.monkeys[4].x).toBeLessThanOrEqual(view.cam + view.width);
    }
    expect(world.monkeys[4]).toMatchObject({ mode: "desk", x: homeOf(4) });
  }
});
it("cada palabra tocada en vuelo se caza una sola vez", () => {
  const world = crew(9);
  world.spawnBubble("casa", false);
  const { x, y } = world.bubbles[0];
  world.grab(0);
  world.dragTo(x, y - 20);
  world.release(0, 0);
  expect([...world.step(0.05, view), ...world.step(0.05, view)].filter((e) => e.type === "hit")).toHaveLength(1);
  expect(world.bubbles).toHaveLength(0);
});
it("un plátano lo come uno y los demás vuelven", () => {
  const world = crew(9);
  world.dropBanana(homeOf(4), 200);
  const events = run(world, 15);
  expect(events.filter((e) => e.type === "ate")).toHaveLength(1);
  expect(world.monkeys.every((m) => m.mode === "desk")).toBe(true);
});
it("reiniciar con un mono en la mano y otro en el aire deja uno, en su mesa", () => {
  const world = crew(9);
  world.grab(3);
  world.monkeys[5].mode = "fly";
  world.reset();
  world.setCrew(1);
  expect(world.monkeys).toHaveLength(1);
  expect(world.monkeys[0]).toMatchObject({ mode: "desk", x: homeOf(0) });
  expect(() => world.release(0, 0)).not.toThrow();
});
```

- [x] **Paso 2:** fallan. **Paso 3:** implementar; en verde.
- [x] **Paso 4:** en la app en desarrollo, con ratón real por CDP: cazar tres seguidas (×3), doble clic en una palabra (paga una vez, no gasta plátano), clic en una a punto de irse, cumplir un encargo de letras y otro de tema, pillar al ladrón de un clic y con un mono, despertar a uno dormido, soltar un mono fuera de la ventana. Consola sin errores.
- [x] **Paso 5:** repetir los 50 clics alternados de la tarea 1 con palabras y monos moviéndose: 0 equivocados.

### Tarea 5: comprar, recorrer y publicar

**Files:** Create `games/monos/src/notices.ts`; Modify `scene.ts`, `hits.ts`, `pointer.ts`, `main.ts`, `publish.ts`, `index.html`, `style.css`; keep `shop.ts`

**Consumes:** `offer(game, id)`, `Target`, `World.reset()`, `Play.reset()`

Decisiones:
- Carteles de compra: precio siempre; al pasar el ratón, nombre, efecto y nivel. Dorado si alcanza; si no, apagado con el progreso. La mesa vacía también contrata.
- Imprenta: «43,6 K de 60 K palabras» o, al llegar, «Publicar: +12 de fama» en dorado. Con la vista lejos, sale además un cartel junto al contador que lleva allí.
- Frase: tira de papel junto a la imprenta con unas tijeras, hasta 40 letras y «…». Con el tablón lleno se abre el álbum, como hoy.
- Rueda y flechas ◀ ▶ recorren media pantalla; un botón de casa vuelve a las compras.
- Agacharse: botón ▼ a la derecha del contador. Baja en 250 ms hasta dejar unos 30 px; un clic en lo que asoma la levanta. No se guarda.
- Avisos: el resumen de ausencia es un papel con × que se queda hasta cerrarlo; el de guardado fallido sale aparte y se quita al guardar bien.
- Publicar guarda **antes** de animar. La animación: luces fuera, los monos salen con maleta por la derecha, queda uno, cae el libro. Unos 4 s.

- [x] **Paso 1:** con una partida lista para publicar: publicar con un mono en la mano y un encargo a medias; matar la app a mitad de la animación y reabrir: 13 libros, un mono, ninguna tinta de más.
- [x] **Paso 2:** las cuatro compras, contratar diez seguidas sin mover el ratón, contratar desde la mesa vacía, recortar con sitio y con el tablón lleno, recorrer 150 monos y volver a casa.
- [x] **Paso 3:** agacharse y levantarse. Agachada, el clic donde antes había monos llega a la ventana de abajo.
- [x] **Paso 4:** ausencia de 2 horas y, a la vez, un guardado que falla (carpeta de datos de solo lectura): los dos avisos se leen y ninguno borra al otro.

### Tarea 6: el álbum y el teclado

**Files:** Modify `games/monos/src/album.ts`, `publish.ts`, `library.ts`, `main.ts`, `index.html`, `style.css`; Create `games/monos/src/market.ts`

**Produces:** `createMarket(game, actions: { changed, publish, clip })`: pestaña «Compras» del álbum, la primera, con las cuatro compras, recortar y publicar como botones.

Decisiones:
- El álbum y la imprenta son `<dialog>` de hasta 760 × 400 px sobre la franja. Al abrir, `shell.setFocusable(true)`; al cerrar, `false`. Se cierran con × y Esc.
- Clic fuera: llega a la ventana de abajo y el álbum sigue abierto.
- Se abre desde un botón junto al contador, desde los libros publicados (pestaña «Libros») y desde la bandeja.
- Mismo aspecto que la franja: papel, contorno oscuro, esquinas irregulares. La estantería copiada como imagen no cambia.

- [x] **Paso 1:** solo con teclado, desde «Abrir álbum» en la bandeja: las cuatro compras, recortar, elegir título, publicar, exportar e importar, y Esc. Foco siempre visible.
- [x] **Paso 2:** escribir en otra ventana, abrir el álbum, cerrarlo con Esc: el cursor vuelve a esa ventana y se puede seguir escribiendo.
- [x] **Paso 3:** con el álbum abierto los monos siguen; el reloj del encargo se detiene.

### Tarea 7: que se vea bien siempre

- [x] **Paso 1:** capturas con 1, 9 y 150 monos, en reposo, despierta y agachada, sobre fondo blanco y negro, a escalas 1, 1,25 y 1,5, y con 1366 de ancho. Mirarlas todas. Nada recortado, tapado ni recto donde no toca.
- [x] **Paso 2:** contraste ≥ 4,5 en todos los textos, sobre papel y sobre madera.
- [x] **Paso 3:** con movimiento reducido: sin balanceos ni parpadeo; publicar cambia de golpe; lanzar y cazar siguen funcionando.
- [x] **Paso 4:** partida nueva durante 5 minutos: con un solo mono hay algo que hacer desde el primer momento y se entiende sin instrucciones. Si no, corregirlo aquí.
- [x] **Paso 5:** borrar lo que ya no se usa: `tower.ts`, `art.ts`, `spots.ts`, `floating.ts`, `controls.ts`, sus pruebas, `Jersey15.ttf` y su licencia, y `BigView`/`run_with` si ningún juego los llama.

### Tarea 8: comprobación final

**Files:** Modify `docs/superpowers/specs/2026-12-23-franja-monos-design.md`, este plan, `README.md`

- [x] **Paso 1:** `pnpm test`, `pnpm check` y `cargo test -p corner-shell` en verde.
- [x] **Paso 2:** con Monos cerrado, `pnpm --filter monos app:build`. Si el usuario lo tiene abierto, pedirle que lo cierre.
- [x] **Paso 3:** en `target/release/monos.exe`, con una copia de una partida de la versión 3: recorrido completo de las tareas 4 a 6, 13 libros tras matar la app al publicar.
- [x] **Paso 4:** CPU y memoria con 150 monos, 137 000 palabras y 6 000 letras por segundo: reposo, despierta y agachada, tres muestras de 20 s, y 5 minutos seguidos por si la memoria crece.
- [x] **Paso 5:** los otros tres juegos abren mini y panel como antes.
- [x] **Paso 6:** un revisor independiente lee el diff contra la copia de `copias/`, con el diseño, este plan y el Review Focus. Los fallos importantes se arreglan con una prueba que falle antes.
- [x] **Paso 7:** resultados medidos en el diseño, casillas marcadas y carpetas temporales propias borradas. La copia de la torre se queda. (Las carpetas temporales siguen: un control de seguridad impidió borrarlas.)
