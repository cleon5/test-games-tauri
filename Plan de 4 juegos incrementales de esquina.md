# Plan de 4 juegos incrementales de esquina

19 dic 2026 · @Clever

## Base común

Los cuatro juegos comparten tecnología, estructura de código y reglas de diseño. Se construye una vez con el primer juego y se reutiliza en los otros tres.

*Diagram: Los cuatro juegos giran sobre el mismo bucle (bucle común · 5 piezas)*

Los cuatro comparten el mismo esqueleto: producir, gastar en mejoras y producir más rápido. Los eventos al azar añaden premios inesperados, y el prestigio cambia un reinicio por un multiplicador permanente.

### Reglas de diseño

- Se entiende en 2 segundos de mirada, sin leer nada.
- Avanza aunque no lo mires, y al volver muestra un resumen de lo que pasó.
- Nunca castiga por trabajar: nada se pierde por dejarlo solo.
- Siempre hay una meta a menos de 5 minutos y otra a menos de un día.
- Además de los premios fijos, hay premios raros que llegan al azar.
- No interrumpe: sin ventanas emergentes ni sonidos por defecto. Los avisos son cambios en el icono.

### Tres vistas

| Vista | Tamaño | Qué muestra | Dónde vive |
| --- | --- | --- | --- |
| Mini | 160 × 160 px | La animación y un número | Encima de las ventanas, en una esquina |
| Panel | 360 × 520 px | Mejoras, colección y estadísticas | Se abre con un clic en la mini |
| Icono | Tamaño del sistema | Un indicador de estado | Bandeja (Windows) o barra de menú (Mac) |

La mini tiene un modo fantasma opcional que deja pasar los clics a la ventana de debajo. Se activa y desactiva con un atajo de teclado.

### Tecnología

| Pieza | Elección | Por qué |
| --- | --- | --- |
| Lenguaje | TypeScript | Tipos para el equilibrio y el guardado |
| Empaquetado | Vite | Arranque rápido, casi sin configuración |
| Prototipo | Página web con Picture-in-Picture | Ventana flotante sin instalar nada (Chrome y Edge) |
| App final | Tauri 2 | Pesa pocos MB; ventana transparente, siempre encima, icono en bandeja |
| Números grandes | break\_infinity.js | Maneja cifras mayores que 1e308 sin errores |
| Guardado | Navegador en la web; archivo JSON en la app | Autoguardado cada 30 s y al cerrar |

### Estructura del código

- `core/loop.ts`: simulación a pasos fijos (10 por segundo), separada del dibujo.
- `core/save.ts`: guardado con número de versión y migraciones; exportar e importar la partida como texto.
- `core/offline.ts`: calcula lo producido mientras no estabas, con un tope de 8 horas ampliable con mejoras.
- `core/events.ts`: tabla de eventos al azar, con probabilidad y tiempo mínimo entre uno y otro.
- `core/format.ts`: números legibles (1,2 K · 3,4 M · 5,6 B) y notación científica opcional.
- `ui/`: la vista mini, el panel y el icono.
- `games/<juego>/`: simulación, dibujo y tabla de equilibrio de cada juego.

### Rendimiento

- La mini se dibuja a 30 fps como máximo y el panel a 60.
- Si la ventana está oculta o tapada, se deja de dibujar y la simulación baja a 1 paso por segundo.
- Meta en reposo: menos de 2 % de CPU y menos de 100 MB de memoria.
- Se oculta sola cuando otra app está en pantalla completa.

### Ganchos compartidos

- Resumen al volver: “Mientras no estabas: +12 400 de tinta y 3 palabras nuevas”.
- Racha diaria suave: bonus por abrir cada día, sin perder nada si se rompe.
- Logros con silueta: se ve que existen antes de conseguirlos.
- Costos con la fórmula estándar del género: costo = base × crecimiento ^ nivel, con un crecimiento entre 1,07 y 1,5 según la mejora.

