# La caja de cerillas de Universo: plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** cambiar el panel de «Universo en una caja» por una caja de cerillas suelta en el escritorio, donde todo se hace tocando objetos.

**Architecture:** las reglas siguen siendo código puro: `dust.ts` mueve el polvo, `sim.ts` lleva la partida y `save.ts` la guarda y convierte. Encima, `space.ts` y `sparks.ts` dibujan en dos lienzos, `table.ts` pone los objetos en la mesa y `hands.ts` traduce ratón y teclado a órdenes de la partida. La ventana es `corner_shell::run_object`, la de la repisa de Lámpara, sin cambios.

**Tech Stack:** el de Universo (TypeScript, Vite, Vitest, Tauri 2). Sin dependencias nuevas. Se retira WebGL: el lienzo simple tarda 1,3 ms por fotograma con la caja llena.

**Spec:** `docs/superpowers/specs/2026-12-23-caja-universo-design.md`. El dibujo parte de `docs/superpowers/bocetos/2026-12-23-caja-universo.html`.

## Global Constraints

- Sin git. Antes de empezar: `copias/universo-panel-2026-12-24.zip` con `games/universo` (sin `node_modules`, `dist`, `target` ni `gen`) y `copias/universo-panel.exe`. Cada tarea termina con `pnpm --filter universo test` y `check` en verde, no con un commit.
- No se tocan `packages/core` ni los demás juegos: hay otras sesiones en esta carpeta.
- `target/release/universo.exe` no se reemplaza hasta la tarea 6. Las compilaciones intermedias usan `CARGO_TARGET_DIR` en el scratchpad.
- Pruebas en la app siempre con `TESTGAMES_DATA_DIR` en una carpeta temporal. Antes de mover el ratón de verdad, avisar al usuario.
- Precios, topes y etapas de los objetos no cambian, salvo que Materia densa, Gravedad y Fuerza nuclear aparecen con la primera estrella.
- Ventana: guardada 150 × 145, abierta 900 × 560, en píxeles CSS. Escala: 3,9 píxeles por unidad.
- Cajón: 68,75 de alto (22 celdas de 3,125) y entre 30 y 143,75 de ancho (46 celdas). Tope de ancho: `100 + 2,1875 × nivel de Energía oscura`.
- Límites: CPU < 2 % guardada y < 5 % abierta; memoria < 180 MB.
- Letras: «Franklin Gothic Medium» e «Ink Free», las dos de Windows. Textos en español, con contraste de 4,5 o más.
- Con `prefers-reduced-motion`, los rayos no tiemblan y la tiza no vuela.

## Review Focus

1. Windows corta el arrastre, o guardas la caja con algo en la mano: cada objeto vuelve a su sitio, nada se cobra y el dedo deja de apretar. (Tarea 4)
2. Cierras el cajón con estrellas clavadas, un agujero negro y 24 planetas: nada queda fuera, no se pierde un planeta y ninguna clavada se funde. (Tarea 1)
3. Partida antigua con una estrella de 800 clavada: sigue clavada, y se puede soltar. (Tarea 1)
4. Compras tiza con 3.000 granos en la caja: no falla, y no nace masa de más. (Tarea 1)
5. El equipo se suspende con el dedo apretado o una cerilla encendida: al volver, el dedo está suelto y la cerilla, gastada; no hay premios por ese rato. (Tarea 4)

---

### Tarea 1: las reglas

**Files:** Create `games/universo/src/dust.ts`, `save.ts`; Modify `balance.ts`, `sim.ts`; Rewrite `universo.test.ts`

