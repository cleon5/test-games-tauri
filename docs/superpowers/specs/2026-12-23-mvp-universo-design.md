# MVP de «Universo en una caja»

23 dic 2026 · Estado: aprobado

Amplía el [prototipo](2026-12-19-prototipo-universo-design.md) en `games/universo`. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se construye y para qué

La fase «MVP» del plan: etapas 1 a 5, tres constantes, guardado y progreso con la app cerrada. El objetivo es que la caja cambie de aspecto dos veces más (supernovas y planetas), que tengas algo que decidir y que haya metas para más de un día.

## Fuera de este MVP

- **Vida:** etapas 6 y 7, zona habitable, cometas, tecnologías, química y velocidad de la luz.
- **Big Crunch, la caja y pulido:** prestigio, retos, revelación, eventos, catálogo, logros y sonido.
- **Base común:** icono de bandeja que cambia con la etapa. El prototipo lo dejaba para este MVP; propongo hacerlo una vez para los cuatro juegos, como dije en Lámpara.

## Lo que medí

Son simulaciones sin dibujo sobre una copia del código actual.

| Problema | Hoy, o con las reglas del plan | Con la propuesta |
| --- | --- | --- |
| «Estrella grande que muere» | Desde el principio, casi todas mueren con 150 o más de masa: no sería un logro | Supernova desde 300 de masa: la primera, a los 9 a 13 minutos |
| Energía oscura | «Más nubes» era solo más polvo, igual que una mejora que ya existe | Nubes que se encienden casi enteras: un 47 % más de estrellas a la vez en el nivel 20 |
| Precio de las constantes | Ninguna te hacía dudar | Con niveles medios, quitar la fuerza nuclear baja la energía un 42 % y multiplica por 2,3 los elementos |
| Duración | Con precios suaves, constantes, estabilizadores y polvo se acababan en 4 horas | Hay topes por alcanzar hasta las 38 horas |
| Coste de cálculo con la caja llena | 4,2 ms por paso | 0,7 ms, con el mismo resultado |

La última fila es un cambio interno: comparar distancias al cuadrado en vez de calcular la raíz.

## Formas consideradas

### Qué hace el jugador, además de comprar

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Diales en las constantes y estabilizar estrellas** (propuesta) | Las dos salen del plan, y los diales ya tienen un dilema medido | Más controles en el panel |
| B. Solo comprar | Más corto de hacer | El juego se mira, pero no se juega |

### Qué pasa con la app cerrada

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Se paga la media de tus últimos 10 minutos** (propuesta) | Instantáneo. La energía y la masa se desviaron un 5 % como mucho | Los elementos fallaron hasta un 35 % al principio, cuando hay pocas supernovas; un 13 % con niveles medios. Con la caja llena no llegué a medirlo |
| B. Simular un rato y multiplicar, como en Gotas y Lámpara | Mismo método en todos | Con la caja llena, 10 minutos tardarían unos 4 segundos al abrir |

## Reglas nuevas

1. **Supernova (etapa 4).** Una estrella que muere con 300 de masa o más estalla y da elementos pesados: 1 por cada 100 de masa. Las menores mueren como hasta ahora. **[plan; cifras mías]**
2. **Planetas (etapa 5).** Se desbloquean al reunir 100 elementos. **[plan]** Cada planeta que compras orbita una estrella y da 0,05 elementos por segundo, hasta 3 por estrella. **[mía]**
3. **Nunca pierdes un planeta.** Si su estrella muere, pasa a la más cercana con sitio. **[mía]**
4. **Agujero negro.** Una estrella que muere con 500 o más se convierte en uno durante 30 segundos. No da elementos, y sus planetas no producen hasta que se evapora. Solo hay uno a la vez. **[plan: aparecen al subir la gravedad y se tragan planetas · mía: los devuelven]**
5. **Diales.** Cada constante tiene un deslizador, de 0 al nivel comprado. Moverlo es gratis y al momento. **[plan]**
6. **Estabilizar.** Un clic en una estrella de 300 o más la congela: deja de envejecer, de crecer y de atraer polvo, y da su energía para siempre. Otro clic la suelta y estalla. Cada estabilizador comprado permite una. **[plan: la decisión · mía: el límite]**
7. **Con la app cerrada.** Hasta 8 horas, según la tabla de arriba. La caja te espera como la dejaste. **[mía]**

