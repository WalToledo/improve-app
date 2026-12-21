# 007 — Búsqueda de alimentos

**Estado**: hecha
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

- [x] Query de Mis alimentos + orden.
- [x] Proxy `GET /api/alimentos/buscar` con timeout y User-Agent.
- [x] Mapeo OFF → `ItemPropuesto` + tests.
- [x] Pestaña Buscar con selección múltiple y debounce.
- [x] Conectar con `RevisionItems` y con los atajos de error de 005/006.
- [x] E2E.
- [ ] Probar en el celular con productos de góndola (el proxy se probó contra OFF real desde la compu: dulce de leche, yogur Ser, Oreo).

## Desvíos

- **OFF vía Search-a-licious** (`search.openfoodfacts.org/search`): la API v2/v3 no tiene búsqueda de texto y `/cgi/search.pl` es legado con límite de 10 req/min. Filtro por país con `countries:"en:argentina"` en la consulta Lucene; las marcas vienen como `xx:la-serenisima` y se limpian. URL configurable con `OFF_SEARCH_URL`.
- **Fuente por ítem**: una revisión desde Buscar mezcla `off` y `mis_alimentos`, así que `guardarItems` acepta `fuente` por ítem (si falta, usa la de la carga). Lo agregado a mano en esa revisión queda como `texto`.
- **Mis alimentos por endpoint propio** (`GET /api/alimentos/propios`) para que no espere a OFF (hasta 5 s).
- El orden de Mis alimentos se prueba en el E2E (es SQL), no en Vitest.
- En los E2E, `OFF_SEARCH_URL` apunta a un puerto cerrado: nunca se llama al OFF real y se prueba el caso "no disponible" de verdad. La búsqueda OFF con resultados se intercepta con `page.route`.
- `registro.spec` ya no trunca tablas enteras: borra solo sus fechas/nombres (los specs corren en paralelo).
- **Riesgo**: OFF limita por IP y las funciones de Vercel comparten IPs; si aparece el aviso "no disponible" seguido, habría que cachear resultados por búsqueda.
