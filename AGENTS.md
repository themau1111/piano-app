# Guía de producto y trabajo para agentes — MusicAula

> Documento vivo. Actualizarlo en el mismo cambio cuando se altere el propósito,
> el modelo pedagógico, el catálogo de ejercicios o una decisión técnica relevante.

## 1. Propósito

**MusicAula** es una plataforma web de aprendizaje de música centrada
inicialmente en **solfeo**: lectura, ritmo, oído y teoría conectados. Debe
ayudar a una persona a **comprender, escuchar, leer y hacer música**, no
solamente a contestar preguntas. El piano/teclado actual es una interfaz de
apoyo visual y sonoro; una ruta de piano podrá añadirse después como sección
instrumental específica, no como definición del producto.

El producto debe poder crecer sin quedar atado a un formato fijo de lección o
ejercicio. La unidad de aprendizaje puede evolucionar: una explicación breve,
un reto de escucha, lectura en pentagrama, práctica con una interfaz visual o
instrumento, una canción, un proyecto de composición o una combinación de
estos.

### Principios no negociables

1. **Aprendizaje antes que gamificación.** Las rachas, puntos y recompensas
   sólo se incorporan si refuerzan una práctica útil; nunca deben presionar,
   castigar errores o reemplazar feedback musical.
2. **Práctica activa con feedback.** Cada actividad debe pedir una acción
   musical verificable y explicar el resultado: qué pasó, por qué y qué intentar
   después.
3. **Progresión gradual y adaptable.** Introducir una variable nueva por vez;
   reutilizar habilidades previas; ajustar dificultad con desempeño, objetivo,
   tiempo disponible y experiencia declarada.
4. **Música conectada.** Relacionar teoría, oído, lectura y ritmo. El teclado
   u otro instrumento pueden reforzar esas relaciones, sin convertirse en un
   requisito ni en el centro del currículo. Evitar trivias aisladas.
5. **Accesible y amable.** Español como idioma inicial, lenguaje claro,
   navegación con teclado, contraste suficiente, audio opcional/repetible y
   alternativas cuando no haya teclado MIDI.
6. **Contenido basado en evidencia y revisión humana.** Un asistente puede
   explicar, proponer variaciones y orientar; no debe inventar teoría musical,
   evaluar como verdad una respuesta ambigua ni cambiar el currículo publicado
   sin revisión.

## 2. Estado actual verificado

El repositorio contiene el **frontend Next.js 15 + React 19 + TypeScript** de
MusicAula. La API de catálogo, ejecución y progreso vive en el repositorio
hermano `../piano-app-api` y se configura con `NEXT_PUBLIC_API_URL`; la
autenticación se realiza con Supabase. Es parte modificable del producto, junto
con su base de datos, cuando un cambio de aprendizaje requiera un contrato o
modelo de persistencia distinto; todo cambio debe coordinarse y versionarse en
ambos repositorios.

Las redirecciones OAuth se construyen con `NEXT_PUBLIC_APP_URL` (con fallback a
`window.location.origin` sólo para desarrollo). Cada URL pública debe estar
registrada en Supabase Auth como `Site URL` y en la lista de `Redirect URLs`.

### Flujo disponible

`Inicio → sección → tema → plantilla de ejercicio → ejecución → feedback →
progreso / cola de práctica`

- Inicio: tres entradas, **Continuar ruta**, **Practica hoy** y **Ejercicios**, junto al piano de
  portada, que conserva la última combinación de dos o más notas y muestra un
  mapa de intervalos entre ellas (`src/app/page.tsx`). En móvil, el piano
  incluye captura para sostener notas, una acción para limpiar y una vista
  ampliada horizontal. El resumen de práctica vive en el panel de perfil.
- Práctica libre: `/practice` lista una tarjeta configurable por tipo de
  ejercicio y `/practice/[id]` crea una sesión nueva con cantidad de ejercicios,
  intentos y tiempo opcional. No desbloquea rutas; contrato en
  [`docs/practice-model.md`](docs/practice-model.md).
- Afinador de voz: `/tuner`, desde Instrumentos y Ejercicios. Muestra la nota
  cantada, su desviación y su trazo, y permite practicar una nota objetivo en
  cualquier octava. Analiza una sola voz en el dispositivo, sin grabar ni enviar
  audio. No guarda progreso ni evalúa ejercicios. Decisiones y límites en
  [`docs/voice-tuner.md`](docs/voice-tuner.md).
