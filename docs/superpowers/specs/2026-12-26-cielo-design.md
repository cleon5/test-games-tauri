# «Tu propio cielo»: diseño

26 dic 2026 · Estado: diseño aprobado. [Boceto jugable](../bocetos/2026-12-26-cielo.html) hecho; espera tu opinión. La app no está empezada.

Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir.

## Qué es

Cada hora de trabajo concentrado enciende una estrella. Tú las unes en constelaciones y les pones nombre. **[tuya]** En unos meses tienes un mapa de tu esfuerzo que nadie más puede tener. **[tuya]**

- **Lo que engancha:** el cielo crece contigo, y ponerle nombre a algo hace que lo quieras. **[tuya]**
- **Dónde está el juego:** en decidir. Apuntas dónde nacerá la siguiente estrella y eliges si cierras ya una constelación o esperas a que sea mayor. **[mía]**

## Lo que lo haría fracasar

- **Interrumpir la concentración que premia.** Nada exige un clic al momento: lo que se te escapa te espera. **[mía]**
- **Premiar trabajar de más.** Ocho estrellas al día como máximo, y una pausa entre dos estrellas no cuesta nada. **[mía]**
- **Vigilar.** Solo guarda el nombre de cada programa y si cuenta. Ni títulos de ventana, ni teclas, ni páginas. Nada sale del equipo. **[mía]**
- **Que no haya nada que hacer.** Una estrella por hora son unos cinco clics al día; por eso hay telescopio que apuntar, estrellas débiles y estrellas caídas. **[mía]**
- **Tapar lo que haces.** El cielo grande solo sube si lo pides.

## Dónde vive

| Opción | A favor | En contra |
| --- | --- | --- |
| **Franja que se levanta** (elegida) **[tuya]** | Está a la vista mientras trabajas y el cielo sale grande | Se turna con los otros juegos de franja |
| Pantalla completa desde la bandeja | La más inmersiva | No se ve nada mientras trabajas |
| Objeto en la esquina que se abre | No espera turno | El cielo queda pequeño |

Sube en dos pasos, y esto cambia lo que te dije: **[mía]**

| Estado | Alto | Qué se ve |
| --- | --- | --- |
| Dormida | 48 px | Tejados, telescopio y la estrella en formación, que se llena con la hora |
| Asomada, al acercar el ratón al telescopio | 150 px | Lo mismo de cerca, el polvo que tienes y las estrellas caídas en las tejas |
| Levantada, al pulsar el telescopio | 620 px | El cielo del mes para unir estrellas |

Si subiera entera al acercar el ratón, taparía media pantalla cada vez que bajas a la barra de tareas. Baja sola a los 5 segundos de quitar el ratón, nunca con una línea a medias ni mientras escribes un nombre. Dormida, solo el telescopio recibe el ratón: en el resto de los tejados, los clics llegan a la ventana de detrás.

```
        ·    ★━━━━★            ☾        ✦
   ★         ┃     ╲     ·         ·
    ╲   ·    ★━━━━━━★   «La tetera»        ·  ★
     ★                          ·   ★
  ▁▁▁▂▂▃▃▂▂▁▁▁▁▂▂▂▃▃▃▂▂▂▁▁▁🔭▁▁▁▂▂▃▃▂▂▁▁▁▁▂▂▂▃▃▁▁▁
```

En el cielo siempre es de noche, sea la hora que sea. **[mía]**

## El foco

- **Un minuto cuenta** si usaste el equipo al menos 12 segundos y el programa de delante cuenta. **[mía, la misma medida que Telar]**
- **Qué programas cuentan:** todos, hasta que digas que no. En la ventana iluminada de un tejado está la lista de los que has usado, y pulsas los que no son trabajo. **[tuya, que sea por la app activa; mía, el resto]**
- **A pantalla completa no cuenta,** para que un juego o un vídeo no enciendan estrellas, salvo que marques ese programa.
- **Límite:** un navegador es un solo programa. No sabe si dentro hay trabajo o vídeos.
- **Con el juego cerrado no cuenta.** Hay casilla «Abrir con Windows» en la bandeja, apagada de inicio. **[mía]**

## Las estrellas

Una nace al sumar 60 minutos de foco, aunque sean a trozos. Con ocho en un día, el foco siguiente ya no suma. La primera llega a los 10 minutos y la segunda a los 30 siguientes, para que el primer día pase algo. **[mía]**

El brillo sale de la racha: el tramo seguido más largo dentro de esa hora. Lo corta una pausa de 5 minutos. **[tuya, que la racha dé brillo; mía, los tramos]**

| Estrella | Tramo seguido | Vale | Sale |
| --- | --- | --- | --- |
| Débil | No es tuya: la enseña el telescopio | 1 | 12 al mes; más con mejoras |
| Clara | Menos de 30 min | 3 | 19 % |
| Brillante | De 30 a 49 | 5 | 54 % |
| Grande | 50 o más | 8 | 27 % |