## 1. Gotas en el cristal

Un juego hipnótico de fusionar gotas sobre un cristal empañado. El gancho es la reacción en cadena: una gota gorda que baja tragándose a todas las que encuentra.

### Gancho

- **Principal:** las reacciones en cadena. Cuanto más larga la cadena, más vale la gota, y el jugador mira de reojo esperando la próxima.
- **Secundario:** las gotas raras que salen al azar y el gusto de rediseñar tus canales para que rindan más.

### Bucle de juego

1. Cada 2 segundos aparece una gota de nivel 1 en un punto al azar del cristal.
2. Dos gotas del mismo nivel que se tocan se funden en una de nivel superior.
3. Desde el nivel 5 la gota pesa demasiado y empieza a resbalar.
4. Al bajar se traga cada gota que toca y deja una estela seca durante 10 segundos.
5. Al llegar abajo cae al aljibe y suma agua: valor de su nivel × (1 + 0,1 por cada gota tragada).
6. El agua compra mejoras que hacen caer más gotas, y el ciclo vuelve a empezar.

Niveles: gotita, gota, gotón, perla, chorro, hilo, arroyo y río. Cada nivel vale el doble que el anterior.

### Lo que hace el jugador

- **Dibujar canales en el vaho** con el ratón. Las gotas que resbalan siguen esos caminos, así que el jugador diseña por dónde bajan para que se traguen más. Empieza con 1 canal y puede llegar a 5.
- **Golpecito al cristal:** un clic hace resbalar a la vez todas las gotas de nivel 3 o más. Se recarga en 60 segundos.
- **Atrapar la mariquita:** cruza el cristal durante 15 segundos de vez en cuando. Un clic en ella da 5 minutos de producción.

### Recursos

| Recurso | Cómo se gana | Para qué sirve |
| --- | --- | --- |
| Agua (litros) | Gotas que caen al aljibe | Mejoras normales |
| Relámpagos | Prestigio (la tormenta) | Multiplicadores permanentes |
| Escarcha | Romper gotas congeladas en invierno | Mejoras especiales y cristales decorativos |

### Mejoras

| Mejora | Efecto | Costo inicial | Crecimiento |
| --- | --- | --- | --- |
| Condensación | +1 gota por ciclo de aparición | 10 L | ×1,15 |
| Aljibe profundo | +10 % de agua por gota | 100 L | ×1,25 |
| Viento | Las gotas derivan hacia el centro y se juntan más | 50 L | ×1,4 |
| Canal extra | +1 canal para dibujar (hasta 5) | 200 L | ×5 |
| Gotas gordas | Las gotas nacen un nivel más arriba | 500 L | ×10 |
| Cristal más grande | +20 % de superficie | 1 000 L | ×3 |
| Estela larga | La estela dura más y guía a las gotas siguientes | 2 500 L | ×2 |

### Eventos al azar

- **Gota dorada** (1 de cada 500): vale 10 veces más y deja una estela dorada.
- **Arcoíris** (unos cada 20 minutos): 60 segundos con toda la producción doble.
- **Granizo** (unos cada 45 minutos): caen 10 piedras que se derriten en 4 gotas cada una.
- **Mariquita:** el bonus activo descrito arriba.

### Prestigio: la tormenta

- Se desbloquea al juntar 1 millón de litros en total.
- Relámpagos ganados = raíz cuadrada de (litros totales ÷ 1 millón), redondeado hacia abajo.
- Cada relámpago da +10 % de agua para siempre.
- Cada tormenta avanza la estación y cambia las reglas:
  - Primavera: reglas normales.
  - Monzón: el doble de gotas, pero más pequeñas.
  - Otoño: caen hojas que bloquean el paso y desvían las gotas.
  - Invierno: las gotas quietas se congelan; romperlas da escarcha.
- Al completar las cuatro estaciones empieza un año nuevo y eliges 1 de 3 mejoras permanentes.

