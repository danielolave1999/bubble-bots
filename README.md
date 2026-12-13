# Bubble Bots

Daniel y Daniela tienen una misión. Cruza la Fábrica y el Invernadero para rescatar a Manchita, su perrito de orejas negras y una sola mancha amarilla a la derecha de la imagen.

[Plan de mejoras y bitácora de parches](PLAN-Y-BITACORA.md)

El récord local se separa por solitario o cooperativo, campaña o inicio libre, sala inicial y vidas. Los récords previos se consultan en **Medallas**. Durante la pausa puedes ajustar audio, gráficos y teclas. Para cambiar las condiciones de la partida, selecciona **Abandonar partida** y confirma. El navegador recuerda los ajustes de música y efectos por separado.

El salto admite pulsaciones hasta 100 ms antes de aterrizar y un breve margen de 80 ms al salir caminando de un borde. En los jefes, la barra del punto débil indica cuánto tiempo permanecerá abierto. Los primeros cuatro refuerzos de cada fase dan premios. Los demás siguen sirviendo para atacar al jefe.

En red, si el anfitrión oculta la pestaña, la partida se pausa para ambos. Al volver, el anfitrión puede pulsar **Continuar**.

Abre `index.html` y pulsa **Empezar** o **Enter**. En **Menú → Partida → Nivel inicial**, deja **Primero de la etapa** con práctica desactivada para jugar la campaña. Completar Fábrica en campaña desbloquea Invernadero como etapa inicial. En red elige el anfitrión.

Para **inicio libre**, selecciona directamente cualquiera de las doce salas, incluidos los jefes. Puedes seguir a la siguiente sala y obtener medallas y puntos. Esta modalidad no desbloquea etapas.

En **Menú → Partida**, activa **Modo práctica** y elige cualquiera de las doce salas. Vuelve al tablero y pulsa **Empezar práctica**. En práctica, J1 tiene vidas infinitas y J2 usa la cantidad elegida en **Vidas por jugador**. Las partidas de práctica no modifican los récords ni desbloquean etapas.

Bubble Bots se puede jugar en solitario o entre dos personas en el mismo equipo. Elige el modo y el técnico en **Menú → Partida**. En solitario se usan las teclas de J1 con cualquiera de los dos técnicos, los retos de pase se sustituyen por retos de rebote y el técnico elegido tiene vidas infinitas en práctica. El juego funciona sin conexión.

Los técnicos llevan las gafas, el pelo y la ropa de las viñetas. Tienen poses de espera, carrera, salto, disparo y celebración. Las plataformas usan texturas pixeladas, con metal y cobre para la Fábrica y piedra con musgo para el Invernadero. Three.js dibuja las sombras y las burbujas. El acabado del escenario funciona también en el modo de dibujo 2D.

## Jugadas de maestro

En **Menú → Partida → Nivel inicial** baja hasta **Jugadas de maestro · Práctica** y elige **01 · La carambola perfecta**. La práctica se activa automáticamente. Cierra el menú y pulsa **Empezar jugada**.

Acércate a la burbuja, mira a la derecha y pulsa Disparar una vez. Busca dos impactos con la misma burbuja. En cooperativo, Daniela puede recibirla mirando a la derecha y pulsando Disparar justo cuando le llegue. Dos impactos valen 300 puntos, o 600 con pase antes del primero.

Las esquinas de tu color marcan la burbuja que vas a lanzar. La flecha indica hacia dónde saldrá. Al acercarte aparece la tecla asignada o el botón del mando o de la pantalla táctil.

- **02 · De vuelta**. Mira a la izquierda y lanza contra la pared. Los dos golpes deben ocurrir después del rebote.
- **03 · Dos pisos**. Salta de plataforma en plataforma para recoger el imán azul. Baja al suelo y lanza a la derecha. La cinta impulsa la burbuja hacia el segundo robot.

Pulsa **Repetir jugada** para intentarlo de nuevo. Para volver a campaña desactiva **Modo práctica** en Partida. Si todavía estás jugando, pausa y confirma **Abandonar partida** primero. En red el anfitrión elige y reinicia. Estos ejercicios no modifican vidas de campaña, medallas, desbloqueos ni récords.

En **Línea de montaje** también puedes intentar **Doble relevo**. Prepara tres capturas y lanza una para que su cadena active las otras dos. Puedes consultar el resultado en el menú durante la sala. Es opcional y conserva el reto y la puntuación habituales.

## Historia y álbum

En las viñetas y presentaciones de jefe, pulsa **Omitir**, **Enter** o **Select / Vista** en un mando estándar. En LAN solo el anfitrión avanza la historia. El reloj de juego queda detenido durante la presentación. **Esc** sigue abriendo la pausa.

Desde la portada local, abre **Menú → Manual → Álbum de Manchita y créditos**. Puedes volver a ver los tres capítulos en silencio, incluido el desenlace. Pulsa **Volver** para regresar al álbum. La reproducción conserva la partida y las medallas.

## Cooperativo por red local

