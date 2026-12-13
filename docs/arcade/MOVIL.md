# Bubble Bots · Primera entrega móvil

13 de diciembre de 2026 · Propuesta A

![Partida en horizontal con controles superpuestos](movil-A.png)

![Daniel y Daniela en pantalla pequeña](movil-duo.png)

## Área visible del juego

Medidas en píxeles CSS, redondeadas. Chrome con puntero táctil emulado. La cámara mantiene 1280 × 648 y se ajusta sin estirar. Las franjas libres dependen de la proporción de pantalla.

| Pantalla | Densidad | Antes | Ahora |
| --- | --- | --- | --- |
| 640 × 360 | 1 | 466 × 236 | 640 × 324 |
| 740 × 360 | 2 | 470 × 238 | 711 × 360 |
| 800 × 360 | 3 | 470 × 238 | 711 × 360 |
| 844 × 390 | 1 | 529 × 268 | 770 × 390 |
| 915 × 412 | 2 | 597 × 302 | 814 × 412 |
| 932 × 430 | 3 | 632 × 320 | 849 × 430 |
| 1024 × 600 | 2 | 932 × 472 | 1024 × 518 |

## Cómo repetir la prueba

1. Iniciar una sala en horizontal. Tras la escena, comprobar que las flechas, la burbuja y el arco de acciones dejan ver el fondo. La opacidad pasa de 58 % a 90 % al pulsar. El borde dorado al 65 % indica lanzamiento disponible o Sobrecarga.
2. Mantener dirección, disparo, salto e impulso. Deslizar entre flechas y cancelar los contactos. En Chrome se registraron las cuatro entradas y ninguna acción pendiente tras cancelar. La referencia de escritorio (`node tests/referencia.cjs`) cubre además dos dedos en una acción y pulsación breve.
3. Abrir el menú superior y volver. El anfitrión pausa la partida. El invitado puede consultar el menú mientras el juego continúa. Con dos perfiles locales se verificó que el toque de J2 mueve a Daniela en el anfitrión.
4. Girar a vertical con disparo pulsado y regresar a horizontal. En 390 × 844 se liberó la entrada y volvieron las etiquetas de texto.
5. Pendiente en Android y iPhone reales. Revisar comodidad tras varias salas, visibilidad de enemigos en esquinas, recortes de pantalla, gestos del sistema, barras del navegador y LAN entre dispositivos.