### Colección y metas

- Bitácora: cadena más larga, gota de mayor nivel y gotas raras vistas.
- Logros con silueta: «Cadena de 10», «Primer río», «Granizo en monzón».

### Vista mini e icono

- **Mini:** el cristal con las gotas y el aljibe abajo mostrando su nivel.
- **Icono:** una gota que se va llenando según el aljibe.

### Técnica

- Canvas 2D. Cada gota es un círculo con degradado radial y un punto de brillo.
- Física propia: gotas quietas hasta el nivel 5; después caen con velocidad constante y una pequeña desviación al azar.
- Choques por distancia entre centros. Sin motor de física.
- El vaho es un segundo canvas que funciona como máscara: dibujar un canal es borrar el vaho.
- Máximo 300 gotas en pantalla; las gotitas sobrantes se funden solas.
- Fase final opcional: shader de refracción para que el fondo se vea distorsionado dentro de cada gota.

### Riesgos

- **La pantalla se llena de gotitas:** límite de 300 y fusión automática.
- **Poco control del jugador:** los canales y el golpecito le dan decisiones reales.

### Fases

| Fase | Qué incluye | Estimación |
| --- | --- | --- |
| Prototipo | Gotas, fusión, resbalar, aljibe y 3 mejoras | 2 días |
| MVP | Todas las mejoras, canales, eventos, guardado y progreso offline | 1 semana |
| Prestigio | Tormenta y estaciones | 4 días |
| Pulido | Refracción, sonido de lluvia opcional y logros | 1 semana |

Estimaciones para una persona a tiempo completo que ya tiene la base común.

## 2. Lámpara de lava

Un juego de mezclar colores dentro de una lámpara. El gancho es el recetario incompleto y el aviso de «casi»: «93 % de Coral de medianoche».

### Gancho

- **Principal:** completar un recetario de 100 colores con nombre. Cada casilla vacía es una tarea pendiente que el jugador no puede ignorar.
- **Secundario:** el medidor de parecido, que convierte cada fallo en un «casi», y el riesgo de subir la temperatura.

### Bucle de juego

1. La lámpara tiene burbujas de cera de colores base.
2. El calor de abajo las hace subir; arriba se enfrían y bajan.
3. Si dos burbujas chocan con suficiente velocidad, se funden. El color nuevo es la mezcla de ambos, según el tamaño de cada una.
4. Cada burbuja produce calor por segundo según lo raro que sea su color.
5. Si una mezcla cae muy cerca de un color del recetario, ese color se descubre y da un premio grande.
6. El calor compra pigmentos y mejoras, y el ciclo vuelve a empezar.

### Lo que hace el jugador

- **Regular la temperatura** con una rueda. Más calor significa más choques y más producción, pero las burbujas grandes se parten en dos.
- **Echar pigmento con el gotero:** elige un color base y lo suelta en la lámpara. Cuesta calor y es la decisión principal para buscar un color concreto.
- **Fijar un color objetivo** del recetario. La lámpara muestra una brújula con lo que falta: «más rojo», «menos luz».
- **Purgar una burbuja** que se volvió marrón, para recuperar espacio.

### Recursos

| Recurso | Cómo se gana | Para qué sirve |
| --- | --- | --- |
| Calor | Las burbujas lo producen cada segundo | Pigmentos y mejoras |
| Cera | Se compra con calor | Subir el máximo de burbujas |
| Esculturas | Prestigio | Bonus permanentes |

### El recetario

- 100 colores con nombre en 5 familias de 20: Atardeceres, Océanos, Bosques, Minerales e Imposibles.
- Los Imposibles (fluorescentes y metálicos) necesitan aditivos especiales.
- Cada casilla vacía muestra una pista escrita, como «entre el atardecer y el óxido».
- Tras 3 intentos cercanos, la casilla revela una muestra borrosa del tono.
- Descubrir un color da 10 minutos de producción y +2 % de calor para siempre.
- Completar una familia desbloquea una lámpara con forma nueva.
- El recetario nunca se reinicia: es el progreso permanente del jugador.

