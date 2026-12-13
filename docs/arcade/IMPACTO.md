# Arcade Impact · Revisión del 13 de diciembre de 2026

[Base en GitHub](https://github.com/danielolave1999/bubble-bots/commit/6f9276029daea24453bad2509377d2f109f7efd3) · P38–P42 y A15–A25 son locales. Se conservaron las resistencias de 14 y 20 y la caducidad de 2 segundos. El respaldo reproduce también la prueba antigua de sobrecarga con sus expectativas de 4 y 5. La prueba local exige media capacidad y comprueba los valores del jugador.

## Duelos antes y después

Chrome, perfiles temporales, 60 pasos por segundo. Cada técnico comienza sobre la pasarela a unos 100 px del guardián. Se mantiene Disparar y se aproxima al lanzador al capturar. Tiempo en segundos hasta captura y hasta desaparición tras lanzamiento. Daño medido en vidas perdidas por el equipo. Estos casos aislados excluyen el ascenso y los demás enemigos.

| Guardián | Equipo | Captura | Total | Ataques | Daño |
|---|---|---|---|---|---|
| Pistón | Daniel | 3,35 → 4,52 | 6,45 → 7,45 | 0 → 1 | 0 → 0 |
| Pistón | Daniela | 3,33 → 4,53 | 6,43 → 7,42 | 0 → 1 | 0 → 0 |
| Pistón | Ambos | 1,65 → 1,68 | 4,70 → 4,70 | 0 → 0 | 0 → 0 |
| Espora | Daniel | 4,95 → 5,10 | 7,87 → 7,87 | 0 → 1 | 0 → 1 |
| Espora | Daniela | 4,93 → 5,07 | 7,85 → 7,83 | 0 → 1 | 0 → 1 |
| Espora | Ambos | 2,45 → 2,52 | 5,37 → 5,37 | 0 → 1 | 0 → 1 |

Los impactos parciales ya no anulan continuamente la anticipación de un guardián. Pistón evita acercarse caminando a menos de 74 px en la misma pasarela. La embestida avisada recorre hasta 91 px. Se conserva la captura rápida por fuego conjunto en un caso. Doña Espora conserva el abanico y puede alternarlo con una nube interceptable de 76 × 42 px durante 1,2 s. Probar especialmente si el jugador interpreta la retirada y encuentra espacio para esquivar.

## Frenesí

A los 48 s de combate de la sala, la patrulla básica pasa de 81 a 110 px/s, también para el saltador cuando usa esa patrulla. La torreta pasa de 248 a 305 px/s y de 3 a 2 s de recarga. Las ondas de Pistón pasan de 221 a 270 px/s. Semilla, planta, caracol y hongo descuentan su temporizador de ataque a ritmo ×1,3. Se conservan daño, resistencia y tiempos de recuperación. Sin cambio directo para Doña Espora, escudos o jefes. El reloj continúa entre tramos y vuelve a cero al cargar otra sala.

## Comparativas preparadas en Chrome

Se forzaron posiciones, métricas y tiempos para comparar la misma composición. Los números ilustran estados de prueba.

| Escena | Base | Local | Lectura |
|---|---|---|---|
| vida | [Antes](base-vida.png) | [Después](impacto-vida.png) | Dos avisos personales separados por destinatario. |
| frenesi | [Antes](base-frenesi.png) | [Después](impacto-frenesi.png) | Se elevó el mensaje para dejar visible la preparación de Pistón. |
| premios | [Antes](base-premios.png) | [Después](impacto-premios.png) | Reloj y total de la fase separados del +400 agrupado. |
| piston | [Antes](base-piston.png) | [Después](impacto-piston.png) | La placa marca el frente protegido. |
| espora | [Antes](base-espora.png) | [Después](impacto-espora.png) | El marco de la nube delimita el apoyo afectado. |
| derrota | [Antes](base-derrota.png) | [Después](impacto-derrota.png) | Total destacado sin medallas ni premios de victoria. |
| resultado | [Antes](base-resultado.png) | [Después](impacto-resultado.png) | Retrato y resultado del rescate preservados. |

[Victoria vertical a 390 px](impacto-vertical.png). Se comprobó dibujo en WebGL, 2D, ligero y movimiento reducido. Pasó la referencia de navegador por parche. En LAN con dos perfiles de Chrome en el mismo PC se comprobaron tres vidas por cruce múltiple, pausa, impulso de J2, Frenesí, BONUS y victoria.

Pendientes de validación jugando en equipo y en solitario las seis ubicaciones de guardianes, legibilidad durante cadenas y avisos simultáneos, comparación auditiva del 1-UP de cinco notas, rendimiento sostenido, mando, teléfono y dos equipos físicos. La prueba de aprendizaje de P27 sigue abierta.