Un PC puede alojar y el segundo jugador puede entrar desde un celular conectado a la misma red Wi‑Fi. Abre el enlace de invitación en el navegador del teléfono y pulsa **Unirse**. Los controles táctiles aparecen debajo del tablero. En horizontal hay más espacio para jugar.

1. Conecta ambos PC a la misma red. En el PC anfitrión, abre **Jugar en red.cmd** y deja la ventana del servidor abierta. El servidor usa Node.js en ese PC.
2. En el navegador del anfitrión, abre **Menú → Red**, pulsa **Crear sala** y comparte el enlace de invitación que aparece debajo.
3. En el segundo PC, abre el enlace y pulsa **Unirse**. Cuando aparezca **J2 conectado**, el anfitrión puede cerrar el menú y pulsar **Empezar**. También puede elegir un nivel desde **Modo práctica**.

Cada jugador ve el tablero completo y puede cambiar sus teclas en **Menú → Controles**. En red, el invitado edita las teclas de J2 y puede usar las mismas que el anfitrión. Si se pierde la conexión de J2, la partida se pausa. Una vez que J2 vuelve, el anfitrión puede pulsar **Continuar**. Desde el servidor, **Jugar en este PC** abre el modo de teclado compartido o solitario.

| Jugador | Mover | Saltar / bajar | Disparar | Habilidad | Impulso | Sobrecarga |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A / D | W / S | F | Q · Tiro cargado | E | R |
| 2 | ← / → | ↑ / ↓ | L | P · Desvío / pulso magnético | O | I |

Las dos etapas usan un tablero lateral de 1280 × 648. Dispara para atrapar a un enemigo. Acércate, apunta con la dirección en que miras y vuelve a pulsar Disparar para lanzar su burbuja. Las burbujas rebotan una vez en una pared y pueden activar otras burbujas si golpean a un enemigo ya atrapado. Dispara cerca de una burbuja lanzada por tu compañero para redirigirla y duplicar los puntos de sus impactos.

Pulsa Saltar justo antes de caer encima de una burbuja atrapada para rebotar. En **Cintas de carga**, el módulo magnético hace que tu siguiente burbuja lanzada suba al tocar una cinta. La **Guía de juego** muestra el reto opcional de la sala, que otorga 300 puntos al completarse. La cuenta de alerta indica cuánto falta para que los robots se aceleren.

En **Menú → Manual** tienes nueve demostraciones. Desde la portada puedes abrir ejercicios con **Practicar**. En el menú, usa LB y RB para cambiar de pestaña. En Manual y Medallas, usa la cruceta y el botón inferior para seleccionar.

Usa el impulso para atravesar un peligro durante un instante y baja por las plataformas para cambiar de ruta. El tiro cargado de J1 atraviesa escudos. Daniela puede elevar una burbuja rodante o usar su pulso para capturar al escudo amarillo más cercano, aturdir al grupo y desactivar proyectiles. La sobrecarga cubre la mitad de la resistencia de un guardián. Las capturas, cadenas y celdas llenan la barra de sobrecarga. Actívala al 100 % para lanzar una onda que atrapa robots y limpia proyectiles cercanos, seguida de siete segundos de disparos pesados. En práctica, ambos jugadores empiezan con la barra llena.

### Etapa 1 · Fábrica

1. **Línea de montaje**. Los patrulleros persiguen en su piso, los saltadores acortan distancias y las torretas avisan antes de disparar. Puedes interceptar sus proyectiles con burbujas.
2. **Cintas de carga**. Cruza rampas, cintas y una plataforma móvil. Los robots con escudo embisten y quedan expuestos al recuperarse.
3. **Tolvas de fundición**. Dos rampas largas conectan el corredor inferior con la plataforma central. Las llamas recorren los carriles del suelo y de la plataforma.
4. **Cámara de presión**. Ascenso corto de dos tramos entre respiraderos, columnas y elevadores. Pistón Chueco vigila la plataforma superior.
5. **Montacargas**. La cámara sigue un ascenso de tres tramos entre cintas, pasarelas móviles, llamas y respiraderos.
6. **Boss Stage · Sala del capataz**. El gigante ocupa el centro sobre un paso inferior. Esquiva la descarga que recorre la galería y lanza hacia la válvula abierta. Cada impacto cambia la válvula de lado. A mitad de vida, las válvulas suben a las galerías altas.

### Etapa 2 · Invernadero desbordado

1. **Semilleros**. Las vainas saltan entre pisos. Rodea a las plantas carnívoras o espera a que abran la boca para atraparlas de frente.
2. **Canales de riego**. Los caracoles se aferran a las plataformas y los hongos dejan nubes de esporas. Las corrientes turquesa elevan las burbujas rodantes.
3. **Terrazas inclinadas**. Dos pendientes bajan desde los lados a una cuenca central y permiten reunir enemigos en el mismo recorrido.
4. **Cisterna**. Ascenso corto de dos tramos entre corrientes, elevadores y esporas. Doña Espora guarda el vivero suspendido.
5. **Dosel de esporas**. La cámara sigue tres tramos de ascenso entre guardianes, nubes móviles y plataformas escalonadas.
6. **Boss Stage · Corazón de raíces**. Sal de las marcas antes de que broten las raíces y lanza desde los balcones al bulbo abierto. A mitad de vida aparecen esporas grandes y las corrientes elevan tus burbujas hasta el bulbo.

