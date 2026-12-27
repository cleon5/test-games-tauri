# testgames

Juegos incrementales de esquina. Cada juego vive en su carpeta de `games/` y solo comparte `packages/core`.

| Comando (desde la raíz) | Qué hace |
| --- | --- |
| `pnpm install` | Instala las dependencias |
| `pnpm monos` | Abre «Biblioteca de los monos» en modo desarrollo |
| `pnpm gotas` | Abre «Gotas en el cristal» en modo desarrollo |
| `pnpm lampara` | Abre «Lámpara de lava» en modo desarrollo |
| `pnpm universo` | Abre «Universo en una caja» en modo desarrollo |
| `pnpm bonsai` | Abre «No toques el bonsái» en modo desarrollo |
| `pnpm taza` | Abre «La taza olvidada» en modo desarrollo |
| `pnpm cartografo` | Abre «Cartógrafo a ciegas» en modo desarrollo |
| `pnpm pajaros` | Abre «Pájaros en el cable» en modo desarrollo |
| `pnpm calcetines` | Abre «Mercado negro de calcetines» en modo desarrollo |
| `pnpm caldero` | Abre «Tres brujas y un caldero» en modo desarrollo |
| `pnpm telar` | Abre «Telar de tu jornada» en modo desarrollo |
| `pnpm barra` | Abre «Lo de siempre» en modo desarrollo |
| `pnpm cielo` | Abre «Tu propio cielo» en modo desarrollo |
| `pnpm test` · `pnpm check` | Pruebas y tipos de TypeScript |
| `cargo test -p corner-shell` | Pruebas de ventana y archivo de guardado |
| `pnpm --filter monos app:build` | Compila `target/release/monos.exe`; con `gotas`, `lampara` o `universo`, el ejecutable de ese juego |
| `pnpm --filter monos simular` | Simula partidas y mide cuándo llega cada peldaño y cada libro; con `--activo`, jugando sin parar (palabras, frases, encargos, ladrones, siestas y plátanos); con `--comprobar`, verifica que el simulador da lo mismo que el juego |
| `pnpm --filter gotas simular` | Simula partidas de Gotas con caminos; con `--jugador=nada`, sin ellos, y con `--activo=10`, usando el dedo esos minutos de cada hora. `--formas` compara formas de jugar y `--piezas` mide qué da cada mejora |
| `pnpm --filter lampara simular` | Simula partidas de la lámpara atendiendo encargos; con `--jugador=nada`, sin tocarla, y con `--modo=premios`, compara jugar con mirar |
| `pnpm --filter universo simular` | Simula partidas del universo; con `--jugador=manos`, barriendo el polvo y usando cerillas; con `--constantes`, mide lo que cambian el imán, la lupa y el cajón, y con `--premios`, compara jugar con mirar |
| `pnpm --filter bonsai simular` | Simula partidas del bonsái y mide cuándo llega cada cosa; con `--cada=60`, los minutos entre visitas, y con `--comparar`, si conviene más ignorarlo |
| `pnpm --filter taza app:build` · `simular` | Compila `target/release/taza.exe` · Simula partidas y mide cuándo acaba cada era; con `--jugador=nada` o `activo`, otra forma de jugar, y con `--taza=te`, `chocolate` o `mate`, otra taza |
| `pnpm --filter pajaros app:build` · `simular` | Compila `target/release/pajaros.exe` · Simula partidas con horario de oficina y mide qué día cae cada página del cuaderno; con `--jugador=casual` o `nada`, otra forma de jugar |
| `pnpm --filter pajaros instalador` | Compila Pájaros y genera su instalador en `target/release/bundle/nsis` |
| `pnpm --filter cartografo app:build` · `simular` | Compila `target/release/cartografo.exe` · Juega solo unos días y mide el ritmo; con `--cada=45`, los minutos entre vistazos, y con `--horas=8`, las que pasa delante al día |
| `pnpm --filter calcetines app:build` · `simular` | Compila `target/release/calcetines.exe` · Simula partidas y mide cuándo llega cada mejora y cada mundo; con `--jugador=casual` o `nada`, otra forma de jugar, y con `--horas=150`, partidas más largas |
| `pnpm --filter caldero app:build` · `simular` · `hornear` | Compila `target/release/caldero.exe` · Simula una noche entera y dice cuándo llega cada luna. Con `--jugador=activo` o `nada`, otra forma de jugar; con `--caldo=leche`, `ortigas` o `tormenta`, otro caldo; con `--exacto`, paso a paso; con `--recetas`, cuánto tarda cada poción, y con `--solas` mide la tabla `SOLO` de `balance.ts` · Vuelve a hacer las imágenes de plastilina tras tocar `scripts/piezas.ts` |
| `pnpm --filter telar app:build` · `simular` | Compila `target/release/telar.exe` · Juega días inventados y mide cuánto paga cada tela y cuándo llega cada compra; con `--jugador=casual`, cortando sin buscar el mejor sitio, y con `--partida=ruta`, con tus telas guardadas |
| `pnpm --filter barra app:build` | Compila `target/release/barra.exe` |
| `pnpm --filter cielo app:build` | Compila `target/release/cielo.exe` |
| `pnpm --filter monos diccionario` | Aplica los cambios de `games/monos/diccionario/bloqueadas.txt` y `games/monos/categorias/*.txt` |
| `pnpm --filter monos formas` | Vuelve a sacar del Quijote las palabras para rellenar frases, tras cambiar `games/monos/frases/quitar.txt` o `plurales.txt`. Las frases están en `plantillas.txt` y no necesitan nada: basta con compilar |
| `pnpm --filter monos entrenar` | Vuelve a aprender de `games/monos/textos/quijote.txt` |
| `pnpm --filter monos medir` | Mide la tinta por letra de cada peldaño; úsalo tras cambiar el diccionario o el texto |

Para probar sin tocar tu partida, define `TESTGAMES_DATA_DIR` con otra carpeta.

Monos, Bonsái, Taza, Pájaros, Cartógrafo, Calcetines, Caldero, Telar, Lo de siempre y Tu propio cielo comparten el pie de la pantalla y se turnan: se ve el último que abres, y un clic en el icono de otro en la bandeja le da el turno. Si cambias `packages/core/native`, recompila los diez.

Diccionario: `an-array-of-spanish-words`, licencia MIT. Texto de aprendizaje: *Don Quijote*, Project Gutenberg n.º 2000, dominio público.
