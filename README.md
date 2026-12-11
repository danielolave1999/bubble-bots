# Bubble Bots

Abre `arcade.html` para elegir entre los tres juegos y consultar los récords de este navegador. Desde ahí puedes entrar directamente a **Apagón en las azoteas** o retomar un punto de control.

Desde la cabecera puedes cambiar entre **Bubble Bots** y **Mineros de Cristal**. Los dos se ejecutan en el navegador y funcionan sin conexión.

El selector **Tema** cambia el decorado, las superficies y los atuendos durante la partida. Hay siete opciones, entre ellas **Bosque de bloques**, **Jardín de corazones** y **Ciudad de superhéroes**. J2 conserva su atuendo rosado en todos los temas.

Arcade cooperativo local para dos personas. Abre `index.html` en el navegador y pulsa **Empezar** o **Enter**. Funciona sin conexión y sin instalar dependencias.

| Jugador | Mover | Saltar | Disparar |
| --- | --- | --- | --- |
| 1 | A / D | W | F |
| 2 | ← / → | ↑ | L |

Dispara para atrapar a un robot y toca la burbuja para lanzarla. Dispara cerca de una burbuja que lanzó tu compañero para redirigirla hacia donde miras. Los impactos consecutivos suben de tono y los impactos hechos después de un pase valen el doble.

1. **Línea de montaje**. Atrapa a los robots y empieza a practicar los pases.
2. **Cintas de carga**. Usa rampas y cintas transportadoras. Los robots con escudo bloquean disparos frontales y son vulnerables por detrás o ante una burbuja rodante.
3. **Sala del capataz**. Alterna el lado desde el que lanzas burbujas contra el jefe. El indicador amarillo muestra el próximo lado vulnerable. El capataz repone robots para que siempre puedas conseguir burbujas.

Cada jugador empieza con tres vidas y recupera una al avanzar de nivel, hasta tres. El resumen muestra los puntos, el mejor combo de la partida y el récord guardado localmente por el navegador.

Pulsa **Esc** para pausar o continuar. Puedes reasignar las teclas en **Teclas y mandos**. Los mandos que el navegador reconoce con mapa estándar usan la cruceta o palanca izquierda para mover, el botón inferior para saltar, el botón izquierdo o gatillo derecho para disparar y Start para pausar. Los botones **Música** y **Efectos** ajustan cada canal por separado.

<details>
<summary>Arte de Bubble Bots</summary>

Los fondos de la fábrica y de las azoteas y las hojas de sprites se generaron con ImageGen integrado. Los temas Fábrica y Ciudad de superhéroes usan los personajes ilustrados. Los otros temas conservan sus atuendos específicos.

