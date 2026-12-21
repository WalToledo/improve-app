# 010 — Foto + voz

**Estado**: pendiente
**Depende de**: 005, 006

## Objetivo

Registrar comidas caseras o muy específicas (un bizcochuelo de avena y frutos rojos) contando qué tienen con la voz. La foto da la porción; la descripción da la receta.

## Alcance

**Incluye**
- Botón de micrófono propio (ver Diseño) en las pestañas Foto y Texto. Graba audio, lo transcribe y lo pone en un campo editable "Contame qué tiene".
- Análisis combinado: foto y descripción en una sola llamada a Gemini.
- Las preparaciones caseras se devuelven como **un solo ítem**, con valores por 100 g calculados de la receta y gramos de la porción que se ve.
- Revisión más clara: valores por 100 g visibles sin desplegable y kcal de cada ítem.

**No incluye**
- Guardar recetas con ingredientes y rendimiento. Para repetirla alcanza con que quede en Mis alimentos, que ya pasa al guardar.

## Diseño

- **Ícono del micrófono:** SVG propio en línea, con el mismo trazo que los demás íconos de la app (redondeado, `currentColor`), dentro de un botón redondo berenjena (`bg-brand`). Grabando: fondo `error`, un anillo que late suave (sin animación con `prefers-reduced-motion`) y el contador de segundos al lado. Ni emoji ni el ícono de dictado del sistema.
- **Grabación:** `MediaRecorder` en el cliente, de hasta 60 s. En iOS el formato es `audio/mp4` y en otros navegadores `webm`. Se toca una vez para grabar y otra para parar, con un indicador de tiempo.
- **Transcripción:** endpoint `POST /api/transcribir` (con sesión) que manda el audio a Gemini y devuelve solo el texto en español. El audio no se guarda.
- **Análisis:** `/api/analizar/foto` acepta un campo opcional `descripcion` (de hasta 500 caracteres). Reglas del prompt:
  - si hay descripción, los ingredientes salen de ahí;
  - si es una preparación casera, va un solo ítem con valores de la receta;
  - la foto se usa para estimar los gramos.
- **Texto:** el 🎤 rellena el mismo textarea "¿Qué comiste?".
- **Mock** (`AI_PROVIDER=mock`): la transcripción devuelve un texto fijo y foto con descripción devuelve un ítem casero.

## Criterios de aceptación

1. En Foto, después de sacar la foto, se puede grabar o escribir una descripción, y el análisis la tiene en cuenta.
2. El 🎤 transcribe a texto editable en Foto y en Texto.
3. Un budín casero con su receta dictada vuelve como un solo ítem con valores coherentes con la receta.
4. En la revisión se ven y editan los valores por 100 g sin abrir nada.
5. Sin permiso de micrófono se muestra un aviso y se puede escribir igual.

## Tests

- **Vitest:** validación de la descripción y del audio (tipo y tamaño).
- **Playwright** (con mock): foto y descripción escrita llevan a la revisión con un ítem casero; el 🎤 aparece solo si hay `MediaRecorder`.
- **iPhone real:** grabar y analizar el bizcochuelo.

## Tareas

- [ ] Endpoint de transcripción + mock.
- [ ] Botón 🎤 reutilizable (Foto y Texto).
- [ ] Descripción en el análisis de foto + prompt.
- [ ] Revisión con valores visibles.
- [ ] Tests y capturas claro/oscuro.
- [ ] Probar en el iPhone.