El resto de las reglas del prototipo no cambia.

## Mejoras

| Mejora | Se paga con | Efecto por nivel | Precio que se nota | Base | Crecimiento | Tope |
| --- | --- | --- | --- | --- | --- | --- |
| Más polvo | Masa | +1 grano por segundo | Ninguno | 15 | ×1,4 (era ×1,3) | 30 (no tenía) |
| Materia densa | Masa | +10 % de masa, energía y elementos | Ninguno | 300 | ×1,25 | Sin tope |
| Gravedad | Energía | +5 % de polvo y más tirón | Estrellas más grandes: con muchas, agujeros negros | 400 | ×2,1 (era ×1,5) | 20 |
| Fuerza nuclear | Energía | +12 % de energía | Viven un 7 % menos: mueren pequeñas y hay menos supernovas | 1 200 | ×2,1 (era ×1,5) | 20 |
| Energía oscura | Energía | Llegan nubes que se encienden solas | El resto del polvo se junta un 4 % peor | 5 000 | ×2 | 20 |
| Planeta | Elementos | +0,05 elementos por segundo | Ninguno | 100 | ×1,55 | 24 |
| Estabilizador | Elementos | Puedes congelar 1 estrella más | Esa estrella no da elementos | 300 | ×30 | 3 |

La energía oscura aparece con la primera supernova; las dos de elementos, con la etapa 5. **[mía, todas las cifras; los efectos de las constantes son del plan]**

Al convertir la partida del prototipo conservas todo. Si tienes Más polvo por encima de 30, se te devuelve la masa que pagaste de más.

**Lo que cambian los diales**, medido con niveles fijos:

| Caja | Energía por segundo | Elementos por minuto |
| --- | --- | --- |
| Media, nuclear 10 | 497 | 22 |
| Media, nuclear 0 | 286 | 51 |
| Llena, nuclear 20 | 1 888 | 98 |
| Llena, nuclear 10 | 1 106 | 133 |
| Llena, nuclear 20 y gravedad 0 | 861 | 1 |

«Media» es polvo 20, gravedad 10 y energía oscura 5; «llena», polvo 30 y las otras dos constantes a 20. Sin planetas ni Materia densa.

## Ritmo simulado

Dos partidas de 48 horas comprando en cuanto se puede, sin mover los diales y estabilizando siempre la estrella más grande. Desde los primeros 20 minutos simulo tramos de 4 minutos y calculo el resto.

| Meta | Cuándo |
| --- | --- |
| Primera compra | 15 s |
| Gravedad y fuerza nuclear | 2 y 3 min |
| Etapa 4: primera supernova | 9 a 13 min |
| Etapa 5: primer planeta | 30 a 32 min |
| Primer estabilizador | 53 a 58 min |
| Tope de Más polvo | 14 h |
| Tope de Gravedad | 23 h |
| Los 24 planetas | 31 h |
| Tope de Fuerza nuclear y de Energía oscura | 34 y 38 h |

Pasadas unas 35 horas de juego, las compras se separan entre 3 y 5 horas: ahí debería entrar la fase Vida.

## Cómo se ve

