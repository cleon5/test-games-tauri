# Prestigio de «Biblioteca de los monos»: publicar

19 dic 2026 · Estado: construido el 20 dic 2026

Continúa el [MVP](2026-12-19-mvp-monos-design.md). Lo que aquí no cambia sigue igual. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se añade y para qué

Hoy, al comprar «Gran lectura», se acaban las metas grandes. Publicar un libro reinicia la vuelta a cambio de fama permanente, y cada libro queda en una estantería con un título absurdo que escribieron tus monos.

## Objetivos

- Primer libro entre 1 y 3 días de uso normal. **[plan]**
- Los siguientes, aproximadamente uno por jornada con la app abierta. **[mía]**
- Esperar un poco más siempre da más fama, pero publicar pronto nunca es un error grave. **[mía]**

## Fuera

- Especialistas, eventos, palabra del día, logros y «Tablón grande»: son la fase de pulido.
- Desbloquear contenido nuevo con cada libro. Sería buen sitio para los especialistas, en su fase.
- Cambios en `packages/core`, salvo el plan B de la imagen que se explica abajo.

## Lo que lo haría fracasar

- Que publicar cada pocos minutos sea la mejor estrategia.
- Que publicar se sienta como perder: la colección y los récords no se tocan.
- Que se publique por accidente.

## Lo que medí

### El ritmo del MVP está mal calculado

El simulador del proyecto solo busca palabras en 5 000 letras por tramo, aunque los monos escriban cientos de miles. Cuenta muchas menos palabras nuevas de las reales, y cada una paga ×10. Con todas las letras:

| Peldaño | Según el MVP | Real, con la app abierta |
| --- | --- | --- |
| Barra espaciadora | 12 min | 11 a 13 min |
| Clases de sílabas | 41 min | 39 a 42 min |
| Lectura | 8,6 h | **3 h** |
| Gran lectura | 21,6 h | **5,5 h** |

Todo se compra el primer día. Hay que corregirlo antes de poner el prestigio encima.

Para medir hice un simulador rápido. En una partida de 8 horas da lo mismo que el código del juego: 69 489 palabras y los mismos tiempos de compra.

### La fórmula del plan se rompe

Con 500 palabras de mínimo y fama = palabras ÷ 100, conviene publicar cada 20 minutos, y en el sexto libro la tinta ya va a ×99.

## Formas consideradas

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Fama por las palabras del libro, desde un mínimo de 60 000** (propuesta) | Cada libro premia; con prisa rinde poco | Un número grande como meta |
| B. La fórmula del plan | Ya escrita | Publicar cada 20 minutos |
| C. Fama solo por palabras que nunca habían salido | No hace falta llevar la cuenta de cada libro | El segundo libro aporta 8 700 nuevas y el duodécimo 1 500: publicar deja de valer la pena |

## Reglas

### Publicar

- Se puede desde **60 000 palabras distintas en el libro actual**. **[mía]** (el plan decía 500)
- Fama ganada = 1 + 1 por cada 2 000 palabras por encima de 60 000 + 1 por cada letra de la palabra más larga a partir de la undécima. **[mía]**
- Cada punto da +10 % de tinta para siempre, sumando. **[plan]** Se aplica a palabras, frases y tiempo ausente.

| Palabras del libro | Más larga | Fama |
| --- | --- | --- |
| 60 000 | 12 letras | 1 + 0 + 2 = 3 |
| 72 000 | 15 letras | 1 + 6 + 5 = 12 |
| 97 800 | 15 letras | 1 + 18 + 5 = 24 |

### Qué se queda y qué se reinicia

| Se reinicia | Se queda |
| --- | --- |
| Tinta | Fama y libros |
| Monos, Café y Tinta china | Diccionario personal |
| Peldaños de escritura | Categorías y su +10 % |
| Palabras y palabra más larga del libro | Récords |
| Frase pendiente de recortar | Tablón |

- **El ×10 de palabra nueva vuelve con cada libro.** Sin él, el arranque de la segunda vuelta es bastante más lento. **[mía]**
- El resumen al volver cuenta palabras nuevas para el libro actual. **[mía]**

### Título

- Eliges una frase del tablón. **[plan]** Esa frase pasa al lomo y deja su hueco libre; las demás se quedan. **[mía]**
- Con el tablón vacío, el título es la palabra más larga del libro. Nunca bloquea. **[mía]**

### Costos nuevos

Solo cambian los dos últimos peldaños. **[mía]**

| Peldaño | Hoy | Propuesto | Llega a las |
| --- | --- | --- | --- |
| Lectura | 2 000 M | 5 000 M | 6 h |
| Gran lectura | 20 000 M | 100 000 M | 18 h |

## Ritmo resultante

Producción continua, publicando cuando esperar deja de compensar:

| Libro | Se puede publicar a las | Conviene a las | Fama | Tinta al empezarlo |
| --- | --- | --- | --- | --- |
| 1 | 9 h | 24 h | 24 | ×1 |
| 2 | 4,6 h | 8,3 h | 12 | ×3,4 |
| 3 | 4,1 h | 7,5 h | 11 | ×4,6 |
| 6 | 3,8 h | 7,5 h | 12 | ×7,7 |
| 12 | 3,9 h | 5,4 h | 8 | ×13,7 |

