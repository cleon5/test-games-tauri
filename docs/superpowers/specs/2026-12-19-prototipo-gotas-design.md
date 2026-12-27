# Prototipo de «Gotas en el cristal»

19 dic 2026 · Estado: aprobado

Segundo juego del plan, en `games/gotas`. Origen de cada decisión: **[plan]** o **[mía]**, que puedes corregir.

## Qué se construye y para qué

La fase «Prototipo» del plan: gotas, fusión, resbalar, aljibe y 3 mejoras. Responde a una pregunta: ¿da gusto mirar cómo una gota gorda baja tragándose a las demás?

## Fuera de este prototipo

Canales en el vaho, golpecito al cristal, mariquita, eventos, progreso offline, tormenta y estaciones, logros, refracción y sonido.

## Lo que medí

Simulé las reglas sin dibujo, con 12 a 60 partidas por caso.

| Problema | Con las reglas del plan | Con la propuesta |
| --- | --- | --- |
| Primera compra (meta: 30 s) | De 208 a más de 600 s, según el tamaño de gota | 17 s |
| Gotas que se pisan sin fundirse | 61 a 69 % | 0 % |
| Gotas tragadas por caída | 10 a 13 | 8 |
| Mejor cadena en una hora | 26 a 33 | 30 |

## Formas consideradas

### Cuándo se funden dos gotas

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Siempre que se tocan; suman su agua** (propuesta) | Se entiende de un vistazo, como en un cristal real | Cambia la regla 2 del plan; cadenas algo más cortas |
| B. Solo si son del mismo nivel | Fiel al plan | La mayoría se pisan sin fundirse y parece un fallo |

Con A el nivel depende del agua acumulada: cada nivel necesita el doble que el anterior. Sigue habiendo ocho, de gotita a río.

### Lo que comparten los dos juegos

Cargar y guardar sin pisar la partida, arrastrar, abrir y encoger, y los estilos base están hoy dentro de Monos, unas 120 líneas.

| Forma | Ventaja | Desventaja |
| --- | --- | --- |
| **A. Moverlo a `core` y que Monos lo use** (propuesta) | Un arreglo sirve para todos, como elegiste al principio | Toca Monos una vez; lo cubren sus pruebas y la revisión de la app |
| B. Copiarlo en Gotas | No toca Monos | Cada arreglo se repite por juego |

## Reglas

1. Cada 2 segundos aparece una gota de nivel 1 en un punto al azar. **[plan]**
2. Dos gotas que se tocan se funden y suman su agua. **[mía]**
3. Desde el nivel 5 resbala a velocidad constante, con un leve vaivén. Cruza el cristal en unos 3 segundos. **[plan]**
4. Al bajar se traga todo lo que toca y deja una estela durante 10 segundos. La estela es solo visual. **[plan]**
5. Al llegar abajo suma agua: valor de su nivel × (1 + 0,1 por gota tragada). El nivel 1 vale 1 litro y cada nivel, el doble. **[plan]**
6. Con 300 gotas, las nuevas suman su agua a la más cercana. **[plan]**

**La partida empieza con el cristal ya empañado y cargado**, justo 15 segundos antes de la primera caída. Así el primer premio llega enseguida. **[mía]**

| Mejora | Efecto | Base | Crecimiento |
| --- | --- | --- | --- |
| Condensación | +1 gota por ciclo | 10 L | ×1,15 |
| Viento | Las gotas derivan hacia el centro y se juntan más | 50 L | ×1,4 |
| Aljibe profundo | +10 % de agua por gota | 100 L | ×1,25 |

En la simulación salen unas 38 compras en 5 minutos y 98 en una hora. El ritmo de días queda para el MVP, igual que se hizo con Monos.

## Cómo se ve

```
 Mini 160 × 160          Panel 360 × 520
┌──────────────┐        ┌────────────────────────┐
│   o    .  O  │        │   .      o        .    │
│ .    ║    o  │        │ o     O      .      o  │
│      ║  .    │        │       ║         O      │
│  o   O     . │        │   .   ║    o           │
│▒▒▒▒▒▒░░░░░░░░│        │ o     O         .   o  │
│  1,2 K L     │        │▒▒▒▒▒▒▒▒▒▒▒▒░░░░░░░░░░░░│
└──────────────┘        │ 1,2 K litros   34 /min │
                        │ Condensación ×4     18 │
                        │ Viento ×1           70 │
                        │ Aljibe profundo ×0 100 │
                        └────────────────────────┘
```

- El mismo cristal en las dos vistas; el panel lo dibuja al doble de tamaño. **[mía]**
- **El vaho deja entrever el escritorio**: casi opaco, y más transparente por donde pasó una gota. **[mía]**
- El aljibe se llena hacia la mejora más barata. Lleno significa que ya puedes comprar algo. **[mía]**
- Al caer una cadena de 10 o más, el agua que suma aparece un momento sobre el aljibe. **[mía]**
- El icono de bandeja es una gota. Que se llene según el aljibe queda para el MVP.

## Técnica

- Canvas 2D, sin motor de física ni dependencias nuevas. No hay que descargar nada más.
- La simulación va a 10 pasos por segundo. El dibujo interpola: 30 fps como máximo en la mini y 60 en el panel. Oculta, no dibuja. **[plan]**
- Se guarda agua, mejoras, gotas del cristal y la cadena más larga, con la misma protección que Monos.
- App propia: `pnpm gotas`, su icono y su archivo de partida. Puede estar abierta a la vez que Monos.

## Cómo se sabe que está terminado

1. Pruebas de fusión, niveles, caída, cadena, límite de 300, viento, mejoras y guardado.
2. El simulador confirma la primera compra antes de 30 segundos en 9 de cada 10 partidas.
3. La app compilada abre, produce, deja comprar, crece, encoge y conserva la partida.
4. Monos sigue pasando todas sus pruebas y su revisión en la app.
5. CPU por debajo del 2 % en la mini. La memoria se mide y se informa.

## Resultado (19 dic 2026)

Simulación de 100 partidas de una hora, comprando siempre lo más barato:

- Primera compra a los 15 segundos en al menos 9 de cada 10 partidas; tercera, a los 23 de mediana.
- Primera cadena de 10: 82 segundos de mediana, 124 en 9 de cada 10.
- 36 compras en 5 minutos y 99 en una hora. 7,4 gotas tragadas por caída; mejor cadena, 26.

Consumo de la mini: 0,73 % de CPU y 88 MB al empezar; 1,22 % y 101 MB con 46 gotas por ciclo.

Al ocultar la ventana desde la bandeja, los dos juegos dejan de dibujar y la partida sigue. Antes Monos tampoco lo hacía: WebView2 no avisa a la página.