```
 Panel 360 × 520
┌──────────────────────────────┐
│ ╲        ·  ✦            × ╱ │
│   ·  ░▒░      ·  (✦)         │  (✦) estabilizada
│  ✦•    ·    ◌       ✦        │  ✦•  con planeta
│      ·    ✦       ·   ░      │  ◌   agujero negro
│ ╱ 17 estrellas · 5 planetas ╲│
│ 340 K masa  2,1 M ener. 88 el│
│ [Mejoras •]  [Constantes •]  │
│ Gravedad ×12          2,9 M  │
│ ▬▬▬▬▬▬▬●▬▬  uso 9 de 12      │
│ Fuerza nuclear ×10     2 M   │
│ ▬▬▬▬▬▬▬▬▬●  uso 10 de 10     │
│ Energía oscura ×8    1,3 M   │
│ ▬▬▬▬▬▬▬▬▬●  uso 8 de 8       │
└──────────────────────────────┘
```

- La parte de abajo se reparte en dos pestañas, como en Lámpara. **[mía]**
- Los planetas giran en círculos calculados con fórmula. **[plan]**
- La supernova da un destello mayor que una muerte normal y anuncia los elementos ganados. Cada etapa nueva se anuncia con su nombre durante 3 segundos. **[mía]**
- La mini no cambia: la caja y cuántas estrellas brillan. **[plan]**

## Técnica

- Se mantiene el WebGL directo: planetas y agujeros negros se dibujan con puntos y un shader corto, así que PixiJS no hace falta. Nada que descargar y sin cambios en `core`.
- La partida pasa a la versión 2, y la del prototipo se convierte sola.

El riesgo es el dibujo con 3 000 granos, planetas y destellos a la vez. Se mide en la app; si la mini pasa del 2 % de CPU, bajo el número de granos visibles y te lo digo.

## Cómo se sabe que está terminado

1. Pruebas de supernova, agujero negro, planetas y su cambio de estrella, estabilizar y soltar, diales, energía oscura, ausencia, precios y conversión de la partida.
2. Una prueba confirma que el cálculo rápido da el mismo resultado que el de ahora.
3. El simulador, ya con el código real, confirma los tiempos y los efectos de los diales. Si algo se aleja, ajusto precios y te lo digo.
4. La app compilada abre, deja comprar, mover diales, estabilizar una estrella y cambiar de pestaña, y convierte una partida del prototipo.
5. CPU de la mini por debajo del 2 %. La memoria del prototipo era de 95 MB; se mide y se informa si pasa de 100.

## Resultado (23 dic 2026)

Con el código real, 4 partidas de 48 horas, con el mismo método que el ritmo simulado:

| Meta | Cuándo |
| --- | --- |
| Primera compra | 15 s |
| Primera supernova | 7 a 15 min |
| Primer planeta | 24 a 31 min |
| Primer estabilizador | 50 a 59 min |
| Tope de Más polvo | 14 h |
| Tope de Gravedad | 22 a 23 h |
| Los 24 planetas | 31 a 32 h |
| Tope de Fuerza nuclear y de Energía oscura | 33 a 34 h y 38 h |

La mayor espera entre compras en las primeras 35 horas ronda las 3 horas; después llega a 4,5. Los diales dan lo que decía el diseño y no hizo falta cambiar ningún precio.

- **Cálculo rápido:** con la misma semilla, la partida es idéntica a la del prototipo. Un paso cuesta unos 0,2 ms.
- **Ausencia con la caja llena**, que faltaba por medir: en 4 partidas, la masa y la energía se desviaron un 1,3 % como mucho y los elementos un 5,6 %.
- **Consumo de la mini:** 0,33 % de CPU y 93 MB al empezar; 0,55 % y 91 MB con la caja llena. Cumple las dos metas del plan. El uso de la tarjeta gráfica no se midió.

Cambios al construirlo:

- La caja del panel mide 214 píxeles de alto en vez de 272: hacía falta sitio para tres recursos y los diales.
- Una estrella congelada lleva un anillo celeste. Bajo el ratón, las que puedes congelar o soltar llevan uno blanco.
- El texto con los elementos de cada supernova sale solo en el panel.
