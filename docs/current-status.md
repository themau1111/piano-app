# Estado actual y relevo de implementación

Actualizado: 31 de diciembre de 2026 (UTC).

## Dirección musicaula.vercel.app — 31 de diciembre

- El proyecto de Vercel `piano-app` responde en `musicaula.vercel.app` y en la dirección
  anterior, `piano-app-seven.vercel.app`. La anterior no redirige a propósito: el avance
  sin cuenta y el de las rutas piloto viven en `localStorage`, que es propio de cada
  dirección, y redirigir lo dejaría inaccesible.
- Publicado con permiso: el origen nuevo en CORS de la API (`src/main.ts`) y el enlace y
  la CSP del portafolio (`themau1111/my-portfolio`).
- Supabase Auth: Site URL en `https://musicaula.vercel.app/` y su `/login` en Redirect
  URLs; se conservan la dirección anterior y las locales.
- Comprobado en Chrome: la dirección nueva carga el catálogo. El inicio de sesión con
  Google desde ella funcionó con una cuenta real (registros de Supabase Auth).

## Pulido antes de la revisión docente — 26 de diciembre

- Se recorrieron las 104 pantallas en computadora y a 390 px con axe-core. Publicado
  el 26 de diciembre, con permiso.
- `rhythm_pulse` vuelve a dibujar los cuatro pulsos: se había quitado en `16baa85` y
  el ejercicio sólo se podía adivinar.
- El chat no contestaba: Google retiró `gemini-2.0-flash` y, además, la dirección era
  relativa y fallaba fuera de la portada. Ahora prueba `GEMINI_MODEL`,
  `gemini-3.5-flash-lite` y `gemini-3.8-flash`, en ese orden y con 15 s por intento. La API conserva el valor viejo en
  `src/chat/chat.service.ts`; el sitio no usa esa ruta.
- Un ejercicio guardado que ya no existe se reemplaza por uno nuevo en vez de dejar la
  pantalla en error. Hay avisos al fallar el envío, 404 y error en español, y título
  de pestaña por página.
- Perfil, preferencias, práctica, portada e inicio de sesión dicen sólo lo que hacen.
- En el teléfono el teclado de dos octavas se desplaza con botones (`KeyboardScroller`).
- Validado con `npm run build`, `npm test` y Chromium contra una API en memoria. El
  chat se probó con un Google simulado: falta comprobarlo en el sitio.

## Ruta de guitarra (piloto) — 25 de diciembre

- `/guitar`: seis lecciones, sólo en el frontend, sin API ni base de datos. Detalle
  en [`guitar-path.md`](guitar-path.md).
- El menú agrupa Voz, Piano, Guitarra y Afinador en «Instrumentos»: por separado ya no
  cabían a 1024 px.
- Publicada en `main` como ruta de prueba el 26 de diciembre, con permiso.
- Validado con `npm run build`, `npm test` y Chromium: ratón, teclado, 390 px y
  micrófono simulado con cuerdas sintéticas. Nadie la ha oído todavía.
- Pendiente: guitarra y teléfonos reales, y revisión de un docente. El usuario ya
  tiene quien revise; lo hará cuando la plataforma esté pulida.

## Dictado — 25 de diciembre

- `/dictation`: cuatro niveles de ritmo y dos de melodía, sólo en el frontend.
  Detalle en [`dictation.md`](dictation.md).
- Publicado en `main` el 25 de diciembre, con permiso.
- Validado con `npm run build`, `npm test` y Chromium, comparando lo escrito con las
  notas que se programan en el audio, también a 390 px. Nadie lo ha oído todavía.
- Pendiente: probarlo con estudiantes y revisión de un docente.

## Ruta de piano (piloto) — 25 de diciembre

- `/piano`: seis lecciones, sólo en el frontend, sin API ni base de datos. Detalle
  en [`piano-path.md`](piano-path.md).
- Publicada en `main` como ruta de prueba el 25 de diciembre, con permiso.
- Validado con `npm run build`, `npm test` y Chromium: ratón, teclado, táctil con
  varios dedos, MIDI simulado y 390 px. El sonido no se pudo oír en la prueba.
- Pendiente: piano MIDI real, teléfonos reales y revisión de un docente.

## Nueve temas nuevos de solfeo — 25 de diciembre

- La ruta pasa de diez a diecinueve temas en las cuatro etapas. Los textos y
  ejercicios están en `src/admin/solfege-expansion.ts` de la API.
- Publicado en `main` de ambos y cargado en la base real el 25 de diciembre, con
  permiso. Se cargó por SQL con el mismo contenido del seed, no con el botón de
  `/admin`. No cambió los textos anteriores, sólo el orden y la lección siguiente.
- Comprobado en el sitio: la ruta muestra los diecinueve temas y un ejercicio
  `melody_match` se inició y resolvió con la API publicada.
- Nuevo tipo `melody_match`, corcheas en `rhythm_count` y progresiones de oído en
  `chord_identification`.
- El pentagrama ahora dibuja las plicas en claro y cabe completo en móvil; Fa
  mayor se escribe con Si bemol.
