# «Cartógrafo a ciegas»

24 dic 2026 · Estado: construido sin boceto previo; falta que lo juegues y opines

Las reglas vienen de tu petición. Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir.

## Qué es

Un mapa del mundo enrollado al pie de la pantalla, encima de todas las ventanas. **[tuya]** Envías expediciones, y el mapa se abre cuando vuelven.

## La ventana

| Estado | Alto | Cómo se llega |
| --- | --- | --- |
| Enrollado | 20 px | «Esconder», con el ratón encima en reposo |
| Reposo | 125 px | Al abrir el juego, o 7 segundos después de apartar el ratón |
| Abierto | 345 px | Un clic en el mapa |

- Se abre con un clic y no al pasar por encima: abierto tapa un tercio de la pantalla. **[mía]**
- Comparte la ventana de Monos (`corner-shell`): no quita el foco, deja pasar los clics donde no hay dibujo y se esconde con algo a pantalla completa.
- También funciona en un navegador con `pnpm --filter cartografo dev`; ahí guarda en el propio navegador.

## Aspecto

La referencia es el Atlas Catalán de 1375, para no caer en el pergamino crema de siempre. **[mía]**

- Mar verdín con ondas, islas en pigmento plano y líneas de rumbo.
- La niebla son nubes festoneadas de manuscrito que se hunden del blanco al lapislázuli. Detrás hay noche con constelaciones, que se apagan al dibujar encima.
- Papeles azules con tinta de oro. Letras de Windows: Gabriola y Sitka. No se descarga nada.
- Lo que crece en una isla es lo que da: árboles, madera; montañas, piedra; palmeras, especias.

## Reglas

- **Rumbo:** tocas un punto del mapa. La distancia fija la duración, de 15 a 60 minutos. **[tuya, los minutos; mía, que dependan de la distancia]** Los cuatro primeros viajes duran entre 40 segundos y 10 minutos, para aprender. **[mía]**
- **Tipo:** Cartografía aclara más; Carga trae el triple de bienes; Leyenda vuelve siempre con un rumor.
- **Cruces:** entre uno y tres por viaje, 14 distintos. Si no contestas, el capitán elige lo prudente. Nunca se pierde nada.
- **Primer viaje:** siempre vuelve con una isla. Si el rumbo no dio con ninguna, la tripulación sigue hasta la más cercana. Antes solo pasaba en el 47 % de las partidas. **[mía]**
- **Rumores:** ir a uno paga 2,5 veces más y da con lo que contaba. Los que corren a la vez no repiten frase.
- **Una maravilla al día:** cada 22 horas toca una. Se señala la que ya esté a la vista; si no hay, el siguiente barco trae el rumor de la más cercana a un puerto. Mientras no toca, no se da con ninguna por casualidad. No se acumulan: tras una semana sin jugar espera una, no siete. **[tuyo, el ritmo; mío, cómo]**
- **Catalejo:** enseña durante 12 segundos lo que hay detrás de la niebla, en un círculo que sigue al ratón. Hay tres arcones a la deriva por mirada, y se puede apuntar una isla o una criatura, que pasa a valer como un rumor. Guarda tres miradas y gana una cada 15 minutos. No enseña las maravillas de las que aún no se habla. El tiempo solo corre con el ratón sobre el mapa. **[mía]**
- **Tentar a la suerte:** cuando lo arriesgado sale bien en un cruce, se puede dar hasta tres pasos más. Salen bien el 70, el 55 y el 40 % de las veces, y la bolsa vale 1, 2,2 y 5 premios. Si falla se pierde solo la bolsa. Cerrar el papel es volver con lo ganado. **[mía]**
- **Encargos:** hasta tres a la vez, uno nuevo cada dos horas y media. Las islas piden bienes, más cuantas más conoces, y pagan con oro, un mapa del tesoro o una carta que aclara niebla. Cada cinco entregas dan una leyenda. No caducan, y dejar uno no cuesta nada. **[mía]**
- **Tormenta:** un 13 % de los viajes. No afecta a los que van a un rumor o a un tesoro. **[mía]**
- **Rutas:** unen dos puertos y dan oro también con el juego cerrado, hasta 8 horas. Pagan por distancia, y un 50 % más si los bienes son distintos. Al trazarla vale tocar el castillo o su isla; tocar otra cosa la cancela y lo avisa. **[mía]**
- **Faros:** aclaran su alrededor durante 3 horas.
- **Botella:** trae un trozo real de tu mapa con una X. Hay que reconocer la costa y mandar allí un barco.
- **Barco fantasma:** cruza cada 45 minutos más o menos; tocarlo da un rumor u oro.
- **Era nueva:** con la mitad del mapa dibujada. El mapa pasa al atlas y ganas leyendas. Cada era trae otra clase de mundo: archipiélago, grandes tierras, mil islotes o canales. Hay 10 maravillas por mundo, así que las 30 piden tres eras.

