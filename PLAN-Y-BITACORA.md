# Bubble Bots · Plan de parches y bitácora

**Último hito** · MOB12a · Referencia local superada

**Siguiente** · U01 y validación física móvil. P27 pendiente de prueba de aprendizaje.

**Jugabilidad** · P28–P37 respaldados en GitHub. [Arcade Impact local](docs/arcade/IMPACTO.md). [Resultados y comparativas](docs/arcade/REVISION.md). P27 sigue pendiente de la prueba de aprendizaje de fase 6.

**Respaldo anterior a P22** · [GitHub · 84ef913](https://github.com/danielolave1999/bubble-bots/commit/84ef9135acc95652c9a003a7608433fc2073d411). V01 y V02, 44 archivos comprobados.

**Respaldo anterior a V01** · [GitHub · c1c7ac4](https://github.com/danielolave1999/bubble-bots/commit/c1c7ac4f0dc83ff3fd0f39cf08926daccfafda5e). Se verificaron los 43 archivos antes de modificar el diseño.

## Cómo avanzar

1. Revisar el código y reproducir el caso. Para la secuencia autorizada desde P23, avanzar parche a parche tras probar y registrar cada uno. Respetar las condiciones de cada fase. Publicar en GitHub solo con autorización.
2. Guardar una copia recuperable de los archivos afectados antes de editarlos. Conservar los datos del jugador y usar un perfil de prueba para ensayar cambios de guardado.
3. Aplicar un cambio acotado. Mantener el motor, el arte, los controles y las modalidades existentes. Los ajustes de diseño son experimentos hasta compararlos jugando.
4. Ejecutar la prueba de la fila y la comprobación básica de abajo. Si falta una prueba necesaria, marcar «Por validar» y decir cuál. Si hay una regresión, corregirla o revertir el cambio antes de avanzar.
5. Actualizar el estado de la fila, el encabezado y una línea de la bitácora. Cerrar como «Verificado» solo con resultados observados. Si se descarta un experimento, registrar el motivo.

**Comprobación básica** · Arrancar, mover, saltar, capturar, lanzar, pausar, continuar y reiniciar. Probar en solitario y cooperativo local. Si cambia la simulación, la entrada o el estado compartido, verificar también con anfitrión e invitado LAN. Repetir el caso del parche anterior cuando se toque el mismo sistema.

## 1 · Proteger la partida

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P01 | Verificado | Preparar pruebas repetibles de la auditoría y registrar una partida de referencia en navegador. | Cargar las 12 salas, reproducir el reinicio en pausa, medir salto a 30/60/120/144 Hz y confirmar 300 puntos por dos impactos sin pase. Separar simulación de juego real. |
| P02 | Verificado | Evitar que cambiar ajustes durante la pausa descarte la partida. | Con puntos y energía acumulados, abrir el menú y probar nivel, práctica, vidas y personaje. Al continuar se conservan sala, posiciones, vidas, energía y puntos. Sonido y gráficos siguen disponibles. |
| P03 | Verificado | Aclarar campaña, inicio libre y práctica en el menú. Mantener el acceso directo a las 12 salas. | Con un perfil nuevo, comprobar qué desbloquea completar Fábrica y que practicar o elegir una sala no se confunda con completar la campaña. |
| P04 | Verificado | Separar récords según modalidad, inicio y vidas. Preservar los antiguos sin atribuirles condiciones desconocidas. | Probar 3 vidas, infinitas, inicio avanzado, solo y cooperativo. Recargar el navegador. Los récords anteriores siguen consultables y práctica no escribe medallas ni récords. |

## 2 · Afinar el control

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P05 | Verificado | Estabilizar la simulación tomando como referencia el movimiento actual a 60 Hz. | Repetir P01 con las mismas entradas. Objetivo de diferencia máxima de 1 px en altura simulada. Verificar cintas, ascensores, impulso, temporizadores, pausas y una sola acción por pulsación. |
| P06 | Verificado | Aprovechar el salto pulsado justo antes de aterrizar. | Probar inicialmente 100 ms. Una pulsación dentro del margen produce un salto, una expirada no lo produce. Conservar el rebote sobre burbujas sin doble salto. |
| P07 | Verificado | Probar un margen de salto al salir caminando de un borde. | Ensayar 80 ms y comparar con P06. Excluir descenso voluntario, salto ya consumido y rebote. Confirmar que no permite saltar dos veces. |
| P08 | Verificado | Revisar colisiones y corregir únicamente casos reproducidos. | Probar esquinas, techos, rampas, plataformas móviles y proyectiles rápidos desde ambos lados. Registrar sala, posición y acción de cada fallo. |

## 3 · Mejorar la sensación de juego

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P09 | Por validar | Distinguir impacto parcial, captura completa y lanzamiento mediante animación y sonido. | En Cintas de carga, identificar los tres resultados con sonido y en silencio. Mantener visibles las amenazas y respetar movimiento reducido. |
| P10 | Descartado | Probar una pausa de impacto breve solo en golpes destacados. | Comparar con el efecto desactivado en una cadena y un jefe. Descartarlo si acumula pausas, pierde entradas, altera medallas o interrumpe al compañero. |
| P11 | Por validar | Diferenciar aterrizaje, daño y fin de invulnerabilidad. | Distinguir caída corta y larga, comprobar los 1,5 s de protección y verificar que el efecto no oculta al personaje. |
| P12 | Verificado | Mejorar la lectura de cadenas, pases y último enemigo. | Comparar cadenas de 2, 3 y 5 impactos. Dos impactos valen 300 o 600 con pase desde el inicio, sin contar premios. Comprobar transición a premios. |

## 4 · Equilibrar combate y campaña

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P13 | Verificado | Reproducir con controles normales la obtención repetida de puntos por refuerzos. Si se confirma, limitar la recompensa por fase. | Mantener ambos jefes sin daño durante varios ciclos. Debe seguir llegando munición y dejar de crecer indefinidamente la puntuación por refuerzos y sus premios. |
| P14 | Verificado | Comparar ambos técnicos antes de ajustar habilidades o sobrecarga. | Repetir las mismas salas con cada uno y registrar tiempo, daño, cadenas y uso de habilidad. Documentar diferencias y conservar las especialidades. |
| P15 | Por validar | Revisar anticipación y recuperación de ataques enemigos y de jefes. | Comprobar escudos, torretas, esporas, guardianes y ambas fases de cada jefe. Identificar el aviso, la evasión posible y la ventana de respuesta. |
| P16 | Por validar | Revisar rutas, retos y alerta de 48 s sala por sala. | Completar las 12 salas en solo y cooperativo. Registrar tiempos, muertes, retos, rescates y reunión en ascensos. Dividir los ajustes necesarios por sala en parches separados. |

## 5 · Pulido y validación

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P17 | Por validar | Revisar HUD, indicaciones por dispositivo y accesibilidad. | Probar teclado compartido, mando y táctil. Leer vidas, energía y amenazas en combate intenso, con gráficos normales y ligeros. |
| P18 | Por validar | Revisar mezcla de audio y preferencias. | Comparar cadenas, jefes y premios. Verificar silencios independientes, pausa y preferencias al recargar. |
| P19 | Por validar | Medir rendimiento y optimizar solo los costes demostrados. | Comparar tiempos de fotograma y memoria antes y después en una misma escena con muchas burbujas. Probar WebGL, alternativa 2D y modo ligero. |
| P20 | Por validar | Medir respuesta LAN y corregir problemas reproducidos. | Usar dos equipos o PC y teléfono. Medir demora y tráfico. Probar desconexión, pausa, reconexión, cambio de sala y jefe. |
| P21 | Por validar | Validar la versión completa y documentar pendientes. | Terminar campaña, repetir práctica, comprobar derrota, victoria, medallas y carga de datos anteriores. Registrar resultados por modalidad y dispositivo. |

Las propuestas de nuevos mundos y habilidades quedan para después de P21. Si aparece un fallo que bloquea la partida, intercalar una corrección con sufijo, por ejemplo P05a, sin renumerar el resto.

## 6 · Aprendizaje y dominio

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P22 · D01 | Por validar | Un ejercicio de práctica repetible con una burbuja y dos objetivos. | Pruebas de lógica superadas. Observar si jugadores nuevos logran dos impactos sin ayuda, entienden el fallo, repiten voluntariamente y coordinan un pase en dos equipos. |
| P23 | Verificado | D15 · Marcar la captura que se lanzará sin modificar la selección actual. | Tres capturas cercanas en solitario, cooperativo y LAN local. El invitado lanzó la burbuja seleccionada para J2. |
| P24 | Por validar | D13 · Adaptar la indicación de lanzamiento al dispositivo. | Teclas reasignadas, mando y táctil por jugador. |
| P25 | Verificado | D01 · Añadir ejercicios de rebote y altura. | Éxito y fallo en ambos ejercicios, repetición, salida y guardado intacto. |
| P26 | Verificado | D04 · Primera jugada avanzada opcional. | Comprobar que la condición exige dos capturas activadas y conserva el reto original. |

### Prueba de aprendizaje antes de P27

En **Menú → Partida → Nivel inicial → Jugadas de maestro**, elegir una técnica que el jugador no usara a propósito. Dejar que pruebe con las instrucciones en pantalla. Tras conseguirla, pulsar **Repetir jugada** y comprobar si puede explicar y repetir la maniobra sin ayuda externa.

| Técnica | Jugador y dispositivo | Qué entendió tras fallar | ¿La repitió a propósito? |
|---|---|---|---|
| Carambola o pase | Pendiente | — | — |
| Rebote de pared | Pendiente | — | — |
| Salto magnético | Pendiente | — | — |

La fase 7 comienza cuando haya evidencia de aprendizaje en al menos una técnica. Si la indicación confunde, corregir primero ese ejercicio. Quedan además las pruebas de mando, pantalla táctil y dos equipos físicos.

## 7 · Propiedades de leas burbujas

| Parche | Estado | Cambio previsto | Cómo comprobarlo |
|---|---|---|---|
| P27 | Pendiente | Probar en una sala aislada si una captura de saltador permite elevar la cadena. | Comparar con una captura normal, repetir el salto y comprobar que la campaña sigue intacta. |

## Arte e historia · línea independiente de jugabilidad

Consultar [dirección artística](ART_DIRECTION.md), [guion visual](STORYBOARD.md) y [comparativas](docs/arte/REVISION.md). Cada fila se prueba y registra por separado. «Por validar» indica que queda alguna prueba física o de experiencia de juego. Ver el resultado técnico y la prueba restante en cada entrada.

| Parche | Estado | Entrega y comprobación |
|---|---|---|
| A01 | Verificado | Inventario y referencias de las pantallas anteriores al rediseño. |
| A02 | Por validar | Tipografía y componentes comunes. Español, foco, contraste, adaptación y carga local. |
| A03 | Por validar | Portada y menú vivos. Conservar composición y misión, limitar movimiento. |
| A04 | Por validar | Selección de técnicos, modo y sala. Respetar bloqueo de etapa y ejercicios. |
| A05 | Por validar | Ajustes, pausa y LAN. Probar roles, cancelación, reconexión y controles. |
| A06 | Por validar | HUD y avisos. Probar J2, combos, jefes y zonas concurridas. |
| A07 | Por validar | Resultados, medallas y récords. Comparar valores y guardado. |
| A08 | Por validar | Transiciones de burbujas. Revisar tiempos y movimiento reducido. |
| C01 | Por validar | Storyboard de las 12 salas. Separar canon y propuestas. |
| C02 | Por validar | Diálogo y retratos. Avanzar y omitir con los tres tipos de entrada. |
| C03 | Por validar | Secuencias. Congelar simulación y comparar omisión, pausa y LAN. |
| C04 | Por validar | Introducción. Mantener reintentos rápidos y práctica directa. |
| C05 | Por validar | Paso entre mundos. Conservar vidas, energía y desbloqueo. |
| C06 | Por validar | Presentaciones de jefes y guardianes. Mantener patrones y estadísticas. |
| C07 | Por validar | Pistas de Manchita. Comprobar continuidad, silueta y señales sin sonido. |
| C08 | Por validar | Rescate. Verificar mancha, reencuentro y una sola recompensa. |
| C09 | Por validar | Epílogo, créditos y álbum. Repetir sin alterar progreso. |
| C10 | Por validar | Gestos de los protagonistas. Comparar poses y colisiones. |
| A09 | Por validar | Integración sonora. Probar mezcla, silencio y motivo de Manchita. |
| A10 | Por validar | Revisión integral en ambos mundos, todos los modos y equipos físicos. |

## Refinamiento arcade · línea independiente de P27

Secuencia aprobada. [Respaldo previo · a908c41](https://github.com/danielolave1999/bubble-bots/commit/a908c411abb4f677333624aea39cc6e938008fb2) con 128 archivos cotejados. [Referencia, riesgos y criterios de aceptación](docs/REFINAMIENTO.md).

| Parche | Estado | Objetivo |
|---|---|---|
| P28 | Por validar | Una vida por cada 10.000 puntos del equipo. |
| P29 | Por validar | Igualar la captura del escudo amarillo con un uso. |
| P30 | Por validar | Distinguir el disparo especial de Daniel. |
| P31 | Por validar | Mostrar los impactos del pulso de Daniela. |
| P32 | Por validar | Verificar los límites de protección del impulso. |
| P33 | Por validar | Estela durante el desplazamiento. |
| P34 | Por validar | Resistencia de Pistón Chueco y Doña Espora. |
| P35 | Por validar | Movilidad diferenciada de guardianes. |
| P36 | Por validar | Distribuir refuerzos en cuatro ascensos. |
| C11 | Por validar | Ampliar los momentos narrativos principales. |
| A11 | Por validar | Celebración del rescate y resultados. |
| A12 | Por validar | Vitrina de medallas por mundo. |
| A13 | Por validar | Manual con demostraciones y práctica. |
| A14 | Por validar | Revisar la lectura de las demás pantallas. |
| P37 | Por validar | Comparar el balance conjunto y documentar pendientes. |

## Arcade Impact · 13 de diciembre de 2026

[Base 6f92760](https://github.com/danielolave1999/bubble-bots/commit/6f9276029daea24453bad2509377d2f109f7efd3) · 149 archivos verificados. Se conservan las pruebas físicas y de aprendizaje pendientes.

| Parche | Estado | Objetivo |
|---|---|---|
| P38 | Por validar | Frenesí y referencia local |
| P39 | Por validar | Pistón Chueco |
| P40 | Por validar | Doña Espora |
| P41 | Por validar | Duelos y balance |
| A15 | Por validar | Prioridades de avisos |
| A16 | Por validar | Vida sobre el técnico |
| A17 | Por validar | Sonido de vida |
| A18 | Por validar | Sobrecarga disponible |
| A19 | Por validar | Iconos del HUD |
| A20 | Por validar | Mensajes centrales |
| A21 | Por validar | BONUS |
| A22 | Por validar | Modo Frenesí |
| A23 | Por validar | Indicadores de combate |
| A24 | Por validar | Premios flotantes |
| A25 | Por validar | Resultados |
| P42 | Por validar | Revisión integral |

## Experiencia móvil y expansión

Primera entrega · MOB01–12, opción A. Verificar en teléfono antes de ajustar ergonomía. Después U01 y U05 (arquitectura y progreso), M01–04 (Manchita), E01–04 y M05 (muestra del bosque), M06/M08/M09 (protección y cooperativo), U02–04 y U06 (selección). MOB13–21 cubre ajustes, editor, zurdos, vibración, mando, escenas, rendimiento, instalación y validación. M07/M10 y E05–10 quedan para después de probar la muestra.

## Repetir la prueba local

Ejecutar `node tests/referencia.cjs` desde la raíz con Node 22 y Chrome o Edge. En este PC también funciona `& "$env:TEMP\bubble-bots-node.exe" tests/referencia.cjs` en PowerShell. Usa un perfil temporal. El guion simula el tiempo y las entradas en el navegador y comprueba el menú. Desde P02 exige que la pausa conserve la partida. La prueba LAN se realiza por separado.

## Bitácora breve

| Fecha | Parche | Cambio y comprobación | Pendiente |
|---|---|---|---|
| 2026-12-12 | P00 | Auditoría y plan. Se simularon 12 salas durante 60 s cada una con personaje inmóvil. Salto medido entre 124,22 y 131,84 px. Se reprodujo el reinicio desde pausa. Sin cambios en el juego. | P01 · Referencia en navegador y pruebas repetibles. |
| 2026-12-12 | P01 | Chrome automatizado, 12 salas × 60 s simulados. Saltos de 124,22 / 129,00 / 131,44 / 131,84 px a 30 / 60 / 120 / 144 Hz. En solo y cooperativo, cadena ×2 de 300 puntos y reinicio a 0 al cambiar práctica en pausa. | P02 · Evitar el reinicio accidental. |
| 2026-12-12 | P02 | Ajustes de partida bloqueados en pausa. Cancelar conserva el progreso y confirmar permite configurar otra partida. Verificado en Chrome en solo, cooperativo local y LAN con dos instancias en el mismo PC. | P03 · Aclarar modalidades. En P20 revisar la suspensión del anfitrión en pestaña de fondo. |
| 2026-12-12 | P03 | Chrome con perfil nuevo. Las 12 salas permiten inicio libre con medallas. Práctica sin guardado. Solo campaña desbloqueó Invernadero al simular los cierres de Fábrica sin combates. Modalidades sincronizadas en dos instancias locales por LAN. | P04 · Separar récords y preservar los anteriores. |
| 2026-12-12 | P04 | Chrome verificó cinco combinaciones, recarga y consulta del histórico en Medallas. | P05 · Simulación fija |
| 2026-12-12 | P05 | 60 pasos/s. Chrome midió 128,92–129 px. Reloj e impulso comprobados en Cintas y Montacargas, pausa LAN correcta. | P06 · Salto anticipado |
| 2026-12-12 | P06 | Chrome verificó salto anticipado, pulsación vencida y rebote independiente. LAN comprobada con P07. | P07 · Salto en bordes |
| 2026-12-12 | P07 | 80 ms al salir caminando. Chrome comprobó caducidad y ausencia de doble salto. Regresión LAN P06 y P07 correcta. | P08 · Colisiones |
| 2026-12-12 | P08 | Muro y rampa en ambos sentidos, techo del Capataz y elevador en ambas direcciones sin fallo. Se conservan las físicas. | P09 · Captura y lanzamiento |
| 2026-12-12 | P09 | Aro de captura y flecha de lanzamiento dibujados en Chrome. Falta valorar legibilidad y sonido en Cintas. | P10 · Pausa de impacto |
| 2026-12-12 | P10 | Omitir dos pasos en salas 1 y 6 redujo el avance de J2 en 9,07 px y el tiempo de medalla en 33 ms. No se aplica. | P11 · Daño y aterrizaje |
| 2026-12-12 | P11 | Verificados daño, escudo de 1,5 s y dos intensidades. Falta valorar lectura visual. | P12 · Cadenas y pases |
| 2026-12-12 | P12 | Chrome verificó 300 y 600 puntos con dos impactos, cinco impactos y resumen en premios. | P13 · Refuerzos |
| 2026-12-12 | P13 | Cuatro refuerzos premiados por fase. En 60 s sin daño al jefe, de 550 y 600 a 250 estables en ambos. Segunda fase renueva el cupo. | P14 · Comparar técnicos |
| 2026-12-12 | P14 | 30 s por técnico y sala. Capturas J1/J2 en Línea 9/5, Cintas 4/5 y Semilleros 3/4. Posiciones distintas, sin ajustar atributos. | P15 · Avisos de ataques |
| 2026-12-12 | P15 | Cinco avisos y ambas fases de los dos jefes comprobados. Barra de tiempo vulnerable. Falta valoración de evasión en partida. | P16 · Rutas y ascensos |
| 2026-12-12 | P16 | Se simularon cierres de las 12 salas en dos modos, rescate y reunión. Faltan recorridos jugados, tiempos, muertes y retos. Se conserva alerta de 48 s. | P17 · Indicaciones de dispositivo |
| 2026-12-12 | P17 | HUD según último dispositivo. Textos probados con estados simulados. Faltan mando y teléfono físicos. | P18 · Audio |
| 2026-12-12 | P18 | Música y efectos persisten por separado tras recarga. Falta escucha de la mezcla. | P19 · Mediciones gráficas |
| 2026-12-12 | P19 | 24 dibujos por modo, 15 burbujas. Medianas WebGL 2,8 ms, 2D 0,9 y ligero 1,3. Heap JS puntual 4,1/4,8/5,3 MB. Sin evidencia para optimizar. Falta FPS sostenido. | P20 · Red local |
| 2026-12-12 | P20 | Dos instancias Chrome locales. Cambio real de pestaña pausó al invitado y permitió continuar. 32 estados, 194218 bytes. Faltan dos equipos y reconexión Wi-Fi. | P21 · Validación final |
| 2026-12-12 | P21 | En Chrome pasaron transiciones simuladas de 12 salas, victoria, medallas, reinicio, derrota y recarga en perfil temporal. | Falta campaña jugada en ambos modos, escucha, rendimiento sostenido y dispositivos físicos. |
| 2026-12-12 | V01 | Portada con técnicos originales, título pixelado, retratos, barras de energía, luces y menú de pausa. Chrome dibujó las 12 portadas y salas. Revisadas capturas de Fábrica, Invernadero y móvil emulado. LAN correcta en dos instancias locales. | Validar en teléfono físico y durante combate intenso. Rediseño local. |
| 2026-12-12 | V02 | Daniel y Daniela aparecen por nombre en portada, controles, selección y marcador. Manchita tiene una sola mancha amarilla a la derecha de la imagen en portada y las tres viñetas. Misión visible durante la partida y desenlace personalizado. | Validar en teléfono físico. Cambios locales. |
| 2026-12-12 | P22 | Respaldadas V01 y V02 en GitHub. Ejercicio en Nivel inicial. Chrome automatizado, 10 intentos por modalidad con Daniel, Daniela y cooperativo. Sin escrituras en el guardado. LAN en un PC con pase de 600 puntos, pausa y repetición. | Validación humana y LAN física. P22 local. |
| 2026-12-12 | P23 | Marcas y flecha reutilizan nearbyBubble. Chrome probó 3 capturas, ambas orientaciones y los tres modos. Pendiente lectura en LAN. | P24 · Ayuda por dispositivo |
| 2026-12-12 | P24 | Chrome comprobó tecla modificada, mando, desconexión y táctil simulados. Faltan dispositivos físicos. | P25 · Rebote y altura |
| 2026-12-12 | P25 | 18 intentos en Chrome, fallo y dos éxitos por ejercicio y modalidad. Guardado intacto. Dos perfiles LAN locales sincronizaron las tres jugadas y la selección de ambos jugadores. | P26 · Doble relevo |
| 2026-12-12 | P26 | Activación de dos capturas con una cadena en Línea de montaje. Chrome verificó los tres modos, reinicio, 300 puntos y reto original independiente. Invitado LAN sincronizado en el mismo PC. Guía actualizada. | P27 · Prototipo de saltador tras validar aprendizaje |
| 2026-12-12 | Revisión P23–P26 | Verificado el lanzamiento de J2 entre tres capturas por LAN local. Revisadas las marcas y Dos pisos en escritorio y con pantalla táctil emulada de 740 × 360. Daniel indicó que todavía no han probado las jugadas. | Registrar la primera técnica aprendida y repetida. |
| 2026-12-13 | A01 | Respaldo local de 45 archivos. Inventario de 17 imágenes, 11 capturas en docs/arte y plan artístico. Referencia y dos perfiles LAN en Chrome correctos. | A02 · Tipografía y componentes |
| 2026-12-13 | A02 | Pixelify Sans local, marcos, biseles, foco y selector. Revisadas capturas de escritorio y móvil emulado. Referencia y LAN local correctas. Pendiente lectura en dispositivos físicos. | A03 · Portada y menú |
| 2026-12-13 | A03 | Manchita en la cabecera sobre el paisaje de etapa. Burbujas decorativas independientes, placas de nombres y arranque lateral táctil de 44 px en horizontal. Capturas a 1280, 740, 568 y 390 px. Referencia y LAN local correctas. Pendiente teléfono físico. | A04 · Equipo y recorrido |
| 2026-12-13 | A04 | Selección ilustrada, sala y posición de etapa. Chrome verificó fuente, tres modos, jugadas, pausa y guardado. En LAN local J2 vio la misma sala y obtuvo 600 puntos con pase. Pendiente prueba en dos equipos. | A05 · Pausa, ajustes y LAN |
| 2026-12-13 | A05 | Pestaña Red, estados de sonido y confirmación propia. Chrome verificó seis secciones, modo ligero, abandono y cancelación. Se corrigió el cierre doble con Esc. Dos perfiles LAN conservaron pausa y puntos. Pendiente mando físico y reconexión entre equipos. | A06 · Marcador y avisos |
| 2026-12-13 | A06 | Marcadores arcade, barras segmentadas y avisos con topes de color. Revisados Línea de montaje, Raíz Madre y Dos pisos en Chrome. Referencia y pase LAN correctos. Falta comprobar lectura y rendimiento en móvil físico. | A07 · Resultados y medallas |
| 2026-12-13 | A07 | Resultado con retrato en campaña, total de medallas y aviso de récord. Se probaron marca nueva, empate, histórico, recarga y LAN local. Revisada derrota a 390 px y vitrina a 960 px. Pendiente teléfono físico. | A08 · Cortinilla de burbujas |
| 2026-12-13 | A08 | Las viñetas usan burbujas turquesas y rosadas sin añadir tiempo. Revisadas capturas del mismo instante en Chrome, modo ligero y movimiento reducido. Referencia y LAN local correctas. Pendiente fluidez en móvil y omisión de escenas en C03. | C01 · Storyboard de campaña |
| 2026-12-13 | C01 | STORYBOARD.md reúne 19 momentos, reparto, audio, modos y recursos. Cotejadas las 12 salas con levels.js. Mismo ejecutable validado en A08. Pendiente evaluar tono y ritmo jugando. | C02 · Diálogos y retratos |
| 2026-12-13 | C02 | Las tres viñetas integran nombre, retrato y texto breve. Capturas de los tres paneles, referencia y cooperativo LAN local correctos. Pendiente lectura en teléfono y valoración del tono. | C03 · Control de escenas |
| 2026-12-13 | C03 | Reloj de combate aislado. Chrome comparó pausa y reproducción, Enter y botón Omitir con los dos técnicos y el equipo. Cierre único y datos intactos. En LAN el anfitrión omitió y J2 retomó la partida. Pendiente Select físico y táctil real. | C04 · Introducción al rescate |
| 2026-12-13 | C04 | Apertura de 9,8 s con poses, burbuja, compuerta y primera viñeta. Usa el retrato de Manchita. Reintentos sin introducción. Subtítulos táctiles compactos revisados a 740 px. Pruebas locales y LAN correctas. Falta valoración humana. | C05 · Puerta del Invernadero |
| 2026-12-13 | C05 | Tras el Capataz se abre la compuerta hacia Semilleros. Entrada directa sin repetir la puerta. Chrome verificó cambio de sala, vidas, energía y puntos, además de referencia y LAN local. Pendiente reconexión física. | C06 · Presentación de jefes |
| 2026-12-13 | C06 | Entradas ilustradas del Capataz y Raíz Madre. Los guardianes aparecen en la transición hacia sus salas. Conservadas las duraciones y estadísticas. Referencia y LAN local correctas. Pendiente lectura durante partida real. | C07 · Pistas de Manchita |
| 2026-12-13 | C07 | Huellas doradas en seis fondos de campaña y retrato tras el cristal en el Dosel. Sin objetos ni colisiones nuevas. Revisada cinta con gráficos ligeros, referencia y LAN. Falta observar si los jugadores reconocen las pistas. | C08 · Reencuentro |
| 2026-12-13 | C08 | Daniel y Daniela corren al encuentro del retrato de Manchita y termina en el abrazo ilustrado original. Verificados reproducción, omisión, medallas y LAN local. Pendiente valoración del ritmo. Manchita aún no tiene sprite de carrera. | C09 · Epílogo y álbum |
| 2026-12-13 | C09 | Vuelta al taller y créditos en Manual. Reproducción silenciosa local de los tres capítulos. Chrome comprobó que no varían reloj, puntos, actores ni almacenamiento. Pruebas generales y LAN correctas. Pendiente prueba táctil real. | C10 · Gestos de los protagonistas |
| 2026-12-13 | C10 | Poses alternadas de reposo, acción y celebración en portada, taller y rescate. Reutilización de la hoja arcade. Pruebas de movimiento y LAN correctas. Pendiente opinión sobre el ritmo. | A09 · Sonido de interfaz y rescate |
| 2026-12-13 | A09 | Tres notas del tema de historia en las pistas narrativas. Pulsación local para pestañas y equipo. Chrome registró 392, 523 y 659 Hz y silencio con efectos desactivados. Referencia y LAN local correctas. Pendiente escucha en altavoces y audífonos. | A10 · Revisión integral |
| 2026-12-13 | A10 | Pruebas de referencia, seis pestañas en siete tamaños, pantalla completa, mando simulado, álbum y reconexión de J2 durante la historia en un PC. [Capturas y resultados](docs/arte/REVISION.md). | Pruebas físicas, valoración del ritmo y aprendizaje de una técnica antes de P27. |
| 2026-12-13 | Plan arcade | Daniel completó la campaña con unos 27.000 puntos. Respaldo local de 127 archivos verificado con SHA-256. Referencia y pruebas temporales en Chrome sobre escudo, vidas, impulso y guardianes. Sin cambios de juego. | Aprobación de la secuencia. P27 sigue pendiente. |
| 2026-12-13 | P28 | 1-UP compartido, excedente entre salas y máximo de 20 intercepciones puntuadas por sala. Referencia y umbrales en Chrome. | P29 |
| 2026-12-13 | P29 | Pulso de Daniela captura el escudo más cercano. Segundo escudo con 1 de 2 y jefe intacto. | P30 |
| 2026-12-13 | P30 | Corona turquesa, destello y estela exclusivos del tiro cargado. Colisión de 22 px. | P31 |
| 2026-12-13 | P31 | Anillo rosa de impacto parcial y blanco de captura durante 0,24 s. Sin pausa. | P32 |
| 2026-12-13 | P32 | Pulsación real simulada en ambos técnicos. Once pasos protegidos y daño al terminar sobre Pistón. | P33 |
| 2026-12-13 | P33 | Dos siluetas con posiciones reales, trazos en ligero y contorno en movimiento reducido. | P34 |
| 2026-12-13 | P34 | Pistón 8 y Doña 10. La sobrecarga aporta media resistencia. Capturas comprobadas. | P35 |
| 2026-12-13 | P35 | Patrulla de Pistón y retirada de Doña tras el ataque. Seis plataformas verificadas en simulación. | P36 |
| 2026-12-13 | P36 | 16 patrulleros y semillas en plataformas existentes. Metas conservadas. Rutas jugadas pendientes. | C11 |
| 2026-12-13 | C11 | Taller 11,8 s, cruce 8,2 s, jefes 3,6 s y final 16 s. Referencia de omisión y pausa. | A11 |
| 2026-12-13 | A11 | Rescate con puntuación total y premios de la última sala separados. Se conserva el estado de resultados en LAN. | A12 |
| 2026-12-13 | A12 | Dos vitrinas y 36 botones con metas, marcas y reto. Navegación por foco y mando. Histórico intacto. | A13 |
| 2026-12-13 | A13 | Nueve lecciones con sprites, controles y accesos a Jugadas de maestro desde portada. Detalles y álbum conservados. | A14 |
| 2026-12-13 | A14 | Victoria en vertical con espacio propio, salto del manual reencuadrado y aviso de vida conservado al cambiar de sala. | P37 |
| 2026-12-13 | P37 | 36 escenarios antes y después, 12 duelos aislados, Chrome y dos perfiles LAN locales. [Comparativas](docs/arcade/REVISION.md). | Campaña jugada y validación física |
| 2026-12-13 | P38 | 14 y 20 de resistencia, pérdida a los 2 s. Sin ataques en seis duelos con disparo sostenido. Frenesí a los 48 s. | P39 |
| 2026-12-13 | P39 | Guardia de 0,65 s, ondas y embestida alterna limitada a la pasarela. Captura completa interrumpe. | P40 |
| 2026-12-13 | P40 | Abanico, retirada y nube interceptable con aviso de 0,94 s. Resistencia de 20 intacta. | P41 |
| 2026-12-13 | P41 | Pistón evita caminar hacia un jugador a menos de 74 px. Los ataques mantienen su aviso. | A15 |
| 2026-12-13 | A15 | Aviso global con prioridad, caducidad y réplica en el estado LAN. | A16 |
| 2026-12-13 | A16 | Corazón y cantidad sobre el destinatario durante 1,45 s con ajuste de bordes. | A17 |
| 2026-12-13 | A17 | Variante de cinco notas para el mismo evento oneUp. Pendiente comparar por escucha. | A18 |
| 2026-12-13 | A18 | Una señal al alcanzar 100 de energía y botón local persistente. | A19 |
| 2026-12-13 | A19 | Vidas con corazón, energía con rayo e impulso con flechas y recarga. | A20 |
| 2026-12-13 | A20 | Avisos centrales con las letras de victoria. Se desplazan si hay jugadores en la franja. | A21 |
| 2026-12-13 | A21 | BONUS dorado, tiempo y premios. Se conservan los siete segundos y la victoria previa del jefe. | A22 |
| 2026-12-13 | A22 | Frenesí a los 48 s. Aviso único, proyectiles naranjas y marcas por tipo. | A23 |
| 2026-12-13 | A23 | Contador de rivales y total compartido, barra de captura ampliada y señal de recuperación. | A24 |
| 2026-12-13 | A24 | Premios cercanos agrupados por técnico y límite de 12 números. Altura corregida en ascensos. | A25 |
| 2026-12-13 | A25 | Total animado y resumen de derrota con retrato y reto. Premios reservados a victorias. | P42 |
| 2026-12-13 | P42 | Prueba local de avisos, conservación del reloj y seis duelos. [Resultados](docs/arcade/IMPACTO.md). | Validar Arcade Impact jugando |
| 2026-12-13 | P42a | Guía y pruebas usan el umbral real de 25 s. P13 compara los últimos diez segundos de dos minutos para incluir los refuerzos tardíos. Sin cambios en combate. | MOB01 |
| 2026-12-13 | MOB01 | Cabecera, fila táctil y límite de ancho reducen 844 × 390 a 529 × 268. Mantener la cámara de 1280 × 648. | MOB02 |
| 2026-12-13 | MOB02 | Elegida A entre tres propuestas. Flechas y descenso a la izquierda, arco de cinco acciones a la derecha. | MOB03 |
| 2026-12-13 | MOB03 | Modo inmersivo durante partida horizontal con puntero táctil. | MOB04 |
| 2026-12-13 | MOB04 | Escenario contenido sin recortes, con márgenes seguros y cabecera flotante. | MOB05 |
| 2026-12-13 | MOB05 | Superposición al 58 % en reposo. El espacio libre deja pasar los toques. | MOB06 |
| 2026-12-13 | MOB06 | Nueve iconos de 7 × 7 píxeles con etiquetas accesibles. | MOB07 |
| 2026-12-13 | MOB07 | Triángulo de movimiento y arco derecho, con disparo y salto mayores. | MOB08 |
| 2026-12-13 | MOB08 | Captura por dedo, desplazamiento entre flechas y limpieza de acciones al cancelar, rotar, perder foco o entrar en escena. | MOB09 |
| 2026-12-13 | MOB09 | HUD horizontal con nombre breve de sala, contadores ampliados y espacio para los controles superiores. | MOB10 |
| 2026-12-13 | MOB10 | Pausa mediante el menú existente y LAN compacta por jugador. El invitado abre el menú sin detener al anfitrión. | MOB11 |
| 2026-12-13 | MOB11 | Recarga de disparo, impulso y habilidad. Borde dorado al poder lanzar o activar Sobrecarga. | MOB12 |
| 2026-12-13 | MOB12 | Escala por lado corto y ancho disponible. En vertical se conservan botones de texto y se sugiere girar. | MOB13 |
| 2026-12-13 | MOB03–12 | Referencia de escritorio superada tras adaptar la interfaz táctil. | Validación física y U01 |
| 2026-12-13 | MOB12a | Pantalla completa disponible en Partida si el navegador la admite. Referencia con cancelación táctil, toques compartidos y puntuación de refuerzos. | U01 y validación física móvil |
| 2026-12-13 | MOB12 · Validación | [Capturas y medidas](docs/arcade/MOVIL.md). Chrome emulado en siete tamaños, rotación, cuatro dedos, pausa y LAN con dos perfiles locales. | Teléfonos físicos y U01 |