- Validado con build, unitarias y e2e de la API, `npm run build`, `npm test` y
  Chromium con la ruta sembrada en memoria, también a 390 px.
- Pendiente: revisión musical de los textos y prueba con estudiantes.

## Acordes y escalas de oído — 25 de diciembre

- Escuchar y elegir el tipo, desde Ejercicios. Cambia API y frontend, sin
  migraciones ni contenido nuevo en la base. Publicar primero la API.
- Publicado en `development` y `main` de ambos (API `ad88876`), con permiso del usuario.
- Validado con build, unitarias y e2e de la API, `npm run build`, `npm test` y
  Chromium contra el motor real con datos en memoria, también a 390 px.
- Pendiente: revisión musical de las explicaciones por tipo, y prueba con
  estudiantes.

## Toca el ritmo — 25 de diciembre

- Página `/rhythm` con cinco niveles. Sólo frontend; detalle en
  [`rhythm-tapping.md`](rhythm-tapping.md).
- Publicado en `development` y `main` con permiso del usuario.
- Validado con `npm test`, `npm run build` y Chromium con toques simulados, por
  teclado y a 390 px.
- Pendiente: teléfonos y audífonos inalámbricos reales, y revisión musical.
- Hallazgo: los navegadores rechazan `public/fonts/BravuraText.otf` (tabla
  `cmap` inválida). VexFlow no la usa; los silencios de `/rhythm` son trazos SVG.

## Ruta de voz, piloto — 25 de diciembre

- Seis lecciones en `/voice`, enlazadas en el menú y en Ejercicios. Sólo
  frontend. Detalle en [`voice-path.md`](voice-path.md).
- Publicado en `development` y `main` como ruta de prueba, con permiso del usuario.
- Validado con `npm test`, `npm run build` y Chromium con micrófono simulado, una
  ronda por lección, en escritorio y a 390 px.
- Pendiente: voces reales, iPhone y Android, y revisión musical de los textos y
  las tolerancias.

## Etapas, estado y «Practica hoy» — 24 de diciembre

- Publicado en `development` y `main` de ambos repositorios (API `a5868cb`), con
  permiso del usuario y sin migraciones. El frontend necesita esa API: aporta
  `exercises` por tema en `GET /sections/:code/topics` y el filtro `section` en
  `/me/practice-queue`.
- Frontend: cuatro etapas en solfeo, estado por tema, retomar la última lección,
  `/today` y nombres legibles en vez de códigos internos. El menú de escritorio
  aparece desde 1024 px.
- API: la práctica libre de Acordes respeta las fundamentales elegidas (antes
  siempre pedía Do) y la práctica libre ya no otorga dominio de la ruta.
- Validado con `npm run build`, `npm test`, pruebas de la API y Chromium contra
  servicios simulados, como invitado y con sesión simulada, a 390, 768 y 1200 px.
- Pendiente: comprobarlo con una cuenta real. Los invitados con
  historial previo verán «Dominado» tras su siguiente acierto que cumpla la regla.

## Afinador de voz — 24 de diciembre

- Nueva página `/tuner`, enlazada en el menú y en Ejercicios. Sólo frontend.
  Detalle en [`voice-tuner.md`](voice-tuner.md).
- Validado con `npm test`, `npm run build` y Chromium con un micrófono simulado
  (voz sintética y ruido de ventilador), en escritorio y a 390 px.
- Pendiente: probar con voces reales, en iPhone y Android, y en cuartos ruidosos.

## Reconciliación con Git — 23 de diciembre

El resto del documento se escribió hasta el 12 de septiembre y no se ha vuelto a
validar por completo. Comprobado hoy:

- `development` y `main` coinciden en ambos repositorios: frontend `b53c7c2` y
  API `2d9b870`. Las oleadas que abajo figuran como «sin publicar» ya están
  integradas en ambas ramas; falta su comprobación en navegador.
- `npm run build` fallaba en `b53c7c2`, también en Vercel, porque `refreshRun`
  quedó sin uso en `ExerciseRunner.tsx`. Se eliminó esa función y el build
  aprueba. Falta probar en un teléfono el arreglo de audio que ese commit traía.
- API: `pnpm run build`, 23 pruebas unitarias y 13 e2e aprueban.

## Cuatro correcciones de ruta y ejercicios — 23 de diciembre

- «Continuar ruta» abre Fundamentos de solfeo; el menú la pone primero y oculta
  Intermedio y Avanzado, que repiten los temas de Básico. No se tocaron datos.
- Acordes: la solución ya no aparece en el pentagrama antes de responder, y la
  casilla de ayuda visual vuelve a tener efecto.
- Notas en Do, Re, Mi con el idioma en español, también en el piano de inicio.
- Validado con `npm run build` y Chromium contra el motor de la API con datos
  simulados. Pendiente: probar con la API desplegada y audio real.
- Sin resolver: Básico conserva ejercicios duplicados en la base de datos, y la
  carga de la corrida todavía incluye las notas del acorde.

## Relevo inmediato — práctica libre configurable

