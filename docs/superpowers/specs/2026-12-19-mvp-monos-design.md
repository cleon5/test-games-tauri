# MVP de «Biblioteca de los monos»

19 dic 2026 · Estado: aprobado

Continúa el [prototipo](2026-12-19-workspace-y-prototipo-monos-design.md). Lo que aquí no cambia sigue igual. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se añade y para qué

El prototipo prueba si el juego engancha unos minutos. El MVP debe dar motivos para volver durante días: monos que pasan del galimatías a casi español, una colección por completar y producción mientras no estás.

## Dentro

1. Los cinco peldaños de escritura.
2. Frases y tablón.
3. Colección por categorías, diccionario personal y récords.
4. Progreso offline con resumen al volver.
5. Exportar e importar la partida como texto.

## Fuera

- Prestigio, especialistas, eventos, palabra del día, tu nombre y logros: son fases posteriores del plan.
- «Tablón grande»: no está en la fase MVP del plan.
- «Diccionario ampliado». La lista no distingue plurales ni verbos. Probé a separarlos por reglas y se perdían «casa», «mesa», «libro», «amigo» y «mano», porque también son formas de «casar», «mesar» o «librar». Siguen contando todas. **[mía]**

## Lo que medí

Un millón de letras por peldaño. «Lectura» se midió aprendiendo del diccionario, así que con un libro real cambiará.

| Peldaño | Tinta por letra |
| --- | --- |
| Sin mejoras | 0,06 |
| Teclado español | 0,8 |
| + Barra espaciadora | **0,3** |
| + Clases de sílabas | 1,6 |
| + Lectura | 200 |
| + Gran lectura | 2 000 a 3 000 |

Dos problemas:

- **La barra espaciadora empeora el juego.** Los espacios cortan palabras y pagas 1 000 por ganar menos de la mitad.
- **Con los costos del plan, los cinco peldaños se compran en unos 10 minutos.** El plan quiere el primer prestigio entre 1 y 3 días.

## Formas consideradas

### Barra espaciadora

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Las palabras valen ×4 desde que la compras** (propuesta) | Simple; la tinta por letra sube de 0,8 a 1,3 | Cambia la tabla del plan |
| B. Unirla a «Clases de sílabas» | No hace falta ningún multiplicador | Desaparece un peldaño |
| C. Dejarla como está | Fiel al plan | El jugador paga por empeorar |

### Ritmo

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. «Café» suma +25 % en vez de multiplicar, y suben los costos** (propuesta) | Unas 3 000 letras por segundo al final del modelo | «Café» pierde fuerza en partidas largas |
| B. Solo subir los costos | «Café» queda igual | Acaba en cientos de millones de letras por segundo, imposibles de simular |

## Peldaños

Se compran en orden. El panel muestra solo el siguiente, en la fila donde hoy está «Teclado español».

| Peldaño | Cómo escriben | Costo del plan | Costo propuesto | Debería llegar a los |
| --- | --- | --- | --- | --- |
| Teclado español | Frecuencia real de las letras | 500 | 150 (ya está) | 2 min |
| Barra espaciadora | Aparecen espacios; palabras ×4 | 1 000 | 200 mil | 15 min |
| Clases de sílabas | Consonante y vocal alternadas | 5 000 | 5 millones | 1 h |
| Lectura | Cada letra depende de las 2 anteriores | 50 000 | 500 millones | 8 h |
| Gran lectura | Cada letra depende de las 3 anteriores | 1 millón | 1 billón (10¹²) | 1 día |

Los tiempos cuentan horas de producción continua. Los costos salen de un modelo aproximado. El ajuste final lo hace el simulador con las tasas reales: lo que se respeta son los **tiempos**, con un margen de la mitad al doble, y se redondean los costos.

El ×4 se aplica a toda la tinta de palabras, también en los peldaños siguientes.

«Lectura» aprende de *Don Quijote*, de dominio público. La app solo lleva las tablas de probabilidad, no el libro. **[mía]**

### Resultado del ajuste (19 dic 2026)

Con *Don Quijote* los monos aprenden más despacio que con el diccionario, y el ×10 de cada palabra nueva reparte mucha tinta al principio. Costos finales, con 16 partidas simuladas por peldaño:

| Peldaño | Tinta por letra, con el ×4 | Costo final | Llega a los |
| --- | --- | --- | --- |
| Barra espaciadora | 1,3 | 10 millones | 12 min |
| Clases de sílabas | 5,3 | 50 millones | 41 min |
| Lectura | 28 | 2 000 millones | 3 h |
| Gran lectura | 190 | 20 000 millones | 5,5 h |

