# La ventana de «Gotas en el cristal»

24 dic 2026 · Estado: aprobado y construido

Sustituye el panel del [MVP](2026-12-21-mvp-gotas-design.md). Lo que aquí no cambia sigue igual. Boceto jugable: [2026-12-24-ventana-gotas.html](../bocetos/2026-12-24-ventana-gotas.html). Origen de cada decisión: **[tuya]**, **[boceto]**, si ya la viste en él, o **[mía]**, que puedes corregir.

## Qué se cambia y para qué

Quieres que los juegos sean más divertidos, más cómodos y que no parezcan hechos con IA. **[tuya]** Hoy Gotas es un cristal pequeño con casillas de mejoras debajo, y casi todo consiste en mirar.

Pasa a ser una ventana de cocina empañada, colgada sobre tu escritorio y sin marco de programa. El agua se lleva con el dedo hasta los cacharros del alféizar.

## Objetivos

- No hay panel ni casillas. Cada acción y cada mejora tiene su objeto. **[tuya]**
- Las gotas se agarran, se engordan y se sueltan donde quieras. **[boceto]**
- Jugar rinde más que mirar, pero dejarla sola sigue valiendo. **[mía]**
- Donde no hay dibujo, el clic llega a la ventana de abajo. **[mía]**
- Los precios no cambian y una partida de hoy se abre sin perder agua ni niveles. **[mía]**

## Fuera de esta entrega

- Prestigio: tormenta, estaciones y escarcha.
- Sonido, logros, y exportar o importar la partida.
- Cambios en los demás juegos.

## Lo que lo haría fracasar

- Que una gota se te vaya sin haberte avisado.
- Que haya que estar encima para que rinda.
- Que los números no se lean sobre el cristal.
- Que estorbe mientras trabajas.

## Formas consideradas

| Forma | A favor | En contra |
| --- | --- | --- |
| **A. Ventana con cacharros** (propuesta) | Soltar la gota es una decisión, y los objetos tienen dónde estar | Ocupa 790 × 590 abierta |
| B. Solo el cristal, con gotas que se arrastran | Más pequeña | Da igual dónde sueltes; las mejoras vuelven a ser una lista |
| C. Una franja al pie, como Monos | Ya está hecha la base | Muy poca altura para que una gota crezca al bajar |

## La ventana

| Estado | Tamaño aproximado | Qué se ve |
| --- | --- | --- |
| **Recogida** | 200 × 140 | Marco y cristal con gotas, y los litros escritos en grande |
| **Abierta** | 790 × 590 | Barra, marco, objetos, alféizar y cacharros |

- **Abrir:** un clic en la recogida. **Recoger:** el cordón de la derecha, o Esc. **[boceto]**
- **Mover:** arrastras la barra de latón o el alféizar. Recogida, desde cualquier punto.
- Las dos quedan siempre encima. Hacer clic no quita el cursor de tu documento. «Abrir la ventana», en la bandeja, sí le da el teclado.
- Se esconde sola con un vídeo o un juego a pantalla completa.

## Aspecto **[boceto]**

- **Marco** rojo cereza desconchado, barra de latón y alféizar de azulejo. Objetos de formas planas, sin sombras difusas.
- **Detrás**, una calle al atardecer con coches, semáforo, ventanas que se encienden y alguien con paraguas. Se ve borrosa por el vaho y nítida donde pasa el dedo. Cada gota grande la muestra del revés.
- **Números y lecciones** se escriben en el vaho con una letra propia, de un solo trazo. Arriba no nacen gotas, para que se lean.
- **Nombres y precios** van en tiras de rotuladora, con «Franklin Gothic», que viene con Windows.
- Sin emojis, candados ni barras de progreso. El nivel de cada cacharro se lee en una regla de cristal a su lado.

## Jugar

1. **Agarrar.** Aprietas sobre una gota y te sigue. Se traga las que toca. Arriba se lee cuánto multiplica su cadena, «×2,7».
2. **El riesgo.** Tu dedo aguanta 60 gotas juntas. Desde el 72 % tiembla; si te pasas, se escapa y cae donde esté. No se pierde.
3. **Soltar.** Resbala desde donde la dejas. Si la soltaste tú y cae en un cacharro, vale **la mitad más**. **[mía]**
4. **Dibujar un camino.** Aprietas donde no hay gota. Como hoy: siempre baja, mide dos veces el alto y el más antiguo se sustituye.
5. **Golpear el marco.** Sustituye al botón «Golpecito» y mantiene la recarga de 60 segundos. Suelta 5 segundos de lluvia y hace caer todo lo que ya junta 4 gotas. Comparten la cuarta parte de su cadena. **[mía]**

### Los cacharros

