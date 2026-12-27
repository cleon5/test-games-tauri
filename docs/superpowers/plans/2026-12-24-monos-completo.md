# Monos completo: plan para tenerlo todo

24 dic 2026 · Estado: aprobado; boceto con visto bueno el 25 dic; entrega 1 en marcha

Pediste mejorar el UI y que el juego sea más entretenido y con más cosas que tocar. De las tres formas de jugar que te propuse, pediste un plan para tenerlas todas. **[tuya]** Las decisiones marcadas **[mía]** las puedes corregir.

Continúa [la franja](../specs/2026-12-23-franja-monos-design.md). Lo que aquí no se menciona sigue igual.

## El problema, medido

| Hoy | Dato |
| --- | --- |
| Palabras que cazar | 40 por minuto desde el tercer minuto, siempre con el mismo clic |
| Todo lo demás junto: lora, ladrón, siestas y compras | Unas 2 por minuto |
| Primer minuto de una partida nueva | 10 palabras y un hueco de 26 segundos sin nada que hacer |
| Lo que haces y se queda a la vista | Nada |

## Las cuatro entregas

Cada una termina con un `monos.exe` que puedes jugar. Si después de una prefieres cambiar el orden o parar, lo hecho funciona igual.

| | Qué ganas | Qué cambia del UI |
| --- | --- | --- |
| **0. Boceto** | Pruebas las cuatro en el navegador, en pequeño | Ves el aspecto antes de tocar la app |
| **1. Tendedero** | Compones frases con las palabras que cazas | Tinta, plátanos, «Álbum» y «Bajar» dejan de ser cajitas |
| **2. Oficios** | Los monos tienen nombre y un puesto que eliges tú | Placas con nombre y gorros |
| **3. Trastadas** | Torres, columpio y sorpresas | Un cubo, una liana y aviones de papel |
| **4. El libro** | Hojeas tus frases, tus monos y tus libros | El álbum deja de ser un panel con pestañas |

El tendedero va primero porque da más juego y porque necesita el sitio que hoy ocupan las cajitas. El libro va el último porque enseña lo que crean las otras tres. **[mía]**

## Entrega 1: el tendedero

```
 ──o─────────────o──────────────────o───────────o──╮
   Mi abuela no sabe [ dudar ], pero lo hace [ ____ ]   │ ← tira para que la lean
                                                        ╯
        tirando        colgando        madera
```

- Hay una frase con uno o dos huecos colgada sobre el tronco.
- Cada hueco pide una forma de palabra. Las que encajan llevan una pinza.
- Un clic la caza, como siempre, y la cuelga. Si el hueco ya tenía otra, la cambia.
- Con la frase completa, **tú decides cuándo leerla** tirando del cordel. Un mono la lee en voz alta y los demás se ríen, aplauden o le tiran papeles.
- Paga más cuanto más largas son las palabras. Un clic en la frase leída la guarda en el tablón, y desde ahí puede ser el título de tu próximo libro.
- Cazar baja de 40 a unas 25 palabras por minuto, para que dé tiempo a leer. Cada una paga más, así que no se pierde tinta.

**Por qué los huecos piden una forma.** Probé a colgar cualquier palabra y sale ruido: «Mi abuela esposare a un restados». Pidiendo la forma, y solo palabras que salen en el Quijote, los monos rellenaron así mis plantillas:

> Hay que besar antes de leer · Mi abuela no sabe dudar, pero lo hace tirando · Se vende burro pasado, poco uso · El doctor me ha prohibido osar

**Qué hay en cada etapa.** Palabras conocidas que escriben los monos por minuto. «Otras formas» bajará algo al quitar a mano las que engañan, como «menos» o «estos»:

| Etapa | Acaban en -ar, -er, -ir | Otras formas | Frases posibles |
| --- | --- | --- | --- |
| Empezar | 0 | 0 | De tema: «Mi jefe es un [insulto]» |
| Teclado español | 15 | 2 | Tema e infinitivos |
| Lectura | 63 | 86 | Todas |
| Gran lectura | 312 | 420 | Todas |

