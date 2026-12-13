# Bubble Bots · Revisión artística del 13 de diciembre de 2026

## Comparativas

Las imágenes proceden de Chrome con perfiles temporales. Las escenas intermedias, resultados y situaciones de prueba incluyen partidas preparadas y estados simulados. Las capturas del lienzo omiten los botones HTML superpuestos. Las capturas de ventana también muestran los controles.

| Pantalla | Antes | Después | Qué comprobar |
|---|---|---|---|
| Portada | [A01](A01-portada.png) | [A10](A10-portada.png) | Título, técnicos, rostro de Manchita, inicio y foco. |
| Menú | [A01](A01-menu.png) | [A10](A10-menu.png) | Retrato, objetivo, elección de técnico, etapa, pestañas y foco. |
| Móvil horizontal | [A01](A01-movil.png) | [A03](A03-movil.png) | Acceso al botón Empezar sin invadir el centro del lienzo. |
| Pausa vertical | [A01](A01-pausa.png) | [A05](A05-pausa.png) | Continuar en una línea. Cancelar no reanuda la partida. |
| Marcador | [A05](antes-A06-0.png) | [A06](A06-0.png) | Números, separación entre jugadores y visibilidad de la energía. |
| Jefe final | [A05](antes-A06-11.png) | [A06](A06-11.png) | Nombre completo, seis segmentos de vida y visibilidad del bulbo. |
| Sala de entrenamiento | [A01](A01-jugada.png) | [A06](A06-loft.png) | Título, instrucciones, pase y posición de ambos jugadores. Tomas a distinta escala. |
| Transición | [Normal](A08-burbujas.png) | [Ligero](A08-ligero.png) · [Movimiento reducido](A08-reducido.png) | Mismo instante de la escena. Ligero y reducido dan la misma imagen sin cortinilla. |

## Recorrido narrativo

[Taller](C04-taller.png) · [Subtítulos en móvil](A10-inicio.png) · [Capataz](C06-5.png) · [Puerta](C05-puerta.png) · [Dosel](A10-dosel.png) · [Raíz Madre](C06-11.png) · [Rescate](C08-7.png) · [Epílogo](C10-epilogo.png) · [Álbum](C09-album.png).

Se reutilizaron los tres paneles, el retrato de Manchita y las poses disponibles de Daniel y Daniela. Las pistas son decorativas. La carrera la hacen los técnicos. La reacción del perro se representa con el retrato y el abrazo ilustrado. El álbum es una reproducción local silenciosa. La guía de autoría y las propuestas que requieren nuevos dibujos están en [dirección artística](../../ART_DIRECTION.md) y [storyboard](../../STORYBOARD.md).

## Comprobaciones ejecutadas

- La prueba de [referencia](../../tests/referencia.cjs) ejecuta el HTML local. Comprueba recarga, configuración, controles, campaña, medallas, combos y práctica. También comprueba la fuente, los modos, el bloqueo durante la pausa, la repetición de capítulos y la independencia del reloj de combate.
- Se midió el ancho desplazable de las seis secciones y de la página en 1920 × 1080, 1366 × 768, 768 × 1024, 390 × 844, 320 × 568, 740 × 360 y 568 × 320. No se detectó desbordamiento horizontal de la página ni del diálogo. Las tablas pueden tener su propio desplazamiento.
- Se probó pantalla completa y omisión con el botón 8 de un mando estándar simulado. Se revisaron las capturas de escritorio y móvil emulado. El álbum mantuvo reloj, posición, puntos y almacenamiento al volver al menú.
- En dos perfiles del mismo PC se interrumpió temporalmente el flujo de eventos del invitado durante la introducción. El anfitrión se pausó, se conservó el tiempo narrativo durante la reconexión y J1 pudo omitir. Se comprobó un pase de 600 puntos y pausa con 300 puntos. La red real entre dispositivos sigue pendiente.
- Se verificó en Web Audio la secuencia de 392, 523 y 659 Hz y el silencio con efectos desactivados. No se hizo una evaluación auditiva humana de mezcla.

## Pendiente de prueba física

- [ ] Mando real de cada jugador. Comprobar Start, Select, reasignación y vuelta desde pausa.
- [ ] Teléfono en ambas orientaciones. Probar toques simultáneos, letra, diálogo, omisión, controles al volver y pantalla completa.
- [ ] Dos equipos por Wi-Fi. Desconectar y reconectar en una viñeta, confirmar la pausa y reanudar desde J1.
- [ ] Escuchar con audífonos y altavoces. Valorar el volumen relativo de la señal de Manchita y la música.
- [ ] Partida completa en modo normal y ligero. Evaluar fluidez, legibilidad en combate intenso, tono y duración del desenlace. No se estableció una cifra de rendimiento garantizada.
- [ ] Antes de P27, registrar una técnica nueva repetida conscientemente por una persona en la [prueba de aprendizaje](../../PLAN-Y-BITACORA.md).