- **Fábrica**. Use case: illustration-story. Asset: wide 16:9 environment background for the 2D arcade platformer Bubble Bots. Straight-on orthographic view across the enormous interior of an original semi-retro robot assembly factory at night. Hand-painted stylized game environment with subdued slate/navy palette, layers of ribbed industrial walls, distant pipes and air ducts, small muted amber indicator lights, two big shadowy turbine fans, cool teal haze far in the distance. Everything belongs to the far background, depth and atmosphere, relatively uniform dark value behind where foreground platforms will be composited, excellent figure-ground separation. Only distant floor line at the bottom edge, no traversable ledges or foreground platforms, no characters, no dramatic glare, no readable text, no UI, no logos. Fill full 16:9 frame, subtle crafted texture, clear silhouette shapes.
- **Azoteas**. Use case: illustration-story. Asset: wide 16:9 background plate for an original 2D city rooftop superhero arcade game. Hand-painted comic-book-inspired game environment, straight-on side view from very high on the roofs with lots of sky, blue-hour downtown skyline of layered buildings receding into mist, a few amber windows, distant rounded water towers, violet clouds and soft cool moonlight. City is mostly in a blackout, with low contrast navy, slate, muted plum and blue gray. Keep all silhouettes and buildings distant behind the play area; no foreground platforms, no standing figures or superheroes, no logos, no readable text, no game interface. Coherent with polished stylized indie game landscapes, warm-cool contrast, no extreme highlights, designed for readable pink and teal sprites overlaid on top.
- **Personajes**. Use case: illustration-story. Asset: transparent animated sprite atlas 4 columns by 2 rows, wide 2:1. Rounded original retrofuturistic platform game avatars with bold dark outlines and high contrast at small game size, digitally painted, no text. Upper row same teal hero in all four frames: compact pilot with rounded turquoise helmet, pale blue visor, indigo boots and a tiny bubble blaster. Lower row same pink heroine throughout: rose-pink helmet with prominent cream goggles, pink utility suit, plum boots, tiny bubble blaster. Each row left to right: idle standing, run forward side-view, airborne jump with legs tucked, shooting forward with arm extended. All facing right in every frame, same body scale, clear limbs. Center each cell exactly at 12.5%, 37.5%, 62.5%, 87.5% horizontally in rows centered at 25% and 75%, with generous transparent gutters and consistent art height, no floor, no cast shadows, true alpha transparency.
- **Limpieza de sprites**. Use case: precise-object-edit. Clean this eight-sprite atlas for production, retain the two original cute pink and turquoise Bubble Bots characters, 4x2 cell structure, position, poses, size, art, and identity. Remove every bit of background noise/color or wispy outlines outside each character, and remove the emitted bubble projectiles in the rightmost column. The areas around the eight character silhouettes must be genuinely transparent alpha and remain entirely empty. Clean crisp hard game sprite edges, no glows, no partial transparency beyond one-pixel antialias, no shadows, no checkerboard pattern, no backdrops. Keep every character entirely within its cell and keep the aspect ratio and layout. True alpha transparency required.
- **Robots**. Use case: illustration-story. Asset: transparent sprite atlas, four isolated original arcade robot enemies arranged in a precise 2 by 2 matrix with generous clear gutters, same eye-line. Painted retrofuturist cartoon game art, bold readable outlines at very small screen size, facing right. Upper-left coral-red compact factory walking bot with squat rolling boots and a narrow lemon-colored lit visor; upper-right amber security bot with a prominent forearm shield and dark visor; lower-left broad purple supervisor robot with bulky industrial shoulders and gold-lit face, suitable as a level boss; lower-right larger navy-and-violet rooftop sentinel with gold lights and heavy armored limbs, original design. Position each well inside its own quadrant, no overlaps, no floor, no shadows, no letters, transparent alpha.

</details>

## Apagón en las azoteas

Selecciona esta misión en la cabecera de Bubble Bots. Atraviesa tres azoteas, golpea los generadores con burbujas rodantes y restaura la red antes de enfrentarte al Vigía. Cada generador enciende ventanas y añade una capa musical a su sala.

**Probar vista 2.5D** abre la misión con modelos, iluminación y plataformas en 3D. Ambos siguen moviéndose en un plano lateral y comparten los mismos controles y puntos de guardado de la vista 2D. Funciona sin conexión. Si el navegador no puede iniciar WebGL, el juego usa la vista 2D.

- **Q (J1)** inicia una carga breve. La burbuja pesada puede atrapar a un robot con escudo de frente. **P (J2)** desvía hacia donde mira una burbuja rodante de J1 que esté cerca, y le da un impulso hacia arriba. El botón derecho del mando activa la habilidad.
- En **Puentes de enlace**, redirigir una burbuja contra el generador alto despliega un puente opcional. También puedes activarlo con un pase si ya encendiste ese generador.
- El juego guarda un punto de control al terminar cada sala. **Retomar misión** empieza en la siguiente, con la puntuación y las vidas guardadas. **Reiniciar misión** vuelve a la primera sala. El resumen muestra el tiempo y los objetivos de dos pases y menos de cuatro minutos.

## Mineros de Cristal

Abre `mineros.html` o selecciona **Mineros de Cristal** en la cabecera de Bubble Bots.