Los huecos de tema usan las listas de la lora (animales, comida, insultos de abuela). Funcionan desde el primer segundo y arreglan el arranque: la primera frase sale antes de 45 segundos.

**El UI de esta entrega:**

| Hoy | Pasa a ser |
| --- | --- |
| Cajita con la tinta | El número va en la etiqueta del tintero. Si te alejas de las compras, cuelga una gota con la cifra |
| Cajita «por segundo» | Se ve al pasar el ratón por el tintero |
| Fila de plátanos | Un racimo en una rama. Arrastras uno y lo lanzas; con un clic va al mono más cercano |
| Botón «Bajar» | Una cuerda: tiras de ella o le haces clic |
| Botón «Álbum» | Un libro apoyado en el musgo |
| Botones «Compras» y «Publicar», si te alejas | Un poste con flechas; la de publicar es dorada |

Los precios siguen colgados de cada cosa: ahí ya son objetos.

## Entrega 2: los oficios

- Todos los monos tienen **nombre**. Lo ves en una placa al pasar el ratón.
- Hay cuatro puestos. Coges un mono y lo sueltas encima; se pone su gorro y trabaja ahí.
- Se abren con cinco monos, a la vez que llega la lora.

| Puesto | Oficio | Qué hace |
| --- | --- | --- |
| Tetera | Camarero | Reparte un plátano gratis cada 2 minutos |
| Imprenta | Cajista | Te da a elegir entre dos frases cada vez que cuelga una nueva |
| Tintero | Aguador | Las palabras cazadas pagan un 20 % más |
| Musgo, arriba | Vigía | Avisa del ladrón y lo hace correr a la mitad |

- El que tiene oficio **cuenta igual para producir**, así que poner a alguien nunca resta. **[mía]**
- Los oficios mejoran el juego activo. Dejándolo solo, la partida avanza igual que hoy. **[mía]**
- Al publicar se van todos, como hoy. Cuando los vuelves a contratar regresan los mismos, con su nombre y su puesto. **[mía]**

## Entrega 3: las trastadas

**Siempre disponibles**

- **Torre:** sueltas un mono encima de otro y se quedan. Con cuatro alcanzan una fruta que cuelga arriba. Un clic abajo y se cae todo.
- **Columpio:** lo sueltas en la liana y se balancea. Al soltarse vuela y caza lo que toque.

**Sorpresas, una cada 4 a 6 minutos**

| Sorpresa | Qué haces |
| --- | --- |
| Gotera | Arrastras el cubo debajo |
| Concurso de tecleo | Eliges un mono y lo animas a clics |
| Siesta general | Pasas el ratón por encima para despertarlos a todos |
| Aviones de papel | Los cazas al vuelo; uno lleva una palabra rara para tu frase |

- Duran 20 segundos como mucho y solo empiezan con la franja despierta.
- Nunca hay dos visitas a la vez: ladrón, lora y sorpresas hacen cola.
- No hacer caso no cuesta nada.

## Entrega 4: el libro

El álbum se abre como un libro ilustrado. Las pestañas son cintas que asoman, y se pasa página con un clic, la rueda o las flechas.

| Páginas | Contenido |
| --- | --- |
| Catálogo | Las compras, dibujadas |
| Tus frases | El tablón, cada una en su recorte |
| La plantilla | Retrato, nombre y oficio de cada mono. Aquí les cambias el nombre |
| Colección | Palabras y temas |
| Tus libros | Los publicados |
| Última página | Guardar o traer una partida |

Todo se sigue manejando también con teclado.

## Lo que no puede empeorar

