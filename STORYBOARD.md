# Bubble Bots · Guion visual de campaña

## C11 · Tiempos de montaje

El taller dura 11,8 s. La puerta ocupa 8,2 s con el cruce desde Fábrica y 4,6 s al entrar directamente. Los jefes tienen 3,6 s y las salas normales conservan 1,05 s. El cierre dura 16 s, con el abrazo a los 6,2 s y el epílogo a los 11,5 s. Estos tiempos sustituyen las estimaciones del guion.

## C01 · Continuidad

La [ilustración oficial](assets/bots-manchita.png) establece la separación entre máquinas y raíces, la búsqueda en el Invernadero y el abrazo final. Manchita es el perro de Daniel y Daniela. La mancha amarilla aparece únicamente a la derecha de la imagen vista de frente. Ver [dirección artística](ART_DIRECTION.md).

**Propuesta de enlace** · Una burbuja escapa de la mesa de trabajo. Manchita la sigue hasta una compuerta donde han crecido raíces. Un ciclo de la maquinaria separa a los tres. El Capataz protege el acceso de servicio que queda abierto al apagarlo. Las raíces proceden del Invernadero. El último obstáculo es Raíz Madre. La burbuja y la compuerta explican el recorrido sin atribuir intenciones a los enemigos. La causa, las pistas y los diálogos siguientes están en desarrollo.

## Cómo leer la tabla

En cada fila figuran el reparto, la puesta en escena, los recursos y el ritmo. D y Da significan Daniel y Daniela, M es Manchita. Las referencias a paneles corresponden al tríptico oficial, de izquierda a derecha. Cada fondo usa el encuadre de su sala en [scenery.js](src/scenery.js). Los tiempos incluyen las transiciones. La prioridad va de 1, esencial, a 3, detalle opcional.

| ID | Sala y momento | Reparto y función | Acción y texto sugerido | Música y efecto | Base existente y adición | Entrada → salida | Duración | Modo | Prioridad y dificultad |
|---|---|---|---|---|---|---|---|---|---|
| E00 | Antes de 01, taller | D, Da, M · mostrar cariño | D prueba la herramienta. M persigue una burbuja. Da sonríe. «¿Otra vez?» | Historia suave y pequeño estallido | Fábrica y técnicos. Añadir M en reposo | Luz de lámpara → burbuja | 4 s | Historia | 1 media |
| E01 | Acceso a 01 | D, Da, M · separar al equipo | La puerta cae entre M y los técnicos. D extiende la mano. «¡Manchita!» | Motor, corte musical y ladrido | Panel 1 y franja de seguridad. Añadir alarma | Burbuja → cierre | 5 s | Historia | 1 media |
| E02 | 01 · Línea de montaje | D y Da · elegir ruta | Da señala la vía de servicio. «Por la fábrica.» D recoge la herramienta. «Vamos por él.» | Historia → assembly | Ruta del tríptico y técnicos. Añadir gesto de señalar | Cierre → cortinilla | 5 s | Historia | 1 baja |
| E03 | 02 · Cintas de carga | Equipo activo · primer indicio | Una huella dorada en el lateral de la cinta, lejos del imán. | belts y dos notas | Plataformas y huella nueva | Reflejo → reposo | 1 s | Ambiente | 2 baja |
| E04 | 03 · Tolvas de fundición | Pistón Chueco · presentar al guardián | Al aparecer, el puño se atasca un instante en la placa de presentación. | furnace y golpe mecánico | Guardianes, dos poses | Placa → sala | 1 s | Ambiente | 3 baja |
| E05 | 04 · Cámara de presión | Equipo activo y M fuera de plano · reconocerlo | Un tubo devuelve un ladrido. Dos ondas en la pared acompañan el sonido. | pressure y eco | Torre industrial y ondas nuevas | Ondas → silencio | 1 s | Ambiente | 2 baja |
| E06 | 05 · Montacargas | Equipo activo · anticipar el otro mundo | Entre los remaches de la baliza crece una hoja. | elevators y crujido | Torre y vegetación del Invernadero | Ascenso → baliza | 1 s | Ambiente | 2 baja |
| E07 | 06 · Sala del capataz | Capataz y equipo activo · cerrar el paso | Luces naranjas, golpe de metal, nombre y barra. «Acceso restringido». | bossIntro y foreman | Máquinas, compuerta y rótulo de jefe | Oscuro → visor | 2 s | Jefe | 1 media |
| E08 | Tras 06 | D y Da · abrir ruta | Terminados los premios, se retira el bloqueo y entra luz verde. Da reconoce el ladrido. | Cierre industrial → historia | Fábrica y panel 2. Añadir puerta lateral | Visor apagado → apertura | 3 s | Historia | 1 media |
| E09 | 07 · Semilleros | D, Da, M · confirmar destino | M asoma tras el vidrio. «¡Ahí está!» Ambos siguen el pasillo. | Historia → seedbeds | Panel 2 y mapa existente | Apertura → burbujas | 4 s | Historia | 1 baja |
| E10 | 08 · Canales de riego | Equipo activo · seguir pista | Una huella mojada se seca sobre una tubería fuera de la corriente jugable. | channels y goteo | Fondo del invernadero y variante de huella | Gota → huella | 1 s | Ambiente | 2 baja |
| E11 | 09 · Terrazas inclinadas | Doña Espora · sorpresa | La flor de la placa estornuda y abre los ojos. | terraces y soplido | Guardianes y partículas | Pétalos → sala | 1 s | Ambiente | 3 baja |
| E12 | 10 · Cisterna | Equipo activo y M fuera de plano · proximidad | El ladrido reaparece más claro. Ondas doradas en el depósito. | cistern y ladrido | Torre del Invernadero y ondas de E05 | Eco → reflejo | 1 s | Ambiente | 2 baja |
| E13 | 11 · Dosel de esporas | Equipo activo y M · anticipar rescate | Tras el cristal del faro se ve una oreja. «¡Ya casi llegamos!» | canopy y motivo de M | Torre y recorte oficial en ventana | Destello → hojas | 2 s | Ambiente | 1 media |
| E14 | 12 · Corazón de raíces | Raíz Madre y equipo activo · último obstáculo | Las raíces cierran la salida. El bulbo se ilumina y aparece el nombre. | bossIntro y mother | Criaturas, raíces y rótulo | Raíces → barra | 3 s | Jefe | 1 media |
| E15 | Tras 12 y premios | D, Da, M · localizarlo | Las raíces se retiran. Da se inclina. «¿Manchita?» Una oreja se mueve. | Agua, silencio y respuesta | Raíces y pose de M | Luz baja → primer plano | 3 s | Historia | 1 media |
| E16 | Rescate | D, Da, M · reconocerlo | M corre hacia los dos. D se agacha. Da abre los brazos. «¡Manchita!» | Tres notas y ladrido | Añadir carrera y recepción. Alternativa con tres recortes del panel 3 | Primer plano → abrazo | 7 s | Historia | 1 alta |
| E17 | Reencuentro | D, Da, M · celebrar | La carrera termina en el panel completo. «De nuevo juntos.» Dejar respirar la imagen. | Resolución de historia | Panel 3 a color, flores existentes | Abrazo → luz cálida | 5 s | Historia | 1 baja |
| E18 | Epílogo y créditos | D, Da, M · volver a casa | M duerme entre los dos. Escapa una burbuja. M abre un ojo. Esta vez D y Da atrapan la burbuja juntos. | Variación de historia y estallido | Taller de E00, pose dormida y créditos por confirmar | Luz → créditos y resultados | 6 s | Historia | 2 media |