### Mejoras

| Mejora | Efecto | Costo inicial | Crecimiento |
| --- | --- | --- | --- |
| Más cera | +1 burbuja máxima (de 6 hasta 30) | 20 de calor | ×1,6 |
| Aislante | Las burbujas suben más rápido y chocan más | 50 | ×1,3 |
| Pigmentos nuevos | Rojo, azul y amarillo; luego blanco y negro; luego fluorescentes; luego metálicos | 100 · 1 000 · 10 000 · 100 000 | Precio fijo por grupo |
| Termostato fino | 10 niveles de temperatura en vez de 3 | 2 000 | Única |
| Purpurina | Las burbujas con brillo valen ×1,5 | 5 000 | Única |
| Fosforescente | Producción doble de noche, según tu reloj | 20 000 | Única |
| Segunda lámpara | Otra lámpara en paralelo, con forma distinta | 1 000 000 | Única |

### Eventos al azar

- **Burbujas gemelas** (1 de cada 200 fusiones): aparecen dos burbujas idénticas; juntarlas da un color puro que vale ×5.
- **Apagón** (cada hora, más o menos): 20 segundos a oscuras en los que solo se ven las fosforescentes. Un clic en ellas da un bonus.
- **Color fantasma:** aparece una burbuja de un color del recetario aún sin descubrir. Si choca con otra en 30 segundos, ese color queda descubierto.

### Prestigio: la escultura

- Se desbloquea con 25 colores descubiertos.
- Apagar la lámpara enfría la cera en una escultura generada con las burbujas del momento: su forma y sus colores.
- La escultura da +5 % de calor permanente por cada color distinto que contenga. Eso obliga a decidir cuándo apagar.
- Las esculturas se guardan en una vitrina y se pueden exportar como imagen para compartir.
- Se reinician el calor, la cera y las mejoras; el recetario y la vitrina se quedan.

### Colección y metas

- Recetario por familias con barra de progreso.
- Vitrina de esculturas.
- Logros con silueta: «Primer Imposible», «Familia completa», «Escultura de 10 colores».

### Vista mini e icono

- **Mini:** la lámpara con sus burbujas y, debajo, el porcentaje del color objetivo.
- **Icono:** un punto con el color de la última mezcla; parpadea al descubrir un color.

### Técnica

- WebGL con un shader de metaballs: cada burbuja suma un campo y la superficie aparece donde el campo supera un umbral.
- Hasta 30 burbujas enviadas al shader como lista de posición, radio y color.
- El color de cada píxel es la mezcla de las burbujas cercanas, ponderada por su campo.
- Mezclas y distancias de color en espacio OKLab. En RGB las mezclas salen grises y sucias.
- Física sencilla: la flotación depende de la temperatura según la altura, con fricción y un leve rechazo entre burbujas.
- Para el prototipo basta Canvas 2D con desenfoque más contraste (el truco «gooey»).

### Riesgos

- **Todo acaba en marrón:** los pigmentos puros siempre están disponibles y existe la purga.
- **Un color imposible de conseguir:** un script comprueba que cada color del recetario tiene al menos una receta con los pigmentos disponibles.

### Fases

| Fase | Qué incluye | Estimación |
| --- | --- | --- |
| Prototipo | Efecto gooey, burbujas, fusión y mezcla OKLab | 3 días |
| MVP | Recetario de 40 colores, pigmentos, temperatura, guardado y progreso offline | 1,5 semanas |
| Prestigio | Esculturas y vitrina | 4 días |
| Pulido | Shader de metaballs, 100 colores, eventos y lámparas extra | 1,5 semanas |

## 3. Universo en una caja

