# 005 — Carga por texto

**Estado**: hecha
**Depende de**: 004

## Objetivo

Escribir lo que comí en lenguaje natural ("200 g de milanesa con puré y una coca chica") y que Gemini lo convierta en ítems con gramos y macros, listos para revisar y guardar. Arma el circuito completo IA → revisión → guardar que después reutiliza la foto.

## Alcance

**Incluye**
- Pestaña "Texto" en `/agregar`.
- Endpoint que llama a `FoodAnalyzer.analizarTexto` (Gemini).
- Prompt + schema Zod de la respuesta, con un reintento.
- Manejo de errores con salida a otras fuentes.

**No incluye**
- Foto (006), búsqueda (007), historial de prompts.

## Diseño

**Endpoint**: `POST /api/analizar/texto`
- Body: `{ texto: string }` (1–500 caracteres, validado con Zod).
- Requiere sesión.
- Respuesta OK: `{ items: ItemPropuesto[] }`.
- Respuesta error: `{ error: "no_es_comida" | "cuota" | "invalido" | "red" }` con status 422 / 429 / 502 / 502.

**Schema de la IA (Zod)**
```
{ items: [{ nombre: string, gramos: number > 0,
            kcal100: number ≥ 0, proteina100: number ≥ 0,
            carbos100: number ≥ 0, grasa100: number ≥ 0 }] }
```
- Lista vacía → `no_es_comida`.
- Pedirle a Gemini salida JSON estructurada (modo JSON / response schema: verificar en docs al implementar).

**Prompt** (en el código, versionado)
- Rol: nutricionista que estima porciones de comida argentina.
- Separar en alimentos individuales; convertir unidades caseras ("1 empanada", "un plato", "una taza") a gramos estimados.
- Valores siempre por 100 g del alimento tal como se come (cocido, frito, etc.).
- Nombres en español rioplatense, cortos.
- Si el texto no describe comida, devolver `items: []`.

**Flujo**
1. Respuesta de Gemini → `JSON.parse` + Zod.
2. Si falla el parseo o la validación → un reintento; si vuelve a fallar → `invalido`.
3. Error 429 / cuota de Gemini → `cuota` (sin reintento).
4. OK → `RevisionItems` (004) con `fuente = texto`.

**UI — pestaña Texto**
- Textarea con placeholder de ejemplo, botón "Analizar", estado de carga.
- Errores:
  - `no_es_comida`: "No reconocí comida en el texto. Probá describirlo distinto."
  - `cuota`: "Se agotó la cuota gratis de la IA por ahora." + botones "Buscar alimento" y "Mis alimentos" (pestaña Buscar).
  - `invalido` / `red`: "No pude analizarlo. Probá de nuevo." + mismo acceso a Buscar.

## Riesgos

- **Privacidad**: en el free tier de Gemini, Google puede usar los datos enviados para mejorar sus productos. Aceptado para descripciones de comida; no mandar nada personal en el texto.
- Las estimaciones de gramos pueden errar mucho: por eso la revisión es obligatoria.
- Los límites del free tier pueden cambiar: el manejo de `cuota` tiene que degradar bien.

## Criterios de aceptación

1. Un texto con varios alimentos se convierte en varios ítems editables.
2. Unidades caseras llegan convertidas a gramos.
3. Guardar desde la revisión los suma al día y comida elegidos con `fuente = texto`.
4. Un texto que no es comida muestra el mensaje `no_es_comida` y no abre la revisión.
5. Con cuota agotada se muestra el aviso y el acceso a Buscar / Mis alimentos.
6. Una respuesta mal formada se reintenta una vez antes de mostrar error.
7. Sin sesión el endpoint devuelve 401.

## Tests

- **Vitest**: validación Zod con fixtures (válido, campos faltantes, negativos, lista vacía); lógica de reintento con un analizador falso que falla una vez y después responde bien; mapeo de error de cuota.
- **Playwright** (`AI_PROVIDER=mock`): escribir texto → revisión con los ítems del fixture → editar gramos → guardar → Hoy muestra el total correcto.
- **Playwright**: fixture de cuota → se ve el aviso y el botón a Buscar.

## Tareas

- [x] Schema Zod `ItemPropuesto` compartido (lo reusan 006 y 007).
- [x] Prompt de texto.
- [x] `analizarTexto` en la implementación Gemini + fixtures en el mock.
- [x] Endpoint `POST /api/analizar/texto` con reintento y mapeo de errores.
- [x] Pestaña Texto conectada a `RevisionItems`.
- [x] Tests unitarios y E2E.
- [ ] Probar en el celular con comidas reales y ajustar el prompt (el prompt se probó contra Gemini real desde la compu; falta el celular).

## Desvíos

- `ItemPropuesto`, `analizarTexto` en Gemini, JSON schema y el reintento ya existían desde la 001. Acá se separó el reintento en `pedirConReintento` (`src/lib/ai/parse.ts`) para testearlo sin Gemini, y la cuota también se detecta por `RESOURCE_EXHAUSTED` en el mensaje.
- El prompt de texto agrega reglas propias sobre el prompt base. Probado con Gemini real: separa alimentos, convierte unidades caseras, detecta "no es comida". Se ajustó porque en "200 g de milanesa con puré" repartía los 200 g entre los dos ítems.
- La pestaña Texto conserva "O cargalo a mano" (revisión vacía) de la 004.
- "Buscar alimento" y "Mis alimentos" llevan los dos a la pestaña Buscar (Mis alimentos vive ahí en la 007).
- Body inválido (vacío o > 500 caracteres) → 400 con mensaje, no está en la tabla de errores de la spec.
- Mock: los textos `cuota` y `falla` simulan esos errores para los E2E.