**Produces:**
- `balance.ts`: `HIGH`, `WIDEST`, `BASE_WIDTH = 100`, `NARROWEST = 30`, `FIRST_GRAINS = 344`, `FINGER = { reach: 19.5, lights: 9 }`, `MAGNET = { reach: 26, force: 70 }`, `LENS_REACH = 10`, `MATCHES = { count: 4, burns: 9, every: 120, grains: 20, reach: 6, star: 5 }`, `PRIZE = { lit: 4, gap: 6, burst: 45 }`, `CHALK = { grains: 40, seconds: 0.8 }`; `widest(level): number`. Desaparecen `BOX`, `GRID`, `pull`, `ConstantId`, `CONSTANT_IDS`, `isConstant`.
- `dust.ts`: `class Dust` (como hoy), `COLS`, `ROWS`, `CELL`, `cellOf(x, y)`, `class Field` con `density`, `measure(dust)`, `attract(dust, stars)` y `pullAt(x, y)`.
- `sim.ts`, `class Game`:
  - `width`, `target`, `fromWidth`, `magnet: Spot | null`, `lens: Spot | null`, `finger: Finger | null`, `matches`, `burning` (segundos o 0), `chalk: Spot | null` (dónde raspa ahora).
  - `step(): Events`; `Events` gana `merged: Star[]` y `prizes: Prize[]`, con `Prize = { kind: "lit" | "burst"; x; y; gained: Record<Currency, Decimal> }`.
  - `stir(dt)`: mueve solo el polvo y el cajón; `step()` descuenta lo ya movido.
  - `slideTo(width)`, `shake(vx, vy)`, `strikeMatch(): boolean`, `touchFlame(x, y): "nube" | "estrella" | null`, `around(x, y): number`, `clouds(): Spot[]`, `under(star): boolean`, `buy(id, star?)`, `canToggle`, `toggle`, `away`, `average`.
- `save.ts`: `GameData` (versión 3), `fromPrototype`, `fromPanel`, `readSave(data): GameData` que lanza si algo no se entiende.

Decisiones:
- El imán y la lupa se guardan en unidades del cajón y se mueven con él. Al cerrarlo, la funda los empuja.
- `stir` reparte el tirón igual que `step`, y la agitación de las nubes va con la raíz de `dt / 0.1`: a 10 por segundo da lo mismo que hoy.
- Una estrella empujada por la funda se funde con la que toque a menos de `1,3 × (r₁ + r₂)`. Queda la más pesada en su sitio, con `spent` medio según la masa. Los planetas de la otra se sueltan y `settle()` les busca sitio.
- La cerilla se descuenta al encenderla.
- `remember` guarda dos listas de minutos: `recent`, para los premios y la etiqueta, y `calm`, solo minutos completos sin dedo, cerilla, chincheta soltada, sacudida ni cierre del cajón. `away` paga con `calm`; si está vacía, con lo que produce la caja en ese momento.

- [x] **Paso 1: pruebas que fallan.** Las de hoy que siguen valiendo pasan al cajón nuevo; la comparación con el prototipo se quita. Nuevas, con estos nombres y valores:
  - «mientras aprietas, el polvo va hacia el dedo»: grano a 15 unidades se acerca en 1 s; a 25, igual que sin dedo.
  - «`stir` tres veces y un `step` dan un solo paso de economía»: `massRate`, polvo entrado y edad de las estrellas avanzan 0,1 s.
  - «una cerilla prende 20 granos, no 19, y no cerca de otra estrella»; «hace estallar una de 300 sin agujero, y a una de 299 no le hace nada»; «hay cuatro, dura 9 segundos y vuelve una cada 120».
  - «cerrar el cajón funde las que se tocan»: 100 y 200 de masa dan 300, con `spent` 0,2 y 0,5 → 0,4. «Las clavadas se apartan y no se funden». «No se cierra por debajo de 30». «Con agujero y 24 planetas, todo queda dentro y siguen siendo 24».
  - «ni apretar, ni agitar, ni mover el cajón crean masa».
  - «el imán trae +5 % de polvo por nivel solo sobre la caja»; «la lupa da +12 % por nivel a todas y gasta un 7 %»; «debajo, el doble de energía y un 40 % menos de vida».
  - «el cajón se abre hasta su tope y sigue al nivel si estaba abierto del todo»; «las nubes dependen de cuánto lo abras».
  - «prender con el dedo paga 4 s, una vez cada 6»; «estallar con cerilla paga 45 s»; «los premios no entran en las medias».
  - «solo se clavan de 300 a 499»; «una de 800 ya clavada sigue clavada y se puede soltar».
  - «la ausencia paga los minutos en que no metiste la mano».
  - «la tiza suelta 40 granos en 0,8 s, y con la caja llena no falla».
  - «la partida del panel se convierte»: `[50, 50]` con dial oscuro 20 pasa a `[71.9, 34.4]`; dial 0 deja el imán en la mesa y 3 lo pone en el centro; recursos, niveles y número de estrellas, planetas y granos, iguales.
