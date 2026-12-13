# P37 · Revisión del refinamiento arcade

13 de diciembre de 2026 · [Base a908c41](https://github.com/danielolave1999/bubble-bots/commit/a908c411abb4f677333624aea39cc6e938008fb2) frente a la versión local. Los 27.000 puntos proceden de una campaña de Daniel anterior al cambio. Todas las mediciones siguientes son simulaciones en perfiles temporales.

## Balance

[Mediciones por sala antes](antes.csv) y [después](ahora.csv). Se reinició cada sala con 50 vidas y se enviaron pulsaciones de disparo, salto, habilidad e impulso cada 10, 90, 120 y 211 pasos respectivamente. Cada muestra dura 1.800 pasos a 60 Hz. Se suman doce muestras independientes por modalidad. Los puntos de distintas salas de esta tabla no se acumularon en una partida.

| Equipo | Puntos antes → ahora | Daños | Habilidades | Impulsos | Retos activados |
|---|---|---|---|---|---|
| Daniel | 7.675 → 7.925 | 56 → 56 | 180 | 108 | 3 |
| Daniela | 7.925 → 8.650 | 44 → 43 | 96 | 108 | 4 |
| Ambos | 12.600 → 13.050 | 76 → 79 | 277 | 216 | 5 |

Ninguna muestra despejó una sala ni alcanzó 10.000 puntos. Los campos vacíos de guardián indican que no se registró el evento. La cadena es el máximo de cada muestra. No se infieren tasas de victoria ni medallas. En la secuencia de Daniela subieron los puntos y en cooperativo aumentaron los daños. El ensayo combina cambios de densidad y habilidad y no permite atribuir la diferencia a uno solo. Mantener las metas y revisar primero los dos ascensos largos en cooperativo.

### Duelos aislados

Se aisló al guardián de Tolvas o Terrazas. Los técnicos dispararon desde el mismo lado sobre la pasarela. Se colocó luego al lanzador a distancia de lanzamiento. Tiempo hasta captura en segundos, sin incluir la aproximación.

| Guardián | Daniel | Daniela | Cooperativo |
|---|---|---|---|
| Pistón Chueco | 0,95 → 1,88 | 0,93 → 1,87 | 0,45 → 0,92 |
| Doña Espora | 1,20 → 2,45 | 1,18 → 2,43 | 0,68 → 1,20 |

Se eliminaron en los doce casos. Tras lanzar, tardaron entre 175 y 185 pasos en desaparecer, con 50 puntos por estallido antes de recoger el trofeo. En cooperativo aún es posible una captura muy rápida con fuego concentrado. Revisar jugando antes de volver a subir la resistencia.

## Comparación visual

Las imágenes de resultados usan puntuaciones y estados preparados para revisar composición. Los marcadores individuales y el tiempo simulado no representan un cierre jugado.

| Vista | Antes | Ahora | Observación |
|---|---|---|---|
| Habilidades e impulso | [Cintas](antes-combate.png) | [Cintas](ahora-combate.png) | El corazón queda junto al marcador. La silueta principal sigue opaca y el aro del escudo permite distinguirlo del impacto rosa. |
| Guardián | [Tolvas](antes-guardian.png) | [Tolvas](ahora-guardian.png) | Se conserva la lectura de la pasarela. El movimiento se comprobó por separado. |
| Ascenso | [Cámara](antes-ascenso.png) | [Cámara](ahora-ascenso.png) | Los dos nuevos enemigos ocupan alturas y lados distintos. El arranque central queda libre. |
| Rescate a los 5,6 s | [Abrazo](antes-historia.png) | [Reencuentro](ahora-historia.png) | La mancha de Manchita sigue a la derecha de la imagen. El abrazo pasa a los 6,2 s. |
| Victoria | [Resumen](antes-rescate.png) | [Celebración](ahora-rescate.png) | El total destaca por encima de la última sala. En [vertical](ahora-rescate-movil.png) la tarjeta se desplaza bajo el tablero para evitar recortes. |
| Medallas | [Tabla](antes-medallas.png) | [Vitrina](ahora-medallas.png) | En escritorio quedan a la vista los dos mundos. En [móvil](ahora-medallas-movil.png) se apilan con el detalle accesible por pulsación. |
| Manual | [Texto](antes-manual.png) | [Lecciones](ahora-manual.png) | La acción y las teclas preceden a los detalles. [Vista vertical](ahora-manual-movil.png). |

## Comprobaciones y límites

- Pasó `node tests/referencia.cjs` en Chrome con perfil temporal. Incluye las seis configuraciones de vidas, tres modalidades, umbrales múltiples, repetición de estados, cambio de sala, prueba de refuerzos, pausa, reinicio, guardado y cierres simulados.
- En dos perfiles LAN del mismo PC se sincronizaron apertura, omisión, tres premios al pasar de 9.999 a 30.000, pausa, impulso de J2 y rescate. La primera pulsación enviada antes de que J2 recibiera la reanudación fue ignorada. Tras esperar el estado de juego en ambos perfiles pasó la prueba.
- Se comprobó el cambio de lección táctil emulado, el foco de medallas por mando simulado y el acceso desde el manual a la carambola. En la revisión se corrigió la actualización del detalle de medalla en ventanas sin foco.
- Con 15 disparos y dos impulsos se tomaron 24 tiempos de dibujo por opción en Chrome sin interfaz. Valor central superior en ms antes → ahora, WebGL 3,0 → 2,9, Canvas 2D 0,8 → 1,1 y ligero 0,7 → 1,4. Se dibujó con movimiento reducido. Repetir las mediciones en hardware real, especialmente en ligero. Estas muestras no miden FPS sostenidos.
- Quedan la campaña completa por modalidad, ascensos sin bloqueos ni daño inevitable, frecuencia de 1-UP, audio, mando y táctil físicos, rendimiento sostenido y LAN entre dispositivos. Se conserva la condición de aprendizaje de P27 y la revisión física de arte anterior.
