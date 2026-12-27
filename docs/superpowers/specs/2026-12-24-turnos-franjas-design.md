# Las franjas se turnan

24 dic 2026. Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir.

## Qué resuelve

Cinco juegos viven en una franja al pie de la pantalla: Monos, Bonsái, Taza, Pájaros y Cartógrafo. Abiertos a la vez ocupaban el mismo borde y se tapaban. Ahora se ve uno y los demás esperan escondidos. **[tuya]**

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **Por turnos** (elegida) **[tuya]** | Cada juego conserva todo el ancho; tapa lo mínimo | Solo se ve uno; se cambia desde la bandeja |
| Lado a lado | Se ven todos a la vez | Cada uno enseña menos, y la Taza se encoge hasta no leerse bien |
| Apiladas | Todas a todo lo ancho | Dos tapan un cuarto de la pantalla, y al usar la de abajo crece sobre la otra |

Repartirlas entre monitores no servía: solo hay uno.

## Reglas

- **Abrir un juego** le da el turno, y el que se veía se esconde.
- **Un clic en el icono de la bandeja** de uno que espera le da el turno. En el que ya se ve, lo esconde, como antes. **[mía]**
- **«Abrir álbum»** y sus equivalentes también dan el turno. **[mía]**
- **Esconder** el que se ve deja la pantalla libre: no sale otro en su lugar. **[mía]**
- **Cerrar** el que se ve devuelve el turno al anterior, salvo que lo hubieras escondido. **[mía]**
- **Con varios monitores**, cada uno lleva su turno, y «Pasar a la otra pantalla» lo da en la nueva. **[mía]**
- **El que espera sigue jugando** igual que cuando lo tapa un vídeo: gana, pero no dibuja.

## Cómo

Cada juego es un proceso aparte. El turno es un número escrito en su ventana con `SetPropW`; manda el más alto de cada monitor. Al pedirlo se escribe el mayor más uno. No hay archivo ni proceso central: si un juego se cierra de golpe, su número desaparece con la ventana.

Vive en `packages/core/native/src/turns.rs`. Los juegos no cambian, pero hay que recompilarlos: uno anterior no lleva turno y se seguiría tapando.

## Probado

Con los `.exe` del 24 dic a las 18:12–18:19 y partidas temporales, sin mover el ratón:

- Los cinco abiertos a la vez: abrir, cambiar, esconder, cerrar y cierre de golpe.
- Bonsái, perdiendo y recuperando el turno 303 veces seguidas: siempre se escondió y siempre volvió.
- Con una ventana a pantalla completa delante se esconden todas, aunque se cambie el turno; al quitarla vuelve solo la que lo tiene, o ninguna si la habías escondido.

Si otra ventana aparece encima del vídeo, la franja vuelve: es la regla que ya tenía Monos. Falta un ratón real y dos monitores.

## Fuera

- La Lámpara y el Universo, que son objetos sueltos, y Gotas, que es una ventana de esquina.
- Cambiar de juego sin pasar por la bandeja.