- [x] **Paso 2:** `pnpm --filter universo test` falla por lo que no existe.
- [x] **Paso 3:** implementar. Las pruebas y `tsc` en verde.

### Tarea 2: el simulador, con el código real

**Files:** Modify `games/universo/scripts/simular.ts`; Create `games/universo/scripts/manos.ts`

**Produces:** `hands(game, random, every = 6): () => void`, el jugador simulado; `simular.ts` con `--jugador=nada | manos | quieto`, `--constantes` y `--premios`.

- [x] **Paso 1:** `--constantes`: las seis cajas de la segunda tabla de la spec, 3 partidas. Cada valor a menos de un 15 % del escrito.
- [x] **Paso 2:** `--premios`: jugar frente a mirar en las cuatro cajas (5/1/0/0, 12/5/4/1, 20/10/10/5 y 30/20/20/20). Energía y elementos por encima de mirar en las cuatro.
- [x] **Paso 3:** ritmo, 4 partidas de cada jugador en paralelo hasta 16 h y 2 hasta 40. Dentro de las filas de la tercera tabla, con un 15 % de margen.
- [x] **Paso 4:** si algo se sale, ajustar `PRIZE` y nada más, y corregir la tabla de la spec con lo medido.

### Tarea 3: la caja dibujada y el tacto del polvo

**Files:** Create `layout.ts`, `layout.test.ts`, `space.ts`, `sparks.ts`, `art.ts`; Rewrite `index.html`, `style.css`, `main.ts`; Delete `view.ts`

**Produces:**
- `layout.ts`: `WINDOW = { mini: [150, 145], open: [900, 560] }`, `UNIT = 3.9`, `MOUTH = 590`, `TOP = 40`, `STAGE = { x: 60, y: 100 }`; `toStage(x, y, width): Spot`, `toBox(x, y, width): Spot`, `inBox(x, y, width): boolean`, `starSize(mass): number` en píxeles, `rayRoom(x, y, angle): number`, lo que falta hasta el borde de la ventana.
- `space.ts`: `createSpace(canvas, game): { moved(now, dt), draw(now, scene), glass(target, spot), pick(x, y, margin?): Star | null }`.
- `sparks.ts`: `createSparks(canvas): { burst(star, elements), flash(star), draw(now) }`.
- `art.ts`: `sleeve()`, `THINGS`, `marble(ctx, x, y, r, index)`.

Decisiones:
- El dedo aprieta con 30 cálculos por segundo: un temporizador de 33 ms llama a `game.stir` mientras haya dedo o el cajón se mueva; el bucle común sigue a 10.
- El dibujo va a 30 fotogramas, a 60 con algo en la mano y a 12 guardada. Interpola entre los dos últimos movimientos.
- Guardada solo se dibujan las 23 unidades del cajón que asoman.
- `starSize(mass) = 7.6 × ∛(mass / 60)`, un 20 % menos que el boceto.