Es el más profundo de los cuatro: vas de polvo a civilizaciones, las mejoras son constantes físicas y un giro final abre una capa nueva de juego. También es el más largo de hacer.

### Gancho

- **Principal:** el salto de escala. Cada etapa nueva cambia lo que ves en la caja: polvo, estrellas, planetas, vida y luces de ciudades.
- **Secundario:** las constantes con precio, que invitan a preguntarse «¿y si…?», y la revelación de que tu universo es una caja en la estantería de otro.

### Etapas

| Etapa | Qué aparece | Qué produce | Se desbloquea con |
| --- | --- | --- | --- |
| 1. Polvo | Partículas flotando | Masa | El inicio |
| 2. Nebulosas | Grumos que brillan | Masa ×10 | 1 000 de masa |
| 3. Estrellas | Puntos de luz; su color depende del tamaño | Energía | Una nube que supera el umbral de masa |
| 4. Supernovas | Explosiones cuando muere una estrella | Elementos pesados | La primera estrella grande que muere |
| 5. Planetas | Órbitas alrededor de las estrellas | Más elementos | 100 elementos |
| 6. Vida | Un planeta que se vuelve verde | Biomasa | Un planeta 10 minutos en la zona habitable |
| 7. Civilización | Lucecitas sobre el planeta | Conocimiento | 1 millón de biomasa |
| 8. La señal | La civilización mira hacia afuera | La revelación de la caja | Completar el árbol de tecnologías |

### Bucle de juego

1. La gravedad junta el polvo en nubes.
2. Una nube con masa suficiente se enciende como estrella. Las grandes viven poco y dan mucha energía; las pequeñas viven mucho.
3. Al morir, una estrella grande estalla en supernova: suelta elementos pesados y polvo nuevo.
4. Los elementos forman planetas.
5. Un planeta en la zona habitable de una estrella estable desarrolla vida y luego civilización.
6. El conocimiento compra constantes y tecnologías, que aceleran todo el ciclo.

### Lo que hace el jugador

- **Lanzar cometas:** clic y arrastrar hacia un planeta para sembrar agua y acelerar la vida. Se recarga en 2 minutos.
- **Decidir el destino de las estrellas grandes:** dejarlas estallar (elementos) o estabilizarlas (energía constante).
- **Ajustar las constantes** con deslizadores, cada una con su precio.

### Constantes: cada mejora tiene un precio

| Constante | Si la subes | El precio |
| --- | --- | --- |
| Gravedad | Las estrellas se forman antes | Aparecen agujeros negros que se tragan planetas |
| Fuerza nuclear | Estrellas más brillantes, más energía | Viven menos |
| Energía oscura | Más espacio y más nubes nuevas | Las nubes se separan y cuesta juntarlas |
| Química | La vida aparece antes | Planetas inestables, con extinciones |
| Velocidad de la luz | Las civilizaciones comparten conocimiento más rápido | La radiación es más dura y hay menos planetas habitables |

### Tecnologías (se compran con conocimiento)

- **Esfera de Dyson:** multiplica ×10 la energía de una estrella.
- **Terraformar:** convierte un planeta fuera de la zona habitable en habitable.
- **Colonias:** la vida salta sola a los planetas vecinos.
- **Telescopio:** muestra cuándo y dónde va a nacer la próxima estrella.
- **Antena:** el último paso del árbol, que dispara la etapa 8.

### Eventos al azar

- **Choque de galaxias** (raro): durante 1 minuto llueve polvo ×100.
- **Cometa errante:** cruza la caja; un clic da elementos gratis.
- **Estallido de rayos gamma:** muta la vida y multiplica ×3 la biomasa durante 2 minutos.
- **Eclipse:** cuando un planeta tapa su estrella, 30 segundos de energía doble.

### Prestigio en dos capas

**Capa 1, el Big Crunch**

