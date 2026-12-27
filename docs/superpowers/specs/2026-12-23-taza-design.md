# «La taza olvidada»

23 dic 2026 · Estado: construido (MVP jugable). Falta que lo juegues y opines.

Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir. La petición traía las reglas completas, así que se construyó directo, sin boceto previo.

## Qué es

Una civilización microscópica nace en una taza abandonada. Vive abajo de la pantalla, sobre todas las ventanas. **[tuya]** Del moho a los cohetes en cinco eras, contado por un periódico: «El Posavasos». **[mía]**

## Aspecto

- La taza se ve desde arriba, un poco inclinada, para que quepa en una franja baja. **[mía]**
- Lámina de recetario impresa a pocas tintas: línea azul marino con el color algo corrido, taza de peltre, lino y papel. Nada de paneles ni casillas. **[mía]**
- Todo es un objeto de la mesa: azucarero y vela a la izquierda (compras), cafetera, pajitas y galletas a la derecha (tus torpezas), técnicas en etiquetas de bolsita colgadas del borde, caminos en banderas de palillo.
- El borde de la taza se vuelve dorado según te acercas a la era siguiente.
- Letras de Windows (Sitka y Franklin Gothic): no hubo que descargar nada.

## La ventana

| Estado | Alto | Cuándo |
| --- | --- | --- |
| Reposo | Unos 150 px | Siempre |
| Despierta | Unos 300 px | Al poner el ratón encima |
| Bajada | Unos 25 px | Con el botón «Bajar»; un clic la sube |

Fuera del dibujo, el clic llega a la ventana de abajo. Se arrastra a lo ancho por el asa. Se esconde sola con vídeo o juegos a pantalla completa. Usa el armazón de Monos (`run_strip_with`).

## La mancha

Autómata celular de 96×96 celdas. Un latido cada 30 s (un año): cada celda sube de nivel si tiene vecinas más avanzadas. El 27 % de la taza son mares donde el moho no agarra, salvo sobre galleta o recién mojado. **[mía]**

| Era | Se paga con | Mancha | Coste |
| --- | --- | --- | --- |
| Colonias | esporas | 20 % | 120 K |
| Tribus | cultura | 30 % | 900 K |
| Ciudades | cultura | 36 % | 60 M |
| Industria | ciencia | 42 % | 9 M |
| Cohetes | ciencia | 48 % | 900 M, y se lava la taza |

Al cambiar de era eliges camino: pacífico (crece más y más cultura), guerrero (más esporas y mejores torpezas) o científico (más ciencia y todo más barato). Cada uno abre una técnica propia por era: 27 técnicas en total.

## Tus torpezas

| | Qué hace | Vuelve en |
| --- | --- | --- |
| Gota de café | Moja un corro: ahí crece hasta seis veces más. Puede cruzar mares | 40 s, hasta 3 |
| Soplar | Funda tres pueblos lejos | 100 s, hasta 2 |
| Galleta | Continente: lo que vive encima rinde el triple hasta que se deshace | 7 min |

La Cucharada Misteriosa llega cada 20–30 min. Espantarla paga dos minutos y medio de producción; si la dejas, remueve la taza en espiral y no quita nada. **[mía]** Si no juegas, no pierdes.

## Lavar la taza

La civilización se va en cohetes y queda como leyenda: una estrella en la taza y posos que suben un 8 % la producción cada uno, para siempre. Eliges la siguiente:

- **Café:** sin sorpresas.
- **Té:** crece más y da más cultura, pero menos esporas. Empieza con tres hojas flotando.
- **Chocolate:** espeso y rico. Soplar rompe la nata: no funda pueblos y paga el triple.
- **Mate:** cada 4 minutos alguien da un sorbo. Las gotas vuelven el doble de rápido.

## Ritmo medido

`pnpm --filter taza simular`, café, primera taza:

| Jugador | Taza entera |
| --- | --- |
| Mira cada 5 minutos | 3–3,5 h: unos 20–25 min la primera era y 35–50 min las demás |
| No para | 2–3 h |
| Solo compra y elige camino | 8–10 h |

Una crónica cada 4–6 minutos, más las que provocas tú. Ausencias: cuentan hasta 8 horas, sin pasar de era.

Consumo del ejecutable en reposo, medido durante 25 s: 0,7 % de CPU y unos 200 MB de memoria privada.

## Fuera de esta entrega

Sonido, logros y más tazas. Con otro juego de franja abierto, [se turnan](2026-12-24-turnos-franjas-design.md).