### Segunda oleada de correcciones (integrada)

### Ajuste de catálogo y metrónomo (integrado)

- El catálogo y el submenú de Ejercicios se consolidan por `kind`: una sola
  tarjeta configurable por tipo, incluso cuando existen varias plantillas
  históricas de intervalos, escalas o acordes. Las tarjetas no muestran el
  título restrictivo de la plantilla.
- El control de configuración del piano usa un engrane táctil de 44 px. El
  metrónomo se programa sobre `Tone.Transport`, con click de membrana breve y
  acento en el primer tiempo, en vez de depender de un intervalo de JavaScript.
- Las sesiones libres muestran los intentos restantes debajo de su contador.
  Al iniciar o avanzar desde sus botones se desbloquea el contexto de audio
  antes de cargar/reproducir la corrida. En intervalos, el pentagrama empieza
  con la nota de partida, dibuja la nota de la respuesta en rojo o verde y se
  puede pulsar para reproducir las notas visibles.
- En intervalos simples el pentagrama ya no es opcional: siempre se solicita a
  la API como parte de la sesión. El click del metrónomo compartido y el de
  ritmo se elevaron para que sigan oyéndose al tocar el piano.
- Escalas (integrado, pendiente de validar en navegador): modos y alteraciones se seleccionan
  como conjuntos, no dropdowns. La API normaliza y genera mayores, menores,
  pentatónicas, blues y modos; conserva compatibilidad con la clave histórica
  `mode`. El pentagrama separa las notas de escalas y cada cabeza de nota
  reproducible dispara solamente su propio sonido. Durante la construcción,
  las notas permanecen blancas; después de enviar, el feedback marca por
  separado en verde las notas pertenecientes a la escala y en rojo las ajenas.
- Notas en el teclado: la consigna muestra en el encabezado sólo la clase de
  nota, sin octava, y el teclado inicia sin nombres de teclas. Su pentagrama
  deja la selección en blanco antes de enviar, cambia a verde o rojo al evaluar
  y permite reproducir la figura pulsándola.
- Dirección melódica siempre combina ascensos y descensos, sin un ajuste de
  dirección. Como intervalos, muestra la primera nota en el pentagrama y la
  segunda al responder, en verde o rojo, y cada figura se puede reproducir.

- Inicio: se retiraron de la portada la cola, las tarjetas de progreso y las
  secciones duplicadas. Las dos entradas visibles son **Continuar ruta** y
  **Ejercicios**; el resumen simple de práctica se movió al panel de perfil.
  La navegación renombra práctica libre como Ejercicios y despliega el
  catálogo disponible.
- Teclado común: el engrane abre nombres de notas, rango, cambio de octava con
  indicador de Do, compás, tempo y metrónomo audible. Las preferencias siguen
  siendo locales y, para un perfil o incógnito sin preferencias, comienzan en
  Do4. El favicon existente se declara explícitamente en metadata.
- Práctica: el configurador usa “ejercicios”, permite 1, 3 o intentos sin
  límite, escala mayor o menor natural, fundamentales y calidades de acorde.
  La API ya consume esos intentos en sesiones libres, selecciona la
  fundamental configurada y genera escalas menores naturales. El runner evita
  dibujar pentagramas vacíos (causa del error VexFlow de escalas), muestra el
  contador de la sesión, concluye al alcanzar el límite y presenta el resumen.
- Pendiente antes de publicar: comprobar el flujo real con la API desplegada,
  especialmente el desbloqueo de audio automático impuesto por navegadores y
  el feedback visual de cada tipo de ejercicio. No se ha ejecutado una nueva
  migración de base de datos.

**Validación local:** frontend `npm run build`; API `pnpm run build` y `pnpm
exec jest --runInBand` (23 pruebas) aprobaron. `react-doctor` volvió a quedar
bloqueado antes de analizar el proyecto por la dependencia nativa opcional de
`oxc-parser` en macOS arm64/Node 18.

**Objetivo actual:** consolidar la primera ola de práctica configurable sin
romper las rutas y corridas existentes. La siguiente instancia debe verificar
el despliegue conjunto API/frontend y completar la autoría editorial de presets
antes de presentar la experiencia como catálogo final.

**Implementado y subido:** frontend `89705a8` y API `445d501`, ambos promovidos
por `development` a `main`. La corrección API `9a7539c` declara RLS de forma
explícita en la migración y también fue promovida a ambas ramas.

- Frontend: `/practice` lista una entrada por tipo de ejercicio y permite crear
  una sesión nueva con cantidad de preguntas y temporizador opcional. El
  configurador inicial cubre intervalos (conjunto/dirección), escalas (tónicas),
  acordes (calidades) y ayuda visual de pentagrama cuando aplica. La sesión no
  reanuda el `runId` de una visita anterior.
- Teclado: la interacción multitáctil conserva cada puntero por separado,
  libera al cancelar/perder foco y evita selección de texto/menú contextual en
  táctil. Home y runner comparten preferencias locales para nombres, octavas,
  rango y compás; el compás sigue siendo una guía visual, no evaluación de
  tempo.