- Toca el ritmo: `/rhythm`, desde Ejercicios y la etapa 1 de solfeo. Cinco
  niveles de patrones que se tocan con el dedo o el teclado; mide si cada toque se
  adelanta o se atrasa. Todo ocurre en el cliente (`src/lib/rhythm/`), también el
  avance. Decisiones y límites en [`docs/rhythm-tapping.md`](docs/rhythm-tapping.md).
- Dictado: `/dictation`, desde Ejercicios. Cuatro niveles de ritmo y dos de melodía
  que se escuchan y se escriben. Contenido, evaluación y avance viven en el cliente
  (`src/lib/dictation/`). Decisiones y límites en [`docs/dictation.md`](docs/dictation.md).
- Ruta de voz (piloto): `/voice`, con seis lecciones que escuchan al estudiante
  con el motor del afinador. Contenido y avance viven en el cliente
  (`src/lib/voice/`); no usa la API ni cuenta para el progreso de la cuenta.
  Decisiones y límites en [`docs/voice-path.md`](docs/voice-path.md).
- Ruta de piano (piloto): `/piano`, con seis lecciones que se tocan en pantalla, con
  el teclado de la computadora o con un piano MIDI. Evalúa qué notas se tocan y en
  qué orden, no el ritmo. Contenido y avance viven en el cliente (`src/lib/piano/`).
  Decisiones y límites en [`docs/piano-path.md`](docs/piano-path.md).
- Ruta de guitarra (piloto): `/guitar`, con seis lecciones de afinación, tablatura,
  dos acordes y rasgueo. El micrófono afina y reconoce notas sueltas, no acordes.
  Contenido y avance viven en el cliente (`src/lib/guitar/`). Decisiones y límites en
  [`docs/guitar-path.md`](docs/guitar-path.md).
- Contenido: secciones y temas navegables bajo `src/app/sections/`.
  **Continuar ruta** abre `solfege-foundations`. El menú oculta `intermediate` y
  `advanced` mientras repitan los temas de `basic`; siguen accesibles por URL
  (`src/lib/catalog.ts`).
- Etapas y estado: la ruta principal agrupa sus temas en cuatro etapas
  (`groupTopicsByStage` en `src/lib/catalog.ts`); los temas sin etapa aparecen en
  «Más temas». Cada tema muestra **Sin empezar**, **En práctica** o **Dominado**
  (`src/lib/learning-state.ts`). Ningún tema se bloquea, un error posterior no
  quita el dominio y la práctica libre no lo otorga.
- **Continuar ruta** retoma la última lección abierta en ese dispositivo
  (`src/lib/last-lesson.ts`); si no hay ninguna, abre la ruta.
- Practica hoy: `/today` propone hasta tres repasos y dos actividades de la ruta.
  Con cuenta usa `/me/practice-queue?section=`; como invitado, los datos del
  dispositivo.
- Notación: con el idioma en español, las notas y acordes se muestran como Do,
  Re, Mi; en inglés, con letras (`src/lib/notation.ts`). La API sigue usando
  letras y el cliente sólo adapta lo que se ve.
- Acordes: el pentagrama muestra la selección del estudiante y dibuja el acorde
  correcto sólo al resolver o revelar.
- Ejecución: `ExerciseRunner` genera/inicia una corrida, conserva su `runId` en
  `localStorage`, permite responder, repetir audio, revelar y avanzar. La carga
  de la corrida no espera al audio: si el contexto todavía no está habilitado
  o las muestras no están listas, el estudiante inicia con **Reproducir**.
- Catálogo administrativo: un usuario `admin` puede crear secciones, temas y
  plantillas, previsualizarlas, activarlas y ejecutar un seed básico
  (`src/app/admin/page.tsx`). También puede sembrar una sección independiente
  de fundamentos de solfeo; no reemplaza el catálogo histórico piano-first.
  Puede además crear o editar lecciones y sus bloques ordenados; las prácticas
  vinculadas se validan contra el tema de la lección.
- Preferencias: nombres de las notas, instrumento principal, objetivos y meta de
  práctica (`src/lib/prefs.ts`). Sólo los nombres de las notas cambian algo en la
  plataforma; la pantalla lo dice y no debe prometer una ruta personalizada.
