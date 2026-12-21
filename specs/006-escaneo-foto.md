# 006 — Escaneo de foto

**Estado**: hecha
**Depende de**: 005

## Objetivo

Sacarle una foto al plato y que Gemini identifique los alimentos con gramos estimados y macros, reusando el mismo schema, reintento, errores y pantalla de revisión de la carga por texto.

## Alcance

**Incluye**
- Pestaña "Foto" en `/agregar`: cámara del celular o elegir de la galería.
- Compresión en el cliente antes de subir.
- Endpoint que llama a `FoodAnalyzer.analizarImagen` (Gemini con visión).
- Descarte de la imagen después de analizarla.

**No incluye**
- Guardar fotos, código de barras (spec futura), varias fotos por análisis.

## Diseño

**Captura**
- `<input type="file" accept="image/*" capture="environment">`: abre la cámara trasera en el celular y permite galería. Sin librerías de cámara.
- Preview de la foto con botones "Analizar" y "Otra foto".

**Compresión (cliente)**
- Redimensionar a lado mayor ~1024 px y exportar JPEG calidad ~0.8 con canvas (`createImageBitmap` + `canvas.toBlob`).
- Objetivo: < ~300 KB, muy por debajo del límite de 4.5 MB de body en Vercel.
- Respetar la orientación EXIF (verificar en docs al implementar: `createImageBitmap` con `imageOrientation`).

**Endpoint**: `POST /api/analizar/foto`
- Body `multipart/form-data` con `imagen` (JPEG/PNG/WebP, máx. 2 MB, validado en el servidor).
- Requiere sesión.
- Misma respuesta y códigos de error que `/api/analizar/texto` (005).
- La imagen se procesa en memoria y no se escribe en disco, DB ni Blob.

**Prompt de visión**
- Mismas reglas que el de texto (005): ítems separados, gramos estimados de lo que se ve, valores por 100 g, nombres rioplatenses.
- Usar referencias visuales para la porción (plato, cubiertos, mano).
- Si la imagen no muestra comida → `items: []`.
- Reutiliza el schema Zod `ItemPropuesto` y la lógica de reintento de 005.

**UI — errores**
- `no_es_comida`: "No reconocí comida en la foto." + botón "Describirlo en texto" (pasa a la pestaña Texto).
- `cuota`, `invalido`, `red`: mismos mensajes y salidas que 005.
- OK → `RevisionItems` con `fuente = foto`.

## Riesgos

- **Privacidad**: en el free tier de Gemini, Google puede usar las imágenes enviadas para mejorar sus productos. Sacar fotos solo del plato, sin caras ni documentos.
- La estimación de porciones por foto es la menos precisa: la revisión es obligatoria.
- Cada foto consume más cuota que un texto; la compresión ayuda.

## Criterios de aceptación

1. En el celular, "Foto" abre la cámara trasera y también permite elegir de la galería.
2. La imagen enviada pesa menos de ~300 KB y tiene lado mayor ≤ 1024 px.
3. Una foto de un plato produce ítems editables en la revisión.
4. Una foto que no es comida muestra el mensaje y el botón para pasar a Texto.
5. Al guardar, los ítems quedan con `fuente = foto`.
6. La imagen no queda guardada en ningún lado después del análisis.
7. Archivos que no son imagen o de más de 2 MB se rechazan con error claro.

## Tests

- **Vitest**: cálculo de dimensiones de redimensionado (horizontal, vertical, imagen ya chica que no se agranda); validación de tipo y tamaño en el endpoint.
- **Playwright** (`AI_PROVIDER=mock`): subir imagen de fixture → revisión con ítems del fixture → guardar → aparecen en Hoy.
- **Playwright**: fixture `no_es_comida` → mensaje + botón lleva a la pestaña Texto.

## Tareas

- [x] Input de captura + preview.
- [x] Compresión en cliente + test de dimensiones.
- [x] Prompt de visión.
- [x] `analizarImagen` en la implementación Gemini + fixtures en el mock.
- [x] Endpoint `POST /api/analizar/foto` con validación de archivo.
- [x] Conectar con `RevisionItems` y el atajo a Texto.
- [x] Tests unitarios y E2E (imagen fixture en `tests/fixtures/`).
- [ ] Probar en el celular con platos reales y ajustar el prompt (la llamada de visión se probó contra Gemini real con una imagen sintética; falta el celular).

## Desvíos

- **Dos botones**, "Sacar foto" (`capture="environment"`) y "Galería" (sin `capture`): en iPhone, con `capture` se abre solo la cámara y no ofrece galería, así que un único input no cumplía el criterio 1.
- **Compresión con `<img>` + canvas** en vez de `createImageBitmap`: dibujar un `<img>` ya aplica la orientación EXIF en Safari 13.1+ y Chrome 81+, sin depender del soporte de `imageOrientation`.
- El input se vacía después de cada elección: si no, elegir la misma foto otra vez no dispara `change`.
- `useAnalisis` / `AvisoError` / `Revision` (`src/app/agregar/analisis.tsx`) quedaron compartidos entre Texto y Foto; el mapeo resultado → HTTP es `src/app/api/analizar/respuesta.ts`.
- E2E de `no_es_comida`: la respuesta se simula con `page.route` (el mock no distingue imágenes); el mapeo del servidor es el mismo que el de texto, ya testeado.
- El tamaño enviado se mide en el E2E envolviendo `fetch` (Chromium no reporta bodies con blobs). La imagen de prueba `tests/fixtures/plato.jpg` (2400×1600, 1,1 MB) sale a 1024×683 y < 300 KB.
