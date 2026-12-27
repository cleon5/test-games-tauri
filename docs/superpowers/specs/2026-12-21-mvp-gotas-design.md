# MVP de «Gotas en el cristal»

21 dic 2026 · Estado: aprobado

Continúa el [prototipo](2026-12-19-prototipo-gotas-design.md). Lo que aquí no cambia sigue igual. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se añade y para qué

El prototipo se mira. El MVP se juega durante días: diseñas por dónde bajan las gotas, llegan premios raros y el agua sigue sumando con la app cerrada.

## Dentro

1. Canales dibujados en el vaho.
2. Golpecito al cristal.
3. Las cuatro mejoras que faltan: Canal extra, Gotas gordas, Cristal más grande y Estela larga.
4. Gota dorada, arcoíris, granizo y mariquita.
5. Progreso con la app cerrada, con resumen al volver.

## Fuera

- Tormenta, estaciones y escarcha: fase de prestigio.
- Bitácora, logros, refracción y sonido: el plan no los pone en el MVP.
- Exportar e importar la partida, y el icono que se llena. **[mía]**

## Lo que medí

Simulé cada pieza por separado y partidas completas de hasta 36 horas.

| Regla del plan | Qué pasa al medirla |
| --- | --- |
| Viento | No sirve: entre −9 % y +9 % de agua. Ya está así en el prototipo |
| Estela larga guía a las siguientes | No sirve: entre −2 % y +2 %. Las lleva por donde ya no quedan gotas |
| Golpecito | **Hace perder** entre un 2 y un 14 % de agua: caen antes de juntarse |
| Gotas gordas | Desde el nivel 4 nacen ya cayendo y se acaban las cadenas |
| +10 % por gota tragada | Con canales salen cadenas de miles y la producción se multiplica por cientos |
| 1 gota dorada de cada 500 | Con 50 gotas por ciclo sale una cada 20 segundos: deja de ser rara |
| Granizo de 40 gotitas | Al avanzar equivale a menos de 2 segundos de lluvia |
| Costos | Todo comprado en 10 a 30 minutos |

Sobre los canales: **uno recto no cambia nada; uno en zigzag multiplica el agua hasta por 17**. Sin límite de longitud, uno solo que recorra todo el cristal ya es perfecto y los otros cuatro sobran.

## Formas consideradas

### Canales

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Cada canal tiene una longitud máxima** (propuesta) | Cada canal extra vale; hay que pensar dónde ponerlo | Una regla más |
| B. Sin límite | Dibujo libre | El primero ya resuelve el juego |
| C. Canales automáticos | Nada que aprender | Desaparece la única decisión del jugador |

### Premio por cadena

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Crece cada vez más despacio** (propuesta) | Una cadena larga siempre vale más, sin romper el ritmo | La cuenta no se hace de cabeza; se muestra el resultado, «×2,4» |
| B. +10 % por gota | Fácil de explicar | Dibujar o no dibujar cambia el agua unas 280 veces |
| C. +10 % hasta un tope | Fácil de explicar | Con canales casi todas llegan al tope y da igual |

## Reglas

### Agua

- Una gota paga **toda el agua que lleva**, por su cadena, por el aljibe. **[mía]** Antes se redondeaba hacia abajo al nivel y se perdía alrededor de una cuarta parte.
- Cadena de n gotas: ×(1 + 0,3·√n). Con 10, ×1,9; con 100, ×4; con 800, ×9,5. **[mía]**
- Las gotas grandes engordan más despacio, para que no tapen el cristal. **[mía]**
- La lluvia se reparte en vez de caer de golpe cada 2 segundos. La cantidad es la misma. **[mía]**

### Canales

- Se dibujan con el ratón sobre el cristal, en el panel. El vaho se borra bajo el trazo. **[plan]**
- El agua nunca sube: si subes el ratón, el trazo sigue de lado. **[mía]**
- Cada canal mide como mucho dos veces el alto del cristal. Al llegar, el trazo deja de crecer. **[mía]**
- Dos canales seguidos funcionan como uno más largo. **[mía]**
- El primero es gratis; hasta 5 con «Canal extra». **[mía]** (el plan también empieza con 1)
- Si ya no te quedan, el nuevo sustituye al más antiguo. Un trazo muy corto no cuenta. **[mía]**
- Con el cristal sin canales, en el vaho se lee «Dibuja aquí un canal», como escrito con el dedo. **[mía]**