- Ejercicios: los retos guiados nuevos permiten reintentar y ya no presentan
  un contador de intentos. Una nota de `keyboard_note` se acepta por clase de
  altura, no por octava. Escalas y acordes reflejan selecciones en pentagrama.
- API/BD: `practice_presets`, `practice_sessions` y columnas aditivas en
  `exercise_runs` guardan origen, locale, snapshot de configuración, sesión y
  vencimiento por pregunta. Endpoints: `GET /exercises/practice/presets`,
  `POST /exercises/practice/sessions`,
  `POST /exercises/practice/sessions/:sessionId/next` y
  `POST /exercise-runs/:runId/timeout`.

**Base de datos:** el usuario ejecutó
`20260910120000_practice_presets_sessions.sql` desde Supabase el 10 de
septiembre y eligió habilitar RLS. Las tablas nuevas no tienen políticas para
anon/authenticated; el acceso está reservado a la API con `service_role`.

**Validación:** frontend `npm run build` aprobó. API `pnpm exec jest
--runInBand` aprobó 23 pruebas y `pnpm run build` aprobó. React Doctor no pudo
iniciar por el binding opcional de `oxc-parser` con macOS arm64/Node 18; no se
modificaron dependencias para ese fallo externo.

**Pendientes concretos:** comprobar que Render despliegue API `9a7539c` antes
de usar `/practice` en producción; comprobar en navegador una sesión libre,
timeout y navegación móvil; añadir presets editoriales persistidos y controles
completos por los tipos de ritmo, notas, lectura y dirección; separar la
evidencia de ruta de las estadísticas de práctica libre antes de permitir que
las rutas dependan de ese nuevo modelo.

## Relevo inmediato para compactación

**Objetivo actual:** cerrar técnicamente la primera ruta de solfeo como una
secuencia de fundamentos, lectura, ritmo, oído, escalas y armonía básica, sin instrumento ni evaluación de interpretación.

**Avances confirmados:** la ruta publicada contiene diez temas ordenados:
pulso, dirección, notas, lectura, ritmo, repaso, intervalos iniciales,
aplicación de lectura y escucha, primera escala mayor y primer acorde mayor.
Render tiene activa la API `7da1c0a`; el seed idempotente creó el tema 97,
ejercicio 20 (`chord_identification`) y la lección «Primer acorde mayor».
«Primera escala mayor» enlaza a esa lección. La lectura rítmica incluye patrones
con redonda, guía de conteo y metrónomo visual local; el tempo se guarda sólo
en `localStorage`.

**Decisiones y límites:** las respuestas siguen siendo canónicas y evaluables
por API. No se mide tempo, interpretación, MIDI ni micrófono. Las pruebas con
estudiantes, comprensión y accesibilidad humana siguen diferidas por decisión
de producto.

**Validaciones:** API de la ruta aprobó 22 pruebas unitarias, compilación y 13
e2e antes de publicarse; Render lo confirmó como `Live`. El seed y catálogo
administrativo mostraron el décimo tema, ejercicio y lección. La API pública
confirmó las posiciones 1–10 y una corrida de Do mayor con MIDI 60/64/67,
pentagrama, audio, tres selecciones requeridas y cuatro intentos. El navegador
mostró teclado, pentagrama, reproducción e instrucciones; no se envió respuesta
ni reveló solución.

**Bloqueos:** ninguno técnico. La revisión humana continúa intencionalmente
pendiente por decisión de producto.

**Auditoría de ruta:** la consulta pública recorrió los diez temas y comprobó
que cada `nextLesson` apunta a la siguiente lección, con la última sin destino.
Las lecciones tienen explicación, práctica y recap; el repaso contiene además
una segunda práctica, de forma intencional. En navegador, el enlace de
«Primeros intervalos al oído» abrió «Lee y escucha intervalos», que a su vez
mostró el enlace a «Primera escala mayor». No se comprobaron avances ni se
respondieron ejercicios.


**Decisiones durables:** `ear_interval` puede mostrar las dos notas que reproduce
cuando `presentation.showStaff` es verdadero. La práctica aplicada usa segunda
mayor y quinta justa ascendentes, muestra ambas notas, reproduce el mismo par y
conserva como única respuesta evaluable el nombre del intervalo. La escala de
Do mayor reutiliza `scale_construction` y evalúa el conjunto de notas
seleccionado, no su orden ni interpretación. El acorde de Do mayor reutiliza
`chord_identification` y evalúa sólo sus tres notas, sin pedir nombre ni
inversión. Ninguna práctica mide tempo, MIDI o micrófono.

**Siguiente paso:** mantener la matriz de QA como puerta técnica de cada
incremento y dejar las pruebas humanas de comprensión, accesibilidad, audio y
umbrales para el ciclo final de validación.

## Objetivo activo — extender la lectura rítmica guiada sin evaluar interpretación

La primera ruta técnica está completa: pulso, dirección, notas, lectura, ritmo
y repaso están publicados, sembrados y enlazados. Las pruebas humanas siguen
diferidas por decisión de producto. El trabajo técnico inmediato es ampliar la
lectura rítmica con una respuesta escrita evaluable, sin abrir evaluación de
interpretación.

