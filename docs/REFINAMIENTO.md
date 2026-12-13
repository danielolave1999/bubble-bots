# Bubble Bots · Propuesta de refinamiento arcade

13 de diciembre de 2026 · Secuencia aprobada. Consultar [resultados de P37](arcade/REVISION.md). Cada valor es experimental. Se conserva P27 por separado hasta comprobar que alguien aprendió y repitió una técnica.

## Punto de partida

Daniel completó la campaña con unos 27.000 puntos. Eso daría dos vidas con P28. Falta conocer la distribución en otras partidas. El respaldo previo está en `%TEMP%\BubbleBots-pre-P28-e4004f14-2740-434a-8988-7ddeb9abc93b`. Se cotejaron los 127 archivos por SHA-256. Para recuperar un parche, copiar desde allí los archivos afectados respetando sus rutas. Guardar otra copia antes de cada intervención.

En Chrome con perfil temporal pasó `node tests/referencia.cjs`. También pasó una ejecución con casos adicionales inyectados en memoria. La primera prueba ampliada dejó práctica desactivada y falló P13. Repetir restaurando la modalidad aisló los casos. Incorporar las comprobaciones permanentes en tests/referencia.js al aprobar cada parche.

Referencia automatizada P14 de 30 s por técnico. Cada celda indica daños recibidos, usos de habilidad, capturas y mejor cadena, en ese orden.

| Sala | Daniel | Daniela |
|---|---|---|
| Línea | 2 / 15 / 9 / 5 | 8 / 8 / 5 / 3 |
| Cintas | 12 / 15 / 4 / 2 | 2 / 8 / 5 / 1 |
| Semilleros | 1 / 15 / 3 / 2 | 1 / 8 / 4 / 0 |

Antes de P28 ampliar esta referencia sobre el respaldo con las mismas entradas por modalidad y sala. Registrar tiempo jugado, puntos, bajas, vidas perdidas y ganadas, cadenas, habilidades, impulsos, tiempo hasta captura y eliminación del guardián, retos y medallas. Marcar los recorridos incompletos y separar cierres simulados de victorias jugadas.

## P28 · Una recompensa por equipo

**game.js, combat.js, render.js, music.js y sincronización LAN.** awardPoints actualiza el total compartido y el aporte individual. Hoy pasar de 9.999 a 30.000 mantiene tres vidas. Una cuarta vida simulada vuelve a tres al pasar de sala porque completeLevel recupera una hasta el límite inicial.

- Calcular los múltiplos de 10.000 cruzados entre el total anterior y el nuevo en la autoridad de la partida. Una vida por múltiplo. Con 9.999 → 30.000 corresponden tres. Nunca recalcular al dibujar, cargar récords o recibir estados.
- En cooperativo favorecer al técnico activo con menos vidas. En empate elegir a quien anotó. Recalcular por cada vida. Si un lanzamiento tardío puntúa tras caer su dueño, priorizar al compañero activo. Mantener el rescate independiente. Mostrar corazón pixelado, «1-UP!» y destinatario, con sonido y destello breves.
- Recuperar una vida entre salas solo por debajo del límite inicial. Conservar excedentes sin elevar ese límite. Habilitar campaña e inicio libre con 3, 5, 10, 20 o 50 vidas. Excluir infinitas, práctica y ejercicios. Reiniciar con la partida. Mantener el guardado actual de logros y preferencias, sin crear restauración de partidas en curso.
- Probar umbral exacto, saltos múltiples, pases ×2, premios de los últimos 7 s, pausa, reinicio, recarga y reconexión. En ambos jefes P13 estabilizó 250 puntos en 60 s sin dañar al jefe. Conservar los cuatro refuerzos premiados por fase. Ensayar también intercepciones repetibles de 25 puntos y reciclaje de cadenas. Si generan vidas ilimitadas, separar el crédito para vidas de esas fuentes repetibles antes de avanzar.

## P29–P33 · Técnicos y evasión

**game.js, combat.js, render.js, arena-3d.js, art.js y music.js.**

- **P29**. En Cintas, con el mismo escudo frontal a 72 px, Daniel capturó y Daniela quedó en 1 de 2. Daniel carga 0,28 s, recarga en 1,85 s y dispara con fuerza 2. El pulso da 1 en área, aturde 0,72 s, limpia proyectiles en 126 px y recarga en 2,55 s. Ninguno gasta energía. Probar fuerza 2 solo contra el escudo más cercano dentro de la elipse actual de 115 px. Mantener 1 en los demás objetivos y el desvío aéreo prioritario. Comparar ambos lados, dos escudos, grupos mixtos, rápidos, resistentes, guardianes y jefes inmunes a captura directa.
- **P30**. El tiro ya mide 22 frente a 12 px. Probar una corona turquesa de 24 px de diámetro exterior y núcleo animado solo en la habilidad. Distinguirla de la sobrecarga. Comparar posiciones e impactos idénticos con colisión de 22 px y velocidad de 385 px/s en ambos renderizadores.
- **P31**. Conservar la onda de 0,25 s y añadir un aro rosa breve en cada blanco alcanzado. Distinguir aturdimiento y captura. Probar grupos sin tapar amenazas ni pausar la simulación.
- **P32**. Conservar la protección actual contra contacto, proyectiles, ataques y terreno comprobados en el mismo bloque de daño. Reducirla quitaría una evasión existente. A 640 px/s y 0,18 s, la prueba activada antes de actualizar registró 106,67 px en diez pasos protegidos y daño en el undécimo al mantener el solapamiento. Probar además la pulsación real dentro del paso, paredes, guardianes, ambos técnicos, pausa, muerte y cambios de sala. Sin protección adicional durante la recarga de 1,2 s o 0,58 s en sobrecarga. Conservar el escudo independiente de 1,5 s tras daño.
- **P33**. Dos siluetas sobre posiciones anteriores mientras el impulso esté activo. Una marca corta en ligero y contorno fijo con movimiento reducido. Limpiar al terminar, morir, reiniciar, cambiar de sala o reconectar. Verificar identidad de J2 y coste por fotograma.