**Cambio al arrastrar:** en el panel, el cristal deja de mover la ventana, porque ahora se dibuja en él. La ventana se mueve desde la franja de los litros. La mini se arrastra igual que hoy.

### Golpecito

Botón en el panel, con recarga de 60 segundos. **[plan]** Hace dos cosas:

1. Suelta de golpe 10 segundos de lluvia extra. **[mía]**
2. Resbalan a la vez todas las gotas de nivel 3 o más **[plan]** y cuentan como una sola cadena. **[mía]**

Dado cada minuto, suma entre un 17 y un 57 % de agua según la partida.

### Mejoras

| Mejora | Efecto | Máx. | Plan | Propuesto |
| --- | --- | --- | --- | --- |
| Condensación | +1 gota cada 2 segundos | — | 10 ×1,15 | igual |
| Viento | Empuja las gotas cercanas hacia la que baja **[mía]** | 10 | 50 ×1,4 | 50 ×1,8 |
| Aljibe profundo | +10 % de agua | — | 100 ×1,25 | igual |
| Canal extra | +1 canal | 5 en total | 200 ×5 | 3 000 ×36 |
| Más cristal | +20 % de superficie y de lluvia; todo se ve más pequeño **[mía]** | 6 | 1 000 ×3 | 10 000 ×8 |
| Estela larga | Dura 6 segundos más. Una gota que baja por una estela fresca hereda un 10 % de su cadena por nivel **[mía]** | 5 | 2 500 ×2 | 25 000 ×11 |
| Gotas gordas | Nacen un nivel más arriba y resbalan un nivel más tarde **[mía]** | 3 | 500 ×10 | 40 000 ×100 |

### Eventos

| Evento | Cada cuánto, de media | Qué hace |
| --- | --- | --- |
| Gota dorada | 10 minutos; la primera, entre el 3 y el 5 **[mía]** | La gota que la lleve vale ×10 y deja estela dorada **[plan]** |
| Mariquita | 15 minutos **[mía]** | Cruza en 15 segundos. Un clic da otra vez el agua de los últimos 5 minutos **[plan]** |
| Arcoíris | 20 minutos **[plan]** | 60 segundos con el doble de agua **[plan]** |
| Granizo | 45 minutos **[plan]** | 10 piedras que se derriten en 4 gotas cada una **[plan]**. En total, un minuto de lluvia **[mía]** |

- La mariquita se puede atrapar también en la mini, sin abrir el panel. **[mía]**
- Nada avisa ni suena. Si no miras, no pierdes nada que ya tuvieras.

### Con la app cerrada

- Tope de 8 horas. **[plan]** Cubre también la suspensión del equipo.
- Al volver se juegan de verdad unos 10 minutos con tus canales y mejoras, y se paga el resto a ese ritmo. En la medición el resultado varía un 1 %, y hasta un 12 % en una partida recién empezada. No hay eventos ni golpecitos mientras no estás. **[mía]**
- Resumen: «Mientras no estabas: +12,4 K litros». En la mini, solo «+12,4 K» hasta que abres el panel. Igual que en Monos.

## Ritmo resultante

Comprando siempre lo más barato, en horas de producción continua, con el código del juego.

| Meta | Con canales en zigzag | Sin dibujar nunca |
| --- | --- | --- |
| Primera compra | 16 s | 15 s |
| Canal 2 | 8 min | 9 min |
| Más cristal 1 | 13 min | 21 min |
| Estela 1 | 19 min | 33 min |
| Gotas gordas 1 | 26 min | 43 min |
| Canal 3 | 37 min | 1 h |
| Canal 4 | 3,4 h | 7,5 h |
| Gotas gordas 2 | 3,5 h | 7,8 h |
| Canal 5 | 16,7 h | más de 36 h |
| Más cristal 6 | 28 h | más de 36 h |
| Estela 5 | 30 h | más de 36 h |
| Gotas gordas 3 | 34 h | más de 36 h |

