# Dictado

Página `/dictation`. Población: principiantes que ya reconocen negras, blancas,
silencios y las notas de Do a Sol. Objetivo observable: escribir un ritmo o una
melodía corta después de escucharlos.

| Nivel | Se escribe |
| --- | --- |
| Negras y silencios | Un compás de 4/4 |
| Notas largas | Un compás de negras y blancas |
| Dos notas por pulso | Un compás con corcheas |
| Dos compases | Las cuatro figuras, en dos compases |
| Melodía por grados | Cinco notas vecinas; la primera está dada |
| Melodía con saltos | Cinco notas entre Do y Sol; la primera está dada |

Cada nivel se completa con tres dictados logrados. Ninguno se bloquea.

## Decisiones

- El audio se puede repetir sin límite, a 60, 75 o 90 pulsos por minuto. Antes de
  comprobar se puede escuchar la propia versión y compararla de oído.
- Hay dos intentos. Tras el primero se dice cuántos lugares cambian, cuál es el
  primero y qué se oye ahí, sin marcar los demás. Tras el segundo se muestran las
  dos versiones juntas.
- Un dictado cuenta si coincide por completo en cualquiera de los dos intentos. Ver
  la respuesta no cuenta.
- Las notas se sostienen toda su duración, para que una blanca no suene igual que
  una negra con silencio.
- La blanca empieza sólo en los pulsos 1 y 3.
- Usa los patrones y el reproductor de [Toca el ritmo](rhythm-tapping.md).
- El avance se guarda en `localStorage` (`musicaula:dictation`), también con cuenta.

## Límites

- Todavía no hay dictado de ritmo y melodía a la vez, otros compases ni alteraciones.
- Usa un solo timbre.
- Los niveles y textos no han pasado por la revisión de un docente.