**Dónde nace:** donde apunte el telescopio, a menos de 60 px. Con el cielo levantado, mueves la mira por el paño de este mes cuando quieras. **[mía]**

## Constelaciones

1. Arrastras de una estrella a otra y queda la línea.
2. La línea mide 160 px como mucho, no cruza otra y no toca estrellas ya usadas. **[mía]**
3. Mientras está abierta se deshace, y puede quedarse abierta días. Con tres estrellas o más sale un cartel en blanco a su lado: al pulsarlo la cierras, cobras su polvo y le pones nombre. **[tuya, el nombre y el bonus]**
4. Al cerrarla **despierta**: le salen ojos y se estira. Si la tocas, se mueve según su forma: el camino culebrea y el lazo rueda. **[mía]**

Paga el valor de sus estrellas × forma × tamaño. **[tuya, la idea; mía, las cifras]**

| Forma | Cómo es | × |
| --- | --- | --- |
| Camino | Una línea sin ramas | 1 |
| Rama | Una estrella con tres líneas o más | 1,25 |
| Lazo | Una vuelta cerrada | 1,5 |
| Cometa | Un lazo con algo colgando | 1,75 |
| Gafas | Dos lazos o más | 2 |

- Si encaja en varias, vale la que más paga.
- **Tamaño:** +10 % por cada estrella que pase de tres. El porcentaje deja de crecer en doce, aunque puede tener más. Un lazo de siete paga cada estrella un 40 % más que uno de tres: esperar compensa, pero cerrar pronto no castiga.
- **La grande del mes:** la primera de doce o más paga el doble y se dibuja en oro. **[tuya, una grande al mes; mía, el premio]**

## Estrellas fugaces

- Cada 5 minutos puede pasar una; sale una de cada cuatro veces. **[tuya, el ritmo; mía, la proporción]**
- **Si la pulsas al vuelo, pides un deseo** entre tres: polvo, que la siguiente estrella nazca un grado más brillante o una débil donde tú quieras. **[tuya, el deseo; mía, las tres opciones]**
- **Si no, cae en el tejado** y te espera. Caben cinco y cada una da 1 de polvo. **[mía]**
- Cada 30 segundos titila algo y a veces cruza un satélite. **[tuya]**

## Mejoras

Se compran en el tejado, donde irá cada cosa. **[tuyas, telescopio, observatorio, planetas y auroras; mías, el resto y los precios]**

| Mejora | Polvo | Qué cambia |
| --- | --- | --- |
| Telescopio de latón | 30 | 24 débiles al mes |
| Hilo largo | 90 | Líneas de 230 px |
| Gato | 180 | Guarda hasta doce caídas |
| Venus | 320 | Cruza una vez al día; la constelación que toca paga otra vez la décima parte |
| Telescopio grande | 520 | 36 débiles al mes |
| Marte | 750 | La estrella que nace mientras cruza sube un grado |
| Aurora | 1000 | Un día por semana tiñe las estrellas nuevas; con tres teñidas, la constelación paga ×1,5 |
| Júpiter | 1300 | Los deseos se eligen entre cuatro |
| Observatorio | 1700 | La estrella nace justo donde apuntas |
| Saturno | 2100 | Puedes reabrir una constelación cerrada y ampliarla; solo cobras la diferencia |

## Fechas reales

**Lluvias de estrellas [tuya]:** tres noches cada una, con una fugaz cada 5 minutos en vez de una de cada cuatro. Las fuentes difieren en un día sobre el máximo; tres noches lo cubren.

| Lluvia | Días | Lluvia | Días |
| --- | --- | --- | --- |
| Cuadrántidas | 2–4 ene | Oriónidas | 20–22 oct |
| Líridas | 21–23 abr | Leónidas | 16–18 nov |
| Eta Acuáridas | 4–6 may | Gemínidas | 13–15 dic |
| Perseidas | 11–13 ago | Úrsidas | 21–23 dic |

**Eclipses [tuya]:** 6 feb y 2 ago 2027; 12 ene, 26 ene, 6 jul, 22 jul y 31 dic 2028. Las estrellas de ese día nacen con corona. Salen aunque no se vean desde tu casa, y no cuentan los penumbrales, que apenas se notan. **[mía]** Al construir la entrega 2 se amplía la lista con las tablas de la NASA.

**Cometas [tuya]:** dos al año, al azar. Dejan una estrella de cola larga que vale 12. **[mía]**