- Se desbloquea con la primera civilización.
- El universo se colapsa y renace. Ganas singularidades según el conocimiento total; cada una da +10 % a toda la producción.
- Al renacer puedes elegir un reto con reglas distintas:
  - Universo oscuro: las estrellas no dan energía, solo calor.
  - Universo diminuto: la caja mide la mitad.
  - Tiempo al revés: empiezas con estrellas muertas y vas hacia el polvo.
  - Gravedad débil: nada se junta sin cometas.
- Cada reto superado da un bonus permanente propio.

**Capa 2, la caja**

- Cuando una civilización completa la etapa 8, la cámara se aleja durante 10 segundos.
- Tu universo resulta ser una caja en una estantería, junto a huecos vacíos para otras cajas.
- Desde ahí, cada universo que completas queda guardado como una caja con producción pasiva propia.
- Combinar cajas en la estantería da bonus entre ellas.
- Queda abierta una pregunta para el futuro: quién es el dueño de la estantería.

### Colección y metas

- Catálogo de objetos vistos: tipos de estrella, planetas raros y agujeros negros.
- Estantería de universos completados.
- Logros con silueta: «Primera supernova», «Cien civilizaciones», «Reto oscuro superado».

### Vista mini e icono

- **Mini:** la caja con las partículas y las estrellas brillando.
- **Icono:** una estrella cuyo color indica la etapa actual.

### Técnica

- WebGL con PixiJS. Cada partícula es un sprite pequeño con mezcla aditiva para el brillo.
- Gravedad aproximada con una rejilla de 32 × 32 celdas: cada partícula se atrae hacia el centro de masa de las celdas vecinas. Nada de simular cada par de cuerpos.
- Máximo 3 000 partículas visibles; el resto se simula como números agregados por celda.
- Órbitas circulares calculadas con fórmula, no simuladas.
- break\_infinity.js desde el principio.
- La revelación de la caja es una transición de cámara; la caja y la estantería se dibujan con código.

### Riesgos

- **Alcance enorme:** el MVP solo llega hasta la etapa 5.
- **Equilibrio difícil de las constantes:** primero una hoja de cálculo que simule la economía, y un modo de prueba que acelere el tiempo ×1 000.
- **Rendimiento con muchas partículas:** límite visible y agregación por celdas.

### Fases

| Fase | Qué incluye | Estimación |
| --- | --- | --- |
| Prototipo | Polvo, gravedad por rejilla y nacimiento de estrellas | 4 días |
| MVP | Etapas 1 a 5, tres constantes, guardado y progreso offline | 3 semanas |
| Vida | Etapas 6 y 7, tecnologías y cometas | 2 semanas |
| Big Crunch | Prestigio de capa 1 y 4 retos | 2 semanas |
| La caja | Etapa 8, revelación y capa 2 | 2 semanas |
| Pulido | Eventos, sonido opcional y logros | 2 semanas |

## 4. Biblioteca de los monos

Es el más fácil de construir y el que mejor engancha de reojo: una tragamonedas de palabras donde el premio gordo es una palabra larga. La progresión consiste literalmente en que los monos aprendan español.

### Gancho

- **Principal:** la palabra larga que de repente brilla en dorado. El premio llega al azar y crece muchísimo con cada letra.
- **Secundario:** las frases absurdas que salen solas y dan ganas de compartir, y el récord de la palabra más larga.

### Bucle de juego

1. Cada mono escribe 2 letras por segundo en su máquina.
2. Todo lo escrito corre en una cinta de texto continua.
3. Con cada letra nueva, un detector busca la palabra más larga del diccionario que termina en ella.
4. Si la encuentra, la palabra se ilumina, da tinta y entra en la colección si es nueva.
5. La tinta compra más monos y monos que escriben mejor, y el ciclo vuelve a empezar.

### Premio por longitud

