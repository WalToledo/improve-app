# improve-app — specs

App personal (PWA mobile-first) para registrar lo que como en el día y bajar de peso: cargo comida sacando una foto, escribiendo en texto libre o buscando en una base de alimentos; la IA (Gemini) estima alimentos, gramos, calorías y macros; yo reviso y edito antes de guardar, y la app compara el total del día contra una meta calculada a partir de mis datos. Uso de un solo usuario, sin pagar suscripciones.

## Decisiones

| Tema | Decisión |
|---|---|
| Plataforma | PWA mobile-first instalable en iPhone (Safari), UI en español rioplatense, todo en gramos |
| Stack | Next.js (App Router) + TypeScript, Neon Postgres + Drizzle, deploy en Vercel (free) |
| Auth | Better Auth email + password, registro cerrado después de crear mi cuenta |
| IA | Gemini free tier (foto + texto), salida JSON validada con Zod, 1 reintento |
| Alimentos | Texto libre vía IA + Open Food Facts + "Mis alimentos" (reusables sin IA) |
| Revisión | Siempre editable antes de guardar; cambiar gramos recalcula kcal y macros |
| Comidas | Desayuno / almuerzo / merienda / cena / snack, sugerida por la hora |
| Día | Corte a medianoche `America/Argentina/Buenos_Aires`; se editan días pasados |
| Meta | Mifflin-St Jeor × actividad − déficit, piso de seguridad, macros calculados, override manual |
| Peso | Historial con fecha; la meta usa el último peso |
| Fotos | Se comprimen en el cliente (~1024 px) y se descartan tras analizarlas |
| Errores IA | "No reconocí comida" → pasar a Texto; cuota agotada → Buscar / Mis alimentos |
| Tests | Vitest para lógica + Playwright E2E con Gemini mockeado y DB de test aparte |
| Diseño | Fuente del sistema (SF Pro), berenjena como marca; proteína verde, carbos mostaza, grasas rojo; claro y oscuro siempre según el sistema |
| Git | Nada directo a `main`: branch + PR (hook `pre-push`). Commits y PRs sin coautoría de Claude |

## Specs (en orden)

| # | Spec | Estado |
|---|---|---|
| 000 | [Design system](000-design-system.md) | hecha |
| 001 | [Setup](001-setup.md) | hecha |
| 002 | [Auth](002-auth.md) | hecha |
| 003 | [Perfil y meta](003-perfil-y-meta.md) | hecha |
| 004 | [Registro diario](004-registro-diario.md) | hecha |
| 005 | [Carga por texto](005-carga-por-texto.md) | hecha |
| 006 | [Escaneo de foto](006-escaneo-foto.md) | hecha |
| 007 | [Búsqueda de alimentos](007-busqueda-alimentos.md) | hecha |
| 008 | [Semana en Hoy](008-semana-en-hoy.md) | hecha |
| 009 | [Notificaciones](009-notificaciones.md) | hecha |
| 010 | [Foto + voz](010-foto-y-voz.md) | hecha |
| 011 | [Ejercicio extra](011-ejercicio.md) | hecha |
| 012 | [Favoritos](012-favoritos.md) | hecha |
| 013 | [Mis recetas](013-recetas.md) | hecha |
| 014 | [Cantidad por foto](014-cantidad-foto.md) | hecha |

Texto va antes que foto a propósito: arma todo el circuito IA → revisión → guardar con algo fácil de probar; la foto después solo cambia la entrada.

## Estado actual

- Producción: https://improve-app-roan.vercel.app (deploy automático en cada merge a `main`).
- Repo: https://github.com/WalToledo/improve-app (privado).
- Hechas: 000–014. Avisos probados en el iPhone. Falta probar en el iPhone el micrófono y las varias fotos.

## Futuras (sin detallar)

- Escaneo de código de barras (Open Food Facts por EAN).
- Gráficos de progreso (peso y kcal en el tiempo).
- Recetas y comidas frecuentes (combos guardados).

## Flujo de trabajo

1. Una spec a la vez, en orden.
2. Implementar lo que dice la spec, nada más.
3. Tests: Vitest para la lógica nueva + el E2E de Playwright que pide la spec.
4. Verificar a mano en el celular (PWA instalada, deploy de Vercel).
5. Marcar la spec como `hecha` acá y en su archivo; anotar desvíos en la propia spec.
