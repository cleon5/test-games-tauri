# «Mercado negro de calcetines»

25 dic 2026 · Estado: construido (jugable). Falta que lo juegues y opines.

Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir. La petición traía las reglas, así que se construyó directo, sin boceto previo.

## Qué es

Los calcetines que se traga la lavadora caen en un tendedero al pie de la pantalla, sobre todas las ventanas. **[tuya]** Los juntas con su gemelo o no, y los mandas de contrabando a tres puestos del otro mundo cuando el precio conviene.

## Aspecto

Todo es costura, en modo juego. **[mía]** El 25 dic pediste que se viera «mejor, más como juego»: **[tuyo]** el qué; **[mío]** el cómo.

- **Hay un lugar.** Un suelo de retazos cruza la pantalla, distinto en cada mundo, con farolillos entre el tendedero y los puestos. El ducto va por debajo del suelo y la calle, por encima.
- **Se entiende sin leer.** Dentro de cada puesto cuelga lo que más quiere ahora, y el cartel dice cuánto lo paga. Al llegar al doble o más, estalla una estrella.
- **Reacciona.** La lavadora escupe pompas, los tenderos parpadean, siguen el ratón y ríen al comprar, la lata bota al entrar dinero y lo raro destella.
- **Lo que se toca parece un botón,** con canto y relieve. La ficha de cada pieza lleva un color y de una a seis estrellas según su rareza.
- La lata abierta es una tienda: tapa azul, pestañas y precios que se llenan según lo que te falta.

Se mantiene lo de antes:

- Las piezas son parches bordados con su orillo. Se leen sobre ventanas blancas o negras.
- Los calcetines se tejen punto a punto con código: forma, patrón e hilos salen de un número. **[tuya]**
- **El precio es un hilo cosido minuto a minuto, y la aguja del final apunta hacia donde va.**
- La moneda son botones, y el dinero vive en una lata de galletas danesas.
- Letras de Windows (Segoe UI Black para números y botones, Segoe Script y Trebuchet): no hubo que descargar nada.

## A qué se juega

| Haces | Con |
| --- | --- |
| Adelantar una lavadora | Una patada: un clic, hasta cuatro por vuelta, 3 s cada una **[mía]** |
| Juntar gemelos | Un clic en el alfiler que sale entre los dos |
| Cargar el bulto | Un clic en cada uno, o pulsar y barrer |
| Vender | Un clic en el puesto; la pelusa lo lleva y cobra al llegar |
| Elegir ruta | Un clic en el letrero |

- **Emparejar o no:** un par vale por cinco. **[tuya]** Madame Polilla colecciona sueltos y paga más por los raros, pero solo una vez por cada dibujo. **[mía]**
- **Rutas:** la calle es rápida y tiene inspecciones. El ducto casi no tiene riesgo, pero tarda el triple y el precio puede cambiar en el camino. **[mía]**
- **Policía de los Pares:** los agentes Izquierdo y Derecho son un par de zapatos. Solo persiguen sueltos; un envío de puros pares pasa. **[mía]** Te paran y eliges en 12 segundos: tirarles un calcetín suelto, correr (llegan 6 de cada 10 y pagan la mitad más) o dar mordida.
- **Olfato:** vender por encima de lo normal varias veces seguidas sube todos los precios hasta un 50 %. Vender por debajo lo pierde. **[mía]**
- **Dos que se ven iguales siempre hacen par.** Un calcetín se identifica por su dibujo, no por un número oculto. **[mía]**

| Puesto | Paga | Riesgo por la calle |
| --- | --- | --- |
| Tianguis del Tambor | Lo normal, y pocos cambios | 7 % |
| El Rincón del Impar | Bien los sueltos raros, mal los pares | 17 % |
| Muelle del Desagüe | Más que nadie, con grandes subidas y bajadas | 27 % |

## Ritmo **[tuyo]**

- **Cada 30 s** cae uno por lavadora. Los primeros siete caen más seguidos, y el tercero hace pareja con el primero. **[mía]**
- **Cada minuto** cambian los precios.
- **Cada 5 min** uno sube a su pico (×2,7) y baja.
- **Cada hora** del reloj, una noticia de «El Hilo Suelto».
- **Cada día** un tipo está de moda (×1,5).
- **Cada 11 a 20 min** un suceso: moda pasajera (×3, 15 min), temporada navideña (×10, 8 min; en diciembre sale más), redada o cliente famoso (×8, en mano). **[mía, la frecuencia y la duración, salvo los 15 min]**

Lo que infla un precio a la vez tiene tope de ×15, para que un golpe de suerte no se salte el juego. **[mía]**

## Mejoras

Lavadoras, secadora, tendedero, pelusas e informantes. **[tuyas]** Dos precisiones **[mías]**: la secadora devuelve el gemelo de algo que cuelga, y el suavizante, añadido, hace que caiga más de lo raro.

## Mundos

Abrir el siguiente no reinicia nada: el anterior queda con un encargado y todos los precios suben un 30 %. **[mía]** Cada uno tiene su moneda y su regla:

| Mundo | Moneda | Regla |
| --- | --- | --- |
| Calcetines | Botones | Un par vale por cinco |
| Tapas de bolígrafo | Clips | Se juntan de tres; llevar muchas del mismo tipo paga más |
| Ligas para el pelo | Pasadores | Se estiran: colgadas valen más hasta los 12 minutos, y luego se aflojan |
| Controles remotos | Pilas | Los precios se mueven casi el doble |

## Lo que lo haría fracasar

- Robar clics o el teclado mientras trabajas: solo recibe el ratón donde hay algo que tocar.
- Castigar por no jugar: si no contestas a la policía, se cobra la mordida y el envío llega. Con el tendedero lleno, el ropavejero compra lo que cae, y el que completa un par se junta solo.
- Sonar por su cuenta: solo suena al hacer clic, y se apaga en Partida.

## Ritmo medido

`pnpm --filter calcetines simular`. Son partidas simuladas, no de personas; las horas son con el equipo encendido.

| | Mira cada minuto | Mira cada 12 min |
| --- | --- | --- |
| Primera mejora | 1 min | 12 min |
| Diez mejoras | 11 a 14 min | 1,2 h |
| Segundo mundo | 9 h | 17 a 24 h |
| Tercero | 18 a 19 h | 42 a 48 h |
| Cuarto y último | 41 a 43 h | 75 a 76 h |

## Consumo

Medido en la app compilada, a 1920×1080, sin tocar nada: entre 0,5 y 1,5 % del procesador y unos 200 MB de memoria con todas las mejoras compradas. El aspecto nuevo no gasta más procesador que el anterior y suma 17 MB, medidos uno tras otro con la misma partida.

Coser una etiqueta cuesta mucho más que pegar su imagen. La cuerda, la manguera, las etiquetas y cada calcetín se trazan una vez y se reutilizan (`sprites.ts`).

## Probado en la app compilada

- **Ratón físico:** en un hueco, el clic llega a la ventana de abajo. Sobre los dibujos lo recibe el juego, sin quitar el foco a la app que lo tenía. La lata toma el teclado al abrirse y lo devuelve al cerrarse.
- **Pantalla completa:** se esconde cuando otra ventana cubre el monitor y vuelve al salir.
- **Policía, famoso, importar una partida y cambiar de mundo**, con la suerte forzada para que ocurran.

Falta oírlo: el sonido no lo ha escuchado nadie.

## Fuera de esta entrega

Un álbum de calcetines y más de cuatro mundos.