| Letras | Tinta |
| --- | --- |
| 3 | 1 |
| 4 | 5 |
| 5 | 25 |
| 6 | 120 |
| 7 | 600 |
| 8 | 3 000 |
| 9 | 15 000 |
| 10 o más | ×5 por cada letra extra |

La primera vez que aparece una palabra vale el décuplo.

### Lo que hace el jugador

- **Recortar frases:** dos o más palabras válidas seguidas forman una frase. Un clic la recorta y la clava en el tablón; vale la suma de sus palabras multiplicada por cuántas tiene.
- **Elegir mejoras y especialistas** para cada mono.
- **Escribir su nombre** al empezar, por si algún día un mono lo teclea.

### Los monos aprenden español

| Mejora | Cómo escriben los monos | Costo |
| --- | --- | --- |
| Sin mejoras | Las 27 letras con la misma probabilidad | El inicio |
| Teclado español | Con la frecuencia real del español: muchas e, a y o | 500 |
| Barra espaciadora | Aparecen espacios, y con ellos las frases | 1 000 |
| Clases de sílabas | Alternan consonante y vocal: «pa», «tro», «mie» | 5 000 |
| Lectura | Cada letra depende de las 2 anteriores, aprendido de libros en español | 50 000 |
| Gran lectura | Cada letra depende de las 3 anteriores | 1 000 000 |

Cada peldaño hace que las palabras largas sean mucho más frecuentes. El jugador ve cómo el galimatías se vuelve casi español.

### Mejoras de producción

| Mejora | Efecto | Costo inicial | Crecimiento |
| --- | --- | --- | --- |
| Contratar mono | +1 mono | 10 | ×1,15 |
| Café | +25 % de velocidad para todos | 50 | ×1,5 |
| Diccionario ampliado | Cuentan plurales y verbos conjugados | 2 000 | Única |
| Tablón grande | +10 frases en el tablón | 3 000 | ×3 |
| Tinta china | +10 % de tinta por palabra | 100 | ×1,25 |

### Monos especialistas

| Especialista | Qué hace |
| --- | --- |
| El poeta | Si una palabra rima con la anterior, vale ×5 |
| El erudito | Solo cuentan sus palabras de 7 letras o más, pero valen ×3 |
| El gruñón | Los insultos de abuela («zoquete», «mequetrefe») valen ×10 |
| El enamorado | Las palabras de amor valen ×5 |
| El dormilón | Escribe la mitad, pero produce el doble mientras no estás |

### Colección y metas

- **Diccionario personal:** cada palabra encontrada queda registrada.
- **Categorías con barra de progreso:** Animales, Colores, Comida, Cuerpo, Insultos de abuela, Palíndromos («oso», «radar», «reconocer») y Palabras de 10 letras o más.
- Completar una categoría da un bonus permanente.
- **Tablón de frases:** las frases que el jugador recortó.
- **Récords:** palabra más larga y frase más larga.

### Eventos al azar

- **Mono inspirado** (cada 15 minutos, más o menos): durante 20 segundos escribe 5 veces más rápido y un peldaño mejor.
- **Palabra del día:** cada día hay una palabra objetivo. Si aparece ese día, vale ×100.
- **Tu nombre:** si un mono escribe el nombre del jugador, salta un evento especial y un logro secreto.
- **Visita del editor:** aparece un señor con sombrero. Un clic y te compra las frases del tablón por tinta.

### Prestigio: publicar

- Se desbloquea al encontrar 500 palabras distintas.
- Publicar reinicia los monos, la tinta y las mejoras. El diccionario personal y el tablón se quedan.
- El título del libro es la frase del tablón que elija el jugador.
- Fama ganada = palabras distintas de esta vuelta ÷ 100, más un bonus por la palabra más larga. Cada punto de fama da +10 % de tinta.
- Los libros quedan como lomos de colores en una estantería que se puede exportar como imagen.

### Vista mini e icono

- **Mini:** la cinta de texto corriendo; las palabras encontradas se iluminan un momento.
- **Icono:** un libro que brilla cuando sale una palabra de 7 letras o más.