Actualización operativa (7 de septiembre): la API declara explícitamente los
campos de respuesta `pulsePosition` y `beatCount` y sus pruebas HTTP verifican
el reenvío de respuestas de teclado, pentagrama, oído, dirección, pulso,
conteo rítmico, escala y acorde, además de recargar, repetir y revelar una
corrida. La validación local aprobó 20 pruebas unitarias, compilación y 13
pruebas e2e. Se integró y publicó como API `3081948`; la salud pública y los
seis temas ordenados respondieron correctamente desde Render.

Implementación publicada: el runner de `rhythm_pulse` y `rhythm_count` ahora
incluye un metrónomo visual opcional, con inicio/detención, cuatro tiempos y un
tempo local de 40 a 120 bpm. No envía datos a la API, no altera progreso y no
afirma evaluar tempo o interpretación. Frontend `e1218bc` aprobó compilación
de producción y la web pública de Vercel respondió HTTP 200. React Doctor no
pudo iniciar por el binding temporal de `oxc-parser` en macOS arm64.

Implementación publicada: `rhythm_count` ofrece una guía de conteo desplegable
que nombra cada figura y su duración antes de pedir la suma final. Conserva
`beatCount` como única respuesta evaluada y se reinicia al cargar otra corrida.
Frontend `618660d` aprobó compilación de producción y Vercel respondió HTTP
200.

Verificación por navegador: la práctica publicada cargó un patrón de cuatro
figuras, opciones de respuesta e indicación explícita de que no evalúa tempo.
El metrónomo inició y se detuvo correctamente, y la guía desplegó la duración
de cada figura. No se eligió una respuesta, no se reveló solución y no cambió
progreso durante esta comprobación.

Implementación publicada: el tempo elegido para el metrónomo visual se guarda
solamente en `localStorage` y se recupera en la siguiente práctica si está
dentro del rango permitido. Frontend `5fa6459` aprobó compilación de producción
y Vercel respondió HTTP 200; no hay cambio de API, progreso ni datos remotos.

Implementación publicada: `rhythm_count` presenta negras, blancas,
redondas y silencios de negra, y pide sumar los pulsos escritos. Añade el quinto
tema y la lección «Cuenta figuras y silencios» al seed. API `ddeee3f` y
frontend `e53aea7` están en GitHub; la API pública de Render respondió salud.
API aprobó 20 pruebas unitarias, compilación y 4 e2e; frontend aprobó
compilación con Node 20.19.5. Durante la publicación, la sesión de
automatización del navegador se reinició y el canal administrativo local no
tenía clave; el endpoint rechazó correctamente una llamada sin credencial con
401, sin alterar contenido.

El seed se ejecutó posteriormente desde administración. La API pública confirmó
el tema 28 en posición 5, la práctica `rhythm_count` 14 y la lección 15. Una
corrida de invitado cargó el patrón `half + half`, opciones 3/4/5 e instrucciones
sin audio; no se envió respuesta ni se alteró progreso.

Implementación publicada: el seed añade «Repaso: escucha y lectura»
en posición 6, con una práctica de dirección y otra de lectura de nota en clave
de sol dentro de la misma lección. API aprobó 20 pruebas unitarias, compilación
y 4 e2e; no altera contratos ni agrega evaluación de interpretación.

El seed final confirmó el tema 39 en posición 6, dos prácticas (dirección
melódica y lectura en clave de sol) y la lección 24. Sus cuatro bloques fueron
consultados por API pública en orden: explicación, escucha, lectura y recap.
No se enviaron respuestas ni se alteró progreso durante la verificación.

Implementación publicada: el detalle de lección resuelve el siguiente enlace
entre temas y la interfaz lo presenta. El seed ajustó la cadena completa pulso
→ dirección → notas → lectura → ritmo → repaso. La API pública confirmó
lectura → ritmo y ritmo → repaso con ID y código de tema correctos. API aprobó
20 pruebas unitarias, compilación y 4 e2e.

Avances confirmados desde el último relevo:

- La API publicada `93b7ffd` añadió al seed idempotente dos temas, dos
  ejercicios y dos lecciones: «Las siete notas naturales» y «Cinco notas en
  clave de sol». Render confirmó ese despliegue y el seed se ejecutó desde
  administración.
- Producción muestra los temas, sus lecciones y prácticas. Se comprobó la
  carga de ambos runners sin enviar respuestas ni modificar progreso.
- El núcleo técnico de práctica ya incluye feedback accionable para los seis
  tipos existentes, cola explicable, estados por habilidad y pruebas de
  contrato HTTP.

Implementación de `rhythm_pulse`, publicada y pendiente de siembra remota:

- API: tipo, normalización, generación determinista de un silencio en cuatro
  pulsos, evaluación por `pulsePosition`, revelación explícita y seed
  idempotente con la lección «Cuatro pulsos y un silencio» publicados como
  `f96cf04`.
