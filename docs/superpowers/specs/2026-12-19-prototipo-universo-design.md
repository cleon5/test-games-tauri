# Prototipo de «Universo en una caja»

19 dic 2026 · Estado: aprobado

Cuarto y último juego del plan, en `games/universo`. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se construye y para qué

La fase «Prototipo» del plan: polvo, gravedad por rejilla y nacimiento de estrellas. Son las etapas 1 a 3. Añado dos cosas que el plan deja para el MVP:

- **Dos constantes con precio** (gravedad y fuerza nuclear), porque son el gancho secundario y sin ellas solo habría una mejora que comprar.
- **La muerte de las estrellas**, porque sin ella el polvo se agota y la caja se queda quieta.

Responde a dos preguntas: ¿da gusto mirar cómo el polvo se junta y se enciende? ¿Se nota el precio de una constante?

## Fuera de este prototipo

Elementos pesados, planetas, vida y civilización, agujeros negros, las otras tres constantes, deslizadores, cometas, decidir el destino de una estrella, tecnologías, eventos, progreso offline, Big Crunch, la revelación de la caja y sonido.

## Lo que medí

Simulé las reglas sin dibujo, con 4 a 40 partidas por caso.

| Problema | Con las reglas del plan | Con la propuesta |
| --- | --- | --- |
| Primera estrella, sin comprar nada | De 4 a 5 minutos: la gravedad solo alcanza a las celdas vecinas | 84 s con alcance de 4 celdas |
| Primera estrella, comprando | No la medí | 64 s de mediana |
| Estrellas si la gravedad alcanza toda la caja | No aplica | Descartado: 5 a 8 vivas, y cuesta de 5 a 10 veces más cálculo |
| Subir la gravedad | La misma energía a cualquier nivel (49 por segundo): solo adelanta la primera estrella | 114 por segundo en el nivel 20 |
| Subir la fuerza nuclear | El plan no da cifras | 130 por segundo en el nivel 20, con 8 estrellas vivas en vez de 20 |

La energía depende del polvo que entra en la caja, no de lo rápido que se junta. Por eso la gravedad del plan sería una compra inútil pasado el primer minuto.

## Formas consideradas

### Alcance de la gravedad

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. 4 celdas a la redonda** (propuesta) | Primera estrella en torno al minuto y unas 20 vivas, repartidas por la caja | Algo más de cálculo |
| B. Solo las celdas vecinas | Fiel al plan | Minutos sin que pase nada y unas 2 estrellas vivas de media en los primeros 10 minutos |

### Para qué sirve la gravedad

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Además, la caja atrae más polvo de fuera** (propuesta) | Siempre compensa. Precio: estrellas más grandes, que viven menos | Añade un efecto al plan |
| B. Solo junta antes | Fiel al plan | Inútil tras el primer minuto; su precio, los agujeros negros, llega en el MVP |

### Con qué se dibuja

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. WebGL directo** (propuesta) | Solo hay puntos con brillo: basta un shader corto. Nada que descargar | Habrá que reconsiderarlo si el MVP pide planetas y órbitas |
| B. PixiJS | Es lo que dice el plan y ayuda con escenas complejas | Una dependencia nueva, que tendrías que autorizar, para dibujar puntos |

No he comparado su consumo.

## Reglas

1. La caja empieza con 500 granos de polvo y entran 4 por segundo. Cada grano tiene 1 de masa. **[mía]**
2. La gravedad usa una rejilla de 32 × 32. **[plan]** Cada celda atrae lo que tiene a 4 celdas o menos. **[mía]** Un poco de fricción deja que el polvo se junte. **[mía]**
3. Una celda con 12 granos o más es una **nebulosa** y brilla. Su polvo se agita un poco, para que sea nube y no un punto. **[plan; la cifra y la agitación son mías]**
4. El polvo da **masa**: 0,002 por grano y segundo, ×10 dentro de una nebulosa. **[plan: el ×10 · mía: la cifra base]**
5. Cuando 3 × 3 celdas reúnen 60 granos, se encienden como **estrella** y los consumen. No nace otra pegada a ella. **[plan; cifras mías]**
6. La estrella da **energía** y sigue tragando polvo. Con el doble de masa da cuatro veces más energía y vive casi tres veces menos. **[plan; cifras mías]**
7. Su color depende del tamaño: de naranja, las pequeñas, a blanco azulado, las grandes. **[plan]**
8. Al morir da un destello y devuelve la mitad de su masa como polvo caliente, que tarda 4 segundos en poder formar otra estrella. La otra mitad se pierde; en el MVP serán los elementos pesados. **[mía]**
9. Como máximo, 3.000 granos. **[plan]** En la simulación no pasó de unos 1.150.

| Mejora | Se paga con | Efecto por nivel | Precio que se nota | Base | Crecimiento | Tope |
| --- | --- | --- | --- | --- | --- | --- |
| Más polvo | Masa | +1 grano por segundo | Ninguno | 15 | ×1,3 | Sin tope |
| Gravedad | Energía | +5 % de polvo y tirón un 7 % más fuerte | Estrellas más grandes y breves | 400 | ×1,5 | 20 |
| Fuerza nuclear | Energía | +12 % de energía | Las estrellas viven un 7 % menos | 1.200 | ×1,5 | 20 |

Las cifras son mías; los efectos de las constantes, del plan. Ninguna constante te deja peor que antes: el precio cambia lo que ves, no te quita energía. Así se respeta tu regla de no castigar, y no hace falta poder bajarlas todavía.

**Ritmo simulado**, comprando siempre lo más barato (mediana de 12 partidas de una hora):

