# Workspace y prototipo de «Biblioteca de los monos»

19 dic 2026 · Estado: aprobado

Parte de `Plan de 4 juegos incrementales de esquina.md`. Ese plan sigue mandando en todo lo que este documento no cambia.

Cada decisión lleva su origen: **[tuya]** si la elegiste, **[plan]** si ya estaba en el plan y **[mía]** si la propongo yo y puedes corregirla.

## Qué se construye y para qué

Un workspace donde cada juego vive en su propia carpeta, y el prototipo jugable del primero: Monos. El prototipo sirve para responder a una pregunta del plan: ¿lo miras sin haberlo decidido y lo abres al día siguiente?

## Objetivos

- `pnpm monos` desde la raíz abre el juego como app de escritorio.
- Primera mejora comprada antes de 30 segundos. **[plan]**
- «Teclado español» comprado antes de 2 minutos. **[plan]**
- Al cerrar y volver a abrir, la partida sigue donde estaba.
- Añadir el siguiente juego no obliga a tocar la carpeta de Monos.

## Fuera de este prototipo

- Los otros tres juegos, ni siquiera como carpetas vacías.
- Progreso offline, eventos al azar, prestigio, especialistas, frases, categorías y logros.
- Modo fantasma, ocultarse en pantalla completa y brillo del icono de bandeja.
- Sonido, instalador firmado, Mac y versión web con Picture-in-Picture.
- Git: no se inicializa ningún repositorio. **[tuya]**

## Lo que lo haría fracasar

- Que robe el foco o interrumpa el trabajo.
- Que un juego dependa de otro.
- Que las palabras largas casi nunca salgan, porque son el gancho.

## Formas consideradas

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Base nativa compartida** (elegida) **[tuya]** | El código de ventana, bandeja y guardado existe una vez; una sola carpeta de compilación | Un cambio en `core` afecta a todos los juegos |
| B. Parte nativa copiada en cada juego | Cada juego se puede separar sin más | Cada arreglo se repite hasta 4 veces y cada juego ocupa varios GB al compilar |

## Estructura

```
testgames/
  package.json            scripts de la raíz (pnpm monos, pnpm test)
  pnpm-workspace.yaml     packages/* y games/*
  Cargo.toml              workspace de Rust; compila todo en target/
  packages/core/
    src/                  loop, save, format, window (TypeScript)
    native/               ventana, bandeja y archivo de guardado (Rust)
  games/monos/
    package.json          dependencias propias del juego
    src/                  simulación, detector, equilibrio e interfaz
    scripts/              preparar diccionario, simular economía
    src-tauri/            nombre, icono e identificador propios
```

Reglas de aislamiento:

- Un juego solo puede importar de `core` y de sus propias dependencias. Nunca de otro juego.
- `core` no contiene nada específico de un juego.
- Cada juego tiene su ejecutable, su identificador y su archivo de partida.
- Las dependencias se declaran por juego, pero hay un solo `pnpm-lock.yaml` en la raíz. Para llevarte un juego a otro sitio, copias su carpeta y `packages/core`.

`core/offline.ts` y `core/events.ts` se crean en el MVP, cuando algo los use. **[mía]**

## Cómo se ve

```
 Mini 160 × 160          Al hacer clic: 360 × 520
┌──────────────┐        ┌────────────────────────┐
│              │        │ …xqeoCASAtrlm…         │
│ …eoCASAtr…   │        │ Tinta 1,2 K    3,4 /s  │
│              │        ├────────────────────────┤
│  1,2 K       │        │ Contratar mono ×4   17 │
└──────────────┘        │ Café ×1             75 │
                        │ Tinta china ×0     100 │
                        │ Teclado español    150 │
                        ├────────────────────────┤
                        │ Palabras: 37           │
                        │ Más larga: cabeza      │
                        └────────────────────────┘
```

- **Una sola ventana que crece y encoge**, en vez de dos. Así hay una sola simulación y se gasta menos memoria. **[mía]**
- La ventana va sin bordes, transparente, siempre encima y fuera de la barra de tareas.
- Un clic en la mini abre el panel. `Esc` o el botón de cerrar vuelven a la mini.
- Arrastrar la mueve. Recuerda su posición, y si ese monitor ya no está, vuelve a la esquina inferior derecha del principal. **[mía]**
- El panel crece hacia dentro de la pantalla, nunca fuera de ella.
- Al arrancar no toma el foco.
- Las palabras encontradas se iluminan un momento; en dorado a partir de 7 letras. **[plan]**
- Bandeja: un icono de libro con «Mostrar/Ocultar» y «Salir».

## Reglas del juego

