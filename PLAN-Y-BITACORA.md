# Bubble Bots · Plan de parches y bitácora

**Último hito** · V02 — Daniel y Daniela al rescate de Manchita  
**Siguiente** · Validación jugable de P09, P11 y P15–P21 con dispositivos físicos  
**En curso** · Ninguno

**Respaldo anterior a V01** · [GitHub · c1c7ac4](https://github.com/danielolave1999/bubble-bots/commit/c1c7ac4f0dc83ff3fd0f39cf08926daccfafda5e). Se verificaron los 43 archivos antes de modificar el diseño.

## Cómo avanzar

1. Tomar el primer parche pendiente. Anotar qué se quiere corregir y reproducir el comportamiento actual. Si el problema no se reproduce, registrar las condiciones y revisar el diagnóstico.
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