La Fábrica y el Invernadero tienen temas chiptune con variantes para sus salas y ascensos. Capataz y Raíz Madre reciben refuerzos desde el techo y tienen pistas más rápidas que aceleran al entrar en su segunda fase. Tras derrotarlos, la animación de destrucción da paso a la ronda de premios y a su propia música. La campaña empieza y termina con viñetas mudas, con una tercera entre ambas etapas.

En los ascensos, derrota a los enemigos del tramo para abrir la compuerta. Al cruzarla, tu compañero se reúne contigo si quedó abajo. Llega a la baliza de la cima para activar los premios. La exclamación anuncia los peligros del escenario. Puedes saltar o usar el impulso para esquivarlos, disparar para apagar llamas o dispersar esporas y saltar sobre las flechas turquesa para subir más alto.

Una barra sobre cada robot atrapado muestra cuánto tarda en escapar. Las burbujas con pase son doradas y los rebotes muestran un aro celeste. En cooperativo, al perder un compañero su última vida aparece una celda celeste. Llévala a su baliza para devolverle una vida una vez por sala.

Cada jugador tiene un marcador de color en el tablero. Los núcleos de Fábrica y las semillas del Invernadero otorgan 125 puntos y energía al recogerlos. En Cintas de carga, Semilleros y Canales de riego hay muros sólidos con un borde superior al que puedes saltar. Los disparos se detienen al chocarlos y las burbujas rodantes pueden rebotar.

En **Menú → Medallas** se guardan el mejor tiempo, la mejor cadena y el reto cumplido de cada sala, con registros separados para solo y cooperativo.

Los enemigos sueltan donas, batidos y tostadas de 75, 125 y 175 puntos. Los guardianes dejan un trofeo de 325. Al despejar la sala aparecen tres premios mayores de 150, 250 y 400 puntos. Las salas con jefe añaden un trofeo de 600. Al recoger todos los premios de sala o cumplirse siete segundos, la campaña avanza con una transición. La ronda de premios suma al marcador y no cuenta para la medalla de tiempo.

**1-UP!** Cada 10.000 puntos del equipo en campaña o inicio libre dan una vida. En cooperativo la recibe el técnico activo con menos vidas. En empate la recibe quien anotó. Se conservan las vidas extra al cambiar de sala. En práctica y con vidas infinitas no hay 1-UP. Las primeras 20 intercepciones por sala dan 25 puntos cada una. Las siguientes mantienen la carga de energía.

En **Menú → Partida → Vidas por jugador** puedes elegir 3, 5, 10, 20, 50 o vidas infinitas. La campaña empieza con esa cantidad y recuperas una vida al avanzar de nivel, hasta el límite elegido. En red decide el anfitrión. El resumen muestra los puntos, el mejor combo de la partida y el récord guardado localmente por el navegador.

Pulsa **Esc** para abrir el menú de pausa. En **Manual** puedes consultar las cadenas, habilidades y el resumen de la partida. **Controles** permite reasignar las teclas y **Sonido** ajusta por separado la música y los efectos. Pulsa **Esc** otra vez o selecciona **Continuar** para volver al juego.


Los fondos `assets/bots-arte-*.png` se generaron con ImageGen integrado a partir de la dirección de arte de las viñetas de Bubble Bots. Se usó pixel art de arcade de 16 bits, con sombras azules y violetas, detalles de luz cálida y centros de bajo contraste para leer bien el combate. Hay fondos panorámicos para la Fábrica nocturna, la nave de cristal y la cámara de raíces, y dos ilustraciones continuas para los ascensos de Montacargas y Dosel de esporas. Three.js r180 está incluido en `vendor/three.min.js` bajo licencia MIT.

## Código

- `src/levels.js` define las etapas, plataformas y posiciones de salida.
- `src/ascent-layouts.js` contiene los tramos de ascenso. `src/ascent.js` controla la cámara y las compuertas, y `src/terrain.js` lleva los peligros y trampolines.
- `src/bosses.js` concentra los ataques, fases y zonas vulnerables. `src/greenhouse.js` define las criaturas y el riego. `src/combat.js` reúne las reglas de combate, premios y retos.
- `src/prizes.js` dibuja los cuatro objetos coleccionables. ImageGen generó `assets/bots-tecnicos-arcade.png` con los dos técnicos y sus cinco poses a partir de las viñetas, y `assets/bots-guardianes.png` con un robot de cobre de puño gigante y una flor de mejillas infladas, cada uno en reposo y atacando.
- `src/game.js` conecta la simulación, los controles y el guardado. `src/scenery.js` dibuja los fondos y las plataformas, `src/art.js` maneja los sprites y `src/arena-3d.js` aporta sombras y burbujas. `src/render.js` reúne las capas y el marcador. `src/presentation.js` lleva las transiciones y viñetas. `src/music.js` maneja las pistas y efectos.
- `lan-server.cjs` sirve el juego y conecta las dos pantallas. `src/lan.js` gestiona la sala y sincroniza los controles y el tablero.
