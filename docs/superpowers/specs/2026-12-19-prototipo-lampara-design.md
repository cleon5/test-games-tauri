# Prototipo de «Lámpara de lava»

19 dic 2026 · Estado: aprobado

Tercer juego del plan, en `games/lampara`. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se construye y para qué

La fase «Prototipo» del plan (efecto gooey, burbujas, fusión y mezcla de colores) más un recetario corto de 12 colores. El recetario completo es del MVP, pero es el gancho del juego: sin una muestra, el prototipo solo diría si la lámpara es bonita.

Responde a dos preguntas: ¿da gusto mirarla? ¿Apetece perseguir un color que está «al 93 %»?

## Fuera de este prototipo

Rueda de temperatura, purga a mano, pigmentos blanco, negro, fluorescentes y metálicos, los otros 28 colores del MVP, brújula escrita y pistas, progreso offline, esculturas, eventos, shader WebGL y sonido.

## Lo que medí

Simulé las reglas sin dibujo, con 12 a 72 partidas por caso.

| Problema | Con las reglas del plan | Con la propuesta |
| --- | --- | --- |
| Amarillo + azul | Gris (`#98b8aa`): no hay verdes para la familia Bosques | Verde (`#52ad55`) |
| Tonos vivos alcanzables, de 12 sectores del círculo de color | 9 | 12 |
| La lámpara sin tocarla | De un solo color apagado en 0,5 a 12 minutos | Con la cera inicial, unas 4 burbujas y 3 colores; con 18 de cera, unas 9 y 5. Se mantiene durante una hora |
| Dosis de pigmento para lograr un color | 18 si el pigmento cae al fondo | De 2 a 4 si va a la burbuja elegida |
| Compras en 5 minutos, con el premio por color | 25 a 30, con premio de 10 minutos | 17 a 21, con premio de 2 minutos |

Las dosis son la mediana de un jugador simulado que calcula la mejor jugada; una persona necesitará más. Con la cera inicial son 4, y en 1 de cada 10 casos, 17 o más.

## Formas consideradas

### Cómo se mezclan los colores

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Como pintura** (propuesta) | Amarillo y azul dan verde, como todos esperan | Cambia el plan |
| B. En OKLab | Fiel al plan, transiciones suaves | Sin verdes: una familia entera sería imposible |

Con A, el parecido entre dos colores se sigue midiendo en OKLab, como pide el plan.

### Cómo se evita que todo acabe en marrón

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Goteo lento de pigmento; la cera más apagada se derrite para hacer sitio** (propuesta) | Se mantiene sola y descubre colores por azar sin que la mires | Regla nueva |
| B. Solo pigmento y purga a mano | Fiel al plan | Abandonada, la lámpara se apaga en minutos. Choca con tu regla «avanza aunque no lo mires» |

### Adónde va el pigmento del gotero

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. A la burbuja en la que haces clic** (propuesta) | Tú decides la mezcla | Menos azar |
| B. Al fondo de la lámpara | Fiel al plan | El choque decide por ti: 18 dosis y, en 1 de cada 10 casos, 59 o más |

## Reglas

1. La lámpara empieza con 6 burbujas: dos rojas, dos amarillas y dos azules, frías y asentadas en el fondo. **[plan: 6 burbujas · mía: el reparto]**
2. Se calientan abajo y suben; se enfrían arriba y bajan. **[plan]**
3. Dos burbujas que chocan con suficiente velocidad se funden; si no, se apartan. El color pondera el tamaño de cada una. **[plan]**
4. Una burbuja de 3 unidades de cera o más se parte en dos del mismo color. **[mía, en lugar de la temperatura]**
5. Cada 15 segundos cae una gota de rojo, amarillo o azul. Si no cabe, se derrite la burbuja más apagada. **[mía]**
6. Cada unidad de cera da 0,15 de calor por segundo, × su rareza: de ×1 en los pigmentos puros a ×3 en las mezclas vivas. El plan no la define. **[mía]**
7. Una fusión da de golpe 5 segundos de lo que produce la burbuja resultante. **[mía]**
8. Gotero: eliges rojo, amarillo o azul y haces clic en una burbuja. Cuesta 10 segundos de producción, así nunca se vuelve gratis. Si la cera no cabe, se derrite la más apagada de las otras. **[mía]**
9. Con un parecido del 97 % o más, el color queda descubierto: 2 minutos de producción y +2 % de calor para siempre. **[plan; el premio baja de 10 a 2 minutos]**

**Recetario de 12**, todos alcanzables con 2 a 4 partes de los tres pigmentos: Mandarina, Coral, Miel, Brote, Hoja, Laguna, Índigo, Ciruela, Frambuesa, Teja, Oliva y Pizarra. **[mía]** Sin tocar nada aparecen unos 7 en una hora; el resto hay que buscarlos.

Cada casilla vacía muestra solo su nombre. Al elegirla como objetivo se ve su tono y el parecido de la burbuja más cercana.