- [x] **Paso 1: pruebas que fallan** de `layout.ts`: ida y vuelta de `toStage` y `toBox`; el borde derecho del mundo cae siempre en `MOUTH`; `rayRoom` nunca sale de 900 × 560; ningún objeto ni etiqueta de la mesa se pisa ni se sale.
- [x] **Paso 2:** implementar y dibujar la partida real, sin objetos: cajón, funda, estrellas, planetas, agujero y polvo.
- [x] **Paso 3:** medir en el navegador con la caja llena: menos de 3 ms por fotograma, y menos de 4 ms por `stir`.

### Tarea 4: objetos, compras y gestos

**Files:** Create `table.ts`, `hands.ts`, `hits.ts`, `hands.test.ts`; Modify `main.ts`, `index.html`, `style.css`

**Produces:**
- `table.ts`: `createTable(game, onBuy): { update(), place(id, x, y), home(id), nudge(id), note(id | null) }`, con `ThingId = "tiza" | "color" | "iman" | "lupa" | "canica" | "chincheta" | "cerilla"`.
- `hands.ts`: `createHands(options): { stir(now, dt), step(), draw(now), busy(): boolean, reset() }`.
- `hits.ts`: `objectBoxes(mini: boolean): Hits["rects"]`.

Decisiones:
- Un clic en la etiqueta compra siempre. Un clic en la tiza, también. La canica comprada con su etiqueta busca estrella sola; arrastrada, va a la que elijas y se cobra al soltarla. La chincheta arrastrada usa una libre o, si no hay, se compra al clavarla.
- Los textos de las notas y las etiquetas de estrella son los del boceto, con los números del juego y «Nivel 7 de 30».
- Teclado: el de la spec. Cada objeto y cada etiqueta es un botón; las nubes que ofrece la cerilla salen de `game.clouds()`.

- [x] **Paso 1: pruebas que fallan** de lo que no necesita pantalla (`describeStar(star, holding)`, `cycle(list, from, by)`, `nextSpots(game, id)`).
- [x] **Paso 2:** implementar los gestos con ratón, y probar cada uno en el navegador con ratón real del panel.
- [x] **Paso 3:** teclado completo. Cada fila de «Cada cosa, en su objeto» se hace sin ratón, salvo agitar.
- [x] **Paso 4:** cortar cada gesto con `pointercancel`, con Esc y guardando la caja; y volver de 60 s sin reloj con el dedo apretado y con una cerilla encendida.

### Tarea 5: la ventana suelta

**Files:** Modify `games/universo/src-tauri/src/main.rs`, `main.ts`, `hits.ts`

- [x] **Paso 1:** `corner_shell::run_object(context, [(150.0, 145.0), (900.0, 560.0)], "Abrir la caja")`, `shell.setHits`, `setFocusable` y `onAlbum`, como en Lámpara.
- [x] **Paso 2:** agitar: cada fotograma se leen `screenX` y `screenY`; el cambio de velocidad, en unidades y con tope de 40, va a `game.shake`. Se comprueba en la app moviendo su ventana desde fuera. Si la página no ve la posición, se quita y se cuenta.
- [x] **Paso 3:** compilar en el scratchpad y abrir con una partida de prueba: abrir, guardar, conversión de una partida del panel y consola sin errores.

### Tarea 6: medir, compilar y contarlo

- [x] **Paso 1:** capturas vacía, a media partida y llena, guardada y abierta, sobre claro y oscuro, a escalas 1, 1,25 y 1,5. Corregir lo que se corte o no se lea.
- [x] **Paso 2:** CPU y memoria, tres muestras de 20 s: guardada y abierta, vacía y llena. Si se pasa: menos fotogramas en reposo y nubes ya pintadas entre pasos, por ese orden.
- [x] **Paso 3:** `pnpm --filter universo app:build` reemplaza `target/release/universo.exe`, con la partida real copiada antes.
- [x] **Paso 4:** con ratón de verdad, avisando antes: cada gesto, los huecos y mover la caja. Si el usuario usa el equipo, se deja pendiente y se dice. **Hecho el 25 dic: 18 de 18.**
- [x] **Paso 5:** actualizar `README.md` (línea de `simular`), el estado de la spec y la memoria.