- Frontend: contratos, botones de respuesta, patrón con posición vacía y
  formulario administrativo publicados como `2727738`.
- Validación técnica: API aprobó 19 pruebas unitarias, compilación y 4 pruebas
  e2e; frontend aprobó `npm run build` con Node 20.19.5. React Doctor no pudo
  inicializar su binding temporal de `oxc-parser` en macOS arm64; no se cambió
  ninguna dependencia de producto para ese problema externo.

Decisiones y límites:

- No se afirmará precisión temporal: la actividad sólo identifica un silencio
  que ya está representado visualmente.
- No se usan micrófono, MIDI ni respuestas inventadas para completar progreso.
- Las pruebas humanas de escucha, comprensión y umbrales siguen pendientes y
  se registrarán al final; lo completado hasta ahora es validación técnica.
- Render confirmó `f96cf04` como despliegue activo. La nueva sesión de
  automatización recuperó finalmente la pestaña administrativa autenticada:
  el seed idempotente se ejecutó sin error y creó el tema 20, ejercicio 13 y
  lección 7 de pulso y silencio. La ruta pública y el runner cargaron; se
  inspeccionó el patrón y sus controles sin enviar ninguna respuesta.
- La migración remota `20260907130000_topic_positions.sql` añadió una posición
  curricular persistida. Conservó el orden previo para los demás temas y dejó
  Fundamentos como pulso (1), dirección (2), notas (3) y lectura (4). Render
  publicó la API `9a4c752` y la sección pública confirmó esa misma secuencia.

Próximos pasos concretos:

1. Continuar con la siguiente práctica musical técnicamente verificable,
   manteniendo una alternativa sin instrumento.
2. Mantener las pruebas humanas de comprensión, accesibilidad y umbrales para
   el ciclo de validación final.
2. Dejar las pruebas humanas de comprensión, accesibilidad y umbrales para el
   ciclo de validación final.

## Dirección de producto confirmada

MusicAula es una plataforma de **solfeo**: lectura, ritmo, oído y teoría
conectados. El teclado/piano es una interfaz visual y sonora de apoyo; una ruta
instrumental de piano podrá existir después, pero no define el currículo ni es
requisito para aprender solfeo.

El frontend vive en este repositorio y la API/NestJS junto con el esquema de
datos viven en `../piano-app-api`. Ambos son parte modificable del producto y
deben evolucionar coordinadamente cuando cambien los contratos de aprendizaje.

## Incremento implementado y desplegado

Se completó el primer ejercicio nativo de solfeo centrado en oído:

- Nuevo tipo `melodic_direction`: identifica si dos notas consecutivas
  ascienden o descienden.
- El runner muestra las opciones **Asciende** / **Desciende**, conserva repetir
  audio, revelar y avanzar, y no exige teclado físico.
- La API genera pares melódicos deterministas, evalúa la dirección, devuelve
  feedback didáctico y registra una etiqueta débil cuando hay error.
- El catálogo administrativo puede crear el tipo y cuenta con un seed
  independiente de **Fundamentos de solfeo → Altura y dirección**. El seed
  histórico `basic` no se modifica.
- Los ejercicios y corridas existentes continúan siendo compatibles; las
  soluciones quedan serializadas en cada corrida.

Validación realizada:

- Frontend: `npm run build` y `npx tsc --noEmit` aprobados con Node 20.19.5
  mediante nvm.
- API: `pnpm test` (14 pruebas) y `pnpm run build` aprobados. Las pruebas
  nuevas cubren el contrato de listado de lecciones, la evaluación de avance
  tanto incompleta como completada y la estabilidad de las claves y posiciones
  del seed al re-ejecutarse.
- API HTTP: `pnpm test:e2e` aprobado con lectura de lecciones, evaluación
  autenticada simulada y validación de los endpoints de autoría administrativa.
- `react-doctor` no pudo ejecutarse incluso con Node 20.19.5: la instalación
  temporal de npm no resolvió el binding opcional de `oxc-parser`. No bloqueó
  compilación ni tipos; requiere reparar la caché/instalación temporal de npm
  antes de volver a intentarlo.

Promoción y despliegue:

- Frontend: commit `4eb67aa` (`feat: add solfege lessons and admin authoring`)
  integrado y subido a `development` y `main`.
- API: commit `a15d9bc` (`feat: add lesson contracts and solfege foundation`)
  integrado y subido a `development` y `main`.
- Frontend: corrección `ada2faa` (`fix: prevent exercise loading from waiting
  for audio`) integrada y subida por `development → main`. Vercel confirmó
  `READY` para ese commit en el dominio de producción.
- El flujo desplegado se verificó con sesión administrativa real. Tras el
  despliegue de la corrección, la entrada directa recuperó la corrida revelada
  con su solución y controles, sin quedarse esperando la activación del audio.

## Base de datos y acceso

Se recuperó en el repositorio de la API el esquema base observado de producción
en `src/supabase/20260507_learning_phase1.sql` y se añadió la migración
`src/supabase/20260904050609_harden_public_data_access.sql`.