- **Tu trabajo.** Los clics fuera del dibujo pasan a la ventana de abajo, y el teclado es tuyo salvo con el libro abierto.
- **El sitio.** Nada se queda por encima de los 280 px de hoy; solo los pasa un mono en pleno vuelo, como ahora.
- **El ritmo.** Solo, el primer libro sigue en 24 horas. Jugando sin parar, hoy son 15,7; con todo puesto, no baja de 12.
- **El consumo.** Procesador por debajo del 2 % en reposo y del 5 % jugando; memoria por debajo de 220 MB.
- **La partida.** Cualquier partida de hoy se abre.

## Riesgos, en orden

1. **La memoria.** Ya está entre 189 y 221 MB con 150 monos, sin margen. Mido en cada entrega. Si se pasa, quito dibujos antes de dártela.
2. **Que las frases cansen.** Preparo unas 120 y ninguna se repite hasta que hayan salido otras 40. Van en un archivo de texto: puedes añadir las tuyas.
3. **Que la franja se llene.** El tendedero sustituye a las cajitas, no se suma a ellas. Lo juzgas en el boceto.
4. **Que un gesto se confunda con otro.** Soltar un mono puede ser lanzarlo, darle oficio o apilarlo. El sitio donde caería se ilumina antes de soltar.

Quedan fuera el sonido, la decoración y elegir el tamaño de la franja.

---

## Para quien lo construye

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

El boceto y la entrega 1 están al detalle. Las entregas 2 a 4 tienen aquí reglas, archivos y criterio de acabado; su detalle se escribe al empezar cada una, con lo que el usuario haya dicho de la anterior.

### Reglas de trabajo

- Sin git. Antes de la entrega 1: `copias/monos-franja-2026-12-24.zip` (`games/monos` sin `node_modules`, `dist` ni `target`) y `copias/monos-franja.exe`.
- `packages/core` no se toca: así no hay que recompilar los otros juegos de franja.
- Cada tarea acaba con `pnpm --filter monos test` y `check` en verde. Reglas en módulos puros con pruebas; `scene.ts` solo dibuja.
- Pruebas en la app con `TESTGAMES_DATA_DIR`, puerto de depuración propio y comprobando el título de la página. No abrir nada mientras el usuario tenga algo a pantalla completa. Ratón real solo con permiso.
- Los dibujos nuevos van a las hojas de `stickers.ts`, nunca en lienzos sueltos.
- Con `prefers-reduced-motion`, nada se balancea: ni el cordel, ni la liana, ni la torre.
- `monos.exe` se reemplaza al final de cada entrega, no antes.

### Qué debe mirar la revisión

1. Doble clic en el cordel: la frase se lee y se cobra una vez.
2. Publicar o suspender el equipo con una frase a medias, un mono en la mano y una sorpresa en marcha: nada se cobra dos veces ni queda colgado.
3. Una palabra que sirve a la vez para la lora y el tendedero: cuenta para los dos.
4. Pantalla de 1366 px o escala del 150 %: la frase más larga cabe y no pisa a la lora.
5. Una plantilla mal escrita por el usuario: se ignora esa línea y el juego arranca.

### Entrega 0: boceto

- [x] **0.1** `docs/superpowers/bocetos/2026-12-24-monos-completo.html`, autocontenido, desde los dibujos de `games/monos/src/art-*.ts`. Con ratón: tendedero completo con 20 plantillas y palabras reales de los monos; tinta, racimo, cuerda y libro como objetos; dar oficio en la tetera; torre y una gotera; una doble página del libro.
- [x] **0.2** Verlo a 1920 y 1366 px sobre fondo claro y oscuro, y comprobar que la frase más larga cabe por debajo de 280 px.

Lo que cambió al dibujarlo **[mía]**: la gotera es una nube de tinta, porque sobre las ventanas no hay techo del que gotear. Para leer se tira de una campanilla. La torre sube 20 u por mono, no 26. Las palabras vuelan 5 u más bajas, para no llegar al cordel. Los signos sueltos van con la palabra de su hueco. Los puestos se nombran por su sitio («en la tetera»), porque «Dolores, camarero» suena mal.

