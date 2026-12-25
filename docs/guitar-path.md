# Ruta de guitarra (piloto)

Página `/guitar`. Población: personas que empiezan guitarra por su cuenta, con o
sin instrumento. Objetivo de la ruta: acompañar una canción con dos acordes.

| Lección | Se practica |
| --- | --- |
| Partes y afinación | Numerar las cuerdas y afinarlas con el micrófono |
| Leer tablatura | Encontrar en el diapasón la cuerda y el traste escritos |
| Primera melodía | Melodía original de cuatro compases en las cuerdas 1 y 2 |
| Mi menor y La menor | Copiar dos diagramas y repetirlos de memoria |
| Rasgueo | Golpes hacia abajo y hacia arriba, a tiempo |
| Canción de dos acordes | Marcar los acordes de una melodía original de ocho compases |

Cada lección tiene tres rondas y se completa al lograr las tres.

## Decisiones

- El afinador reutiliza el detector de la voz, pero exige la octava exacta de cada
  cuerda y 10 cents de tolerancia durante 0.7 s. Sin guitarra o sin micrófono la
  primera lección queda «En práctica»; las demás se completan en pantalla.
- En tablatura y melodía se puede tocar una guitarra real. El micrófono reconoce la
  altura, no la cuerda. Una nota distinta se avisa sin contar como error, porque
  puede ser una cuerda que seguía sonando.
- El micrófono no evalúa acordes ni rasgueos: suenan varias notas a la vez. En esas
  lecciones se mide lo que se marca en pantalla y el texto lo dice.
- En el diapasón, la cuerda 1 va arriba, igual que en la tablatura. Un segundo lugar
  equivocado en la misma nota ilumina el correcto, y esa ronda no cuenta.
- El ritmo usa la misma tolerancia que [Toca el ritmo](rhythm-tapping.md) y el
  retraso del dispositivo que se midió ahí. Además compara dirección o acorde.
- El sonido se sintetiza en el navegador (`src/lib/guitar/sound.ts`), sin descargas.
- Ninguna lección se bloquea. El avance se guarda en `localStorage`
  (`musicaula:guitar-path`), también con cuenta.

## Límites

- Probada con cuerdas sintéticas y micrófono simulado, no con una guitarra real.
- No se evalúan postura, digitación ni limpieza del sonido.
- Los dibujos son para diestros y para la afinación estándar.
- Los textos, la digitación y las dos piezas no han pasado por la revisión de un
  docente.
