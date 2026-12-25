# Ruta de piano (piloto)

Página `/piano`. Población: personas que empiezan piano por su cuenta, con o sin
instrumento. Objetivo de la ruta: tocar una pieza de cuatro compases a dos manos.

| Lección | Se practica |
| --- | --- |
| Manos y dedos | Cinco teclas con el dedo indicado; la siguiente siempre se ilumina |
| Cinco notas con la derecha | De Do4 a Sol4, por grados y con saltos |
| Cinco notas con la izquierda | De Do3 a Sol3, por grados y con saltos |
| Clave de fa | Leer esas notas con los nombres ocultos |
| Tres acordes | Do, Fa y Sol mayor con la izquierda, en posición fundamental |
| Pieza a dos manos | Melodía original sobre las fundamentales de los tres acordes |

Cada lección tiene tres rondas y se completa al lograr las tres.

## Decisiones

- Una tecla equivocada no termina la ronda: se dice qué se tocó y hacia dónde
  buscar. A la segunda en la misma nota se ilumina la correcta.
- Una ronda cuenta si no hizo falta iluminar ninguna tecla. En «Manos y dedos» no
  aplica, porque la luz es parte de la lección.
- La nota correcta en otra octava se señala, pero no cuenta como error.
- Los acordes admiten las notas en cualquier orden, juntas o una por una, para
  poder usar el ratón. Al final se dice si no sonaron juntas.
- Se toca en pantalla, con el teclado de la computadora (Z a M y Y a P, por
  posición física) o con un piano MIDI. MIDI es opcional: se pide permiso sólo al
  pulsar «Conectar» y no se envía nada fuera del dispositivo.
- Ninguna lección se bloquea. El avance se guarda en `localStorage`
  (`musicaula:piano-path`), también con cuenta, igual que en la
  [ruta de voz](voice-path.md).

## Límites

- No se evalúan el ritmo, la duración, la fuerza ni qué dedo se usa.
- Safari no admite MIDI en la web; ahí queda el teclado en pantalla.
- MIDI se ha probado con un dispositivo simulado, no con un piano real.
- Los textos, la digitación y la pieza no han pasado por la revisión de un docente.
