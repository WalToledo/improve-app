<div align="center">

<img src="public/icon-512.png" alt="Logo de improve" width="112" height="112">

# improve

**Registro de comidas, calorías y macros con IA, hecho a medida para el iPhone.**

Sacás una foto, escribís o dictás lo que comiste, la IA estima alimentos y gramos,
revisás y guardás. La app compara el día contra una meta calculada con tus datos.

[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Gemini](https://img.shields.io/badge/IA-Gemini-8e75b2?logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![Neon](https://img.shields.io/badge/DB-Neon%20Postgres-00e599?logo=postgresql&logoColor=white)](https://neon.tech)
[![Vercel](https://img.shields.io/badge/deploy-Vercel-000?logo=vercel)](https://improve-app-roan.vercel.app)

</div>

<p align="center">
  <img src="docs/capturas/hoy-light.png" alt="Pantalla Hoy en modo claro: anillo de calorías y barras de macros" width="200">
  <img src="docs/capturas/buscar-dark.png" alt="Buscar en modo oscuro: favoritos, mis recetas y mis alimentos" width="200">
  <img src="docs/capturas/revision-light.png" alt="Revisión antes de guardar con cantidades calculadas por foto" width="200">
  <img src="docs/capturas/perfil-dark.png" alt="Perfil en modo oscuro con la meta diaria" width="200">
</p>

## Qué hace

| | |
|---|---|
| 📸 **Foto** | Una o varias fotos del plato; la IA reconoce los alimentos y estima los gramos. |
| ✍️ **Texto y voz** | "Dos empanadas de carne y una coca zero", escrito o dictado con el micrófono. |
| 🔎 **Buscar** | Open Food Facts + *Mis alimentos*, con **Favoritos** ❤️ y **Mis recetas**. Renombrar y borrar. |
| ⚖️ **Cantidad por foto** | Elegís alimentos ya guardados y la foto solo calcula cuántos gramos hay en el plato. |
| ✅ **Revisión** | Todo se edita antes de guardar: cambiar los gramos recalcula kcal y macros. |
| 🎯 **Meta** | Mifflin-St Jeor × actividad − déficit, con piso de seguridad y ajuste manual. |
| 🏃 **Ejercicio** | Contás la actividad y la IA estima MET y minutos; la mitad de lo quemado suma a la meta. |
| 📅 **Semana** | Tira semanal en *Hoy*, días pasados editables, historial de peso. |
| 🔔 **Avisos** | Notificaciones push para cada comida, el peso y el resumen del día. |
| 🌗 **Claro y oscuro** | Sigue al sistema. Instalable como PWA desde Safari. |

## Stack

- **Next.js 16** (App Router, `cacheComponents`, server actions) · **React 19** · **TypeScript**
- **Tailwind CSS 4** con tokens propios ([`globals.css`](src/app/globals.css)) y componentes en [`src/components/ui`](src/components/ui)
- **Neon Postgres** + **Drizzle ORM** · **Better Auth** (email y contraseña, registro cerrado)
- **Gemini** (`@google/genai`) detrás de la interfaz `FoodAnalyzer`, con salida JSON validada con **Zod**, reintento y modelo de respaldo
- **Web Push** + Vercel Schedules cada 15 minutos para los avisos
- **Vitest** para la lógica y **Playwright** para E2E, con la IA mockeada y una base Postgres local en Docker

## Estructura

```
src/
├── app/              Pantallas (Hoy, Agregar, Ejercicio, Perfil) y endpoints /api
├── components/       Revisión de ítems y componentes de UI
├── db/               Esquema Drizzle
└── lib/
    ├── ai/           FoodAnalyzer: Gemini y mock
    ├── registro/     Comidas, Mis alimentos, favoritos y recetas
    ├── meta/         Cálculo de la meta y el peso
    ├── ejercicio/    kcal netas por MET
    └── avisos/       Notificaciones push
drizzle/              Migraciones
specs/                Specs del producto, una por funcionalidad
tests/                unit (Vitest) y e2e (Playwright)
```

## Desarrollo local

Requisitos: Node 22+, Docker (para los E2E) y una base Postgres (por ejemplo Neon).

```bash
npm install
cp .env.example .env.local   # completar los valores
npm run db:migrate
npm run dev
```

| Qué | Comando |
|---|---|
| Servidor de desarrollo | `npm run dev` |
| Tests unitarios | `npm test` |
| E2E | `npm run db:test:up` y después `npm run e2e` |
| Tipos, lint y build | `npx tsc --noEmit` · `npm run lint` · `npm run build` |
| Migraciones | `npm run db:generate` → `npm run db:migrate` |

Con `AI_PROVIDER=mock` la app funciona sin key de Gemini (es lo que usan los E2E).

## Cómo se trabaja

El producto se arma por specs, una a la vez y en orden: [`specs/README.md`](specs/README.md) tiene las decisiones y el estado. Nada va directo a `main` (lo bloquea un hook `pre-push`): branch → PR → squash merge, y Vercel despliega producción en cada merge.

---

<sub>Proyecto personal de un solo usuario. Producción: <a href="https://improve-app-roan.vercel.app">improve-app-roan.vercel.app</a></sub>
