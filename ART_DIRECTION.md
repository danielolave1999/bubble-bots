# Bubble Bots · Dirección artística

La misión de Daniel y Daniela es rescatar a Manchita. En cada pantalla debe quedar claro qué puede hacer el jugador y, en los momentos de historia, qué ha cambiado en el rescate. El humor nace de cómo se relacionan los tres. En combate mandan las siluetas y las trayectorias.

## Referencias de continuidad

La imagen de [los tres protagonistas](assets/bots-manchita.png) fija su apariencia. El panel izquierdo muestra la separación en la fábrica, el central la búsqueda en el Invernadero y el derecho el reencuentro. La causa del incidente y la escena de taller son propuestas para C01. La fotografía original de Manchita no está en este proyecto.

- **Daniel** lleva gafas sobre el cabello castaño, chaqueta turquesa, guantes y botas. Se reconoce por el mechón y la herramienta. Un gesto posible es ajustarse las gafas antes de avanzar.
- **Daniela** lleva gafas, coleta rojiza, ropa rosa y equipo de trabajo. Conservar el arco de la coleta y su propia silueta en las poses de salto. Un gesto posible es señalar la siguiente pista.
- **Manchita** es un perrito blanco con una única mancha amarilla a la derecha de la imagen al mirarlo de frente. Conservar ojos, orejas, nariz, expresión y proporciones del tercer panel. Evitar invertir una pose para crear la opuesta. Verificar cada orientación en el tamaño de uso. El retrato de portada procede del recorte (1690, 160, 248, 248) de esa hoja.

## Inventario de referencia de A01

Las medidas indican píxeles del archivo, no la resolución lógica del sprite. Los rectángulos de recorte se mantienen en [art.js](src/art.js) y [presentation.js](src/presentation.js).

| Recurso | Medidas | Uso y restricciones |
|---|---|---|
| [Técnicos arcade](assets/bots-tecnicos-arcade.png) | 1983 × 793 | Dos filas de cinco poses. Referencia de portada, acción y celebración. |
| [Técnicos](assets/bots-tecnicos.png) | 1774 × 887 | Dos filas de cuatro poses. Variante de apoyo. |
| [Manchita](assets/bots-manchita.png) | 2172 × 724 | Tres viñetas de 724 × 724 y retrato oficial. |
| [Historia](assets/bots-historia.png) | 2172 × 724 | Composición histórica. El compañero de esta versión no representa a Manchita. |
| [Rescate](assets/bots-rescate.png) | 2172 × 724 | Estudio anterior, excluido de los modelos de personaje. |
| [Máquinas](assets/bots-maquinas.png) | 1983 × 793 | Obrero, saltador, torreta, escudo y Capataz. Visores y piezas móviles. |
| [Criaturas](assets/bots-criaturas.png) | 1983 × 793 | Semilla, planta, caracol, hongo y Raíz Madre. Hojas, bocas, espirales y núcleo. |
| [Guardianes](assets/bots-guardianes.png) | 1254 × 1254 | Pistón Chueco y Doña Espora, dos poses cada uno. |
| [Fábrica](assets/bots-arte-fabrica.png) | 1774 × 887 | Tuberías de cobre y luz ámbar sobre acero azul. Mantener el centro despejado. |
| [Invernadero](assets/bots-arte-invernadero.png) | 1774 × 887 | Arcos de vidrio, vegetación y reflejos turquesa. |
| [Raíces](assets/bots-arte-raices.png) | 1774 × 887 | Laterales densos y centro frío para la amenaza final. |
| [Torre industrial](assets/bots-arte-torre-fabrica.png) | 887 × 1774 | Ascensos con estructura lateral y profundidad vertical. |
| [Torre vegetal](assets/bots-arte-torre-invernadero.png) | 887 × 1774 | Altura, cristal y follaje hacia la luz. |
| [Fábrica alternativa](assets/bots-fabrica.jpg) | 1440 × 810 | Fondo de apoyo. |
| [Invernadero alternativo](assets/bots-invernadero.png) | 1774 × 887 | Fondo de apoyo. |
| [Raíces alternativas](assets/bots-raices.png) | 1774 × 887 | Fondo de apoyo. |
| [Portada histórica](assets/portada-fabrica.jpg) | 760 × 428 | Registro de una versión anterior. Conservar el logotipo actual de render.js. |

## Color, luz y escala

