# No toques el bonsái

23 dic 2026 · Estado: construido, a la espera de que lo juegues

Un jardín al pie de la pantalla, sobre todas las ventanas, que crece más cuanto menos lo tocas. Origen de cada decisión: **[tuya]** o **[mía]**, que puedes corregir.

## Cómo se juega

- **Mirar es gratis.** Pasa el ratón por un árbol, el farol o el cuenco y sale una tira de papel con sus datos. **[tuya]**
- **Tocar cuesta.** Un clic en una maceta o en el cuenco abre la estampa: cobra la savia y parte la paciencia por la mitad. **[tuya]**
- **La paciencia** sube 0,2 por minuto, de ×1 a ×10: 45 minutos. Multiplica la savia y acelera el crecimiento hasta el doble. Con la estampa abierta no sube, y a los 90 segundos sin usarla se cierra sola. **[mía]**
- **Ritmo:** una hoja cada 30 segundos, una rama cada 5 minutos, floración o pájaro cada hora, concurso cada día. **[tuya]**

## Lo que se ve sin tocar

- El **farol** brilla según la paciencia. Un clic esconde el jardín o lo saca, y es gratis. **[mía]**
- El **cuenco** se llena con la savia por cobrar.
- La **banderola roja** sale cuando hoy hay concurso y un árbol listo.
- Arrastrar cualquier maceta, el farol o el cuenco mueve el jardín a lo ancho.
- Las copas dejan pasar el clic a la ventana de abajo, para no gastar paciencia sin querer. **[mía]**

## Reglas que añadí **[mía]**

| Qué | Cómo |
| --- | --- |
| Especies | Olmo (brota rápido), pino (lento, el doble de savia), cerezo (florece cada hora: ×6 durante 5 min), arce rojo (el triple en otoño) |
| Macetas | Cinco tamaños: 6, 12, 20, 30 y 42 ramas |
| Esquejes | Uno por corte y otro por cada tres ramas más. Plantar gasta uno. El último corte se puede deshacer |
| Riego | Horas que el jardín sigue con el juego cerrado: 4, 8, 16, 24 y 48 |
| Estaciones | Cada una dura 5 horas; el año del jardín, 20 |
| Pájaro | Llega cada 40–80 min, se queda 4 h y da ×1,5. Si cortas su rama, se va |
| Luna llena | De 0:00 a 1:00 del reloj, ×3. Sale detrás de los árboles también en reposo, y el cuenco lo dice al mirarlo |
| Forma | De 0 a 10: que no se venza (40 %), que se estreche hacia arriba (30 %) y que las copas no se amontonen (30 %) |
| Concurso | Uno al día, desde 8 ramas. Cada punto da +2 % de savia para siempre. Solo se va ese árbol: el resto del jardín sigue |

## Arranque con Windows **[tuya, 24 dic]**

- Al abrirse se apunta solo al inicio de sesión. Se quita con la casilla «Abrir con Windows» de la bandeja, y ya no vuelve a apuntarse.
- La casilla muestra lo que Windows hará: si lo apagas en el Administrador de tareas, sale sin marcar. Marcarla lo enciende otra vez.
- Si el ejecutable cambia de sitio, hay que abrirlo una vez para corregir la ruta.
- Con `TESTGAMES_DATA_DIR` usa una clave de registro de prueba; en `tauri dev` no hace nada.

## Aspecto **[mía]**

Estampa japonesa: tinta azulada, planos de color y el cielo a la hora de tu reloj. Letra Candara, que ya trae Windows. Cada árbol sale de su semilla, las ramas brotadas y los cortes; con esos tres datos se redibuja igual, también en la galería.

## Medido

- **Ritmo** (`simular`, 10 h al día, una visita por hora): pino a las 2 h, cerezo a las 4 h, arce y estaciones el segundo día, seis árboles el cuarto.
- **Cada cuánto conviene tocarlo:** lo mejor es cerca de una hora. Cada 2 minutos rinde un tercio (una partida simulada de 3 días).
- **Consumo en reposo** con cuatro árboles: 0,4 % de CPU y 179 MB.