- J1 se mueve con **WASD** y usa **F** para romper la roca agrietada hacia donde mira.
- J2 se mueve con las **flechas** y usa **L** para colocar o retirar una luz. Al colocar una quinta luz, se retira la más antigua. J2 recoge los cristales al pisarlos bajo una luz colocada.
- Acerca una luz a un muro marcado para revelar un pasadizo. También puedes abrir otras rutas con el pico.
- Reúne los cuatro cristales y lleva a ambos jugadores al ascensor del extremo derecho. Uno ocupa la casilla del ascensor y el otro se coloca en una casilla contigua.

El juego guarda el mejor tiempo en el navegador. La música ambiental y los efectos se pueden silenciar por separado.

## Cafetería a Dos

Abre `cafeteria.html`. J1 se mueve con **WASD** y usa **F** para las bebidas. J2 se mueve con las **flechas** y usa **L** para los postres.

Usa tu estación para preparar, espera a que aparezca **Listo** y vuelve a interactuar para recoger el producto. Cada bandeja corresponde a un pedido de la parte superior. Cuando tenga su bebida y su postre, se sirve automáticamente y aparece el siguiente pedido. Puedes vaciar tus manos en el fregadero.

Hay dos turnos de dificultad creciente. El modo con reloj da puntos extra por los segundos que quedan al completar cada turno y guarda el récord. El modo de práctica permite servir los mismos pedidos con calma. Pulsa **Esc** para pausar.

<details>
<summary>Arte de Cafetería a Dos</summary>

Las tres ilustraciones se generaron con ImageGen integrado. Las portadas se capturaron en Edge durante una partida.

- **Interior**. Use case: illustration-story. Asset: 16:9 wide raster background plate for a two-player café game, polished hand-painted 2D cozy game art. Viewed from elevated front, perfectly centered, nearly orthographic, cozy neighborhood café at golden hour. Back wall and windows confined to upper third of the composition: arched golden-hour windows, soft greenery outside, warm walnut shelves, amber pendant lamps, muted rose plaster, brass fixtures. Lower two thirds are a broad empty continuous clean diagonal terracotta cream checkerboard floor, under warm diagonal painterly sunlight, wide clear area for game sprites and dynamic counters. Keep outer edges relatively dark for gameplay contrast. Rich painted texture and beautiful natural lighting, friendly rounded forms, warm cream, russet, cinnamon and rose palette. No people, no movable gameplay stations in the floor area, no typography, no letters, no HUD, no borders, no logos, no watermark. Fill the entire 16:9 image.
- **Personajes**. Use case: illustration-story. Asset type: transparent 4 columns by 2 rows 2D game character sprite sheet with precise even matrix, image aspect 2:1. Friendly rounded hand-painted cozy café game art, crisp outlined silhouettes, elevated 3/4 front view, full body. Upper row same barista in every frame: cinnamon skin, short swept dark hair, turquoise apron and cream shirt. Lower row same pastry chef in every frame: tan skin, long dark tied hair, pink apron and cream shirt. Left to right in each row: stand idle, walk left foot forward, walk right foot forward, reach both hands forward to serve with EMPTY hands. All eight sprites same height and perspective. Place centers exactly at 12.5%, 37.5%, 62.5%, 87.5% horizontally and 25%, 75% vertically, feet anchored at 43% first row and 93% second; ample transparent gutters; no overlap, no text, no visible grid, no props, no floor or shadows, true alpha transparency.
- **Estaciones**. Use case: illustration-story. Asset type: transparent sprite atlas for cozy cafe game, wide 2:1, centered grid 2 columns by 2 rows. Four individual cafe station islands, polished hand-painted rounded game art, viewed from an elevated front 3/4 perspective. Upper left a teal and brass espresso machine on a compact walnut island counter. Upper right a copper hot cocoa dispenser and little cocoa pot on same style compact walnut island. Lower left a pale cream pastry display case with pink raspberry tart on compact walnut island. Lower right small rose colored oven with cookies on compact walnut island. All four isolated entire assets, same scale, bases aligned, exactly centered in their quadrant with wide gutters. True alpha transparency, no backdrop, no people, no text, no signs, no letters, no cast floor shadows. Warm amber highlights and clear expressive surfaces.

</details>
