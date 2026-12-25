# MusicAula frontend — Claude Code

@AGENTS.md

`AGENTS.md` es la guía común para cualquier agente: producto, pedagogía, estado
y reglas de trabajo. Aquí sólo va lo específico de Claude Code; no dupliques
contenido entre ambos archivos.

## Al empezar

- Lee el inicio de `docs/current-status.md` (hasta el primer «Relevo inmediato»)
  y contrástalo con `git log`. Es largo: no lo cargues entero salvo que lo
  necesites.
- La API vive en el repositorio `themau1111/piano-app-api`. En local está en
  `../piano-app-api` (también enlazada como `backend-api`, ignorada
  por Git). En una sesión en la nube puede faltar: añádela antes de cambiar un
  contrato, no supongas su comportamiento.

## Comandos

Usa Node 20 o posterior y npm (el lockfile es `package-lock.json`).

| Para | Comando |
| --- | --- |
| Desarrollo | `npm run dev` (puerto 3000; es el que admite CORS en la API) |
| Tipos | `npx tsc --noEmit` |
| Lint | `npm run lint` |
| Build de producción | `npm run build` |
| Pruebas del afinador, la voz, el ritmo, el piano, la guitarra y el dictado | `npm test` (Node 22.18 o posterior) |

- Sólo el afinador, las rutas de voz, piano y guitarra, el ritmo y el dictado tienen pruebas. Antes de dar algo por terminado
  ejecuta `npm run build`: incluye lint y tipos, y es lo que ejecuta Vercel. Que
  `tsc` apruebe no basta.
- El build necesita `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`;
  para comprobar que compila sirven valores ficticios. No leas ni muestres `.env`.

## Dónde está cada cosa

- `src/lib/exercises/contracts.ts`: tipos de ejercicio. Debe coincidir con
  `src/exercises/types.ts` de la API.
- `src/lib/api/`: llamadas HTTP a la API.
- `src/app/components/exercise/ExerciseRunner.tsx`: ejecución, audio y feedback.
- `src/app/practice/`: práctica libre. `src/app/sections/`: rutas y lecciones.
- `src/lib/tuner/`: detección de tono del afinador; la página está en
  `src/app/tuner/` y el micrófono en `src/app/hooks/useVoiceTuner.ts`.
- `src/lib/rhythm/`: patrones, evaluación de toques y avance de `/rhythm`.
- `src/lib/dictation/`: niveles, evaluación y avance de `/dictation`.
- `src/lib/voice/`: lecciones, evaluación y avance de la ruta de voz (`/voice`).
- `src/lib/piano/`: lecciones, evaluación y avance de la ruta de piano (`/piano`).
- `src/lib/guitar/`: lecciones, evaluación, sonido y avance de la ruta de guitarra (`/guitar`).
- `src/app/admin/page.tsx`: catálogo, lecciones y seeds.

## Requieren permiso explícito del usuario

Ejecutar seeds o llamadas de administración contra producción, aplicar
migraciones, y enviar respuestas o revelar soluciones con una cuenta real. El
flujo de ramas es `development` y después `main`.

## Contexto entre sesiones

`.claude/settings.json` define dos hooks de sólo lectura:

- `PreCompact` indica qué debe conservar el resumen de la compactación
  (`.claude/hooks/compact-instructions.md`).
- `SessionStart`, al reanudar o tras compactar, muestra rama, cambios y commits
  recientes (`.claude/hooks/session-context.sh`).

Ninguno escribe en `docs/`: actualizar `docs/current-status.md` es tarea tuya
al cerrar un avance.