La migración de endurecimiento **ya fue aplicada** a Supabase. Su resultado
verificado es:

- RLS está habilitado en las ocho tablas públicas de aplicación.
- `anon` y `authenticated` no tienen privilegios directos sobre esas tablas.
- Sólo el `service_role` de la API puede acceder a los datos mediante la Data
  API; el navegador usa Supabase únicamente para autenticación.
- Se retiraron políticas permisivas heredadas, triggers rotos que referían a
  `updated_at` inexistente y rutas de búsqueda mutables en funciones públicas.

Que no existan políticas RLS es intencional: el modelo acordado es
**API-servidor exclusivamente**, no acceso directo desde clientes externos.

La fundación del modelo de lecciones también fue aplicada: `lessons` guarda el
objetivo, prerrequisitos, finalización y siguiente código; `lesson_blocks`
ordena explicaciones, prácticas, reflexiones y cierres; `lesson_progress`
guarda evidencia por usuario. Los bloques de práctica referencian ejercicios
existentes, sin alterar sus corridas históricas. El contrato ya está expuesto
en la autoría administrativa y en la comprobación verificable de estudiante.

La lectura ya está expuesta por `GET /topics/:topicId/lessons` y
`GET /lessons/:id`; el frontend muestra las lecciones de un tema y presenta sus
bloques de texto y prácticas vinculadas. El seed `solfege-foundations` ahora
crea de forma idempotente la lección **¿La melodía sube o baja?**, con una
explicación, el ejercicio de dirección melódica y un cierre. La interfaz
administrativa puede crear o editar lecciones y reemplazar sus bloques; la API
verifica que una práctica vinculada pertenezca al tema de la lección.

El alumnado autenticado puede usar **Comprobar mi avance** al final de la
lección. `POST /lessons/:id/evaluate-progress` compara los intentos, precisión
y racha persistidos contra el criterio declarado en `completion`; registra
`lesson_progress` como completado o en progreso y devuelve exactamente qué
evidencia falta. Un invitado ve la alternativa de iniciar sesión, sin prometer
que su historial local se migrará automáticamente.

Pendientes operativos de Supabase, sin cambio automático realizado:

- Activar la protección contra contraseñas filtradas en Supabase Auth.
- Programar la actualización de PostgreSQL recomendada por Supabase.
- Definir una limpieza programada de `exercise_runs` expiradas y comprobar su
  efecto con una prueba de integración.

## Siguiente orden de trabajo

Los pendientes técnicos siguen a cargo del agente; no son una lista de tareas
que el usuario deba ejecutar. La revisión humana complementa las pruebas y no
bloquea el trabajo técnico independiente.

| Orden | Responsable | Próxima acción y evidencia de cierre |
| --- | --- | --- |
| 1 | Agente + escucha de QA | Completar en una sesión de prueba los seis intentos con respuestas escuchadas (80 % de precisión y racha 2), comprobar el estado completado y recargar. La sesión administrativa actual tiene 2 intentos, 50 % y racha 1; no se usarán revelar ni respuestas inventadas para alcanzar el umbral. Los casos de servicio/HTTP ya están cubiertos. |
| 2 | Agente | React Doctor sigue sin diagnóstico: con Node 18 falla por el binding opcional de `oxc-parser` y con Node 20 queda detenido durante su instalación temporal. Reintentar cuando la caché/registro de npm esté disponible, sin cambiar dependencias de producto. |
| 3 | Agente | Cerrado: en producción, ejecutar el seed de fundamentos y volver a Inicio mostró la sección sin recarga manual. |
| 4 | Usuario u otra persona que escuche | Probar varios pares y su repetición: confirmar que se oyen ambas notas, que el orden se distingue y que el feedback coincide con la dirección escuchada. El agente prepara el recorrido y registra/corrige los hallazgos. |
| 5 | Agente + revisión humana | Borrador preparado en [`mvp1-unit-draft.md`](mvp1-unit-draft.md): pulso, altura/dirección, nombres de notas y lectura inicial, con objetivos, prerrequisitos, evidencia y límites. Espera revisión musical antes de publicar contenido curricular nuevo. |
| 6 | Usuario/equipo + agente | Organizar prueba con estudiantes reales. El agente prepara protocolo y criterios de éxito y documenta resultados; el equipo aporta participantes y revisión pedagógica. No declarar currículo validado antes de esta evidencia. |

Después de cerrar y validar la primera unidad, el agente continúa con feedback
por error y repaso explicable usando `weakTags`, precisión y fecha de práctica,
según las puertas de avance de `docs/roadmap-mvps.md`.

La primera parte visible de ese repaso ya está implementada: la cola de la
portada consume `explanation`, calculada por la API para actividad nueva,
habilidad actual, recuperación tras precisión baja o repaso programado. El
cliente conserva un fallback temporal para una API aún no actualizada y no
interpreta etiquetas internas. Aún faltan feedback estructurado para todo el
catálogo, semántica documentada de cada etiqueta y una validación de
comprensión con personas.

