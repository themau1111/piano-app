# Ruta de voz (piloto)

Página `/voice`. Población: personas que empiezan a cantar por su cuenta.
Objetivo de la ruta: cantar de memoria una frase de siete notas.

| Lección | Se logra con | Tolerancia |
| --- | --- | --- |
| Encuentra tu rango | Guardar una nota grave y una aguda, a 8 semitonos o más | — |
| Iguala una nota | 1 s sobre la nota | 50 cents |
| Sostén la nota | 3 s seguidos | 35 cents |
| Sube y baja por grados | 1-2-3-2-1 en orden, 0.5 s cada nota | 50 cents |
| Canta una tercera | 1-3-1 en orden, 0.6 s cada nota | 50 cents |
| Tu primera frase | 1-2-3-5-3-2-1 en orden, 0.4 s cada nota | 50 cents |

Las lecciones de canto se completan con tres rondas. Los valores son iniciales y
faltan por ajustar con estudiantes.

## Decisiones

- Las notas de cada ronda caben en el rango de la persona y cambian entre rondas.
- La primera nota vale en cualquier octava y fija la de las demás.
- Una nota equivocada no termina la ronda: se indica cuánto subir o bajar. Al
  final se dice en qué notas se entró por debajo o por arriba.
- No se evalúa el ritmo.
- Ninguna lección se bloquea. Sin micrófono se puede escuchar e imitar; queda
  «En práctica», porque no se puede comprobar.
- El rango y el avance se guardan en `localStorage` (`musicaula:voice-path`),
  también con cuenta. Guardarlos en el perfil requiere un tipo de ejercicio nuevo
  en la API y crear la sección en la base de datos; conviene hacerlo cuando el
  piloto esté probado con personas.

## Límites

- Hereda los del [afinador](voice-tuner.md).
- Probado sólo con voces sintéticas.
- Los textos no han pasado por la revisión de un docente de canto.
