# 007 — Búsqueda de alimentos

**Estado**: pendiente
**Depende de**: 004 (la revisión); independiente de 005/006

## Objetivo

Cargar alimentos sin IA: buscar productos envasados en Open Food Facts o reusar los de "Mis alimentos". Es también la salida cuando la IA falla o se agota la cuota.

## Alcance

**Incluye**
- Pestaña "Buscar" en `/agregar` con un único buscador.
- Resultados de Mis alimentos (primero) y de Open Food Facts.
- Proxy en el servidor para Open Food Facts.
- Elegir uno o varios resultados → `RevisionItems`.

**No incluye**
- Escaneo de código de barras (spec futura), carga de productos a Open Food Facts, base USDA.

## Diseño

**Mis alimentos**
- Query a `alimento_propio` (004) del usuario con `ILIKE` sobre el nombre normalizado.
- Orden: `usos` desc, `ultimoUso` desc. Máx. 10.
- Con el buscador vacío, mostrar los 10 más usados (acceso rápido).
- Al elegir: gramos = `gramosHabituales`, `fuente = mis_alimentos`.

**Open Food Facts**: `GET /api/alimentos/buscar?q=…`
- Requiere sesión; `q` de 2–80 caracteres.
- El servidor llama a la API de búsqueda de Open Food Facts (endpoint, parámetros y filtro por país Argentina: verificar en docs al implementar).
- User-Agent genérico de la app, como pide OFF para clientes automáticos (sin datos personales).
- Timeout ~5 s; si falla, responder lista vacía + flag `offDisponible: false`, sin romper la pantalla.
- Mapeo por producto:
  - `nombre` = nombre del producto + marca.
  - `kcal100` = `energy-kcal_100g`; si falta, `energy_100g` (kJ) / 4.184.
  - `proteina100`, `carbos100`, `grasa100` = `proteins_100g`, `carbohydrates_100g`, `fat_100g`.
  - Descartar productos sin kcal; macro faltante → 0 con marca "dato incompleto" en la UI.
  - Gramos por defecto = tamaño de porción si viene informado, si no 100.
- Máx. 20 resultados.
- Debounce de ~400 ms en el cliente.

**UI — pestaña Buscar**
- Input de búsqueda.
- Sección "Mis alimentos" y sección "Open Food Facts", cada resultado con nombre, kcal/100 g y un check.
- Botón "Revisar (n)" → `RevisionItems` con los elegidos.
- Si OFF no responde: "Open Food Facts no está disponible ahora", Mis alimentos sigue funcionando.

## Criterios de aceptación

1. Buscar un producto envasado conocido devuelve resultados de OFF con kcal y macros por 100 g.
2. Los alimentos ya confirmados antes aparecen primero, desde Mis alimentos.
3. Con el buscador vacío se ven los alimentos más usados.
4. Elegir varios resultados abre la revisión con todos; guardar los suma al día con la fuente correcta (`off` o `mis_alimentos`).
5. Un producto en kJ sin kcal se convierte bien; uno sin energía no aparece.
6. Si OFF falla o tarda, la pantalla avisa y Mis alimentos sigue usable.
7. Sin sesión el endpoint devuelve 401.

## Tests

- **Vitest**: mapeo de un producto OFF (completo, solo kJ, sin energía, macros faltantes, con y sin porción).
- **Vitest**: orden de Mis alimentos.
- **Playwright**: con un alimento propio sembrado, buscarlo → elegirlo → guardar → aparece en Hoy.
- **Playwright**: búsqueda OFF con la respuesta interceptada (`page.route` o mock del proxy) → resultados mapeados.

## Tareas

- [ ] Query de Mis alimentos + orden.
- [ ] Proxy `GET /api/alimentos/buscar` con timeout y User-Agent.
- [ ] Mapeo OFF → `ItemPropuesto` + tests.
- [ ] Pestaña Buscar con selección múltiple y debounce.
- [ ] Conectar con `RevisionItems` y con los atajos de error de 005/006.
- [ ] E2E.
- [ ] Probar en el celular con productos de góndola.
