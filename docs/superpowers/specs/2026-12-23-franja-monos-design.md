# La franja de «Biblioteca de los monos»

23 dic 2026 · Estado: construido y probado con ratón y teclado reales el 24 dic 2026

Sustituye a [la torre](2026-12-21-torre-monos-design.md) y a la mini. Lo que aquí no cambia sigue igual: economía, libros, fama y partida. Boceto jugable: [2026-12-23-franja-monos.html](../bocetos/2026-12-23-franja-monos.html). Origen de cada decisión: **[tuya]**, **[mía]**, que puedes corregir, o **[plan]**, ajustada al escribir el plan de trabajo.

## Qué se cambia y para qué

Quieres que el juego viva sobre todas las ventanas, en la parte de abajo de la pantalla, que sea más inmersivo, más divertido y que no se vea tan cuadrado. **[tuya]**

El juego pasa a ser un tronco hueco que cruza la pantalla de lado a lado. Dentro está la biblioteca y los monos escriben mientras trabajas.

## Objetivos

- Está siempre a la vista, encima de cualquier ventana. **[tuya]**
- Donde no hay dibujo, el clic llega a la ventana de abajo. **[mía]**
- Al acercarte, siempre hay algo con lo que jugar en menos de 10 segundos. **[mía]**
- Nada se ve recortado con regla: ni píxeles, ni cajas, ni bordes rectos. **[tuya]**
- Si no juegas, no pierdes nada. **[mía]**
- Tu partida se abre tal como está.

## Fuera de esta entrega

- Oficios, sonido, decoración y elegir el tamaño de la franja.
- Pedirle a Windows que encoja las ventanas maximizadas para dejarle sitio a la franja.
- Cambios de costos, fama o ritmo de los libros.
- Cambios visibles en los otros tres juegos.

## Lo que lo haría fracasar

- Que robe clics o te quite el cursor mientras escribes.
- Que tape algo que necesitas y no puedas apartarla al instante.
- Que haya que jugar para no quedarse atrás.
- Que se pierda la gracia original: ver cómo el galimatías se vuelve casi español.

## Formas consideradas

| Forma | A favor | En contra |
| --- | --- | --- |
| **A. La franja sustituye a la mini y a la torre** (elegida) **[tuya]** | Un solo juego, siempre a la vista | La torre desaparece como vista |
| B. La franja sustituye solo a la mini | Conserva la torre | Dos juegos que mantener y equilibrar |
| C. La torre, siempre encima | Poco trabajo | Tapa mucho y no divierte más |

## Aspecto

Ilustración de cuento, con curvas y contorno oscuro, que se lee igual sobre una ventana blanca o negra. **[mía]** Es la del boceto.

- **El tronco:** el borde de arriba sube y baja, con musgo, hojas y setas que lo rompen. Los huecos son arcos, con baldas curvas.
- **Los monos:** cuatro pelajes, ropa y accesorios. Respiran, parpadean y siguen el ratón con la mirada. Cada uno conserva siempre su aspecto.
- **Los estantes** se llenan con las palabras del libro que se está escribiendo. Al publicar, se vacían.
- **Carteles y palabras** son papeles recortados a mano, un poco torcidos.
- **La cinta** con todo lo que escriben corre por el borde de la pantalla, sobre una tira de papel ondulada.
- **Letras:** «Courier Prime» para lo que escriben y «Grandstander» para el resto. Las dos son libres (OFL).

## La ventana

| Estado | Alto | Qué se ve |
| --- | --- | --- |
| **Reposo** | Unos 125 px | Tronco, monos y cinta. Nada flota |
| **Despierta** | Hasta 280 px por encima del borde | Además, palabras, precios, tinta y encargos |
| **Agachada** | Unos 30 px | Solo el musgo y las coronillas de los monos |

- **Despierta** al poner el ratón sobre el tronco y vuelve a reposo un segundo y medio después de apartarlo.
- **Se agacha** tirando de una cuerda que cuelga de la rama, o con un clic en ella, y se levanta con un clic. Es la forma rápida de ver lo que hay detrás. **[mía]**
- **No te quita el cursor:** puedes hacer clic en un mono y seguir escribiendo en tu documento. **[mía]**
- **Se esconde sola** con un vídeo, una presentación o un juego a pantalla completa, y vuelve después. Una ventana solo maximizada no la esconde. **[mía]** Con dos monitores sigue escondida aunque trabajes en el otro. **[al construir]**
- **«Mostrar escritorio»** (Win+D) no se la lleva: se queda sobre el escritorio. **[al construir]**
- **Barra de tareas:** la franja se apoya encima. Si la tuya se oculta sola, deja libre el borde para que siga saliendo, y la barra sale siempre por delante de la franja. **[al construir]**
- **Bandeja:** un clic esconde o muestra la franja. El menú añade «Abrir álbum» y, con varios monitores, «Pasar a la otra pantalla».
- Al estrenarla, sale en el monitor donde tenías la mini.