### Técnica

- HTML y CSS. La cinta es un bloque de texto con solo las últimas 200 letras en pantalla.
- Las palabras encontradas se envuelven en una etiqueta con animación; dorado a partir de 7 letras.
- Diccionario: una lista libre de palabras en español con licencia abierta, guardada en un Set.
- Detección: con cada letra nueva se comprueban los finales de 3 a 15 letras. Son unas 13 búsquedas por letra, nada para el navegador.
- Los acentos se ignoran al detectar: «murcielago» cuenta como «murciélago», y se muestra con su acento. La ñ sí cuenta como letra propia.
- Modelos de escritura: tablas de probabilidad entrenadas con textos en español de dominio público.
- Progreso offline estadístico: al comprar una mejora se simula una muestra de 100 000 letras y se mide cuántas palabras de cada longitud salen. Esa tasa se multiplica por el tiempo ausente.

### Riesgos

- **El primer minuto aburre si no sale nada:** el «Teclado español» debe ser barato y llegar en menos de 2 minutos.
- **Palabras ofensivas reales:** una lista de bloqueo; el gruñón solo cuenta insultos suaves de una lista curada.
- **Demasiadas coincidencias de 3 letras sin espacios:** solo cuenta la palabra más larga que termina en cada letra y no se solapan.

### Fases

| Fase | Qué incluye | Estimación |
| --- | --- | --- |
| Prototipo | Cinta, monos, diccionario, tinta y 4 mejoras | 1 día |
| MVP | Todos los peldaños de escritura, colección, guardado y progreso offline | 1 semana |
| Prestigio | Publicar, fama y estantería | 3 días |
| Pulido | Especialistas, eventos y palabra del día | 1 semana |

## Comparativa y orden recomendado

El primero debería ser el de los monos: es el más rápido de construir y deja lista la base común para los otros tres.

| Juego | Gancho principal | Dibujo | Hasta el MVP | Total con pulido |
| --- | --- | --- | --- | --- |
| Biblioteca de los monos | Palabra larga al azar | HTML y CSS | 1 semana | 3 semanas |
| Gotas en el cristal | Reacciones en cadena | Canvas 2D | 1,5 semanas | 3 semanas |
| Lámpara de lava | Recetario incompleto | Shader WebGL | 2 semanas | 4,5 semanas |
| Universo en una caja | Salto de escala y la caja | WebGL con PixiJS | 4 semanas | 12 semanas |

A esto se suma 1 semana para la base común (guardado, progreso offline, vistas y app con Tauri), que solo se paga en el primer juego.

### Orden de desarrollo

1. **Monos:** pone a prueba la base común con el juego más sencillo. El prototipo se puede jugar en un día.
2. **Gotas:** añade Canvas 2D y una física sencilla; todo lo demás se reutiliza.
3. **Lámpara:** añade WebGL y shaders, que después sirven para el universo.
4. **Universo:** llega cuando la base y WebGL ya están probados. Es el proyecto grande.

### Ritmo objetivo para los cuatro

| Momento | Cuándo debería llegar |
| --- | --- |
| Primera mejora comprada | Antes de 30 segundos |
| Primera mejora que cambia lo que se ve | Antes de 5 minutos |
| Primer evento raro | Antes de 15 minutos |
| Primer prestigio | Entre 1 y 3 días de uso normal |
| Primera capa nueva (la caja del universo) | Entre 2 y 4 semanas |

### Cómo saber si un prototipo engancha

- [ ] En la primera hora lo miras sin haberlo decidido.
- [ ] Al día siguiente lo abres sin que nada te lo recuerde.
- [ ] Después de un evento raro tienes ganas de contárselo a alguien.
- [ ] Puedes explicar la siguiente meta en una frase.
- [ ] No te ha sacado de tu trabajo más de unos segundos seguidos.