Hay cuatro a la vez. Al llenarse uno, da un premio y entra otro distinto. Lo que cae entre dos vale la mitad.

| Cacharro | Se llena con lo que llueve en | Premio al llenarlo |
| --- | --- | --- |
| Taza | 40 s | 8 s de producción |
| Lata | 60 s | 12 s |
| Bota | 80 s | 16 s |
| Regadera | 93 s | 19 s |
| Olla | 113 s | 23 s |
| Planta mustia | 73 s | 44 s, y florece |

La planta, además, paga el doble por cada gota que recibe. Es el motivo para apuntar: en los demás, el premio va en proporción a lo que cabe. Se llenan más despacio que en la tabla, porque el agua se reparte entre los cuatro. **[mía]**

«Producción» es tu media de los últimos 5 minutos sin contar premios, para que un premio no agrande el siguiente. **[mía]**

## Cada cosa, en su objeto

| Hoy | En la ventana | Efecto por nivel | Precio y máximo |
| --- | --- | --- | --- |
| Condensación | **Tetera** | Suma otra vez la lluvia inicial, como hoy | 10 ×1,15, sin tope |
| Viento | **Ventilador** | 10 % más de probabilidad de soplar a un cacharro lo que caería fuera | 50 ×1,8, máx. 10 |
| Aljibe profundo | **Embudo** | +10 % de agua | 100 ×1,25, sin tope |
| Canal extra | **Trapo** | Un camino más | 3 000 ×36, hasta 5 caminos |
| Más cristal | **Gafas** | +20 % de cristal y de lluvia; todo se ve más pequeño | 10 000 ×8, máx. 6 |
| Estela larga | **Guante** | El dedo aguanta un 35 % más, y lo que sueltas en un cacharro vale +10 puntos | 25 000 ×11, máx. 5 |
| Gotas gordas | **Vela** | Cada gota trae el doble de agua | 40 000 ×100, máx. 3 |

- Al pasar el ratón por un objeto, una frase dice qué hace. **[boceto]**
- **Cambian dos efectos. [mía]** Un nivel más de Viento, con las reglas nuevas, daba entre −7 y +23 % sin patrón: no se podía confiar en que sirviera. Estela larga apenas se notaba, y el guante es lo que pide el juego nuevo.
- Las gafas y la vela las he añadido hoy al boceto para comprobar que caben. Allí las gafas solo aumentan la lluvia.

## Cuántas gotas caen **[mía]**

Hoy la partida empieza con una gota cada 2 segundos y termina con cientos por segundo. Con tan pocas no habría nada que arrastrar; con tantas, no se distinguirían.

Separo las dos cosas. Caen **5 gotas por segundo** desde el principio, hasta 15 con todas las gafas, y las mejoras cambian **cuánta agua lleva cada una**. El agua total que llueve es la de hoy. El cristal empieza ya con 70 gotas.

La cadena sigue siendo ×(1 + 0,3·√n), con n gotas tragadas.

## Eventos

Cada cuánto pasan y lo que pagan no cambia, salvo donde se dice.

| Evento | En la ventana |
| --- | --- |
| Gota dorada | Nace dorada y también se arrastra: puedes engordarla antes de soltarla |
| Mariquita | Camina por el cristal. Un clic la atrapa, también recogida |
| Arcoíris | Sale en el cielo de la calle |
| Granizo | Golpea el cristal y se derrite en gotas |

## Con la app cerrada

- Tope de 8 horas, como hoy. Cuentan tus caminos y mejoras.
- Los cacharros reciben agua, pero no dan premio por llenarse: nadie los cambia. **[mía]**
- Al volver, «+12,4K» aparece escrito en el vaho, y una nota pegada al marco dice cuánto ganaste hasta que la cierras. **[mía]**

## Lo que medí

Con un simulador sin dibujo y las reglas de este documento. El jugador simulado no falla y no descansa: una persona sacará menos.

**Agua frente a solo mirar** (4 partidas de 8 minutos por casilla):

| | Al inicio | A mitad | Al final |
| --- | --- | --- | --- |
| Caminos | +17 % | +16 % | +66 % |
| Golpes | +39 % | +32 % | +51 % |
| Dedo | +79 % | +60 % | +198 % |
| Todo | +108 % | +85 % | +328 % |

Ninguna forma de jugar resta de media. Los caminos son los que más varían, entre −2 y +78 % según la partida, porque importa mucho dónde acaban.

**Ritmo**, comprando siempre lo más barato y con los precios de hoy:

