# Prestigio de Monos: plan de trabajo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** publicar un libro reinicia la vuelta a cambio de fama permanente, y los libros quedan en una estantería que se copia como imagen.

**Architecture:** las reglas son funciones puras en `balance.ts`; `Game` lleva las palabras del libro aparte del diccionario personal y sabe publicar. La estantería calcula sus lomos una vez y los usan tanto la página como el PNG. Un simulador rápido, comprobado contra `Game`, vigila el ritmo.

**Tech Stack:** el de Monos, sin dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-12-19-prestigio-monos-design.md`

## Global Constraints

- Sin git: cada tarea termina con `pnpm test` y `pnpm check` en verde, no con un commit.
- Hay otro trabajo en marcha en `games/gotas`, `games/lampara` y `packages/core`: no se tocan. Única excepción: el plan B de la tarea 5, que se consulta antes.
- Textos en español, con el tono de los actuales. Sin ventanas emergentes ni sonidos.
- Pruebas en la app siempre con `TESTGAMES_DATA_DIR` en una carpeta temporal.
- Mínimo 60 000 palabras; 1 punto por publicar, 1 por cada 2 000 de más y 1 por cada letra a partir de la undécima; +10 % de tinta por punto, sumando.
- «Lectura» cuesta 5e9 y «Gran lectura» 1e11.

## Review Focus

1. Doble clic en «Publicar libro»: un solo libro. (Tarea 2)
2. Frase ya cobrada que espera sitio con el tablón lleno: al publicar ocupa el hueco, no se pierde. (Tarea 4)
3. Partida con las marcas del libro cortadas: se rechaza entera y la partida en curso sigue. (Tarea 2)
4. Los monos siguen escribiendo con la confirmación abierta: la fama mostrada se actualiza y coincide con la que se da. (Tarea 4)
5. «Por segundo» justo después de publicar: no arrastra la tinta de la vuelta anterior. (Tarea 4)

---

### Tarea 1: reglas y costos

**Files:** Modify `games/monos/src/balance.ts`; Test `games/monos/src/monos.test.ts`

**Produces:**
- `PUBLISH = { minWords: 60_000, wordsPerPoint: 2_000, freeLetters: 10 }`, `FAME_BONUS = 0.1`
- `fameFor(words: number, longestLength: number): number` (0 por debajo del mínimo)
- `nextPointAt(words: number): number` (palabras que dan el siguiente punto; 60 000 por debajo del mínimo)

- [x] **Paso 1: pruebas que fallan**

```ts
it("fama: nada bajo el mínimo, luego por tramos y por letras", () => {
  expect([59_999, 60_000, 61_999, 62_000].map((w) => fameFor(w, 10))).toEqual([0, 1, 1, 2]);
  expect([fameFor(60_000, 12), fameFor(72_000, 15), fameFor(97_800, 15), fameFor(60_000, 3)]).toEqual([3, 12, 24, 1]);
  expect([0, 59_999, 60_000, 61_999, 62_000].map(nextPointAt)).toEqual([60_000, 60_000, 62_000, 62_000, 64_000]);
});
```

  En «premios y costos del diseño», añadir `expect([cost("escritura", 3), cost("escritura", 4)]).toEqual([5e9, 1e11])`.
- [x] **Paso 2:** `pnpm --filter monos test` falla por `fameFor` inexistente.
- [x] **Paso 3:** implementar y cambiar los dos costos de `RUNGS`.
- [x] **Paso 4:** pruebas y `pnpm --filter monos check` en verde.

### Tarea 2: publicar y guardar

**Files:** Create `games/monos/src/marks.ts`; Modify `games/monos/src/sim.ts`, `games/monos/src/main.ts` (solo versión y migraciones); Test `games/monos/src/monos.test.ts`

**Consumes:** `fameFor`, `FAME_BONUS`.

**Produces:**
- `marks.ts`: `encodeMarks(all: Iterable<string>, marked: Set<string>): string` y `decodeMarks(marks: string, all: string[]): Set<string>`. Un bit por palabra, en el orden de `all`, en base64. `decodeMarks` lanza si el número de bytes no es `ceil(all.length / 8)`.
- `interface Book { title: string; words: number; longest: string; fame: number; at: number }`
- En `Game`: `books: Book[]`, `bookWords: Set<string>`, `bookLongest: string`, `get fame(): number` (suma de los libros), `get fameOnPublish(): number`, `publish(now: number, boardIndex?: number): Book | null`
- `GameData` gana `books: Book[]` y `book: { marks: string; longest: string }`. `migrateToBooks(data: unknown): unknown` lleva de la versión 2 a la 3. `SAVE_VERSION = 3`.

Decisiones:
- El `Detector` recibe `bookWords`, así el ×10 vuelve con cada libro. `found` solo crece, y `collect` se llama solo cuando la palabra es nueva en `found`.
- `publish` vacía `bookWords` con `clear()`, porque el `Detector` guarda esa misma referencia. Conserva el detector y su posición: la hoja y el `Ticker` dependen de ella.
- `publish` devuelve `null` sin cambiar nada si no se llega al mínimo, o si hay frases en el tablón y `boardIndex` no señala ninguna. Con el tablón vacío, el título es `bookLongest`.
- `away().words` cuenta las palabras nuevas del libro.
- Al migrar, todas las palabras encontradas cuentan para el primer libro y `bookLongest` es `longest`.

- [x] **Paso 1: pruebas que fallan.** Ayudante: `const ready = (game: Game, n = 60_000) => { for (let i = 0; i < n; i++) game.bookWords.add(`w${i}`); game.bookLongest = "constantemente"; }`

| Prueba | Comprueba |
| --- | --- |
| «publicar reinicia la vuelta y conserva lo demás» | Con tinta, cuatro niveles, frase pendiente, `found`, categoría completa, récords y 2 frases en el tablón: `publish(5, 0)` devuelve `{ title: "sol mono", words: 60_000, longest: "constantemente", fame: 5, at: 5 }`. Tinta 0, niveles 0, `phrase` nula, `bookWords` vacío, `bookLongest` `""`; `found`, récords y la otra frase intactos |
| «la fama multiplica junto a lo demás» | Tras publicar con 5 de fama y una categoría completa, `multiplier` es `1.5 * 1.1` |
| «no se publica antes de tiempo, sin título ni dos veces» | 59 999 palabras → `null`; tablón con frases y sin índice, o índice 9 → `null`; segunda llamada seguida → `null`; `books.length` es 1 |
| «con el tablón vacío titula la palabra más larga» | `publish(0)!.title` es `"constantemente"` |
| «en el segundo libro el ×10 vuelve y la categoría no se cuenta otra vez» | Con `assets(["aaa"])` y la categoría `["aaa"]`: `step(2, always)`, publicar y `step(2, always)` otra vez. El primer `match` de ambas vueltas tiene `first: true` y `pay: 10`; `categories[0].found` sigue en 1 |
| «las marcas van y vuelven» | Con 0, 1, 8 y 9 palabras; y `decodeMarks` lanza con un byte de menos y con uno de más |
| «migra de la versión 2» | `migrateToBooks` sobre una partida sin `books` ni `book`: `bookWords` igual a `found`, `books` vacío, tinta y niveles iguales |

  Añadir a «rechaza datos inválidos»: `{ books: [{ title: 3 }] }`, `{ books: [{ title: "a", words: 1, longest: "a", fame: -1, at: 0 }] }` y `{ book: { marks: "AAAA", longest: "" } }`. En «migra una partida del prototipo», encadenar las dos migraciones. En «limita las letras por paso», usar `game.bookWords.add("aaa")`.
- [x] **Paso 2:** fallan por `publish` y `marks.ts` inexistentes.
- [x] **Paso 3:** implementar; en `main.ts`, `MIGRATIONS = { 1: migrateFromPrototype, 2: migrateToBooks }`.
- [x] **Paso 4:** `pnpm test` y `pnpm check` en verde.

### Tarea 3: simulador fiable

**Files:** Create `games/monos/scripts/rapido.ts`; Modify `games/monos/scripts/simular.ts`, `README.md`, `docs/superpowers/specs/2026-12-19-mvp-monos-design.md`

**Consumes:** `fameFor`, `FAME_BONUS`, `Game`.

**Produces:** `pnpm --filter monos simular [--partidas=8] [--libros=1] [--costos=…] [--horario=continuo|normal] [--comprobar]`

Punto de partida, ya validado: `C:/Users/cleve/AppData/Local/Temp/claude/s/914943358679/scratchpad/rapido.ts`. Si ya no existe, el método es este:
- Autómata Aho-Corasick con todo el diccionario en un `SharedArrayBuffer` que comparten hasta 8 `worker_threads`. Cada nodo guarda la palabra más larga que termina ahí: una consulta por letra, en vez de hasta 13 búsquedas.
- Las letras de los dos últimos peldaños se eligen con sumas acumuladas. Se consume el azar en el mismo orden que `Writer`.
- Todas las letras cuentan. Con `--horario=normal`: 8 h abierto y 16 h cerrado al día; cerrado paga 8 h, de las que se escriben 200 000 letras.
- Publica cuando la fama por hora del último tramo baja de la media del libro.

- [x] **Paso 1:** escribir `--comprobar`: con la misma semilla, 1 hora en `Game` (`away(dt, random, Infinity)`) y en el simulador rápido dan las mismas palabras, los mismos niveles y la misma tinta (error relativo < 1e-6). Si no coinciden, termina con código 1.
- [x] **Paso 2:** portar el simulador y usar las constantes de `balance.ts`, sin copiarlas. `--comprobar` pasa.
- [x] **Paso 3:** `pnpm --filter monos simular --partidas=8 --libros=6`. Las medianas cumplen esta tabla, de la mitad al doble:

| Momento | Esperado |
| --- | --- |
| Primera compra · Teclado | < 30 s · 2 min |
| Barra · Sílabas | 12 min · 41 min |
| Lectura · Gran lectura | 6 h · 18 h |
| Libro 1 | 24 h, +24 de fama |
| Libros 2 a 6 | 6 a 8,3 h, +10 a +13 de fama |

- [x] **Paso 4:** corregir la tabla de tiempos del diseño del MVP, con una nota de por qué estaba mal, y la fila de `simular` en el README.

### Tarea 4: pestaña «Libros»

**Files:** Create `games/monos/src/shelf.ts`, `games/monos/src/shelf.test.ts`; Modify `games/monos/src/panel.ts`, `games/monos/src/main.ts`, `games/monos/index.html`, `games/monos/src/style.css`

**Consumes:** `Game.publish`, `fame`, `fameOnPublish`, `books`, `bookWords`, `bookLongest`, `nextPointAt`.

**Produces:**
- `interface Spine { title: string; color: string; ink: string; height: number }` y `spines(books: Book[]): Spine[]`. Color según el título; `ink` es el color del texto, con contraste de al menos 4,5. Alto de 96 px con 60 000 palabras a 140 px con 100 000 o más.
- `PanelActions` gana `onPublish: () => void`.

- [x] **Paso 1: pruebas que fallan** de `spines`: mismo título, mismo color; alturas 96 · 118 · 140 · 140 con 60 000 · 80 000 · 100 000 · 150 000 palabras; todos los pares de la paleta tienen contraste ≥ 4,5; lista vacía da `[]`.
- [x] **Paso 2:** implementar `spines`. Pruebas en verde.
- [x] **Paso 3:** pestaña `tab-libros` / `panel-libros`, según el dibujo del diseño:
  - Cabecera «Fama 36» y «tinta +360 %»; oculta hasta el primer libro.
  - «Libro N», barra y «43,6 K / 60 K», palabra más larga del libro.
  - Botón «Publicar», desactivado bajo el mínimo. Pasado el mínimo: «Publicar: +12 de fama» y «Siguiente punto con 74 K palabras».
  - Punto dorado en la pestaña cuando se puede publicar, con texto para lectores de pantalla.
  - Estantería con los lomos en vertical y puntos suspensivos si no cabe el título. Cada lomo es un botón: al pulsarlo muestra título, palabras, palabra más larga, fama y fecha.
- [x] **Paso 4:** confirmación dentro del mismo panel:
  - Lista de frases del tablón para elegir una; si está vacío, dice qué palabra será el título.
  - «Se reinicia: tinta, monos, mejoras y escritura. Se queda: fama, colección, récords y tablón.»
  - «Publicar libro», desactivado hasta elegir título, y «Todavía no», que recibe el foco.
  - La fama se actualiza en cada `draw`.
- [x] **Paso 5:** al publicar, si hay una frase en espera (`waiting`), entra en el hueco libre. Después, `onPublish`: en `main.ts` vacía `recent`, pone `clock` a 0 y guarda al momento; si falla, muestra el mismo aviso que `autosave`.
- [x] **Paso 6:** `pnpm test` y `pnpm check` en verde. En `pnpm monos`, con una partida de 60 000 palabras, recorrer los cinco puntos de Review Focus y mirar el panel con 0, 1 y 12 libros.

### Tarea 5: copiar la estantería

**Files:** Modify `games/monos/src/shelf.ts`, `games/monos/src/panel.ts`, `games/monos/index.html`

**Consumes:** `spines`.

**Produces:** `drawShelf(books: Book[]): HTMLCanvasElement`, al doble de resolución y con varias baldas si hace falta; `copyShelf(books: Book[]): Promise<void>`.

- [x] **Paso 1:** implementar. `copyShelf` pasa la promesa del PNG a `new ClipboardItem({ "image/png": … })` dentro del mismo clic, para no perder el permiso del gesto.
- [x] **Paso 2:** botón «Copiar estantería como imagen», visible desde el primer libro. Responde «Imagen copiada.» o «No se pudo copiar la imagen.».
- [x] **Paso 3:** `pnpm --filter monos app:build`, copiar en la app compilada y pegar en Paint. Si WebView2 no lo permite, parar y avisar: el plan B (guardar el PNG en Imágenes) añade un comando a `core`.

### Tarea 6: verificación en la app compilada

- [x] **Paso 1:** generar una partida de la versión 2 con más de 60 000 palabras y abrirla: conserva tinta, niveles, colección y tablón, y deja publicar.
- [x] **Paso 2:** publicar, salir desde la bandeja y reabrir: siguen el libro, la fama y el +10 % por punto.
- [x] **Paso 3:** exportar, importar esa misma partida e intentar importar una con las marcas cortadas.
- [x] **Paso 4:** sin nada más en marcha, medir CPU (< 2 %) y memoria con 6 000 letras por segundo, y cuánto tarda en guardar 1,4 MB. Anotar los resultados en el diseño.
