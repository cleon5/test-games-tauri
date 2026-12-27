# «Destilería de foco»: diseño

27 dic 2026 · Estado: boceto aprobado; app en construcción en `games/destileria`.

Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir. Cómo se ve y se toca está en el [boceto](../bocetos/2026-12-26-destileria.html). Aquí va lo que el boceto no tiene.

## Qué es

El tiempo que trabajas sin distraerte se destila en esencias, y las rachas largas dan las raras. **[tuya]** Un dragón, Serpentín, sopla el fuego bajo el alambique. Si te vas a otra cosa, aguanta la respiración. **[mía]**

- **Para qué:** que apetezca aguantar cinco minutos más. **[tuya]**
- **Dónde está el juego:** trabajando se mira de reojo. Se juega en los descansos: mezclar, ordenar, vender. **[mía]**

## Lo que lo haría fracasar

- **Ser la distracción.** Cerrado, solo se ven el dragón y su alambique, sin sonido. Con la bodega abierta el tiempo se para.
- **Vigilar.** Mira el nombre del programa de delante, nunca el título de la ventana ni las teclas. Guarda la lista de programas que has clasificado y nada más. Nada sale del equipo.
- **Castigar.** Romper la racha no quita ninguna esencia ya destilada, y a veces deja una receta.
- **Mentir.** Sin tocar el equipo no se destila sin fin.

## La racha

| Qué haces | Qué pasa |
| --- | --- |
| Usas un programa de trabajo | El fuego calienta. Pasar de uno a otro no rompe nada **[mía]** |
| Te vas a otro programa | Serpentín aguanta 30 segundos **[tuya]**. Si vuelves, sigue; si no, la racha se rompe |
| Pasas por el escritorio o la barra de tareas | Nada: ni calienta ni cuenta como distracción **[mía]** |
| 5 minutos sin tocar el equipo | El fuego espera **[mía]** |
| 20 minutos sin tocarlo, o el equipo dormido | La racha acaba en calma, sin explosión, y la poción que lleve puesta se queda **[mía]** |
| Cierras el juego | Si vuelves antes de 5 minutos, la racha sigue **[mía]** |

**Programas nuevos:** tras 20 segundos en uno que no conoce, Serpentín pregunta «¿Esto es trabajo?». Si dices que sí, cuenta también lo que ya llevabas. Si no contestas, no calienta ni rompe, y queda como leño sin clasificar en la bodega. **[mía]**

## Lo que gotea **[tuya]**

| Minuto | Esencia |
| --- | --- |
| Cada 5 | Agua de rosas |
| 25 y 75 | Ámbar |
| 50 | Esencia de luna |
| 90 | Elixir; después la cuenta empieza otra vuelta sin romper la racha |

Recetas, ingredientes, baldas a coro, barriles y mejoras son los del boceto. Los precios salen del simulador.

## Días de verdad

- **Barriles:** envejecen cada día a las 5 de la mañana, aunque el juego esté cerrado. Ganan un 35 % por día, hasta 10 días.
- **Luna llena:** la del cielo real, tres noches al mes. **[mía]** La poción «Luna de bolsillo» la adelanta por un día.
- **Cliente:** el cuervo vuelve tras un rato de trabajo, no de reloj. Espera lo que haga falta. **[mía]**

## Gran reserva **[tuya; las cifras, mías]**

- **Cómo:** en el matraz, un ámbar, una luna y un elixir, los tres con 3 días de barril o más. Pide confirmación.
- **Pierdes:** monedas, frascos, barriles y pulmones.
- **Conservas:** recetas, ingredientes, programas y Alquitara.
- **Ganas:** una estrella. Cada una sube un 25 % lo que cobras y trae un ingrediente exótico, hasta cuatro:

| Ingrediente | Qué hace |
| --- | --- |
| Azafrán de cometa | La luna sale a los 40 minutos, no a los 50 |
| Flor de trueno | Los primeros 10 minutos pasan el doble de rápido |
| Escama antigua | El elixir sale a los 75 minutos |
| Perla de barril | Tus barriles envejecen el doble |

## Para quien lo construye

- `games/destileria`, puerto 1443, identificador `com.testgames.destileria`. «Abrir con Windows» en la bandeja, apagado de inicio.
- En el núcleo, solo un añadido: `trail.rs` entrega qué programa está delante segundo a segundo. Usa el lector de nombres de `focus.rs`.
- Reglas en `rules.ts`, sin página y con pruebas. La página solo pinta.
- Cerrado, pocos cuadros por segundo: va a estar abierto todo el día. Las animaciones van al paso de los cuadros.
- En un navegador no hay programas que mirar: se usa un botón de empezar y parar. **[tuya]**