| Meta | Hoy, con caminos | Ventana, solo caminos | Ventana, jugando 10 min de cada hora |
| --- | --- | --- | --- |
| Primer trapo | 8 min | 5 min | 5 min |
| Primeras gafas | 13 min | 10 min | 9 min |
| Primera vela | 26 min | 21 min | 19 min |
| Segunda vela | 3,5 h | 3,8 h | 3,4 h |
| Último trapo | 16,7 h | 22,9 h | 19,9 h |
| Últimas gafas | 28 h | 42,6 h | 36,9 h |
| Tercera vela | 34 h | 54,7 h | 46,5 h |

El principio va algo más rápido y el final, entre un 20 y un 40 % más lento jugando 10 minutos de cada hora. No propongo tocar los precios. Estas cuentas no incluyen eventos.

**Valor de cada mejora**, de cero al máximo a mitad de partida (8 partidas de 5 minutos):

| | Solo mirar | Con caminos | Jugando sin parar |
| --- | --- | --- | --- |
| Gafas | +245 % | +203 % | +314 % |
| Trapo | 0 % | +48 % | −10 % |
| Guante | 0 % | 0 % | +36 % |
| Ventilador | +24 % | 0 % | 0 % |

- El **ventilador** ayuda a quien mira. Si tus caminos ya acaban en un cacharro, no añade nada.
- El **trapo** sirve cuando no estás tocando el cristal. Ese −10 % puede ser ruido; lo mediré con más partidas al construir.

## Teclado y accesibilidad

- Con Tab se recorren cristal, marco, objetos y cordón.
- En el cristal, las flechas mueven un dedo. Intro agarra la gota más cercana y la suelta. Espacio empieza y termina un camino.
- La cantidad de litros y los avisos se anuncian también como texto, porque la letra del vaho es un dibujo.
- Con «reducir movimiento» en Windows, el marco no se sacude y los cacharros cambian sin saltar.

## Partida

- Pasa a la versión 3. Conserva agua, total, récord, mejoras, caminos y gotas, recolocados en el cristal nuevo, que es más ancho.
- Los niveles de Estela larga pasan a ser niveles de Guante, que cuesta lo mismo. **[mía]**
- Se añaden los cacharros con su nivel y qué lecciones ya hiciste.
- En este equipo no he encontrado partida guardada de Gotas. La conversión se hace igual, por si la tienes en otro.
- Antes de empezar guardo en `copias/` el código y el programa de hoy.

## Técnica

- Nada que descargar y sin dependencias nuevas.
- Las reglas son código puro con pruebas. El agua y el vaho se dibujan con la tarjeta gráfica (WebGL); los objetos son SVG.
- Usa `run_object`, la base que ya funciona en Lámpara. No hace falta cambiarla.
- Si la tarjeta gráfica falla, las gotas se dibujan sin mostrar la calle dentro y el juego sigue.

## Límites

| Qué | Límite |
| --- | --- |
| CPU recogida | Menos del 2 % |
| CPU abierta | Menos del 5 % |
| Memoria | Menos de 180 MB |

Son los de Lámpara. Del boceto solo he medido el código de dibujo, 0,3 a 0,4 ms por fotograma; no el gasto de la tarjeta gráfica ni el de la app.

## Riesgos, en orden

1. **El gusto al arrastrar.** Solo lo ha probado un programa, no una persona. Es lo primero que te pediría probar.
2. **El consumo.** El cristal se redibuja entero mientras llueve. Si se pasa del límite, bajo los fotogramas en reposo, como en Lámpara.
3. **Gotas pequeñas con muchas gafas.** Al final se ven a poco más de la mitad de tamaño; quizá haya que dar más margen al apuntar.

## Cómo se sabe que está terminado

1. Pruebas de agarrar, engordar, escaparse, soltar, cacharros, golpe, ventilador, eventos, ausencia y conversión de la partida.
2. El simulador del proyecto, con el código real, confirma las tablas. Caminos, golpes y dedo suman de media en las tres etapas. Si algo se aleja, lo ajusto y te lo digo.
3. En la app compilada, con ratón de verdad y avisándote antes: arrastrar, soltar en un cacharro, dibujar, golpear, comprar, mover, recoger y atrapar la mariquita.
4. Otra ventana debajo recibe los clics de los huecos y ninguno de los objetos.
5. Todo lo anterior, salvo mover la ventana, se puede hacer con teclado.
6. Consumo medido recogida y abierta, al empezar y con la partida avanzada.

## Queda a criterio de quien construye

El dibujo de la mariquita, el arcoíris y el granizo, los textos menores, los detalles de la calle y la estructura interna del código.

## Resultado (24 dic 2026)

Construido en `games/gotas`. La versión anterior está en `copias/gotas-panel.exe` y `copias/gotas-panel-2026-12-24.zip`.

**Cambios respecto a lo aprobado**

