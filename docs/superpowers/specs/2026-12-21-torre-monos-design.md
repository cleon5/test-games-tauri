# La torre de «Biblioteca de los monos»

21 dic 2026 · Estado: construido el 22 dic 2026 ([resultado](#resultado))

Continúa el [MVP](2026-12-19-mvp-monos-design.md) y el [prestigio](2026-12-19-prestigio-monos-design.md). Lo que aquí no cambia sigue igual. Boceto jugable: [2026-12-20-torre-monos.html](../bocetos/2026-12-20-torre-monos.html). Origen de cada decisión: **[tuya]**, **[plan]** o **[mía]**, que puedes corregir.

## Qué se cambia y para qué

Quieres que deje de sentirse como un widget y sea algo más visual, como un juego. **[tuya]** Hoy el progreso son cuatro filas con números. Con la torre, cada compra se ve: los monos ocupan escritorios, los pisos se llenan y el edificio crece.

Son dos entregas. **Este documento cierra la primera**; de la segunda solo deja un esbozo.

| Entrega | Qué trae |
| --- | --- |
| **1. La torre** | El juego actual dentro de la torre, hojas doradas y animar monos |
| 2. Encargos y oficios | La lora pide palabras y cada piso tiene un oficio |

## Objetivos

- Se entiende en 2 segundos de mirada, sin leer nada. **[plan]**
- Todo lo que compras aparece en la escena. **[tuya]**
- Con la torre abierta, siempre hay algo que hacer en menos de un minuto. **[mía]**
- Jugar activo adelanta la partida entre un 10 y un 30 %. Dejarlo solo sigue siendo válido. **[mía]**
- Tu partida se abre sin perder nada.

## Fuera de esta entrega

- Encargos, oficios y eventos al azar.
- Sonido, decorar la torre y cielo según la hora.
- Cambios en costos, fama o ritmo de los libros.
- Cambios visibles en los otros tres juegos.

## Lo que lo haría fracasar

- Que estorbe mientras trabajas.
- Que haya que hacer clic sin parar para avanzar.
- Que comprar sea más incómodo que con la lista de hoy.
- Que se pierda la gracia original: ver cómo el galimatías se vuelve casi español.

## Formas consideradas

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. La torre** (elegida) **[tuya]** | Se ve crecer todo lo que compras | Es la que más trabajo lleva |
| B. Un escritorio en primera persona | Más íntimo: papel, tijeras y corcho | 120 monos no se notarían |
| C. Monos sobre la barra de tareas | Simpático y siempre visible | Sigue siendo un widget |

## La ventana

| Vista | Hoy | Con la torre |
| --- | --- | --- |
| Mini | 160 × 160, siempre encima | Mismo tamaño y comportamiento |
| Grande | Panel de 360 × 520, siempre encima | Torre de **800 × 600**, como ventana normal |

- La torre no queda siempre encima y aparece en la barra de tareas. A ese tamaño taparía tu trabajo. **[mía]**
- Si la pantalla no da para 800 × 600, la ventana se reduce hasta caber y la torre se recorre.
- El tamaño es fijo; no se estira con el ratón. **[mía]**
- «Encoger», × y Esc vuelven a la mini. Si hay algo abierto encima de la escena, Esc lo cierra primero.
- Se puede minimizar. Cerrarla desde la barra de tareas guarda y sale, como «Salir» en la bandeja.
- La franja superior mueve la ventana. Arrastrar dentro de la escena recorre la torre.

## La torre

```
┌────────────────────────────────────────────────┐
│ ▮ 12,4 K  325 por segundo     Álbum   Encoger  │
│                  ⚑                             │
│ ┌────────────────────────────────────────────┐ │
│ │ [Lectura 5 B] [Café 768] [Tinta 377] [Mono]│ │  ático
│ ├────────────────────────────────────────────┤ │
│ │ mono  mono  mono  mono  (vacío)            │ │  piso 2
│ ├────────────────────────────────────────────┤ │
│ │ mono  mono  mono  mono  mono  mono         │ │  piso 1
│ ├────────────────────────────────────────────┤ │
│ │ puerta  mostrador   ▌▌▌▌ estante  imprenta │ │  planta baja
│ └────────────────────────────────────────────┘ │
│ …de la casa sin luna que… │ «casa sin luna» ✂  │
└────────────────────────────────────────────────┘
```

- **Planta baja:** el estante con tus libros y la imprenta para publicar. El mostrador queda vacío hasta la segunda entrega.
- **Pisos:** seis escritorios cada uno. Cuando contratas al último, se abre el siguiente. Con 120 monos son 20 pisos llenos y uno por estrenar.
- **Ático:** la pizarra (peldaños de escritura), la cafetera (Café), el barril (Tinta china) y el cartel «Se buscan monos» (Contratar). Siempre está sobre el último piso. Así **las cuatro compras caben en una sola vista**, tengas 3 monos o 200. **[mía]** En el boceto estaban en el piso 1 y habrían quedado lejos.
- **Contratar varios seguidos no obliga a mover el ratón:** el cartel no cambia de sitio aunque se inaugure un piso. El escritorio vacío también contrata. **[mía]** (ajuste hecho al escribir el plan)
- Los monos varían en pelaje, ropa y accesorios. Cada escritorio tiene siempre el mismo mono.

### Recorrerla

- Rueda, arrastre, flechas del teclado o botones ▲▼: un piso cada vez. Inicio y Fin van al ático y a la planta baja.
- Se abre mirando al ático. Al inaugurar un piso, la vista sube con él si estabas en el ático; si mirabas otra parte, no se mueve.

### Carteles

- Cada compra lleva un cartel con nombre y precio. Es dorado si te alcanza; si no, apagado y con una línea que muestra cuánto falta.
- Al pasar el ratón o llegar con el teclado se ven el efecto y el nivel, como en la lista de hoy.
- Con todos los peldaños comprados, la pizarra dice «Casi español» y deja de ser un botón.

## Lo que escriben

- **La cinta sigue corriendo**, ahora como una tira de papel al pie de la ventana, con las palabras iluminadas. Es la misma que se ve hoy, a unas 20 letras por segundo. **[mía]** El boceto no la tenía.
- Las palabras de la cinta también salen flotando de la máquina de algún mono que esté a la vista. El mono que la escribe es un efecto visual: la simulación los trata a todos juntos.
- Las de 7 letras o más salen en dorado y encienden la lámpara de ese mono.
- **Frases:** la mejor frase reciente aparece a la derecha de la cinta con «Recortar». Reglas y pago no cambian. Si el tablón está lleno, se abre el álbum para elegir cuál sale.

## Novedades de juego

### Hojas doradas **[mía]**

- Cada 45 a 75 segundos, la siguiente palabra dorada se convierte en una hoja que flota por la parte visible de la torre durante 10 segundos.
- Atraparla paga **un minuto de producción media**: la tasa medida del peldaño × letras por segundo × bonus, la misma cuenta que ya usa el tiempo ausente.
- La palabra ya se pagó al escribirse. Si la hoja se va, no pierdes nada.
- Hay una como máximo. En la mini no salen y su reloj se detiene; al volver, sigue donde iba.
- En partidas nuevas las palabras doradas tardan, así que la primera hoja puede hacerse esperar.

### Animar a un mono **[mía]**

- Un clic en un mono hace que teclee como tres durante 10 segundos. Después hay que esperar 30 segundos para animar a otro.
- Mientras se espera, el clic solo hace que el mono salude. No hay premio por insistir.
- Pesa mucho con pocos monos, cuando el juego va más lento, y casi nada con cien.

Ninguna de las dos se guarda: al cerrar o publicar empiezan de cero.

### Cuánto adelantan

Lo medí con una copia del simulador: 4 partidas, atrapando 8 de cada 10 hojas y animando siempre que se puede, sin parar.

| | Sin jugar activo | Hoja de 20 s | **Hoja de 1 min** |
| --- | --- | --- | --- |
| Lectura | 6,3 h | 5,8 h | **5,1 h** |
| Gran lectura | 17,6 h | 16,2 h | **14,2 h** |
| Conviene publicar | 24,1 h | 21,7 h | **19,5 h** |

Con un minuto se adelanta un 19 %, y nadie juega 19 horas seguidas: en la práctica será menos. Por eso no hace falta tocar los costos.

## Publicar

1. La imprenta muestra el progreso del libro: «43,6 K de 60 K palabras». Al llegar, su cartel se vuelve dorado: «Publicar: +12 de fama».
2. Un clic abre la hoja de confirmación de hoy: título, qué se reinicia y qué se queda.
3. Al confirmar, el libro se publica y se guarda **al instante**. Luego se apagan las luces, la torre vuelve a un piso y el libro cae en el estante. Dura unos 3 segundos y es solo una animación: cerrar a la mitad no pierde nada.

El estante muestra los últimos 10 libros. Un clic en un lomo enseña sus datos. La colección completa y «Copiar estantería como imagen» están en el álbum.

## El álbum

Un cuaderno que se abre sobre la escena al pulsar «Álbum». Los monos siguen trabajando detrás. Cuatro secciones, con el mismo contenido de hoy:

- **Colección:** categorías, récords y últimas 50 palabras.
- **Tablón:** frases recortadas, y quitarlas o cambiarlas.
- **Libros:** todos los lomos, la fama y copiar la imagen.
- **Partida:** exportar e importar.

El resumen «Mientras no estabas…» y los avisos de guardado aparecen como una nota bajo el contador de tinta.

## La mini

Un mono en su escritorio, la cinta en una línea y la tinta. **[mía]** Una palabra dorada enciende la lámpara y el borde, como ahora. El resumen al volver sigue siendo «+12,4 K».

## Aspecto

- Pixel art propio dibujado con código, sin imágenes externas, con los colores del boceto: noche azul en la selva, un color por piso y lámparas cálidas.
- Cada píxel del dibujo ocupa un número entero de píxeles de pantalla, también con Windows al 125 o 150 %, para que no se vea borroso.
- Letra «Jersey 15» para carteles y números. Es de licencia abierta (OFL) y va incluida en la app. La cinta mantiene su letra de máquina. **[mía]** (el boceto usaba «Pixelify Sans», pero en ella el 5 parece una S y la B, un 8)
- Todo lo que se pulsa es un botón de verdad, con nombre, foco visible y uso con teclado. El fondo es solo dibujo.
- Con «reducir movimiento» activado en Windows no hay balanceos ni animación al publicar.

## Rendimiento

**Aún no he medido la torre: es el mayor riesgo.** Por eso lo primero que se construye es la escena vacía con 20 pisos, y se mide antes de seguir.

| Vista | CPU | Memoria |
| --- | --- | --- |
| Mini | Menos del 2 % (hoy, 0,43 %) | Hoy, 123 MB; la meta original de 100 MB ya no se cumple |
| Torre abierta | Menos del 5 % | Menos de 160 MB |

- La torre se dibuja a 15 cuadros por segundo y la mini, a 8. Con la ventana oculta o minimizada no se dibuja nada.
- Solo se dibujan los pisos visibles, y los fondos fijos se guardan ya pintados.
- Si no cumple, primero se bajan los cuadros a 10; después se quita la penumbra. Si aun así no cumple, paro y te lo cuento.

## Guardado

No cambia el formato: sigue en la versión 3 y no hay nada nuevo que guardar. La posición de la mini se conserva.

## Qué se toca

| Archivo | Cambio |
| --- | --- |
| `packages/core/native/src/lib.rs`, `geometry.rs` | Tamaño de la vista grande y si es ventana normal, configurables por juego. Gotas, Lámpara y Universo siguen con 360 × 520 |
| `packages/core/src/frame.ts` | Zonas donde arrastrar no mueve la ventana, y Esc respeta lo que esté abierto encima |
| `games/monos/src-tauri/src/main.rs` | Pide la ventana de la torre |
| `games/monos/src/sim.ts`, `balance.ts` | Hojas doradas y animar |
| `games/monos/src/` (nuevos) | Distribución de la torre, dibujos, escena y botones, cada uno en su archivo |
| `games/monos/src/panel.ts`, `library.ts` | Pasan al álbum y a la hoja de publicar |
| `games/monos/src/main.ts`, `index.html`, `style.css` | Nueva estructura |
| `games/monos/scripts/simular.ts`, `rapido.ts` | Opción `--activo` |

## Cómo se sabe que está terminado

1. Pruebas de distribución: a qué piso y escritorio va cada mono (6.º, 7.º y 200.º), cuándo se abre un piso y límites de la cámara.
2. Pruebas de reglas: ritmo, duración y pago de las hojas; una sola a la vez; reloj detenido en la mini; animar, su espera, y que publicar lo reinicia.
3. `simular --activo`, atrapando 8 de cada 10 hojas y animando siempre que se puede: «Gran lectura» llega entre un 10 y un 30 % antes. Sin `--activo`, los tiempos no cambian.
4. En la app compilada, con una partida de la versión 3: comprar las cuatro mejoras, inaugurar un piso, atrapar una hoja, animar, recortar con el tablón lleno, publicar, cerrar durante la animación y reabrir sin perder nada.
5. Todo lo anterior se puede hacer solo con teclado.
6. La ventana cabe y se ve nítida con Windows al 100, 125 y 150 %.
7. CPU y memoria medidas contra la tabla.
8. Los otros tres juegos pasan sus pruebas y abren con su ventana de siempre.

## Segunda entrega, en esbozo

Tendrá su propio diseño cuando hayas jugado la primera.

- **Encargos:** la lora ofrece dos, uno corto y otro largo, y eliges. Sin límite de tiempo. Con miles de letras por segundo, «una palabra de animales» sale al instante, así que habrá que ajustar lo que pide a tu ritmo.
- **Oficios:** los cinco especialistas del plan, asignados por piso en vez de mono a mono. Hay que medir que ninguno sea siempre el mejor.
- **Eventos del plan:** mono inspirado, palabra del día, tu nombre y visita del editor.

## Queda a criterio de quien construye

Forma exacta de los dibujos, posiciones dentro de cada piso, textos menores y estructura interna de los módulos.

## Resultado

22 dic 2026. Comprobado en `target/release/monos.exe` con copias de partidas de la versión 3.

| Qué | Medido | Meta |
| --- | --- | --- |
| CPU en la mini | 0,45–0,58 % | Menos del 2 % |
| CPU con la torre abierta | 1,0–1,4 % | Menos del 5 % |
| Memoria con la torre abierta | 153–199 MB según el momento | Menos de 160 MB: **no se cumple**; aceptado por el usuario el 23 dic 2026 |
| «Gran lectura» jugando activo | 14,2 h en vez de 17,6 h (19 % antes) | Entre 10 y 30 % antes |

La medición usa el caso pesado: 150 monos, 12 libros, 137 000 palabras y 6 000 letras por segundo. La memoria sube y baja, pero no crece con el tiempo en 6 minutos. La versión anterior, medida igual, oscila entre 135 y 173 MB con el panel abierto: la torre añade unos 20–25 MB. Bajar a 10 cuadros, quitar la penumbra o dibujar sin tarjeta gráfica no la reducen, así que el dibujo se queda como estaba.

Cambios respecto a lo aprobado:

- La letra es «Jersey 15», no «Pixelify Sans».
- ▲▼ están en la tira de abajo. Flotando taparían el sexto escritorio.
- Arriba aparece «Ya puedes publicar» cuando toca, y lleva a la imprenta. Desde el ático no se vería.
- El reloj de las hojas también se detiene con el álbum abierto o la ventana minimizada, porque no se podrían atrapar.
- Al publicar, la vista vuelve sola al ático.
- Un clic en la bandeja trae la torre al frente en vez de esconderla. La mini se sigue escondiendo igual.
- En los cuatro juegos se ignoran los clics durante medio segundo tras abrir: un doble clic en la mini pulsaba lo que hubiera debajo.

Pendiente, sin arreglar:

- Si pasas la torre abierta a un monitor más pequeño, puede no caber. Encoger y volver a abrir lo corrige.
- El aviso de guardado fallido comparte sitio con «Mientras no estabas…» y se borra al encoger. Ya pasaba antes.
