# 012 — Favoritos

**Estado**: hecha
**Depende de**: 007

## Objetivo

Tener a un toque lo que como seguido (el budín de mamá) sin buscarlo.

## Alcance

- Corazón en cada ítem de Mis alimentos (pestaña Buscar) para marcarlo o desmarcarlo como favorito.
- Con el buscador vacío, una sección **Favoritos** arriba de todo y, debajo, Mis alimentos (los más usados que no son favoritos).
- Al buscar, los favoritos que coinciden aparecen primero, con el corazón lleno.

**No incluye**: favoritos de Open Food Facts que todavía no guardaste (al guardarlos pasan a Mis alimentos y ahí se marcan).

## Diseño

- Columna `favorito boolean not null default false` en `alimento_propio`.
- `buscarAlimentosPropios` devuelve `favorito` y ordena favoritos primero. Con la búsqueda vacía devuelve hasta 30; si no, hasta 10.
- Server action `marcarFavorito(id, favorito)` con chequeo de dueño.
- Corazón: botón aparte del checkbox de la fila, con `aria-pressed` y el nombre del alimento en su `aria-label`. Lleno en berenjena cuando está marcado y solo contorno cuando no.

## Criterios de aceptación

1. Tocar el corazón lo marca; al volver a entrar, el alimento está en Favoritos.
2. Desmarcarlo lo saca de Favoritos.
3. Elegir un favorito lo lleva a la revisión como cualquier otro ítem.
4. Se ve bien en claro y en oscuro.

## Tests

- **Playwright**: marcar → recargar → aparece en Favoritos; desmarcar → vuelve a Mis alimentos.

## Tareas

- [x] Migración `favorito`.
- [x] Consulta + acción.
- [x] Corazón y sección Favoritos.
- [x] E2E y capturas claro/oscuro.

## Desvíos

- Si todos los alimentos son favoritos, la sección Mis alimentos vacía no se muestra.
- El corazón se actualiza al instante y vuelve atrás si falla el guardado.
- Los E2E de Buscar ahora eligen el checkbox por rol, porque el nombre del alimento también figura en el `aria-label` del corazón.
