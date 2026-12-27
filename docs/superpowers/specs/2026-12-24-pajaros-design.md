# «Pájaros en el cable»

24 dic 2026 · Estado: construido (jugable). Falta que lo juegues y opines.

Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir. La petición traía las reglas, así que se construyó directo, sin boceto previo.

## Qué es

Un cable cruza la pantalla por abajo, sobre todas las ventanas. **[tuya]** La nota original decía «borde superior»; manda lo que pediste después. En él se posan 60 especies que atraes con comida y fotografías para un cuaderno de timbres.

## Aspecto

- Papel recortado: tintas planas, filo crema y línea oscura fina, para leerse sobre ventanas blancas o negras. **[mía]**
- Las 60 salen de unas pocas siluetas con la paleta y los adornos de cada especie. **[tuya]**
- El cuaderno es una colección de timbres postales. **[mía]** Letras de Windows (Bahnschrift y Sitka): no hubo que descargar nada.
- Todo se compra en la escena: el puesto de la izquierda, los comederos y el hueco donde iría cada adorno. El cuaderno repite lo mismo para usarlo con teclado.

## A qué se juega

- **Quien no conoces llega en silueta.** Solo la foto dice quién era.
- **Una foto por visita** (dos, con la hamaca)**.** Cada pájaro abre las alas cada pocos segundos: en ese momento la foto vale tres estrellas y paga el cuádruple que una distraída. Esperar o disparar ya es la decisión. **[mía]**
- **Las plumas se recogen pasando el ratón**, sin clic. Si no lo haces, se cobran igual; atraparlas las paga otra vez. **[mía]**
- **La comida decide:** cuatro comidas, y la hora, el día y el cielo reales o simulados hacen el resto.
- **El silbato** llama a la siguiente cada 40 s. **[mía]**
- **El ratón muy rápido la asusta:** da un salto y tarda en volver a posar. Nunca se va por eso. **[mía]**

| Suceso | Cada cuánto | Qué trae |
| --- | --- | --- |
| Mensajera | 35–60 min | Un regalo a elegir; una de cada cinco trae invitación para alguien que falta |
| Bandada | 32–55 min | Un minuto de pájaros y plumas |
| Tormenta | 45–80 min | Cuatro minutos con especies que solo vienen así |

La primera de cada una llega antes: a los 5, 9 y 14 minutos.

**Temporadas:** completar una página abre la siguiente y da +50 % de plumas para siempre. No reinicia nada. **[mía]**

**Adornos:** cada uno cambia una regla y llega con su temporada, para que siempre haya algo por lo que ahorrar. **[tuya, 25 dic]** Cuáles son y qué hace cada uno: **[mía]**

| Temporada | Adorno | Precio | Qué cambia |
| --- | --- | --- | --- |
| 1 | Bugambilia | 500 | Las de néctar vienen el doble |
| 1 | Bebedero de talavera | 2,2 K | 25 % más plumas por visita |
| 1 | Casita | 8 K | Se quedan la mitad más de tiempo |
| 2 | Farolitos | 45 K | Las de noche llegan tres horas antes |
| 2 | Tronco hueco | 130 K | La mitad de las visitas no gasta comida |
| 3 | Papel picado | 280 K | Las de fin de semana vienen cualquier día |
| 3 | Hamaca | 800 K | Dos fotos por visita |
| 4 | Veleta | 1,3 M | El doble de tormentas, y avisa cuándo |
| 4 | Faro | 3,5 M | Las bandadas duran el doble |
| 5 | Luna de papel | 4,8 M | Las de noche vienen a cualquier hora |
| 5 | Buzón | 8 M | La mitad de las cartas trae invitación |

Los dos últimos ayudan con lo que atora el final: las especies de horario difícil.

## Instalarlo

`pnpm --filter pajaros instalador` compila el juego y deja el instalador en `target/release/bundle/nsis`. **[tuya, 25 dic]**

- Se instala solo para quien lo abre, sin pedir permisos de administrador, y en español.
- **«Abrir con Windows»** es una casilla del menú de la bandeja y viene apagada. **[tuya]** El Bonsái comparte la pieza, pero la suya viene encendida.
- La elección se guarda con la partida, porque actualizar desinstala la versión vieja y borra la entrada de Windows.
- El dibujo lateral sale de `src-tauri/instalador.svg`, exportado a `instalador.bmp`.
- Al desinstalar se quita también del arranque (`src-tauri/instalador.nsh`). La partida se queda, salvo que se marque borrar los datos.
- No va firmado: Windows puede avisar de «editor desconocido». Quitar el aviso exige un certificado.

## Lo que lo haría fracasar

- Robar clics o el teclado mientras trabajas: solo recibe el ratón donde hay algo que tocar.
- Castigar por no jugar: sin ti comen lo que había y dejan plumas; solo te pierdes la foto.
- Sonar por su cuenta: solo suena al hacer clic, y se apaga en Partida.

## Ritmo medido

`pnpm --filter pajaros simular`, con el equipo encendido unas 9 h al día.

| | Muy atento | De vez en cuando |
| --- | --- | --- |
| Primera media hora | 10 especies | 5 |
| El barrio | Día 1 | Días 1–2 |
| El bosque | Días 2–3 | Días 4–6 |
| Las 60 | Días 9–11 | Días 18–24 |
| Último adorno | Al 81–92 % de la partida | Casi al final |

## Dibujo

En la gráfica integrada, trazar un pájaro costaba 3,5 ms y pegar su imagen, 0,03. Cada postura se traza una vez y se reutiliza (`sprites.ts`).

Medido en la app compilada, a 1920×1080: 0,7 % del procesador con un pájaro y 1,1 % con una partida avanzada; entre 220 y 280 MB de memoria.

## Pendiente

- Probar en la app un clic físico. El escondite a pantalla completa y «Abrir álbum» desde la bandeja ya están comprobados. Las zonas que reciben el ratón y los huecos que lo dejan pasar sí están comprobados.
- ~~Varios juegos de franja se tapan si se abren a la vez.~~ Resuelto: [se turnan](2026-12-24-turnos-franjas-design.md).
- Compartir una página del cuaderno como imagen.