Fuentes: [calendario de lluvias 2027 de la IMO](https://imo.net/files/meteor-shower/cal2027.pdf), [calendario de la AMS](https://www.amsmeteors.org/calendar/), [eclipses de 2027](https://eclipse.gsfc.nasa.gov/OH/OH2027.html) y [de 2028](https://eclipse.gsfc.nasa.gov/OH/OH2028.html) de la NASA.

## El año

- **Empieza con tu primera estrella,** no el 1 de enero: si no, el primer cielo duraría cinco días. **[mía]**
- **El cielo son doce paños, uno por mes,** en una banda que arrastras a los lados. Lo que quede suelto en meses pasados se puede unir siempre, también entre dos paños. Mil estrellas en un solo paño no dejarían sitio ni para verlas. **[mía]**
- **Al cerrar el año** se guarda como carta estelar y empieza otro. **[tuya]** Ganas +1 % de polvo por constelación, hasta +100 %, y eliges una para que viaje al cielo nuevo. **[tuya, el bonus; mía, la cifra y la que viaja]**

## Primeros diez minutos **[mía]**

| Minuto | Qué pasa |
| --- | --- |
| 0 | Seis débiles ya puestas y una línea de puntos entre dos de ellas |
| 1 | Primera constelación: le pones nombre y despierta |
| 3 | Primera fugaz, asegurada |
| 10 | Nace tu primera estrella, donde apuntaste |

## Ritmo medido

Simulado con los días inventados de Telar, no con los tuyos: 250 jornadas de 8 horas con pausas, contando como trabajo el 75 % del uso. El cuidadoso cierra lazos y cometas de nueve; el casual, caminos y ramas de cinco. No cuenta lo que añaden las propias mejoras ni los eventos, así que irá algo más rápido.

| | Cuidadoso | Casual |
| --- | --- | --- |
| Estrellas | 4 al día, 85 al mes, 1016 al año | Igual |
| Constelaciones al año | 145 | 254 |
| Primera compra | Día 2 | Día 1 |
| Quinta compra | Día 17 | Día 33 |
| Todo comprado | Día 117 (medio año) | Día 232 (once meses) |

Si solo cuenta la mitad del uso, el casual se queda en ocho de las diez mejoras.

## Aspecto

Caricatura con contorno grueso, color plano y una sombra dura, como «Lo de siempre». **[tuya]** El brillo son rayos y halos planos, sin difuminar. Las estrellas grandes tienen cara; las débiles son puntos. **[mía]** Se decide viéndolo en el boceto.

## Lo que enseñó el boceto **[mía]**

- **La constelación se vuelve un bicho:** sus líneas engordan, se cierra el cuerpo y le salen cara y patas. Dormido se funde con el azul; al pasar el ratón recupera el color.
- **Un mes lleno casi no deja huecos.** Con 85 estrellas propias y 24 débiles caben unos doce bichos por paño. Con 36 débiles hay que volver a mirarlo.
- **Los nombres se pisan** en un mes lleno: dormido, un nombre calla si choca con otro.
- **Dibujar un mes lleno** ocupa unos 5 ms de cálculo por fotograma, sin contar la gráfica. En la app, cada bicho dormido debe pintarse una vez y reutilizarse.

## Para quien lo construye

- `games/cielo`, puerto 1441, identificador `com.testgames.cielo`. Franja de 620 px con `corner-shell`; entra sola en los turnos.
- **Pieza nueva en `packages/core/native`:** cada segundo, qué programa está delante (`GetForegroundWindow` y `QueryFullProcessImageNameW`; hace falta `Win32_System_Threading`) y si ocupa la pantalla completa. Entrega, por minuto cerrado, los segundos de cada programa. Se añade al lado de `usage.rs` sin cambiarlo: los demás juegos no se recompilan.
- Las apps de la Tienda salen todas como `ApplicationFrameHost.exe`: hay que buscar el proceso de su ventana hija.
- Cuenta también escondida o sin turno, porque mide la parte nativa.
- **Canvas** para cielo, líneas y estrellas **[tuya]**, con cada dibujo hecho una vez y reutilizado, como en Pájaros.
- Solo toma el teclado mientras escribes un nombre.
- Reglas puras aparte del dibujo, con pruebas: rachas, pausas de 4 y 5 minutos, tope diario, cruces de líneas, cada forma y cambio de mes. El día cambia tras 4 horas sin uso, como en Telar.
- En el navegador, un temporizador manual sustituye al medidor. **[tuya]**
- **Consumo máximo:** 1 % de procesador dormida y 250 MB, como los otros.

**A criterio de quien lo construya:** los tejados, las caras, los gestos al tocarlas y dónde caen las débiles.

## Entregas

0. **Boceto jugable** en una página, con el tiempo acelerado: tejados, telescopio, unir, nombrar, despertar y fugaces. Sirve para decidir aspecto y si unir estrellas divierte. No se toca la app hasta que te guste.
1. **El cielo de cada día:** foco real, estrellas, telescopio, constelaciones, fugaces, las tres primeras mejoras y los paños por mes.
2. **El cielo que pasa:** el resto de mejoras, lluvias, eclipses y cometas.
3. **La carta estelar:** cierre del año, bonus y constelación que viaja.

## Fuera

Compartir la carta como imagen, sonido, encargos de figuras concretas y separar pestañas del navegador.