### Comportamiento por modo

| Modo de la fila | Solitario | Cooperativo local | LAN | Omisión y práctica |
|---|---|---|---|---|
| Historia | Los dos en la viñeta. El técnico elegido vuelve al control. | Ambos visibles. Cualquiera puede avanzar. | J1 decide y J2 recibe tiempo, paso y texto. | Omitir el bloque completo lleva al mismo destino. Práctica sin relato. |
| Ambiente | Solo el técnico activo y la pista. | La pista es común. | Usar el mismo evento de sala para ambos. | Sin pausa, sin entrada y sin recompensas. No cubrir advertencias. |
| Jefe | Técnico elegido. | Ambos técnicos. | J1 controla la entrada. | Omitible. En práctica, entrada rápida. Mantener estadísticas y primer ataque. |

## Criterios de producción

- Contar E00–E02, E08–E09 y E15–E18 como tres bloques. Evitar encadenar la misma viñeta dos veces. Al empezar directamente en el Invernadero usar solo E09. En inicio libre evitar antecedentes obligatorios.
- La primera versión puede narrarse con los tres paneles y retratos existentes. Antes de producir animaciones adicionales, cotejar poses y escalas con la hoja de técnicos y el tercer panel. La carrera requiere poses propias de Manchita. Mantener la ilustración íntegra hasta disponer de ellas.
- Acompañar el ladrido de una señal visual. Respetar sonido desactivado, movimiento reducido y gráficos ligeros. No simular destellos de peligro como decoración.
- En red, cancelar la entrada pendiente al desconectar y recuperar el estado del anfitrión al reconectar. No ejecutar recompensas en el invitado. Limpiar pulsaciones de ambos al devolver el control.
- Comparar ver, pausar, saltar y repetir con el mismo estado inicial. Verificar tiempo de sala, puntuación, vidas, energía, proyectiles, medallas, música y destino. Al omitir E15–E18 el resultado y el guardado se producen una sola vez.
