# 002 — Auth

**Estado**: en progreso
**Depende de**: 001

## Objetivo

Que solo yo pueda usar la app (y gastar mi cuota de Gemini): login con email y contraseña, registro cerrado una vez creada mi cuenta, y todas las rutas y endpoints protegidos.

## Alcance

**Incluye**
- Better Auth con email + password y adaptador de Drizzle.
- Pantalla de login.
- Registro de la primera cuenta y cierre automático del registro.
- Protección de páginas y endpoints de API.
- Logout.

**No incluye**
- OAuth, recuperación de contraseña por email, verificación de email, multiusuario.

## Diseño

**Tablas**: las que genera Better Auth para Drizzle (usuario, sesión, cuenta, verificación). Generarlas con su CLI y migrar con Drizzle; nombres exactos: verificar en docs al implementar.

**Cierre del registro**
- Variable `SIGNUP_ENABLED` (default `false`).
- Además, en el hook/handler de registro: si ya existe algún usuario, rechazar siempre (aunque la variable esté en `true`).
- Flujo: levantar con `SIGNUP_ENABLED=true`, crear mi cuenta, volver a `false`.

**Rutas**
| Ruta | Acceso |
|---|---|
| `/login` | pública |
| `/api/auth/*` | handler de Better Auth |
| todo lo demás (`/`, `/perfil`, `/api/*`) | requiere sesión |

**Protección**
- Middleware/proxy que redirige a `/login` si no hay cookie de sesión (chequeo optimista).
- Cada endpoint de API y server action valida la sesión del lado servidor y responde 401 si no hay. La validación real vive acá, no solo en el middleware.

**UI**: `/login` con email, contraseña, botón "Entrar" y mensaje de error genérico ("Email o contraseña incorrectos"). Botón "Salir" en Perfil (003).

## Criterios de aceptación

1. Sin sesión, entrar a `/` redirige a `/login`.
2. Con credenciales correctas, el login lleva a `/` y la sesión persiste al cerrar y reabrir la PWA.
3. Con credenciales incorrectas, se muestra el error genérico y no se crea sesión.
4. Con un usuario ya creado, cualquier intento de registro falla (UI o API directa).
5. Llamar a un endpoint `/api/*` sin sesión devuelve 401.
6. "Salir" cierra la sesión y vuelve a `/login`.

## Tests

- **Vitest**: la regla de cierre de registro (hay usuario → rechaza; no hay usuario y flag on → permite).
- **Playwright**: login exitoso con usuario sembrado en la DB de test → ve la home.
- **Playwright**: login fallido muestra el error.
- **Playwright**: ruta protegida sin sesión redirige a `/login`.
- Helper de E2E para loguearse una vez y reusar el estado de sesión en las demás specs.

## Tareas

- [x] Instalar y configurar Better Auth con adaptador Drizzle.
- [x] Generar tablas de auth y migrar.
- [x] Handler `/api/auth/*`.
- [x] Regla de registro cerrado (`SIGNUP_ENABLED` + "ya existe usuario").
- [x] Middleware de redirección + helper `requireSession()` para API/server actions.
- [x] Pantalla `/login`.
- [x] Seed de usuario para E2E + helper de login en Playwright.
- [x] Tests unitarios y E2E.
- [ ] Crear mi cuenta en prod y cerrar el registro. (lo hace el usuario: `SIGNUP_ENABLED=true` → `/registro` → volver a `false`)