## Ritmo medido

`pnpm --filter cartografo simular` juega solo. Son partidas simuladas, no de personas.

| | Mira cada 45 min, 8 h al día | Mira cada 10 min, 9 h al día | Mira cada 2 h y media, 5 h al día |
| --- | --- | --- | --- |
| Primera maravilla | 4 min | 4 min | 4 min |
| Segundo barco | Entre 4 min y 1 h | 45 min a 1,6 h | 4 min |
| Mapa al acabar el día 1 | 7 a 13 % | 18 a 19 % | 7 % |
| Puede empezar otra era | Día 6 o 7 | Día 4 | Día 15 |
| Las 10 maravillas del mundo | Día 10 | Día 10 | Día 11 |
| Mapa el día 10 | 80 a 84 % | 99 a 100 % | 34 % |

Son cuatro mundos en la primera columna, dos en la segunda y uno en la tercera. En dos partidas de un mes, las 30 maravillas se completan el día 31.

Las rutas nuevas se suman aparte: de una a tres el primer día y luego una cada tres días más o menos. El primer día de cada era trae tres o cuatro novedades.

Con el catalejo, la suerte y los encargos (25 de diciembre) el ritmo no cambia: las diez maravillas siguen saliendo el día 10 y otra era se puede empezar el día 6 o 7. Lo que cambia es que los bienes se gastan. Antes, hacia el día 10, sobraban entre 3.400 y 11.500 de cada uno; ahora quedan entre 600 y 6.000.

Mes entero, 34 días y tres mundos: una maravilla al día en las tres eras, segunda era el día 11 y tercera el 21. Las treinta están el día 30, y ahí se acaba lo nuevo. Los encargos pedían al principio el triple (6 bienes por isla conocida): quien los entregaba todos gastaba en ellos más de la mitad de los bienes y se quedaba con menos mejoras que quien los ignoraba. Con 2 por isla, entregar siempre compensa.

Hasta el 24 de diciembre iba mucho más deprisa: las 10 maravillas caían en 3 a 6 días. Lo frenan la regla de arriba y precios que suben más. También hay menos barcos (de 6 a 4) y menos rutas (de 10 a 6), y cada viaje aclara una franja algo más estrecha. La velocidad de los barcos y la duración de los viajes no cambian.

## Manejo

Repasado jugándolo el 25 de diciembre. **[mío]**

- La lista de barcos cambia el texto sin rehacer los botones. Antes se rehacían cada segundo y se tragaban algún clic.
- Un barco parado pone «Sin rumbo» en oro y, en reposo, sale antes que los que navegan.
- Al parar el ratón en la niebla o en un rumor, dice cuánto se tarda en ir y volver.
- Una maravilla que se rumorea fuera de la vista sale en el borde, con una flecha. Tocarla lleva allí.
- Al cerrar un cuaderno se puede abrir directamente el siguiente.
- En el atlas, tocar el mapa lleva a ese punto.
- Con todos los barcos fuera, el papel de una isla no enseña los tres tipos de viaje: ofrece el catalejo.
- Los nombres de las islas se apartan del nombre del mar.

## Consumo

Medido en la ventana real con el mapa a la vista, a 1920×1080 y con una partida avanzada: unos 250 MB casi siempre, con una medida suelta de 288. El procesador, entre 0,3 y 1,3 % en reposo y entre 2 y 2,6 % con el mapa abierto. Bonsái, medido igual, da 167, y Pájaros, 187, los dos con la partida vacía.

De la memoria gráfica, solo unos 27 MB son dibujos del juego: el mapa, la niebla y la pantalla. Bajar mucho más pediría un mapa menos nítido. Al empezar una era sube unos segundos por encima de 400 MB y vuelve a 240.

El mundo se pinta en un hilo aparte que se cierra al acabar (`src/print.ts`). Así, abrir el atlas ya no congela el juego: de 471 ms a 21. Empezar otra era sí lo para algo menos de medio segundo, pero no se ve: ocurre con el mapa viejo ya enrollado, justo antes de desenrollar el nuevo. Si el hilo fallara, el mapa se pinta en el juego: tarda, pero sale.

## Fuera de esta entrega

Sonido, logros y varias ranuras de partida. Con otro juego de franja abierto, [se turnan](2026-12-24-turnos-franjas-design.md).