## Recorrer la biblioteca

De izquierda a derecha: compras, imprenta, estante de libros publicados y escritorios. En tu pantalla caben unos nueve monos junto a las compras.

- La rueda o las flechas de los lados la recorren. Si te alejas, un poste con flechas vuelve a las compras y otro dorado lleva a publicar.
- El escritorio vacío del final también contrata.
- Un mono nuevo cae del cielo en su escritorio.

## A qué se juega

### Cazar palabras

- Flotan palabras de verdad, elegidas entre todo lo que escriben; las mejores primero. La cinta enseña solo una parte: va más despacio que en la torre para no distraer. **[plan]** Como mucho, una cada 2,4 segundos; hasta el 25 dic era una cada segundo y medio, demasiado para leer frases a la vez.
- Un clic la recorta y da tinta. Si cazas otra antes de 3 segundos, sube la racha, hasta ×5.
- La palabra ya se pagó al escribirse: esto es un extra.

### El tendedero (25 dic 2026)

De un cordel sobre el tronco cuelga una frase con uno o dos huecos: «Mi abuela no sabe `…ar …er …ir`, pero lo hace `…ando …iendo`».

- Las palabras que encajan llevan una pinza. Al cazarlas vuelan a su hueco; si estaba ocupado, la cambian. Un clic en una colgada la quita.
- Con la frase completa la campanilla brilla. Al tocarla, un mono la lee en voz alta. Con palabras cortas le tiran papeles, con normales se ríen y con largas aplauden.
- Se cobra al terminar de leer. Después hay siete segundos para guardarla en el tablón, de donde puede salir el título del libro.
- Hay 126 frases en `games/monos/frases/plantillas.txt`. Puedes añadir las tuyas; una línea mal escrita se ignora. Ninguna se repite hasta que salen otras 40.
- Un hueco solo pide una forma si los monos la escribieron tres veces en el último minuto. Los de tema (animal, comida, color, parte del cuerpo, insulto) salen siempre, porque los monos los copian.
- Una palabra que sirve para la lora y para la frase cuenta para las dos.

### Objetos en vez de botones (25 dic 2026)

| Antes | Ahora |
| --- | --- |
| Cajita con la tinta | La etiqueta del tintero; si te alejas, una gota con la cifra |
| «Por segundo» | Al pasar el ratón por esa etiqueta |
| Fila de plátanos | Un racimo: arrastras uno y lo lanzas, o con un clic va al mono más cercano |
| «Bajar» · «Álbum» | Una cuerda · un libro colgado |

### La lora

Llega cada pocos minutos, se posa en el tronco y pide tres palabras. Si la franja está en reposo espera callada: el globo sale al despertarla. **[al construir]** Hay dos clases de encargo:

| Encargo | Ejemplo | De dónde salen las palabras |
| --- | --- | --- |
| **De letras** | «Quiero 3 que empiecen por M» | De lo que ya escriben tus monos. Solo pide algo que haya salido a menudo hace poco |
| **De tema** | «Quiero 3 insultos de abuela» | La lora trae la lista y los monos la copian entre lo demás |

- Los de tema necesitan esa ayuda: lo medí y esas palabras son solo entre el 1 y el 5 % de lo que se escribe. **[mía]**
- Las copiadas sirven para el encargo, pero **no entran en tu colección ni en el libro**. Ahí solo cuenta lo que salió por azar. **[mía]**
- Cumplir da tinta y dos plátanos. Fallar no cuesta nada. El reloj se detiene cuando la franja no está despierta.
- A quien estrena partida, la lora le enseña a colgar una palabra y a tocar la campanilla. Pasado el primer minuto vuelve para contarle lo de los plátanos. **[al construir]**
- La primera visita espera a que haya cinco monos. Con uno solo salen 3 palabras por minuto; con diez, unas 40.

### Los monos

- **Lanzarlos:** agarras uno, lo sueltas con impulso y vuela, rebota y vuelve andando a su sitio. Las palabras que toca se cazan y valen el doble.
- **Plátanos:** salen del racimo de la rama. Los monos cercanos corren y el que lo come teclea al triple un rato. Guardas hasta cinco y se reponen solos.
- **Siestas:** de vez en cuando uno se duerme. Un clic lo despierta y da un poco de tinta. Mientras duerme, la producción **no** baja. **[mía]** En el boceto sí bajaba.