| Mejora | Efecto | Base | Crecimiento |
| --- | --- | --- | --- |
| Más cera | +1 unidad de cera, de 6 a 30 | 20 | ×1,6 **[plan]** |
| Aislante | Las burbujas suben más rápido y chocan más | 50 | ×1,3 **[plan]** |
| Goteo | Las gotas de pigmento caen más seguidas | 80 | ×1,5 **[mía]** |

En la simulación: primera compra a los 19 segundos, 17 a 21 compras en 5 minutos y unas 38 en una hora. El ritmo de días queda para el MVP, como en los otros dos.

## Cómo se ve

```
 Mini 160 × 160          Panel 360 × 520
┌──────────────┐        ┌────────────────────────┐
│    ╭────╮    │        │  ╭──────╮   Objetivo   │
│    │ ●  │    │        │  │ ●    │   ■ Laguna   │
│   ╭╯  ◉ ╰╮   │        │ ╭╯   ◉  ╰╮  93 %       │
│   │ ●    │   │        │ │ ●      │  Gotero     │
│   ╰╮ ◉  ╭╯   │        │ │    ●   │  ● ● ●      │
│    ╰────╯    │        │ ╰╮ ◉    ╭╯  Recetario  │
│  ■ 93 %      │        │  ╰──────╯   ■ □ □ ■    │
└──────────────┘        │             □ ■ □ □    │
                        │ 1,2 K calor □ □ □ ■    │
                        │ Más cera ×4        132 │
                        │ Aislante ×1         65 │
                        │ Goteo ×0            80 │
                        └────────────────────────┘
```

- La ventana es la silueta de la lámpara: alrededor se ve tu escritorio. **[mía]**
- La mini muestra el color objetivo y el porcentaje de la burbuja más parecida. **[plan]** Sin objetivo, muestra el calor. **[mía]**
- Al descubrir un color, su nombre aparece un momento sobre la lámpara. **[mía]**
- El icono de bandeja es una lámpara fija. Que tome el color de la última mezcla queda para el MVP.

## Técnica

- Canvas 2D con desenfoque y contraste, como pide el plan para el prototipo. Sin dependencias nuevas ni nada que descargar.
- La simulación va a 10 pasos por segundo y el dibujo interpola: 30 fps como máximo en la mini y 60 en el panel. Oculta, no dibuja. **[plan]**
- Se guardan calor, mejoras, burbujas, colores descubiertos y objetivo, con la misma protección que los otros dos juegos.
- App propia: `pnpm lampara`, su icono y su archivo de partida. Puede estar abierta a la vez que Monos y Gotas, que no se tocan.

El riesgo es el consumo del desenfoque en cada cuadro. Si pasa del 2 % de CPU, lo primero es bajar la resolución del efecto; si no basta, te lo digo antes de adelantar el shader WebGL.

## Cómo se sabe que está terminado

1. Pruebas de mezcla, parecido, ciclo de calor, fusión, partición, goteo, gotero, descubrimiento, mejoras y guardado.
2. Una prueba confirma que los 12 colores tienen receta y que ninguno se confunde con otro.
3. El simulador confirma la primera compra antes de 30 segundos en 9 de cada 10 partidas, y que la lámpara conserva al menos 3 colores de media durante una hora.
4. La app compilada abre, produce, deja comprar, dosificar, fijar un objetivo, crecer y encoger, y conserva la partida.
5. CPU por debajo del 2 % en la mini, medida sin nada más en marcha. La memoria se mide y se informa.

## Resultado (19 dic 2026)

Simulación de 100 partidas de una hora por caso, comprando siempre lo más barato:

| Medida (mediana) | Sin tocar el gotero | Dosificando la mejor jugada cada 4 s |
| --- | --- | --- |
| Primera compra | 21 s (22 s en 9 de cada 10) | 12 s |
| Primer color | 25 s (46 s en 9 de cada 10) | 12 s |
| Compras en 5 minutos y en una hora | 16 y 37 | 20 y 37 |
| Colores descubiertos en una hora | 7 de 12 | 12 de 12, a los 8,7 minutos |

De media hay 5,8 burbujas y 3,4 colores distintos; en la peor partida, 3,2 colores.

Consumo de la mini: 0,53 % de CPU y 120 MB al empezar; 0,63 % y 136 MB con la lámpara llena. La CPU cumple; la memoria pasa la meta de 100 MB del plan. El uso de la tarjeta gráfica no se midió.

Cambios al construirlo:

- La cera empieza fría en el fondo. Con las burbujas repartidas, se fundían en el primer segundo y regalaban un color.
- La burbuja bajo el ratón lleva un aro: con la lámpara llena no se distinguía cuál recibiría el pigmento.
- Un aro discontinuo marca en el panel la burbuja más parecida al objetivo.

Para el MVP: el jugador simulado completa los 12 colores en unos 9 minutos. Una persona tardará más, pero el recetario de 40 necesita recetas bastante más difíciles.