| Momento | Cuándo |
| --- | --- |
| Primera compra | 15 s |
| Primera nebulosa | 20 s |
| Primera estrella | 64 s; antes de 67 en 9 de cada 10 |
| Primera constante | 114 s |
| Segunda constante | 175 s |
| Primera muerte de una estrella | Unos 3 minutos |
| Compras | 24 en 5 minutos y 48 en una hora, sin llegar al tope |

Los tiempos de la nebulosa y de la primera muerte salen de 40 partidas con constantes más baratas. El ritmo de días queda para el MVP, como en los otros tres.

## Cómo se ve

```
 Mini 160 × 160          Panel 360 × 520
┌──────────────┐        ┌────────────────────────┐
│╲            ╱│        │ ╲                    ╱ │
│ ·  ·    ✦  · │        │   ·  · ░░    ✦    ·    │
│   ░░·        │        │  ·   ░▒▒░  ·        ✦  │
│ · ░▒░  ·   · │        │    ·  ░░        ·      │
│    ·    ✦    │        │  ✦       ·    ·    ·   │
│╱  12 estr.  ╲│        │ ╱                    ╲ │
└──────────────┘        │ 340 masa    2,1 K ener.│
                        │ 12 estrellas           │
                        │ Más polvo ×4        43 │
                        │ Gravedad ×2        900 │
                        │ Fuerza nuclear ×0 1,2 K│
                        └────────────────────────┘
```

- La ventana es la caja, con sus aristas en perspectiva: un adelanto discreto de la revelación final. **[mía]**
- El fondo es casi negro y opaco: sobre un escritorio claro, los puntos de luz no se verían. **[mía]**
- La mini muestra la masa hasta que nace la primera estrella; después, cuántas brillan. **[mía]**
- Cada constante muestra su efecto y su precio en la misma línea: «+12 % de energía · viven un 7 % menos». **[mía]**
- La primera estrella se anuncia con su nombre de etapa sobre la caja durante 3 segundos. **[mía]**
- El icono de bandeja es una estrella fija. Que cambie con la etapa queda para el MVP.

## Técnica

- WebGL directo: puntos con mezcla aditiva para polvo, nebulosas y estrellas. Sin dependencias nuevas ni nada que descargar.
- La simulación va a 10 pasos por segundo y el dibujo interpola: 30 fps como máximo en la mini y 60 en el panel. Oculta, no dibuja. **[plan]**
- En mi simulador un paso tarda entre 0,3 y 0,6 ms; a 10 pasos por segundo es menos del 1 % de un núcleo.
- Si la tarjeta gráfica reinicia el contexto WebGL, la caja se vuelve a crear sola. Si no hay WebGL, el juego lo dice y la partida sigue sumando.
- Se guardan masa, energía, mejoras, polvo y estrellas, con la misma protección que los otros juegos.
- App propia: `pnpm universo`, su icono y su archivo de partida. Puede estar abierta a la vez que los otros tres, que no se tocan.

El riesgo es la memoria: los juegos anteriores usan entre 88 y 136 MB y WebGL puede sumar. Se mide y se informa.

## Cómo se sabe que está terminado

1. Pruebas de gravedad, nebulosas, nacimiento, crecimiento, muerte, conservación de la masa, límite de granos, mejoras y guardado.
2. El simulador confirma la primera compra antes de 30 segundos y la primera estrella antes de 90 en 9 de cada 10 partidas, y que la caja nunca baja de 3 estrellas pasados 10 minutos.
3. El simulador confirma que cada constante, sola, sube la energía duradera.
4. La app compilada abre, produce, enciende una estrella, deja comprar, crece, encoge y conserva la partida.
5. CPU por debajo del 2 % en la mini, medida sin nada más en marcha. La memoria se mide y se informa.

## Resultado (20 dic 2026)

Simulación de 40 partidas de una hora, comprando siempre lo más barato:

| Momento (mediana) | Cuándo |
| --- | --- |
| Primera compra | 14 s |
| Primera nebulosa | 18 s |
| Primera estrella | 59 s; antes de 69 en 9 de cada 10 |
| Gravedad y fuerza nuclear | 113 s y 178 s |
| Primera muerte | 219 s |
| Compras | 18 en 5 minutos y 51 en una hora; nada llega al tope |
| Estrellas vivas | 15 de media; nunca menos de 7 pasados 10 minutos |

Sin comprar nada (160 partidas), la primera estrella llega a los 68 s de mediana, 84 en 9 de cada 10 y 101 en la peor.

Energía duradera por segundo, a niveles fijos: 41 sin constantes; 92 con gravedad 20 y 9 estrellas más de media; 122 con fuerza nuclear 20, pero con 6 estrellas vivas en vez de 10.

Consumo de la mini: 0,70 % de CPU y 95 MB al empezar; 0,58 % y 95 MB con la caja llena. Cumple las dos metas del plan. El uso de la tarjeta gráfica no se midió.

Cambios al construirlo:

- El polvo de una estrella muerta sale caliente. Sin eso, una grande se reencendía en el acto en el mismo sitio.
- La masa de una estrella se reparte entre las cuatro celdas que la rodean. En una sola, el polvo se paraba a su lado sin que ella lo tragara.
- Las nebulosas se aplastaban en un punto y parecían estrellas: la mini decía «1 estrella» y se veían quince. Ahora su polvo se agita y forma nubes, y entre granos superpuestos gana el más brillante en vez de sumarse. La revisión comprueba que en la mini se ven tantos focos como estrellas.
- La agitación se quedó en 1: con 2, la primera estrella podía tardar más de dos minutos.
- Si la tarjeta gráfica se reinicia, la caja vuelve a dibujarse. Sin WebGL, el juego lo avisa y la partida sigue.