### El ladrón

Un mapache cruza el tronco con una hoja dorada. Si lo pillas de un clic, la suelta y cobras. Si le aciertas con un mono, cobras el doble. Si se escapa, no pierdes nada.

El ladrón sustituye a las hojas doradas y el plátano, a animar monos.

### Cuánto dan

En tiempo de producción media:

| | Cada cuánto | Paga |
| --- | --- | --- |
| Palabra cazada | Hasta 25 por minuto | 0,48 s × racha |
| Frase leída | Unas 3 por minuto | 12 s por hueco; más con palabras largas, menos con cortas |
| Encargo de la lora | 3 min | 135 s |
| Ladrón | 2–3 min | 90 s, o 180 s con mono |
| Despertar a un mono | 1–2 min | 15 s |

**Meta:** jugando sin parar, la partida avanza entre un 50 y un 100 % más rápido. Dejándolo solo, igual que hoy. **[mía]** Ajusto los premios con el simulador hasta cumplirla. En la torre jugar adelantaba un 19 %, y se notaba poco.

**Medido** (23-12-2026, `simular`, horario continuo). El punto de partida era un tercio de esos premios y solo adelantaba un 20 %.

| | Solo | Jugando |
| --- | --- | --- |
| Lectura | 6,3 h | 4,0 h |
| Gran lectura | 17,6 h | 11,1 h |
| Conviene publicar | 24,1 h | 15,7 h |

## Lo que ya existía

- **Compras:** las cuatro de hoy, con su precio colgado encima. Al pasar el ratón se ven nombre, efecto y nivel.
- **Frases:** la mejor frase reciente cuelga como una tira de papel junto a la imprenta. Un clic la recorta. Reglas y pago no cambian.
- **Publicar:** el cartel de la imprenta muestra el progreso y se vuelve dorado al llegar. Pide confirmación. Luego se apagan las luces, los monos salen por un lado con su maleta, queda uno y el libro cae en el estante. Se guarda **al instante**: cerrar a la mitad no pierde nada.
- **Álbum:** se abre encima de la franja, en la misma ventana, con las compras, la colección, el tablón, los libros y la partida. Se cierra con Esc o ×.
- **Mientras no estabas:** el resumen sale en un papel sobre las compras y se queda hasta que lo cierras. Los avisos de guardado fallido tienen su propio sitio, y así se arregla el fallo que quedó pendiente.

## Teclado y accesibilidad

- La franja no recibe el teclado, porque así no te interrumpe. **[mía]**
- Todo lo necesario para avanzar está también en el álbum, que sí se maneja con teclado: compras, recortar y publicar. Se abre desde la bandeja.
- Con «reducir movimiento» en Windows, nada se balancea y las palabras aparecen quietas.
- El texto mantiene un contraste de al menos 4,5.

## Partida

- El archivo no cambia de formato. Racha, la frase del cordel, plátanos, encargos y ladrón no se guardan. Las frases guardadas van al tablón de siempre.
- Antes de empezar guardo una copia del código y del programa de la torre, por si quieres volver. No hay Git en este proyecto.

## Límites

| Qué | Límite | Medido: 150 monos y 137 000 palabras |
| --- | --- | --- |
| CPU en reposo | Menos del 2 % | Entre 0,6 y 1,2 % |
| CPU despierta | Menos del 5 % | Entre 1,3 y 2,3 % |
| Memoria | Menos de 220 MB | Entre 189 y 221 MB, con un pico suelto de 230. No crece en 5 minutos jugando |

La torre gasta entre 153 y 199 MB. Esta ventana es más grande, por eso subo el límite. **[mía]**

## Riesgos, en orden

1. **Que los clics pasen por las zonas vacías.** Windows lo decide para la ventana entera, así que el juego tiene que cambiarlo según dónde esté el ratón. Se prueba antes que nada; si no va fino, paro y te lo digo.
2. **La barra de tareas que se oculta sola.** La franja está justo en el borde donde la llamas.
3. **Distinguir pantalla completa de ventana maximizada**, porque en tu pantalla miden lo mismo.
4. **El consumo** de una ventana transparente a todo lo ancho.

## Qué necesito descargar

Las dos letras, del repositorio oficial de Google Fonts: `Grandstander[wght].ttf` (183 KB) y `CourierPrime-Bold.ttf` (73 KB), con sus licencias. Aprobar este diseño incluye esa descarga.

## Queda a criterio de quien construye

Los dibujos que no están en el boceto (maletas, agachada, estante de publicados), textos menores, ritmos exactos de la animación y estructura interna del código.