- Uso sin cuenta: los ejercicios se pueden ejecutar como invitado y sus
  estadísticas se conservan en `localStorage`. El progreso de un perfil
  autenticado sigue siendo responsabilidad de la API; no existe aún un contrato
  para migrar el historial local al perfil.

### Tipos actuales de ejercicio

Las plantillas están tipadas en `src/lib/exercises/contracts.ts` y se ejecutan
del lado de la API. Cada una admite restricciones, presentación y regla de
dominio (`minAttempts`, precisión y racha).

| Tipo | Habilidad inicial |
| --- | --- |
| `keyboard_note` | Ubicar una nota en el teclado |
| `staff_note` | Leer nota en clave de sol y tocarla |
| `ear_interval` | Reconocer intervalos melódicos o armónicos; puede mostrar las dos notas en clave de sol para relacionar lectura y escucha |
| `melodic_direction` | Distinguir por oído si dos sonidos ascienden o descienden |
| `rhythm_pulse` | Identificar un silencio dentro de un patrón visual de cuatro pulsos |
| `rhythm_count` | Sumar duraciones escritas de figuras y silencios básicos |
| `melody_match` | Seguir una melodía escrita y decir si suena igual, cambia una nota o cambia el ritmo |
| `scale_construction` | Construir escalas en el teclado, o reconocer su tipo de oído |
| `chord_identification` | Reconocer / construir acordes e inversiones, o reconocer de oído su tipo o una progresión |

Dependencias musicales existentes: Tone.js (audio), VexFlow (notación),
react-piano y Tonal. Se usa una fuente Bravura local para música.

### Límites actuales que deben asumirse hasta que cambien

- No hay backend de ejercicios en este repositorio; no simular ni asumir sus
  reglas internas. Los cambios necesarios al contrato, API o base de datos se
  implementan y validan de forma coordinada en el repositorio hermano, con
  migraciones y compatibilidad de runs existentes cuando corresponda.
- El teclado visual funciona; hay un metrónomo audible local y una guía de
  conteo opcional en ritmo. La entrada MIDI sólo existe en `/piano`, sin
  probar con un instrumento real, y sólo `/rhythm` y las dos últimas lecciones de `/guitar` evalúan
  el tiempo de los toques. Sólo las rutas de voz y guitarra evalúan por micrófono; ni ellas ni el
  afinador se han probado con voces o guitarras reales.
- El chat usa Gemini mediante `/api/chat/stream` (modelos en ese archivo, por
  orden de intento; `GEMINI_MODEL` añade uno al frente). Sólo recibe la conversación, nunca perfil ni avance; no
  es un tutor conectado al progreso ni una fuente curricular.
- Lecciones, bloques y progreso de lección ya tienen persistencia, contrato
  HTTP, experiencia de estudiante y autoría administrativa. No presentar el
  producto como currículo completo hasta completar y validar una ruta
  principiante con estudiantes.

## 3. Modelo pedagógico de referencia

Cada actividad nueva debe declarar, como mínimo:

```ts
type LearningActivity = {
  objective: string;                 // habilidad observable, no sólo tema
  prerequisites: string[];
  skillTags: string[];
  modality: "read" | "listen" | "play" | "create" | "mixed";
  prompt: string;
  answerOrPerformance: string;
  feedback: {
    correct: string;
    commonMistakes: Record<string, string>;
    nextStep: string;
  };
  difficulty: Record<string, unknown>;
  mastery: { minAttempts: number; minAccuracy: number; minStreak: number };
};
```

No hace falta adoptar este tipo literalmente hoy; es el contrato conceptual
para que futuras plantillas y lecciones mantengan coherencia.

**Definición de terminado para una actividad:** objetivo y prerequisitos
claros; respuesta evaluable; feedback específico; repetición segura; rango de
dificultad; accesibilidad de interacción/audio; instrumentación mínima; y
pruebas con respuestas correctas, incorrectas y casos límite.

## 4. Dirección curricular sugerida

El currículo no debe ser estrictamente lineal, pero sí tener dependencias
visibles. Primera ruta recomendada:

1. **Fundamentos de solfeo:** pulso, nombres de notas, altura y escucha básica.
2. **Lectura y ritmo:** pentagrama, claves, figuras, compases y lectura corta.
3. **Intervalos y escalas:** reconocer, cantar, leer, construir y escuchar.
4. **Acordes y armonía funcional:** tríadas, inversiones, tonalidad y
   progresiones sencillas.