El ejercicio publicado de dirección melódica también recibe `nextStep` desde
la API tras una respuesta incorrecta: repetir el par y comparar la altura del
segundo sonido con la del primero. No aparece al revelar la solución y no
modifica la evaluación ni el progreso; el cliente mantiene un fallback durante
la promoción coordinada.

Contrato técnico publicado:

- API: `pnpm run test` aprobó 17 pruebas, `pnpm run build` aprobó y `pnpm run
  test:e2e` aprobó 3 pruebas. Se cubren explicación de actividad nueva, actual,
  recuperación por precisión baja y repaso programado, además de `nextStep`
  para dirección melódica correcta, errónea y revelada.
- Frontend: `npm run build` aprobó con Node 20.19.5.
- React Doctor no pudo analizar el proyecto: `npx` no instaló el binding
  opcional `@oxc-parser/binding-darwin-arm64`. Es un problema de su instalación
  temporal; la compilación y comprobación de tipos sí aprobaron.
- API: commit `b635a4d` (`feat: explain practice recommendations`) integrado y
  subido mediante `development → main`. El frontend `d84bf10` (`feat: consume
  practice feedback contract`) se integró y subió por el mismo flujo.

## Pruebas del navegador integrado — 5 de septiembre (UTC)

- Producción, sesión administrativa real: seed de fundamentos ejecutado;
  sección, tema, ejercicio 10 y lección 1 disponibles sin 404. Autoría abrió
  objetivo, criterio y tres bloques; se guardaron sin modificar el contenido
  y la lectura del estudiante conservó sus textos y práctica vinculada.
- Flujo autenticado: respuesta incorrecta con explicación, repetir, respuesta
  correcta mediante teclado, siguiente corrida y revelar aprobados. El avance
  pasó de seis intentos pendientes a cuatro, precisión 50 % y racha 1. Revelar
  no añadió un acierto. Estas pruebas dejan dos respuestas en el perfil usado.
- Se reprodujo un bloqueo al recargar la corrida: la hidratación esperaba
  `Tone.start()` antes de quitar el indicador de carga. La corrección separa
  carga y audio; sólo reproduce automáticamente con contexto activo y muestras
  listas. El botón manual activa el audio antes de pedir la repetición a la API.
  También hay mensajes recuperables para errores de carga y reproducción.
- Corrección validada con `npm run build` (incluye lint/tipos) y navegador
  integrado en `localhost:3000`: entrada directa y recarga de corrida guardada
  muestran controles sin gesto previo. El puerto 3100 no está admitido por
  CORS de la API; usar 3000 para esta prueba.
- Verificación posterior al despliegue `ada2faa`: en producción se recuperó
  la misma corrida autenticada en estado `revealed`, con solución visible y
  botones Reproducir/Siguiente disponibles. El bloqueo observado quedó resuelto.
- React Doctor volvió a fallar por el binding opcional de `oxc-parser` en la
  instalación temporal de npm. La calidad audible y la finalización de lección
  con una sesión real siguen pendientes; no se infieren de los controles UI.
- Observación menor: tras el seed, la portada mostró el catálogo anterior
  hasta recargar. La administración ahora invalida las consultas `sections`,
  `topics`, `topicsBySection`, `topicExercises` y `topicLessons`, además de su
  propio catálogo, después de una mutación o seed. `npm run build` aprobó con
  Node 20.19.5; queda la comprobación visual del refresco.
- Verificación posterior del refresco en producción: desde una sesión
  administrativa de QA se ejecutó el seed de fundamentos y se volvió a Inicio
  mediante la navegación interna. «Fundamentos de solfeo» siguió visible sin
  recarga manual, con su tema, práctica y lección disponibles.
- La misma sesión de QA comprobó la lección: la API presentó correctamente la
  evidencia faltante (4 intentos, precisión actual 50 % frente a 80 % y racha
  1 frente a 2). No se forzó la finalización porque requiere escuchar y
  responder pares reales. Durante esa prueba se detectó que el tema mostraba
  «Topic no encontrado» mientras cargaba; el frontend ahora presenta carga,
  error recuperable o ausencia real del tema de forma diferenciada. La
  compilación aprobó; React Doctor volvió a quedarse detenido al instalarse de
  forma temporal y no emitió diagnóstico.
- Se preparó el borrador de la primera unidad y un protocolo de QA para la
  finalización de dirección melódica en
  [`mvp1-unit-draft.md`](mvp1-unit-draft.md). Es material de revisión, no
  contenido publicado ni evidencia de validación humana.

## Documentos fuente

- `CLAUDE.md`: comandos y flujo específicos de Claude Code; importa `AGENTS.md`.
- `AGENTS.md`: propósito, límites pedagógicos, arquitectura y reglas de
  trabajo.
- `docs/roadmap-mvps.md`: alcance y puertas de validación por MVP.
- Este archivo: estado operativo compacto y siguiente relevo.
- `docs/implementation-handoff.md`: relevo técnico detallado para retomar tras
  una compactación de contexto.
- `../piano-app-api/AGENTS.md` y `../piano-app-api/README.md`: contrato de la
  API, esquema y estado de las migraciones.