- [x] **0.3** Enseñarlo. Visto bueno del usuario el 25 dic 2026.

### Entrega 1: tendedero

**Tarea 1.1: las palabras que sirven**
Create `scripts/preparar-formas.ts`, `frases/quitar.txt`, `src/shapes.gen.ts`, `src/shapes.ts`; Test `src/shapes.test.ts`

- `type Shape = "inf" | "ger" | "masc" | "fem" | "plural"`; `shapeOf(word: string): { shape: Shape; display: string } | null`
- Salen de `textos/quijote.txt`: 3 apariciones o más, por terminación, con la tilde de la forma más usada. Hoy son 429, 155, 366, 180 y 611. `quitar.txt` saca a mano las que engañan.
- [x] Prueba que falla: `shapeOf("hacer")` es `inf`; `shapeOf("lugar")`, `shapeOf("estos")`, `shapeOf("menos")` y `shapeOf("bular")` son `null`; una palabra sin tilde devuelve su forma con tilde.
- [x] Generar, limpiar la lista a mano y pasar la prueba. Tope: 25 KB.

**Tarea 1.2: las plantillas**
Create `frases/plantillas.txt`, `src/frames.ts`; Test `src/frames.test.ts`

- Una por línea: `Mi abuela no sabe {inf}, pero lo hace {ger}`. Los temas: `{animal}`, `{comida}`, `{color}`, `{cuerpo}`, `{insulto}`.
- `type Gap = Shape | Theme`; `interface Frame { parts: string[]; gaps: Gap[] }`; `parseFrames(text: string): Frame[]`; `chooseFrame(frames: Frame[], ready: ReadonlySet<Gap>, seen: readonly number[], random: () => number): number`
- [x] Pruebas: una línea con un hueco desconocido se ignora; no se elige una con un hueco que no esté en `ready`; no se repite ninguna de las últimas 40; con `ready` solo de temas siempre hay frase.
- [x] Escribir 120: 40 solo de tema, 50 con infinitivos o plurales y 30 con el resto. Máximo 44 letras con los huecos vacíos.

**Tarea 1.3: las reglas**
Create `src/line.ts`; Modify `src/play.ts`, `src/balance.ts`; Test `src/line.test.ts`, `src/play.test.ts`

- `class Line { frame: Frame; hung: (string | null)[]; get ready(): boolean; fits(word: string): number | null; hang(word: string): number | null; read(): BoardPhrase & { pays: number } | null }`
- `ready` de una forma: 3 palabras conocidas o más en el último minuto.
- `Play.nextBubble` reparte: sin encargo, la mitad para el tendedero; con encargo, 35 % para la lora y 25 % para el tendedero. Los temas se copian, como en los encargos, y no entran en la colección. Una frase del tendedero va al tablón, pero no cuenta para el récord de frase más larga.
- `balance.ts`: `LINE = { share: 0.5, sharedWithOrder: 0.25, pays: 12 }`, en segundos por hueco; `BUBBLE.every` pasa de 1,5 a 2,4 y `pays` sube en proporción.
- [x] Pruebas: colgar en un hueco ocupado cambia la palabra; la misma palabra no ocupa dos huecos; `read()` dos veces seguidas paga una; `reset()` al publicar vacía el tendedero; una palabra útil para la lora y el tendedero cuenta para ambos.
- [x] `simular --activo` con el tendedero: «Conviene publicar» entre 12 y 15,7 h. `simular` sin jugar no cambia: 24,1 h. `--comprobar` coincide.

**Tarea 1.4: verlo y tocarlo**
Create `src/art-line.ts`; Modify `src/scene.ts`, `src/world.ts`, `src/hits.ts`, `src/pointer.ts`, `src/actions.ts`; Test `src/hits.test.ts`, `src/world.test.ts`

