# «Telar de tu jornada», entrega 2: el taller

**Objetivo:** dar en qué gastar los reales y más que decidir al cortar: once pedidos, detalles, tablón que aprende, telar más ancho, dibujos e hilos nuevos y un frasco de tinte por tela.

**Diseño (manda):** [2026-12-25-telar-design.md](../specs/2026-12-25-telar-design.md). **Entrega anterior:** [2026-12-25-telar.md](2026-12-25-telar.md), con las mismas normas: reglas puras aparte del dibujo, primero la prueba que falla, sin git (registro en la carpeta de trabajo de la sesión), nada en `packages/core`.

**Se ejecuta** en la misma sesión, tarea a tarea, con un revisor nuevo al final, como la entrega 1.

## Normas

- Las telas ya tejidas se dibujan **igual** que antes, cruce a cruce, y sus pedidos no cambian.
- Las partidas de la entrega 1 (versión 1) se abren solas en la versión 2.
- Precios del diseño. Si el simulador los desmiente, se dice y se decide; no se cambian en silencio.
- El detalle solo paga si el pedido se cumple.
- Consumo: el de la entrega 1. Dormida, 1 % y 250 MB como mucho.

## Decisiones de este plan **[mías]**

| Qué | Decisión |
| --- | --- |
| Vara | A la derecha cuelgan solo el dibujo y el carrete puestos, el frasco y el montón. Ocho dibujos y seis carretes no caben |
| Taller | Una hoja como el muestrario. Cada dibujo y cada carrete se enseña tejido de verdad, con lo que tienes puesto |
| Huecos del tablón | Con tres pedidos se ven dos pinzas vacías: anuncian la mejora |
| Telar ancho | La tela crece hacia arriba: 144, 168 y 192 px. Las prendas también |
| Orden de las mejoras | 64 hilos pide antes 56; el quinto pedido pide el cuarto |
| Mantel | El motivo ha de ser de un solo dibujo: cambiarlo a media hora lo rompe |
| Oro en un delantal | No cuenta ni como frío ni como uso, igual que en los demás pedidos |
| Tinte | Color según el número de tela, en rueda de cuatro: se sabe antes de pagarlo |
| Hilo teñido | Frío claro, cálido hondo y ámbar el más hondo, para que se distinga lo que era |
| Precio del frasco | Sobre la última tela vendida, también si se vendió sola |
| Tablón que aprende | Si no hay bastantes pedidos que cumplan, completa con los demás al azar |

## Cambios al construirlo

- Comprar pide un segundo clic: en el taller, el mismo sitio pone lo tuyo y gasta en lo que no lo es.
- El frasco espera si hay una pausa sin tejer, por la mañana hasta que empieza la tela nueva, y en el primer minuto tras abrir el juego. Así tiñe la hora que viene.
- Textos más cortos en las tarjetas («Inicio frío 53 de 60 %», «Ámbar 38 min, máx. 5»): con cinco pedidos no hay sitio para más.

## Repaso que pediré al revisor

1. Comprar un ancho o un pedido más con la tela de hoy empezada: no la cambia; entra con la siguiente.
2. Echar el frasco con menos de una hora de urdimbre, o con el telar descansando: avisa y no cobra de más.
3. Una tela de 48 hilos en la mesa con un telar de 64 detrás, y al revés: la escena cambia de alto sin saltos ni zonas de clic viejas.
4. Un pedido con detalle de un dibujo que solo ocupa parte de la prenda: el 80 % exacto cumple.
5. Una partida de la versión 1 a medias, con pausas esperando y telas dobladas: todo sigue igual.

## Tareas

### 1. Telas con ancho, detalle y tinte
`balance.ts`, `cloth.ts`, `weave.ts`, `dyes.ts`, `paint.ts`, `fixtures.ts`
- `Cloth` gana `warps: 48 | 56 | 64`, `details: Partial<Record<OrderId, DraftId | DyeId>>` y `dyed: { row: number; rare: RareId } | null`.
- `prefix(cloth)`: una fila teñida vale el doble. `isDyed(cloth, row)`, sesenta filas desde `dyed.row`.
- `figure(id, warp, row, h, warps)` y `over(id, warp, row, seed, warps)`, centrados en el ancho.
- `rowColor(cloth, row)`: el color de la trama de una fila, teñida o no.
- Pruebas: huella de los cuatro dibujos a 48 hilos, sacada **antes** de tocar nada; ocho dibujos casi simétricos en los tres anchos; doble valor en 60 filas y ni una más.

### 2. Once pedidos con detalle
`orders.ts`, `cut.ts`
- `Patch = Counts & { cloth, at, width, part(from, to) }`; `patchOf(cloth, sums, at, width)`. `ratio`, `extra` y `says` reciben el trozo.
- `share(patch, detail)`, `carries(order, patch)` (80 %); `times` incluye el ×1,5 del detalle; `pays` incluye el ancho del telar (×1, ×1,25, ×1,5), y los retales también.
- Pruebas: cada pedido nuevo en su límite y una fila por debajo; mantel a 0, 3 y 4 min del centro y con el motivo roto; detalle al 80 % y al 79 %; ancho.

### 3. Tablón que aprende
`board.ts`: `boardFor(id, places, own, recent): { orders, details }`
- Pruebas: la primera tela, siempre igual y sin detalles; tres, cuatro y cinco pedidos distintos de corto a largo; no ofrece lo que no salió en las cinco últimas; si faltan, completa; la mitad lleva detalle, siempre de algo que ya tienes.

### 4. Taller y frasco
`shop.ts`, `sim.ts`, `migrate.ts`
- `improve(id): "bought" | "poor" | "locked" | "owned"`, `pour(): "poured" | "poor" | "used" | "resting"`, `flaskPrice`.
- Versión 2 del guardado; `migrations[1]`.
- Pruebas: la lista del repaso, puntos 1, 2 y 5; partidas dañadas en cada dato nuevo.

### 5. Simulador
- Compra de todo por precio, detalle elegido cada mañana y frasco. **Puerta:** todo comprado entre las telas 20 y 45, y el frasco compensa en prenda y no en retal. Si no, se anota y se decide.

### 6. Pantalla
`layout.ts`, `scene.ts`, `cutting.ts`, `pieces.ts`, `art.ts`, `loupe.ts`, `sampler.ts`, `workshop.ts` (nuevo), `main.ts`, `index.html`, `style.css`
- Ver en 1920, 1366 y 1000 px, con telares de 48 y 64, cinco pedidos, y teclado.

### 7. Entregar
- Pruebas y tipos de todo, `app:build`, app con partidas de prueba (v1, vacía, llena), medidas, revisor nuevo, una pasada de arreglos, diseño, README y memoria.
