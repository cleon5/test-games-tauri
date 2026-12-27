# «Lo de siempre»: diseño

26 dic 2026 · Estado: entrega 1 construida en `games/barra`; falta tu opinión.

Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir. Cómo se ve y se toca está en el [boceto](../bocetos/2026-12-26-barra.html). Aquí va lo que el boceto no tiene.

## Qué es

Llevas una barra ambulante de pociones. Llegan varios clientes, cuentan su problema y tú les preparas algo. **[tuya]** Lo que te engancha es que haya preparaciones distintas y cosas por hacer, y que no se repita. **[tuya]**

- Todos los clientes están en la barra, sin mesas. **[tuya]**
- Se puede poner en espera y nadie se desespera. **[tuya]**
- Aspecto de caricatura: contorno grueso, color plano y rasgos exagerados. Nada de volumen tipo 3D ni de textura de brocha. **[tuya]**
- Retoque del 26 de diciembre («ajusta más el diseño»): lo que se toca lleva tinta y color fuerte, el fondo va apagado y sin contorno. Cada cliente tiene su tamaño, y el cierre y el cuaderno son objetos de la tienda (balda, postales, cromos), no tarjetas. **[mía, sin confirmar]**

## Formas que se pensaron

| | Resultado |
| --- | --- |
| Taller con preparaciones distintas y clientes con problemas | Elegida **[tuya]** |
| Un caldero de experimentos | Descartada: el gesto es siempre el mismo |
| Solo clientes con problemas | Descartada: cansa cuando ya los conoces |

## La espera

| Qué | Cómo |
| --- | --- |
| La pones tú | Tiras del cartel «Esperar». Baja la persiana y se para todo |
| Se pone sola | Si el ratón está 5 segundos fuera, u otro juego pide el turno |
| Mientras tanto | Los clientes son sombras. La tienda se encoge a la mitad |
| Sigues | Pulsas la tienda. Nunca se abre sola. Encogida, se puede arrastrar a los lados **[mía]** |

## Preparaciones

Seis gestos distintos: machacar, avivar el fuego, dar vueltas a la manivela, trazar signos, cazar polillas y arrancar la mandrágora. La manivela es del alambique, que se compra. **[mía]**

El mortero y el alambique cambian el ingrediente. El cuerno y las semillas solo entran al caldero molidos.

## Lo que se vende

- **Diez pociones** y **cuatro objetos encantados**.
- **Nueve clientes con dos historias cada uno.** Los tres nuevos son una momia, una sirena en un barreño y una mujer loba con rulos. **[mía]**

## Administrar el negocio **[mía]**

- **Al cerrar** lees qué fue de cada cliente, compras una mejora y eliges adónde ir mañana.
- **Cuatro lugares**, y se nota cuál eliges:

| Lugar | Clientes | Cómo son | Se abre |
| --- | --- | --- | --- |
| El pantano | 8 | Tranquilos | Desde el principio |
| La feria | 11 | Llegan muy seguidos | El segundo día |
| El puerto nevado | 8 | Pagan un 40 % más y esperan menos | Con 20 de fama |
| El castillo | 10 | Pagan un 70 % más y llegan seguidos | Con 50 de fama |

- **Fama:** 2 por acertar, 1 si se te va la mano con el fuego. Trae clientes nuevos y abre lugares. Nunca baja.
- **Ocho mejoras**, y cada una es un objeto que se ve: vara ancha, mano de hierro, velas gordas, tarro con cara de pena, tetera, alambique, caldero de dos caños y cartel luminoso.
- **La tetera** da otra cosa que hacer: sirves un té y ese cliente recupera la paciencia, una vez cada uno.
- **Días raros**, desde el tercero: luna llena (todo sale fuerte y paga más), apagón (solo ves cerca del ratón), plaga de ratones y día de regateo.

## Para volver otro día

El **cuaderno** guarda las historias: cada pedido tiene un final si aciertas, otro si se te va la mano y otro si le das algo distinto. Son 50. Equivocarse también colecciona. **[mía]**

## Lo que lo haría fracasar

- Que un error castigue: siempre se cobra algo y nadie se enfada de verdad.
- Que haya que leer una receta: la comanda son dibujos.
- Que estorbe al trabajar: solo recibe clics donde está dibujada.
- Que gaste en reposo: con la persiana bajada no se anima nada.

## Para quien lo construye

- `games/barra`, puerto 1439, identificador `com.testgames.barra`. No se toca `packages/core`.
- Reglas en `rules.ts`, sin página, con pruebas. El dibujo, en `src/art/`, son imágenes SVG hechas una vez.
- Se guarda cada 30 segundos, al esperar y al cerrar el día. A mitad de día se guarda quién falta por atender; al volver, entran otra vez. Lo que haya en el caldero o en la barra no se guarda.
- Fuera de esta entrega: precios que pone el jugador, existencias de ingredientes y logros.