- **Con 8 horas abiertas al día**, el primer libro se puede publicar al empezar el segundo día y conviene al final del segundo o del tercero. Igual en las tres semillas.
- **Publicar siempre en el mínimo** da solo 3 a 5 de fama por libro. Se nota, pero se avanza.
- **Con la app cerrada** se gana tinta, pero casi ninguna palabra: solo se escriben de verdad 200 000 letras. Los libros se llenan con la app abierta.

El modelo compra al instante y no recorta frases, así que tus tiempos variarán algo.

**Límite conocido:** desde el noveno libro, cada uno acelera menos de un 10 %. Esta fase da metas para una o dos semanas; después hacen falta los especialistas y los eventos.

## Cómo se ve

Una cuarta pestaña, «Libros». La mini no cambia.

```
├──────────┬───────────┬────────┬────────┤
│ Mejoras  │ Colección │ Tablón │ Libros │
├──────────┴───────────┴────────┴────────┤
│ Fama 36                    tinta +360 %│
│                                        │
│ Libro 3                                │
│ ███████████████░░░░░   43,6 K / 60 K   │
│ Palabra más larga: constantemente      │
│ [ Publicar ]                           │
│                                        │
│  ┌──┐┌──┐                              │
│  │ca││ma│                              │
│  │be││r │                              │
│  │za││de│                              │
│ ═╧══╧╧══╧═════════════════════════════ │
│ Copiar estantería como imagen          │
└────────────────────────────────────────┘
```

- Pasado el mínimo, el botón dice lo que ganas: «Publicar: +12 de fama». Debajo, «Siguiente punto con 74 K palabras». **[mía]**
- Cuando ya se puede publicar, la pestaña lleva un punto dorado. Sin avisos ni sonidos. **[mía]**
- Al pulsar, el mismo panel pide elegir título y muestra qué se reinicia y qué se queda. Hace falta un segundo clic en «Publicar libro»; «Todavía no» vuelve atrás. **[mía]**
- Cada lomo lleva su título en vertical. El color sale del título y el alto, de sus palabras. Al pulsarlo se ven título, palabras, palabra más larga, fama y fecha. **[mía]**
- **Imagen:** se copia al portapapeles como PNG, igual que «Copiar mi partida». No pide permisos ni carpetas. **[mía]** Es lo primero que se prueba en la app compilada; si WebView2 no lo permite, `core` guarda el PNG en tu carpeta de Imágenes.

## Guardado

- Pasa a la versión 3. Tu partida actual se conserva: todas sus palabras cuentan para el primer libro.
- De cada libro: título, palabras, palabra más larga, fama y fecha. La fama total es la suma y no se guarda aparte, para que nunca se contradigan.
- Las palabras del libro actual se guardan como una marca por cada palabra del diccionario personal: unos 10 KB con 60 000 palabras, en vez de repetir la lista.
- Se guarda justo después de publicar. Si falla, aparece el aviso de siempre y se reintenta.
- **Tamaño:** con 60 000 palabras, la partida ocupa 0,6 MB y se escribe cada 30 segundos. Tras 12 libros rondaría 1,4 MB, y unos 1,9 MB como texto exportado.

## Qué se toca

| Archivo | Cambio |
| --- | --- |
| `games/monos/src/balance.ts` | Costos y constantes de publicación |
| `games/monos/src/sim.ts` | Palabras del libro, fama, libros, `publish()` y migración 2 → 3 |
| `games/monos/src/panel.ts`, `index.html`, `style.css` | Pestaña «Libros» |
| `games/monos/src/main.ts` | Versión 3 y guardado al publicar |
| `games/monos/src/` (archivo nuevo) | Dibujo de la estantería como imagen |
| `games/monos/scripts/simular.ts` | Contar todas las letras y simular varios libros |
| Diseño del MVP | Corregir la tabla de tiempos |

## Cómo se sabe que está terminado

1. Pruebas de fama en los bordes (59 999, 60 000, 61 999 y 62 000 palabras), de qué se reinicia y qué se queda, del ×10 en el segundo libro, del título con el tablón vacío y de la migración.
2. Una categoría completa no se cuenta dos veces entre libros.
3. El simulador corregido cumple la tabla de ritmo, con un margen de la mitad al doble.
4. En la app compilada: abrir una partida de la versión 2, publicar, reabrir, ver el libro y pegar la imagen en otra app.
5. CPU por debajo del 2 % con 6 000 letras por segundo, que es el ritmo de los libros avanzados. La memoria y lo que tarda en guardar 1,4 MB se miden y se informan.

### Resultado (20 dic 2026)

- Ritmo con 8 partidas simuladas: primer libro a las 24,1 h con +24 de fama; los cinco siguientes, entre 6 y 8,3 h, con +10 a +12.
- App compilada, en mini, con 6 000 letras por segundo, 12 libros y 137 000 palabras en la colección: 0,43 % de CPU y 123 MB. La memoria sigue por encima de la meta de 100 MB, como en el MVP.
- Esa partida ocupa 1,9 MB, algo más de lo estimado. Guardarla tarda unos 65 ms.
- WebView2 copia la imagen sin problema: el plan B no hizo falta.

## Queda a criterio de quien construye

Paleta de los lomos, medidas exactas, textos menores y estructura interna de los módulos.
