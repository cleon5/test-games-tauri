# MVP de «Lámpara de lava»

22 dic 2026 · Estado: aprobado

Amplía el [prototipo](2026-12-19-prototipo-lampara-design.md) en `games/lampara`. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se construye y para qué

La fase «MVP» del plan: recetario de 40 colores, pigmentos nuevos, temperatura, guardado y progreso con la app cerrada. El objetivo es que buscar colores dure días y no los 9 minutos del prototipo.

## Fuera de este MVP

- **Prestigio:** esculturas y vitrina.
- **Pulido:** shader WebGL, familia Imposibles, los otros 60 colores, eventos, Fosforescente, Segunda lámpara, lámparas con forma nueva y pistas escritas.
- **Base común:** icono de bandeja que cambia de color. El diseño del prototipo lo dejaba para este MVP; propongo hacerlo una vez para los cuatro juegos.
- **Purga a mano:** el goteo ya derrite la cera más apagada, así que no hace falta.

## Lo que medí

Son simulaciones sin dibujo sobre una copia del código actual. El jugador simulado del ritmo juega 24 horas seguidas, busca colores 10 minutos de cada hora y falla 1 de cada 4 dosis.

| Problema | Con las reglas del plan o del prototipo | Con la propuesta |
| --- | --- | --- |
| Dosis para un color, lámpara templada | Mediana 15; dos colores necesitan 150 o más | Con medias dosis: mediana 6, ninguno sin lograr |
| Los 15 colores sin blanco ni negro | Se acaban en la primera media hora larga | Igual, pero el blanco llega a los 35 minutos, no a las 3,4 horas |
| Compras | Las mejoras se frenan: 74 en 24 horas | 116, con una mejora sin tope |
| Los 40 colores | Entre 21 y 22 horas; entre las 8 y las 16 casi no aparece ninguno | Entre 9 y 12 horas de juego |

**La temperatura crea un dilema de verdad.** Al máximo, la lámpara produce entre un 45 y un 160 % más de calor que al mínimo. En frío los colores se quedan quietos y encontrar uno cuesta la mitad de dosis o menos (mediana 3 frente a 6). Así que se produce en caliente y se busca en frío.

## Formas consideradas

### Cómo se afina un color

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Gotero fino: medias dosis** (propuesta) | Todos los colores se logran; es una mejora que se nota | Una mejora que el plan no tiene |
| B. Aceptar colores menos parecidos | No añade nada | Varios colores se confundirían entre sí |

### Qué pasa con la app cerrada

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Solo se gana calor; la lámpara te espera como la dejaste** (propuesta) | No pierdes la mezcla que estabas afinando | No descubres nada mientras no estás |
| B. La lámpara sigue mezclando | Puede haber sorpresa al volver | Tu mezcla al 95 % desaparece |

## Reglas nuevas

1. **Temperatura.** Tres niveles: baja, media y alta. Con más calor las burbujas se mueven y chocan más, y se parten antes. **[plan]** Con el Termostato fino son 10 niveles, y los extremos van más lejos. **[plan]**
2. **Pigmentos.** Rojo, amarillo y azul desde el principio; blanco y negro se compran por separado. **[mía: el plan los vende juntos por 1 000]** Solo salen del gotero: el goteo automático sigue siendo de los tres primeros, para que la lámpara no se apague. **[mía]**
3. **Gotero fino.** Permite elegir media dosis a mitad de precio. **[mía]**
4. **Objetivo protegido.** La burbuja más parecida a tu objetivo nunca se derrite para hacer sitio, aunque sí puede chocar. Si no hay otra cera que derretir, no cae la gota, y el gotero avisa de que no cabe. **[mía]**
5. **Brújula.** Bajo el objetivo se lee lo que le falta a la burbuja más parecida: «más rojo», «menos luz». **[plan]**
6. **Con la app cerrada.** Se gana calor hasta 8 horas. El juego simula 10 minutos en una copia de la lámpara y multiplica; tarda unos 0,2 segundos y en mis pruebas se desvió un 14 % como mucho. **[mía]**

Lo demás no cambia: 97 % de parecido para descubrir, 2 minutos de producción de premio y +2 % de calor para siempre.

## Mejoras

| Mejora | Efecto | Precio | Crecimiento |
| --- | --- | --- | --- |
| Más cera | +1 de cera, de 6 a 30 | 20 | ×1,6 **[plan]** |
| Aislante | Suben más rápido y chocan más | 50 | ×1,3 **[plan]** |
| Goteo | El pigmento cae más seguido | 80 | ×1,5 (prototipo) |
| Purpurina | +10 % de calor, sin tope | 150 | ×1,3 **[mía: en el plan es única y da ×1,5 a las burbujas con brillo]** |
| Pigmento blanco | Abre los colores claros | 3 000 | Única **[mía]** |
| Gotero fino | Medias dosis | 15 000 | Única **[mía]** |
| Termostato fino | 10 niveles de temperatura | 40 000 | Única **[plan: 2 000]** |
| Pigmento negro | Abre los colores oscuros | 120 000 | Única **[mía]** |

## Recetario de 40

Cuatro familias de 10. **[plan: familias · mía: los 10 de cada una]** Incluye los 12 del prototipo, con la misma receta.