- Con golpecitos cada 3 minutos y un tercio de las mariquitas, las metas a partir de la segunda hora llegan entre un 15 y un 25 % antes.
- El zigzag del simulador es casi perfecto. Uno hecho a mano quedará entre las dos columnas.

**Aviso para el prestigio:** el plan lo desbloquea con 1 millón de litros en total, que aquí llega antes de una hora. Habrá que subirlo a cientos de millones; no se decide ahora.

## Cómo se ve

```
┌──────────────────────────────────────┐
│  .    o     \________        .     × │
│    O                 \   o           │
│  .     ______________/      O    .   │
│       /   O                          │
│  o    \______________    .     o     │
│   .            .     \     O         │
│▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒░░░░░░░░░░░░░░░░░░░░│
│ 1,2 M litros             34 K /min   │
│ Condensación ×74 │ Viento ×6         │
│ Aljibe ×36       │ Canal extra 3/5   │
│ Cristal 3/6      │ Estela larga 2/5  │
│ Gotas gordas 1/3 │ [ Golpecito  42 s]│
└──────────────────────────────────────┘
```

- Las mejoras pasan a dos columnas, para que el cristal siga entero a la vista mientras dibujas. **[mía]**
- El aviso de cadena muestra su valor: «+12 K litros · cadena de 83, ×3,7». Con partidas avanzadas casi todas pasan de 10, así que solo sale con las que superan el 80 % de tu récord o las doradas. **[mía]**
- La mini dibuja también canales, estelas y eventos.

## Guardado

- Pasa a la versión 2. Tu partida se conserva: agua, mejoras y gotas.
- «Viento» tendrá máximo 10. Si tienes más niveles, se te devuelve lo que pagaste por los que sobran.
- Se añaden canales, mejoras nuevas, recarga del golpecito y la hora de cierre.

## Qué se toca

Solo `games/gotas`. La tabla de eventos se queda ahí y pasará a `core` cuando otro juego la necesite: así no choca con la sesión que trabaja en Monos. **[mía]** No hay que descargar nada.

## Cómo se sabe que está terminado

1. Pruebas de cada regla, de los canales (subir el ratón, longitud máxima, sustituir el más antiguo), eventos, ausencia y migración.
2. El simulador del proyecto cumple la tabla de ritmo, con un margen de la mitad al doble.
3. Ninguna mejora ni el golpecito bajan el agua por minuto, medido al principio, a la mitad y al final.
4. En la app compilada: dibujar un canal, golpear, atrapar la mariquita en la mini y en el panel, comprar, cerrar, volver y ver el resumen; abrir una partida del prototipo.
5. CPU por debajo del 2 % en la mini con una partida avanzada. La memoria se mide y se informa.

## Queda a criterio de quien construye

Dibujo de la mariquita, el arcoíris y las piedras, textos menores y ajuste fino de costos dentro del margen de la tabla.

## Resultado (22 dic 2026)

Cambios respecto al diseño aprobado, por lo que salió al medir cada pieza con el código real:

- **Más cristal** solo añadía entre −0,6 y +2,5 % de agua por nivel. Ahora recoge también un 20 % más de lluvia y añade entre 20 y 29 %. Se llama así, y no «Cristal más grande», para que quepa junto al precio.
- **Estela larga** añadía entre 0,1 y 2,5 %, porque sin comprarla ya se heredaba casi todo. Ahora la herencia sale solo de la mejora: al avanzar la partida, entre 5 y 8 % por nivel. Al principio apenas se nota.
- **Los canales miden dos veces el alto** y no vez y media: el primero solo sumaba un 5 % y ahora suma entre 7 y 22 %.
- Subieron los precios altos para mantener los tiempos.

Medido:

- El golpecito suma entre 30 y 60 % si se da cada minuto. En una medición Viento salió en −0,1 % para un solo nivel, dentro del ruido; en las demás suma.
- Mini: 0,90 % de CPU y 95 MB al empezar; 0,69 % y 107 MB con todo al máximo. La memoria pasa un poco de la meta de 100 MB.
- En la app compilada: dibujar, sustituir un canal, golpecito, mariquita en mini y panel, ausencia de una hora, partida del prototipo y partidas dañadas.
- Sin probar: ratón real, uso de la tarjeta gráfica, Mac e instalador.