- La partida empieza a 10 segundos de la primera caída, como hacía antes. Con solo 70 gotas al azar, quien no tocaba nada esperaba más de un minuto.
- Con la app cerrada, la planta no paga el doble por gota: si lo hiciera, dejar un camino apuntando a ella valdría el doble toda la noche.
- Un camino no puede empezar sobre los números.
- Si lo que sueltas cae fuera, un aviso lo dice.
- Los litros por minuto se leen en el alféizar.

**Agua frente a solo mirar**, con el código real. Sustituye a la tabla de arriba (24 partidas al inicio, 10 a mitad y 8 al final, de 8 a 10 minutos):

| | Al inicio | A mitad | Al final |
| --- | --- | --- | --- |
| Caminos | +12 % | +43 % | +116 % |
| Golpes | +31 % | +44 % | +52 % |
| Dedo | +90 % | +96 % | +198 % |
| Todo | +115 % | +117 % | +441 % |

**Ritmo**, 2 partidas de 48 horas de cada tipo, con eventos:

| Meta | Hoy, con caminos | Ventana, solo caminos | Ventana, jugando 10 min de cada hora |
| --- | --- | --- | --- |
| Primer trapo | 8 min | 5 min | 2 a 3 min |
| Primera vela | 26 min | 15 a 17 min | 14 min |
| Segunda vela | 3,5 h | 2,1 a 2,6 h | 2,1 a 2,4 h |
| Último trapo | 16,7 h | 14,3 a 17,0 h | 12,4 h |
| Tercera vela | 34 h | 29,8 a 39,6 h | 26,0 a 26,7 h |

Queda más rápido que lo previsto en el diseño y cerca del juego de antes. No he tocado los precios.

**Valor de cada mejora**, de cero al tope a mitad de partida (6 partidas de 5 minutos):

| | Solo mirar | Con caminos | Jugando sin parar |
| --- | --- | --- | --- |
| Gafas | +234 % | +150 % | +310 % |
| Trapo | 0 % | +152 % | +46 % |
| Guante | 0 % | 0 % | +61 % |
| Ventilador | +17 % | 0 % | 0 % |

El −10 % del trapo era ruido o defecto de mi primer simulador: con el código real suma. El ventilador sigue sin dar nada si tus caminos acaban en un cacharro.

**Comprobado en la página**, con ratón y teclado simulados: agarrar, tragar, soltar, escaparse, dibujar, golpear, comprar, llenar la planta, los cuatro eventos, la mariquita también recogida, la nota de ausencia, abrir una partida anterior y jugar sin tarjeta gráfica.

**Comprobado en la app compilada:** tamaños, abrir hacia dentro y volver al sitio, no quitar el foco, bandeja, esconderse con un juego a pantalla completa, partida anterior con una hora de ausencia, y guardar al cerrar.

**Consumo** de la app compilada, con WebView2 incluido:

| | Partida nueva | Partida avanzada | Límite |
| --- | --- | --- | --- |
| CPU recogida | 0,8 % | 0,9 % | 2 % |
| CPU abierta, sin nada en la mano | 0,9 % | 0,9 % | 5 % |
| CPU arrastrando sin parar | 3,8 % | sin medir | 5 % |
| Memoria recogida | 115 MB | 116 MB | 180 MB |
| Memoria abierta | 155 MB | 148 MB | 180 MB |

Arrastrando sube a 167 MB. La tarjeta gráfica gasta un 2,4 % en reposo y un 4,1 % arrastrando (motor 3D, partida nueva). Son medidas del 25 dic; ese día el reposo abierto dio 1,4 % de CPU.

**Avisos en la recogida (25 dic):** si hay algo que leer, como una partida dañada, se ve una nota doblada en la esquina.

**Escalas de 125, 150 y 200 %** y pantalla baja, simuladas en la página: el cristal se dibuja nítido y se agarra donde tocas.

**Fallo de la base común, ya arreglado (24 dic):** si el archivo de la partida estaba cortado, `save_file.rs` lo apartaba y el juego empezaba de cero sin decirlo. Ahora el archivo llega al juego, que lo aparta intacto y avisa. Los ocho juegos están recompilados y el aviso se comprobó en cada app.

**Con ratón de verdad** en la app compilada (25 dic, escala 100 %, un monitor): 20 clics alternados entre huecos y objetos sin ninguno equivocado y ninguna tecla perdida al escribir en la ventana de abajo. También abrir, agarrar, llevar y soltar una gota, dibujar un camino, golpear, comprar, mover la ventana y recogerla, sin quitar el foco. La prueba se paró sola antes de atrapar la mariquita en la recogida porque otra ventana se puso en medio; eso solo está comprobado con ratón simulado.

**Sin comprobar todavía:** varios monitores, otra escala en la app compilada, y si a una persona le gusta arrastrar.