- Cada mono escribe 2 letras por segundo. Se empieza con 1 mono y 0 de tinta.
- Todos escriben en la misma cinta. En pantalla solo se ven las últimas 200 letras. **[plan]**
- Los premios por longitud son los de la tabla del plan. La primera vez que sale una palabra vale ×10. **[plan]**
- Costo de una mejora = base × crecimiento ^ nivel. **[plan]**

| Mejora | Efecto | Base | Crecimiento |
| --- | --- | --- | --- |
| Contratar mono | +1 mono | 10 | ×1,15 |
| Café | +25 % de velocidad, acumulable multiplicando | 50 | ×1,5 |
| Tinta china | +10 % de tinta por palabra, acumulable sumando | 100 | ×1,25 |
| Teclado español | Letras con la frecuencia real del español | 150 (el plan decía 500) | Única |

### Palabras dentro de palabras

El plan dice que las palabras no se solapan. Aplicado al pie de la letra, «mar» bloquearía a «mariposa», porque se detecta antes. Eso mata las palabras largas, que son el gancho.

Propuesta: si una palabra más larga **contiene entera** a otra ya premiada, la sustituye y paga la diferencia. Si solo se pisan en parte, la segunda no cuenta. La corta sigue en la colección. **[mía]**

Ejemplo con palabras ya descubiertas: «mar» paga 1. Si después se completa «mariposa», paga 2 999 más, hasta los 3 000 de una palabra de 8 letras.

El ×10 de la primera vez se aplica al premio completo de la palabra nueva, antes de restar lo ya pagado.

### Ajuste del ritmo

Con 500 de costo, «Teclado español» no parece alcanzable en 2 minutos. Es un cálculo a mano, sin el diccionario real.

Un script simula 1 000 partidas que compran siempre la mejora disponible más barata. Se cumplen los objetivos si la partida mediana llega a tiempo. Si no llega, se cambia primero el costo de «Teclado español» y después el de «Contratar mono». Recibirás los números de antes y después.

Resultado con 1 000 partidas (19 dic 2026). La primera compra llega a los 14 s de mediana en todos los casos.

| Costo del teclado | Mediana | 9 de cada 10 partidas |
| --- | --- | --- |
| 500 | 147 s | 196 s |
| 200 | 120 s | 170 s |
| 175 | 116 s | 164 s |
| **150** (elegido) | **108 s** | **154 s** |

## Diccionario

- Fuente: paquete npm `an-array-of-spanish-words`, licencia MIT, unas 636 000 palabras.
- Un script lo prepara una vez: minúsculas, de 3 a 15 letras, solo las 27 letras del español.
- Los acentos se ignoran al detectar y se muestran al iluminar. La ñ es letra propia. **[plan]**
- Si dos palabras quedan iguales sin acentos, se muestra la que no lleva acento, si existe. **[mía]**
- Hay una lista de bloqueo de palabras ofensivas en un archivo de texto editable. Yo preparo una inicial y tú la revisas. **[mía]**
- Plurales y conjugaciones cuentan desde el inicio. Separarlos para «Diccionario ampliado» queda para el MVP.

## Simulación y guardado

- 10 pasos por segundo, separados del dibujo. **[plan]**
- Los pasos se calculan con el tiempo real transcurrido, porque el sistema frena los temporizadores de ventanas ocultas.
- Si pasan más de 60 segundos sin ejecutarse, por ejemplo al suspender el equipo, el exceso se descarta. Lo cubrirá el progreso offline del MVP. **[mía]**
- Se guarda en un JSON con número de versión, cada 30 segundos y al salir. **[plan]**
- Contenido: tinta, niveles de mejoras, palabras encontradas, palabra más larga y posición de la ventana.
- Se escribe en un archivo temporal y luego se reemplaza, para que un corte no estropee la partida.
- Si el archivo está dañado, se aparta con otro nombre y empieza una partida nueva. Nunca se borra.

## Tecnología

- TypeScript, Vite, HTML y CSS, sin React. Tauri 2 para la app. `break_infinity.js` para la tinta.
- Vitest para las pruebas.
- Solo se comprueba en Windows 11.

## Cómo se sabe que está terminado

1. Pasan las pruebas de formato, guardado, costos, detector y sustitución de palabras.
2. El simulador cumple los dos objetivos de ritmo.
3. La app compilada abre, produce, deja comprar las cuatro mejoras y conserva la partida al reabrir.
4. La ventana se arrastra, crece, encoge y no roba el foco al arrancar.
5. Se miden CPU y memoria en reposo contra la meta del plan: 2 % y 100 MB. La memoria podría superarla, porque WebView2 ya consume bastante solo. En el prototipo se informa, no bloquea.

## Queda a criterio de quien construye

Colores y tipografía, estructura interna de los módulos, forma del diccionario en memoria, versiones exactas de las dependencias y puerto de desarrollo.