| Familia | Colores |
| --- | --- |
| Atardeceres | Mandarina, Coral, Miel, Frambuesa, Rubor, Melocotón, Vainilla, Granate, Malva, Ocaso |
| Océanos | Laguna, Índigo, Espuma, Celeste, Abismo, Turquesa, Lavanda, Marea, Bruma, Medianoche |
| Bosques | Brote, Hoja, Oliva, Menta, Musgo, Pino, Liquen, Corteza, Champiñón, Helecho |
| Minerales | Teja, Pizarra, Ciruela, Ocre, Arena, Cobre, Cuarzo, Amatista, Hierro, Plomo |

- Cada color sale de una receta real, así que todos se pueden conseguir. **[plan]**
- Los dos más parecidos, Corteza y Hierro, se parecen un 91 %: ninguno se descubre por error buscando otro.
- Una casilla que necesita un pigmento sin comprar lleva un candado con su nombre. **[mía]**
- Al fijar un objetivo ves su tono, como en el prototipo. El plan lo esconde hasta 3 intentos cercanos; sin verlo, el gotero sería a ciegas. **[mía]**

## Ritmo simulado

| Meta | Jugador que busca 10 min de cada hora | Sin tocar el gotero |
| --- | --- | --- |
| 10 colores | 4 a 6 min | 50 min |
| Blanco | 33 a 36 min | 43 min |
| Gotero fino | 2,1 a 2,2 h | 2,4 h |
| Termostato fino | 4,4 a 4,7 h | 5,4 h |
| Negro | 8,6 a 9,3 h | 12,1 h |
| 25 colores | 2,1 a 5,1 h | No llega en 24 h |
| 40 colores | 9,1 a 12,1 h | No llega en 24 h (14 colores) |

Son horas con el juego en marcha y salen de 3 partidas con gotero y 1 sin él. El jugador simulado elige bien la mayoría de las dosis; una persona tardará más. El prestigio del plan pide 25 colores, y encaja con este ritmo.

## Cómo se ve

El panel ya está lleno con 12 colores y 3 mejoras, así que la parte de abajo se reparte en dos pestañas. **[mía]**

```
 Panel 360 × 520
┌──────────────────────────────┐
│  ╭──────╮    Objetivo      × │
│  │ ●    │    ■ Menta  93 %   │
│ ╭╯   ◉  ╰╮   más luz         │
│ │ ●      │   Gotero    1,2 K │
│ │    ●   │   ● ● ● ○ ●       │
│ ╰╮ ◉    ╭╯   [1 dosis] [½]   │
│  ╰──────╯    Temperatura     │
│              ▁▂▃▄▅▆▇         │
│ 1,2 K calor      72 K por min│
│ [Recetario 14/40] [Mejoras]  │
│ Atardeceres 6/10   Océanos … │
│ ■ Mandarina     □ Rubor      │
│ ■ Coral         □ Melocotón  │
│ ■ Miel          □ Vainilla   │
│ …                            │
└──────────────────────────────┘
```

- La pestaña Mejoras lleva un punto cuando puedes comprar algo.
- La mini no cambia: la lámpara y el porcentaje del objetivo. **[plan]**

## Técnica

- Sin dependencias nuevas, nada que descargar y sin cambios en `core`.
- La partida pasa a la versión 2 y la del prototipo se convierte sola: conserva calor, mejoras, colores, objetivo y burbujas.
- Se mantiene el dibujo actual. El shader es de la fase Pulido.

## Cómo se sabe que está terminado

1. Pruebas de los 5 pigmentos, medias dosis, temperatura, protección del objetivo, brújula, ausencia, compras únicas y conversión de la partida.
2. Una prueba confirma que los 40 colores tienen receta y que ninguno se confunde con otro.
3. El simulador, ya con el código real, confirma los tiempos de la tabla con más partidas. Si algo se aleja, ajusto precios y te lo digo.
4. La app compilada abre, deja dosificar, comprar, cambiar la temperatura y cambiar de pestaña, y convierte una partida del prototipo.
5. CPU de la mini por debajo del 2 %. La memoria del prototipo ya pasaba la meta de 100 MB (120 a 136 MB); se mide y se informa, pero este MVP no la baja.

## Resultado (22 dic 2026)

Con el código real, 8 partidas de 24 horas buscando colores y 4 sin tocar el gotero:

| Meta | Buscando 10 min de cada hora | Sin tocar el gotero |
| --- | --- | --- |
| 10 colores | 3 a 7 min | 29 a 50 min |
| Blanco | 32 a 37 min | 41 a 47 min |
| Gotero fino | 1,9 a 2,4 h | 2,4 a 2,5 h |
| 25 colores | 3,1 a 6,1 h | No llega en 24 h |
| Termostato fino | 4,5 a 5,0 h | 5,3 a 5,6 h |
| Negro | 8,8 a 9,7 h | 11,8 a 12,2 h |
| 40 colores | 9,1 a 11,1 h | No llega en 24 h (13 a 15 colores) |

La mayor espera entre dos colores nuevos fue de 4,1 horas buscándolos y de 16,3 sin tocar nada. No hizo falta cambiar ningún precio.

Consumo de la mini: 0,82 % de CPU y 122 MB al empezar; 0,93 % y 150 MB con la lámpara llena y al máximo de temperatura. La CPU cumple; la memoria pasa la meta de 100 MB y es algo mayor que en el prototipo. El uso de la tarjeta gráfica no se midió.

Cambios al construirlo:

- Las cuatro familias se eligen con un botón cada una y su barra de progreso; se ven 10 colores a la vez.
- El aviso de ausencia sale sobre la base de la lámpara, para no tapar la cera ni el objetivo.
- En las casillas los nombres se acortan a «Termostato», «Blanco» y «Negro».
