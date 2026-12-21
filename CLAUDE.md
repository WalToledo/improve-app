@AGENTS.md

# improve-app

PWA personal (un solo usuario, iPhone) para registrar comidas, calorías y macros con IA. Plan y estado: [specs/README.md](specs/README.md). Se trabaja una spec a la vez, en orden.

## Flujo de trabajo

- Nunca push directo a `main` (lo bloquea `.githooks/pre-push`): branch `feat/NNN-nombre` → PR → squash merge. Vercel despliega a producción en cada merge.
- Commits y PRs **sin** `Co-Authored-By` ni pie de "Generated with Claude Code".
- Al cerrar una spec: tildar tareas, poner `**Estado**: hecha` en la spec y en `specs/README.md`, anotar desvíos en la propia spec.
- UI: usar `src/components/ui/` y los tokens de `src/app/globals.css`. Fuente del sistema. Toda pantalla tiene que verse bien en claro y oscuro (`prefers-color-scheme`, sin toggle). Revisar con capturas Playwright 390×844 en ambos temas (esperar contenido antes de capturar).

## Memoria (Engram)

La memoria del proyecto vive en **Engram**, proyecto `improve-app`.

- Al empezar una conversación: `mem_context` y `mem_search` para recuperar decisiones y el estado.
- Después de cada cosa significativa (spec cerrada, decisión, bug con causa no obvia, gotcha, cambio de config) guardarla con `mem_save`. Formato **What / Why / Where / Learned**; si el tema ya existe, actualizar la misma entrada (`topic_key`, por ejemplo `improve-app/decisiones` o `improve-app/spec-004`) en vez de duplicar.
- Al cerrar una sesión de trabajo: `mem_session_summary`.
- Nada de secretos (keys, URLs de la base, contraseñas) en Engram.

## Comandos

| Qué | Comando |
|---|---|
| Dev | `npm run dev` |
| Unit | `npm test` (Vitest) |
| E2E | `npm run db:test:up` y después `npm run e2e` (Postgres local en Docker, puerto 5433; `AI_PROVIDER=mock`) — `docker compose down` al terminar |
| Tipos / lint / build | `npx tsc --noEmit` · `npm run lint` · `npm run build` |
| Migraciones | `npm run db:generate` → `npm run db:migrate` (aplica a Neon vía `.env`) |

## Gotchas

- `.env` (no versionado) tiene `DATABASE_URL` de Neon, `GEMINI_API_KEY`, `BETTER_AUTH_SECRET`. La URL de Neon tiene `&`: cargarla con `dotenv`, nunca con `source .env` en bash.
- Producción y desarrollo de Vercel usan la **misma** base Neon (`improve-db`, integración del Marketplace).
- IA detrás de `FoodAnalyzer` (`src/lib/ai/`): principal `gemini-3.5-flash-lite`, respaldo `gemini-3.1-flash-lite`, timeout 20 s. `gemini-2.5-*` ya no existe para keys nuevas.
- Next 16 con `cacheComponents`: no usar `export const dynamic`; lo dinámico va dentro de `<Suspense>` / `connection()`.
- Auth: `requireSession()` en toda server action y endpoint; `src/proxy.ts` solo hace la redirección optimista. Registro cerrado (`SIGNUP_ENABLED=false` + regla "ya existe un usuario").