## P34–P36 · Guardianes y ascensos

**combat.js, game.js, ascent-layouts.js, ascent.js y levels.js.** Pistón Chueco aparece en 03, 04 y 05. Doña Espora en 09, 10 y 11. Ambos se desplazaron 0 px horizontalmente en 3 s y exigieron 4 y 5 impactos normales directos. Acumulan captura durante 2,9 s desde el último golpe. El trofeo vale 325 puntos. Los jefes finales usan vida separada.

- **P34**. Probar 8 y 10 unidades. Conservar disparos de 1 y 2, rodantes de 2 y pases o pesadas de 3. La sobrecarga hoy aplica la capacidad completa. Ensayar un máximo inicial de 4 y 5 solo en guardianes para evitar captura instantánea desde cero. Comparar tiempo efectivo y posibilidad de respuesta en solo y dúo. Reutilizar la barra actual. Reducir resistencia si se repiten ciclos sin nuevas decisiones.
- **P35**. Pistón patrulla a 42 px/s y se planta para disparar a ambos lados. Doña Espora se recoloca hasta 48 px tras su abanico de tres proyectiles. Respetar avisos de 0,85 y 0,94 s y recuperación de 0,65 y 0,70 s. Limitar al soporte seguro, sin saltos iniciales. Probar las seis ubicaciones, extremos, pendientes, interrupciones y captura desde ambos lados.
- **P36**. Probar las siguientes poblaciones por tramo. Añadir primero patrulleros o semillas en plataformas intermedias despejadas, lejos de aterrizajes, puertas y reuniones. Evitar fuego cruzado nuevo en el apoyo del guardián. Verificar las rutas jugando antes de fijar cantidades o cambiar metas.

| Ascenso | Actual | Ensayo | Meta actual |
|---|---|---|---|
| Cámara de presión | 5 + 5 | 7 + 6 | 142 s |
| Montacargas | 5 + 6 + 7 | 7 + 8 + 8 | 175 s |
| Cisterna | 5 + 5 | 6 + 7 | 145 s |
| Dosel de esporas | 5 + 6 + 7 | 6 + 8 + 9 | 175 s |

## C11 y A11–A14 · Relato e interfaz

**presentation.js, game.js, render.js, index.html, style.css y STORYBOARD.md.**

- **C11**. Taller 9,8 → 11,8 s, puerta completa 6,2 → 8,2 s, jefes 1,6 → 3,6 s y cierre 14 → 16 s repartiendo el añadido entre búsqueda, abrazo y taller. Retemporizar gestos, ambiente y audio. Mantener pasos normales de 1,05 s, entrada directa, reintentos y práctica. Comparar reproducción, pausa, omisión, álbum y reconexión con idéntico reloj, destino y premio único.
- **A11**. Sustituir el bloque de frases por el retrato oficial de Manchita, con su única mancha a la derecha, «¡Manchita está a salvo!» y total grande. Récord y combo secundarios. Separar tiempo, medallas, premios y reto de la última sala. Comparar victoria, derrota, práctica, empate y navegación inmediata.
- **A12**. Transformar las doce filas en dos vitrinas de 18 medallas. Reloj, cadena y objetivo con relleno, contorno o bloqueo según corresponda. Mostrar marca, meta y reto con foco o pulsación. Conservar claves de solo y cooperativo, récords históricos y condiciones de partida.
- **A13**. Demostraciones aisladas de movimiento, captura, lanzamiento, cadena, impulso, ambas habilidades, vida y pase. Controles según dispositivo, detalles desplegables y acceso a ejercicios desde portada. Preservar álbum, créditos, pausa y partida activa.
- **A14**. Comparar portada, equipo, modo, salas, HUD, pausa, ajustes, récords, premios, avisos, jefes, derrota, red y controles. Cambiar solo redundancias observadas. Mantener etiquetas de acciones, configuración y accesibilidad.

## P37 · Criterio de cierre

Repetir la referencia inicial y comparar por sala y modalidad. Contrastar el efecto de los 16 enemigos adicionales sobre puntos, vidas, tiempos y medallas con el aumento de resistencia y las diferencias entre técnicos. No deducir dificultad humana de una simulación.

En cada parche, respaldar, ejecutar la referencia y la prueba específica, revisar el caso anterior y registrar el resultado antes de seguir. Probar solo, cooperativo y LAN con anfitrión e invitado. Para cambios visuales guardar capturas equivalentes antes y después en escritorio y móvil, revisar foco, jerarquía, contraste, solapamientos y lectura en WebGL, 2D, ligero y movimiento reducido. Probar teclado, mando y táctil, diferenciando emulación de hardware real. Mantener pendientes las pruebas físicas, escucha y valoración humana. Detener la secuencia ante regresiones importantes o decisiones de diseño abiertas.
