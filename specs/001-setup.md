# 001 — Setup del proyecto

**Estado**: hecha (falta verificar en iPhone)
**Depende de**: —

## Objetivo

Dejar el esqueleto andando de punta a punta: app Next.js instalable como PWA en el celular, conectada a Postgres, con tests unitarios y E2E configurados, el cliente de Gemini detrás de una interfaz mockeable y deploy en Vercel.

## Alcance

**Incluye**
- Next.js (App Router) + TypeScript estricto.
- PWA: manifest, íconos, `display: standalone`, theme color, layout mobile-first.
- Neon Postgres + Drizzle ORM con migraciones versionadas.
- Variables de entorno y `.env.example`.
- Vitest y Playwright configurados, con DB de test separada.
- Interfaz `FoodAnalyzer` para la IA, con implementación real (Gemini) y mock (fixtures JSON).
- Helper de fecha del día en zona Argentina.
- Repo en GitHub + deploy en Vercel.

**No incluye**
- Auth (002), pantallas de negocio, modo offline / service worker con caché.

## Diseño

**Estructura sugerida**
```
src/app/            rutas (App Router)
src/db/schema.ts    tablas Drizzle
src/db/index.ts     cliente Drizzle (Neon)
src/lib/ai/         FoodAnalyzer: tipos, gemini.ts, mock.ts
src/lib/fecha.ts    helper de zona horaria
drizzle/            migraciones generadas
tests/unit/         Vitest
tests/e2e/          Playwright
tests/fixtures/     respuestas de IA e imágenes de prueba
```

**Variables de entorno**
| Variable | Uso |
|---|---|
| `DATABASE_URL` | Postgres (Neon en prod, DB de test en E2E) |
| `GEMINI_API_KEY` | API de Gemini (solo servidor) |
| `BETTER_AUTH_SECRET` | secreto de sesión (002) |
| `BETTER_AUTH_URL` | URL base de la app (002) |
| `AI_PROVIDER` | `gemini` (default) o `mock` para E2E |

**FoodAnalyzer**: interfaz única que consumen 005 y 006.
- `analizarTexto(texto) → ResultadoAnalisis`
- `analizarImagen(imagen) → ResultadoAnalisis`
- `ResultadoAnalisis` = lista de ítems `{ nombre, gramos, kcal100, proteina100, carbos100, grasa100 }` o error tipado (`no_es_comida`, `cuota`, `invalido`, `red`).
- Se elige la implementación por `AI_PROVIDER`; el mock lee fixtures de `tests/fixtures/ai/`.
- SDK `@google/genai`. Modelo principal `gemini-3.5-flash-lite` y respaldo `gemini-3.1-flash-lite` (variables `GEMINI_MODEL` / `GEMINI_MODEL_FALLBACK`), timeout de 20 s por llamada. Si el principal falla por red, cuota o modelo retirado, se prueba el respaldo. `gemini-2.5-flash` ya no está disponible para keys nuevas.

**Fecha del día**: `fechaDelDia(instante = ahora)` devuelve `YYYY-MM-DD` en `America/Argentina/Buenos_Aires` usando `Intl.DateTimeFormat`. Siempre se calcula en el servidor.

**DB de test**: branch de Neon dedicado o Postgres local en Docker; Playwright corre migraciones antes de la suite y limpia tablas entre tests.

## Criterios de aceptación

1. `npm run dev` levanta la app y la home renderiza en un viewport de celular.
2. Desde Safari en iPhone (Compartir → "Agregar a pantalla de inicio") la app se instala y abre en modo standalone.
3. `npm run db:migrate` aplica migraciones contra `DATABASE_URL`.
4. `npm test` corre Vitest y pasa.
5. `npm run e2e` corre Playwright contra la DB de test con `AI_PROVIDER=mock`.
6. `GEMINI_API_KEY` nunca aparece en el bundle del cliente.
7. `fechaDelDia` devuelve el día argentino aunque el servidor esté en UTC.
8. El deploy de Vercel en `*.vercel.app` responde y tiene las env vars cargadas.

## Tests

- **Vitest**: `fechaDelDia` con instantes UTC cerca de medianoche (ej. 02:30 UTC → día anterior en AR).
- **Vitest**: el mock de `FoodAnalyzer` devuelve el fixture esperado.
- **Playwright**: smoke test, la home carga y el manifest es accesible.

## Tareas

- [x] Crear app Next.js + TS (App Router). Falta: repo en GitHub.
- [x] Manifest PWA, íconos, meta tags mobile.
- [x] Neon + Drizzle: cliente, schema vacío, scripts de migración.
- [x] `.env.example` con todas las variables.
- [x] `FoodAnalyzer`: tipos, implementación Gemini, mock con fixtures.
- [x] Helper `fechaDelDia` + test.
- [x] Vitest configurado.
- [x] Playwright configurado con DB de test y `AI_PROVIDER=mock`.
- [x] Proyecto en Vercel con env vars; primer deploy.
- [ ] Instalar la PWA en el iPhone (Safari) y verificar.