- El cordel va entre el 22 % y el 66 % del ancho, a `TOP − 78` como mucho. La lora se queda en su 74 %.
- `World.read(text: string)`: un mono a la vista se levanta, lee en un bocadillo y los demás reaccionan según lo que pagó.
- `Action` gana `"pull"` y `"keep"`. Ninguno está en `REPEAT` de `pointer.ts`.
- [x] Pruebas: el cordel recibe el clic y el aire entre las palabras no; ninguna palabra que flota tapa el cordel; agachada no hay cordel.

**Tarea 1.5: cosas en vez de cajitas**
Modify `src/hits.ts`, `src/art-shop.ts`, `src/art-trunk.ts`, `src/pointer.ts`, `src/scene.ts`

- `signs()` deja de emitir la fila de arriba. Tintero, racimo, cuerda, libro y poste entran en la misma lista que usan `targetAt` y `outline`, para que lo que se ve y lo que recibe el clic no se separen.
- [x] Pruebas: arrastrar un plátano y soltarlo lo lanza con impulso; un clic en el racimo lo manda al mono más cercano; tirar de la cuerda agacha; con la vista alejada, la cifra de tinta sigue a la vista.

**Tarea 1.6: el primer minuto**
Modify `src/lesson.ts`, `src/play.ts`; Test `src/lesson.test.ts`

- La lora empieza por la frase: «Caza una con pinza», «Tira del cordel». El plátano pasa al segundo minuto.
- [x] Medir una partida nueva: primera frase completa antes de 45 s y ningún hueco de más de 6 s en el primer minuto.

**Tarea 1.7: cierre**
- [ ] En la app: cazar, colgar, cambiar, leer y guardar; publicar con una frase a medias; cerrar de golpe; 1366 px, 125 y 150 %; movimiento reducido.
- [ ] Medir procesador y memoria con 150 monos, 5 minutos jugando.
- [ ] Un revisor independiente. Corregir, compilar `monos.exe` y actualizar diseño, README y memoria.

### Entrega 2: oficios

- Files: Create `src/crew.ts`, `src/names.ts`; Modify `sim.ts`, `world.ts`, `pointer.ts`, `art-monkey.ts`, `scene.ts`, `play.ts`.
- La partida pasa a la versión 4 con `crew: { names: Record<number, string>; jobs: Record<Job, number | null> }`, por número de mono. Migración desde la 3: vacío. Una partida de la 4 no se abre en la versión anterior del programa: avisarlo antes de entregar.
- Soltar sobre un puesto con el mono quieto da el oficio; con impulso, lo lanza. Mientras se arrastra, el puesto se ilumina.
- Acabada cuando: los cuatro puestos se notan jugando, `simular` sin jugar no cambia, y publicar y volver a contratar devuelve nombres y puestos.

### Entrega 3: trastadas

- Files: Create `src/pranks.ts`, `src/art-pranks.ts`; Modify `world.ts`, `play.ts`, `pointer.ts`, `scene.ts`.
- La torre se apoya en el suelo del tronco, no en el musgo: cada mono asoma 26 u sobre el de abajo, y cuatro llegan a 266 px.
- Un solo turno de visitas para ladrón, lora y sorpresas. Premios dentro del tope de 12 h.
- Acabada cuando: las cuatro sorpresas salen en una sesión de 25 minutos, nunca hay dos visitas a la vez, y una torre de cuatro no baja de 50 cuadros por segundo.

### Entrega 4: el libro

- Files: Modify `index.html`, `src/style.css`, `src/album.ts`, `src/market.ts`, `src/library.ts`.
- Sigue siendo HTML en un `<dialog>`: conserva teclado, lector de pantalla y selección de texto. Cambia el aspecto y el paso de página.
- Acabada cuando: todo lo que hacía el álbum se hace en el libro solo con teclado, y los nombres cambiados se guardan.