5. **Aplicación y creatividad:** patrones rítmicos/melódicos, canciones,
   improvisación y composición pequeña. Las rutas instrumentales, incluido
   piano, se conectarán aquí sin ser requisito para solfeo.

Cada habilidad debería pasar, cuando corresponda, por: explicación breve →
ejemplo audible/visual → práctica guiada → recuperación espaciada → aplicación
musical. Permitir que una persona entre por objetivo (por ejemplo, canciones o
improvisación) y mostrar los fundamentos que necesita en vez de bloquearla sin
explicación.

## 5. Backlog priorizado

La secuencia, alcance y puertas de validación de los incrementos de producto
están en [`docs/roadmap-mvps.md`](docs/roadmap-mvps.md). Ese documento separa
de forma explícita lo entregado de lo planificado y coordina las dependencias
con la API hermana (`../piano-app-api`). Este backlog conserva el inventario de
oportunidades, pero no sustituye el plan por MVPs.

El estado operativo compacto, las validaciones recientes y el siguiente relevo
están en [`docs/current-status.md`](docs/current-status.md).

### Próximo: consolidar el núcleo

- [x] Exponer el modelo persistido de **lección**: objetivo, prerequisitos,
  bloques de explicación/práctica, criterio de finalización y siguiente paso en
  API, autoría y experiencia de estudiante.
- [ ] Completar una ruta de principiante de punta a punta y validarla con
  estudiantes reales antes de multiplicar contenido.
- [ ] Mostrar feedback didáctico y accionable por error, no sólo correcto /
  incorrecto o revelar respuesta.
- [ ] Usar `weakTags`, precisión y fecha de práctica para una repetición
  espaciada explicable: “practica esto porque…”.
- [ ] Añadir pruebas de contrato para cada `ExerciseKind` y ejemplos de seeds
  reproducibles para diseño y QA.
- [ ] Validar que `README.md` conserva una introducción real y comandos
  verificables frente al proyecto; corregir cualquier diferencia que aparezca.

### Después: mejorar la práctica musical

- [ ] Ritmo: ya hay pulsación con patrones graduados; faltan otros compases,
  síncopas y puntillos.
- [ ] Escucha: ya hay dictado corto, calidad de acordes y progresiones; faltan
  dictado de ritmo y melodía a la vez y distintos timbres; no depender de un solo sonido MIDI.
- [ ] MIDI Web: detectar notas, acordes y timing de un teclado externo, con
  alternativa completa en teclado visual.
- [ ] Canciones y acompañamiento: fragmentos pequeños, tempo ajustable,
  repetición por compás y conexión explícita con la teoría.
- [ ] Diagnóstico inicial corto y plan personal basado en objetivos y nivel.
- [ ] Métricas de aprendizaje: tiempo útil, retención, errores recurrentes y
  dominio por habilidad; evitar usar sólo sesiones o rachas como éxito.

### Más adelante: capacidades de plataforma

- [ ] Autoría de contenido versionada, con revisión pedagógica, borrador,
  publicación, retirada y migración de progreso.
- [ ] Personalización por instrumento, estilo, objetivos y necesidades de
  accesibilidad; conservar el núcleo de teoría común.
- [ ] Modo docente: asignaciones con límites de tiempo/preguntas, enlaces a
  configuraciones concretas y reportes de avance.
- [ ] Tutor conversacional con contexto explícito de la lección y progreso,
  límites de seguridad y evaluación de respuestas antes de publicarlo.
- [ ] Grabación o análisis de audio sólo con consentimiento informado, una
  política clara de retención y una alternativa sin micrófono.

## 6. Ideas investigadas que vale la pena adaptar

- **teoria.com:** separa tutoriales, ejercicios y material de referencia; sus
  ejercicios ofrecen opciones de dificultad, rango, modo de respuesta,
  repetición y límites por tiempo o número de preguntas. Conservar esa
  profundidad de configuración, pero modernizar la explicación, la secuencia y
  la retroalimentación.
- **musictheory.net:** distingue identificación y construcción, permite
  personalizar ejercicios y compartir una configuración estable. Adaptar la
  idea de URL/identificador de configuración reproducible para docentes, QA y
  estudiantes, además de un modo reto finito.
- **Yousician:** combina rutas guiadas, metas/progreso y feedback inmediato de
  precisión y timing. Adoptar la ruta personal y feedback oportuno; no prometer
  detección de interpretación hasta validar MIDI/audio con usuarios reales.