| Uso | Referencia |
|---|---|
| Daniel y Daniela | Turquesa #78EADF y rosa #FFA5D3. Acompañar siempre de nombre, número o forma. |
| Manchita y misión | Dorado #FFDA80 sobre sombra índigo #161026. |
| Placas y texto | Azul nocturno #131736, acero #49567A, crema #FFF2D2. |
| Fábrica | Canto iluminado #F9CE8E sobre cobre #B9654B. |
| Invernadero | Canto #E4F59D y sombra #355454. |

Usar el acento de sala de [scenery.js](src/scenery.js). Reservar brillo y reflejos suaves para vidrio, lámparas y burbujas. Los bordes de las placas son escalonados, con luz arriba y sombra dura debajo. Separar el fondo detallado del área de lectura. Las siluetas pequeñas deben leerse sin depender de las texturas.

El lienzo mide 1280 × 648. Los técnicos tienen cuerpo de 28 × 36 unidades. Alinear el dibujo al píxel cuando proceda, sin redondear coordenadas de simulación. Respetar proporción y encuadre con escalado fraccional en móvil. Aislar cambios de interpolación con save y restore. Comprobar superposición de sombras y burbujas en WebGL, Canvas y modo ligero a 30 FPS.

## Interfaz y voz

El logotipo de portada conserva sus letras dibujadas y sus bandas de color. Utilizar letra pixelada en títulos y acciones cortas. Para instrucciones y descripciones, priorizar lectura a tamaño real. Probar «¿Dónde está Manchita?», «¡Récord!», «Ñ», «×2» y «Raíz Madre». Alinear cifras de marcadores. Mantener un verbo claro en cada acción y separar la consecuencia de la confirmación.

Las ventanas comparten marco, botones, selección, avisos y foco visible. La pestaña activa tiene una segunda señal además del color. Las opciones deshabilitadas conservan una explicación legible. Mantener controles nativos accesibles, desplazamiento, orientación vertical y horizontal, zoom y pulsación táctil. La señal de peligro nunca se confunde con una pista del rescate.

Desde A02, [Pixelify Sans](vendor/PixelifySans.ttf) de Stefie Justprince se distribuye con la [licencia OFL](vendor/PixelifySans-OFL.txt). Usar la variable CSS --arcade en títulos y botones. Las combinaciones de teclas conservan glifos alternativos del sistema. El cuerpo de texto y los selectores usan la letra local de lectura. Comparar el [menú A02](docs/arte/A02-menu.png) con la referencia anterior.

## Movimiento, relato y sonido

Conservar la composición de [portada](docs/arte/A01-portada.png) con ambos técnicos, el título y el retrato central. Animar maquinaria, vapor o reflejos en momentos de reposo. Evitar tapar el rostro, la acción principal o los indicadores de combate. Respetar movimiento reducido y gráficos ligeros. Las burbujas pueden unir cambios de mundo. Mantener rápido el paso entre salas normales.

La Fábrica culmina en el Capataz y el Invernadero en Raíz Madre. Pistón Chueco y Doña Espora son guardianes recurrentes. Usar los dibujos de cada uno antes de crear poses. Las escenas largas se reservan para separación, cambio de mundo y reencuentro. Conservar a ambos técnicos en la historia y al personaje elegido en la acción. En práctica, mantener acceso directo al ejercicio.

Reutilizar las composiciones por sala de [music-tracks.js](src/music-tracks.js), el tema de historia de 92 BPM y las variaciones de jefe. Un motivo de tres notas para Manchita queda propuesto para A09. Respetar los ajustes de música y efectos y dar una señal visual equivalente a las pistas sonoras.

Antes de alargar las viñetas, separar el avance de la escena del reloj de combate. La presentación actual suspende update, pero clock avanza. Comparar pausa, omisión y reproducción completa, incluida la entrega única de premios. En LAN, el anfitrión dirige la escena y el invitado reproduce el estado recibido. Probar reconexión y liberación de entradas antes de devolver el control.

## Revisión por parche

Comparar con [menú](docs/arte/A01-menu.png), [móvil](docs/arte/A01-movil.png), [pausa](docs/arte/A01-pausa.png) y [práctica](docs/arte/A01-jugada.png). Revisar todos los textos en español, foco, recortes, pantalla completa, rendimiento y guardado en un perfil temporal. Ejecutar las pruebas de referencia y LAN. Registrar aparte los dispositivos físicos pendientes. Proponer cualquier sustitución importante antes de alterar la fuente original.