**Corrección:** aquí decía 8,6 h y 21,6 h. El simulador solo buscaba palabras en 5 000 letras por tramo y contaba muchas menos palabras nuevas, que pagan ×10, de las reales. El [diseño del prestigio](2026-12-19-prestigio-monos-design.md) sube los dos costos y arregla el simulador.

Consumo con 3 000 letras por segundo: 0,47 % de CPU y 119 MB, por encima de la meta de 100 MB.

## Frases

- Una frase son dos o más palabras seguidas, separadas por un espacio. **[plan]**
- Cuentan las palabras completas entre espacios, no las que aparecen dentro de otra. **[mía]**
- Palabras cortas como «de», «la» o «y» pueden ir en medio y no rompen la frase, pero no pagan ni cuentan. **[mía]**
- Recortarla paga la suma de sus palabras multiplicada por cuántas tiene. **[plan]**
- Salen pocas veces con la barra y mucho más desde «Clases de sílabas».

Con muchos monos la cinta pasaría demasiado rápido para leerla o hacer clic. Propuesta: **[mía]**

- La hoja muestra como mucho unas 20 letras por segundo: enseña un trozo de lo escrito y salta el resto. La tinta cuenta todo.
- La mejor frase reciente queda fija bajo la hoja hasta 60 segundos, con su botón «Recortar».
- El tablón guarda 10. Si está lleno, recortar paga igual y eliges cuál sale.

## Cómo se ve

```
┌────────────────────────────────┐
│ …ente la cabeza de mono str…   │
│ Tinta 1,2 M         3,4 K /s   │
│ «cabeza de mono» [Recortar 250]│
├──────────┬───────────┬─────────┤
│ Mejoras  │ Colección │ Tablón  │
├──────────┴───────────┴─────────┤
│ Animales   ████░░░░░░  12/30   │
│ Colores    ██████████  +10 %   │
│ Comida     ██░░░░░░░░   6/30   │
│   oso · gato · ····· · ···     │
└────────────────────────────────┘
```

La mini no cambia, salvo el resumen al volver.

## Colección

- Siete categorías: Animales, Colores, Comida, Cuerpo, Insultos de abuela, Palíndromos y Palabras de 10 letras o más. **[plan]**
- Las seis primeras son listas de 15 a 30 palabras que preparo yo, en archivos de texto que puedes editar. Un script comprueba que todas existen en el diccionario. **[mía]**
- «10 letras o más» se completa con 50 distintas. **[mía]**
- Lo que falta se ve como puntos, uno por letra. **[mía]**
- Cada categoría completa da +10 % de tinta para siempre. **[mía]**
- El diccionario personal muestra el total, las últimas 50 palabras y los récords de palabra y frase más largas.

Los insultos de abuela tienen prioridad sobre la lista de bloqueo.

## Progreso offline

- Tope de 8 horas. Ampliarlo con mejoras queda para después, porque la tabla de Monos no tiene ninguna. **[mía]**
- El plan mide una muestra de 100 000 letras al comprar. Con «Lectura» esa muestra varía hasta 5 veces por pura suerte. En su lugar, un script mide las tasas de cada peldaño con muchas más letras y la app las lleva incluidas. **[mía]**
- Las palabras nuevas salen de simular de verdad una parte de lo escrito.
- Cubre también la suspensión del equipo, que hoy pierde todo salvo un minuto.
- Si el reloj retrocede, cuenta como cero.
- Resumen, sin ventanas emergentes: «Mientras no estabas: +12,4 K de tinta y 3 palabras nuevas». En la mini se ve solo «+12,4 K» hasta que abres el panel.

## Guardado

- Tu partida actual se conserva: pasa de la versión 1 a la 2 sin perder tinta, mejoras ni palabras.
- El «Café» que ya tengas pasará a sumar, así que tu velocidad puede bajar.
- Exportar da un texto para copiar. Importar valida el texto, pide confirmar y aparta la partida anterior sin borrarla.

## Qué va en `core`

`offline.ts` (tiempo ausente, tope y reloj) y exportar e importar. Peldaños, frases y categorías son de Monos.

## Cómo se sabe que está terminado

1. Pruebas de peldaños, frases, categorías, offline, migración e importación.
2. El simulador cumple los tiempos de la tabla y ningún peldaño baja la tinta por letra.
3. La app compilada abre una partida del prototipo, muestra el resumen offline, recorta una frase y completa una categoría.
4. CPU por debajo del 2 % con 3 000 letras por segundo. La memoria se mide y se informa.

## Aviso para la fase de prestigio

El plan lo desbloquea con 500 palabras distintas. En la medición se alcanzan con 3 000 a 11 000 letras según el peldaño: minutos, no días. Habrá que subir esa cifra; no se decide ahora.