Estas son referencias de patrón, no especificaciones para copiar su UX,
contenido, marca ni material protegido.

## 7. Cómo deben trabajar los agentes en este repositorio

1. Leer este archivo antes de cambiar arquitectura, contenido, feedback o
   progreso. Localizar el contrato en `src/lib/exercises/contracts.ts` antes de
   añadir un tipo de ejercicio.
2. Partir de una necesidad de aprendizaje concreta y documentar el objetivo,
   población, criterio de éxito y casos de error antes de implementar una nueva
   mecánica.
3. Mantener los cambios pequeños y compatibles: los ejercicios existentes y
   runs en curso no deben romperse por una evolución de plantillas.
4. Nunca mezclar la verdad pedagógica con una respuesta generada por IA sin
   revisión o fuente. No exponer secretos, claves de proveedor, datos de perfil
   o historial de práctica en prompts ni logs.
5. Antes de declarar terminado: ejecutar la validación pertinente; comprobar
   navegación por teclado, estados de carga/error y el flujo correcto,
   incorrecto, repetir, revelar y siguiente actividad.
6. Si se introduce IA en producto: limitarla al contexto necesario, definir
   qué puede y no puede hacer, describir su fallback y crear ejemplos/evals de
   respuestas correctas, equivocadas y ambiguas. Una guía de OpenAI recomienda
   instrucciones compactas, una sola fuente de reglas, acciones explícitas y
   límites claros de autonomía.
7. Actualizar este archivo y/o `README.md` cuando cambien el estado verificado,
   los contratos, decisiones de producto o prioridades. No documentar deseos
   como capacidades ya entregadas.
8. Al cerrar un cambio verificable: integrar primero a `development`, validar
   la integración y después promoverlo a `main`. No subir directamente a
   `main` cambios que no hayan pasado por `development`, salvo una instrucción
   explícita para una corrección urgente.

### Recuperación y mantenimiento de contexto

- Al comenzar o reanudar, incluso después de compactar, leer este archivo y
  `docs/current-status.md`, el estado canónico de la sesión. Consultar
  `docs/implementation-handoff.md` sólo cuando haga falta detalle histórico.
- Contrastar siempre el relevo con Git, archivos y pruebas reales. Nunca asumir
  que está perfectamente actualizado.
- Mantener al inicio de `docs/current-status.md` un relevo compacto: objetivo,
  completado, implementación parcial, decisiones y razones, pruebas fallidas,
  próximos pasos y bloqueos. Actualizarlo al cambiar de objetivo, tomar una
  decisión o completar una validación, sin esperar a la compactación.
- Reemplazar el estado obsoleto en vez de escribir un diario. No introducir
  secretos, datos personales ni transcripts.
- Los hooks de cada herramienta ayudan a recuperar contexto, pero no sustituyen
  el relevo semántico. Los de Claude Code están descritos en `CLAUDE.md`.

## 8. Decisiones pendientes que requieren producto/pedagogía

- Público inicial: ¿adultos autodidactas, niños, docentes/alumnos o mezcla?
- Alcance inicial: ¿piano y teoría general, o primero sólo piano principiante?
- Definición de dominio: ¿qué evidencia basta para avanzar y cuándo conviene
  repasar?
- Contenido propio y derechos para canciones, ejemplos de audio y partituras.
- Rol y límites del tutor IA: ayuda explicativa, generación de práctica,
  evaluación o acompañamiento; cada uno implica requisitos distintos.

## 9. Fuentes consultadas

- [OpenAI — Model guidance](https://developers.openai.com/api/docs/guides/latest-model):
  instrucciones concisas, no duplicadas, acciones/autonomía explícitas y
  validación con evaluaciones representativas.
- [teoria.com — How to use teoria.com](https://www.teoria.com/en/help/web-help.php):
  separación entre tutoriales, ejercicios, referencia y artículos.
- [teoria.com — The Exercises](https://www.teoria.com/en/help/exercises-help.php?sec=ie2):
  categorías de entrenamiento auditivo, teoría, lectura, escalas, acordes y
  ritmo.
- [musictheory.net — Exercises](https://www.musictheory.net/exercises) y
  [FAQ](https://www.musictheory.net/faq): ejercicios de identificación y
  construcción, personalización y modo reto.
- [Yousician](https://yousician.com/): rutas de lecciones, objetivos, progreso
  y feedback de precisión/tiempo.
