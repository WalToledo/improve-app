# 014 — Cantidad por foto

**Estado**: hecha
**Depende de**: 006, 007, 013

## Objetivo

Sin balanza: elegir algo que ya tengo guardado (fideos, el budín de mamá) y que una foto del plato calcule solo los gramos, sin crear un alimento nuevo.

## Alcance

- En la revisión que se abre desde **Buscar**, un botón **"Calcular cantidades con foto"** arriba de la lista, con un consejo: sacar la foto desde arriba, con un tenedor o la mano al lado.
- Se pueden mandar hasta 4 fotos del mismo plato. En iPhone, el mismo botón ofrece sacar la foto o elegirla de la galería.
- La IA recibe los nombres y las kcal/100 g de lo que está en la lista y devuelve **solo los gramos** de cada cosa. Los nombres y los valores por 100 g no cambian, así que al guardar se suma al mismo alimento propio, sin duplicar.
- Si algo de la lista no aparece en la foto, deja los gramos que tenía y avisa: "No vi en la foto: …".

**No incluye**: que la pestaña Foto reconozca sola que el plato es un alimento propio.

## Diseño

- `FoodAnalyzer.estimarGramos({ imagenes, alimentos })` devuelve los gramos en el mismo orden de la lista (`null` = no aparece).
  - En Gemini usa el schema `{ porciones: [{ alimento, gramos }] }`, donde 0 significa que no aparece. Si la cantidad de porciones no coincide con la lista, se descarta y se reintenta.
  - El mock devuelve 150 g para cada alimento y `null` si el nombre dice "ausente".
- `POST /api/analizar/porciones` recibe un FormData con `imagen` (repetido) y `alimentos` en JSON (entre 1 y 10). Pide sesión, y las fotos se procesan en memoria y se descartan.
- `RevisionItems` tiene la prop `cantidadPorFoto`; solo la activa Buscar.

## Criterios de aceptación

1. Con dos alimentos elegidos, la foto completa los gramos y no cambia nombres ni valores por 100 g.
2. Lo que no se ve conserva sus gramos y aparece en el aviso.
3. Se guarda sobre el mismo alimento propio.
4. Se ve bien en claro y en oscuro.

## Tareas

- [x] `estimarGramos` en Gemini y en el mock
- [x] Endpoint `/api/analizar/porciones`
- [x] Botón y avisos en la revisión de Buscar
- [x] E2E y capturas en claro y oscuro

## Desvíos

- Prueba con Gemini real sobre la foto de prueba (un plato dibujado con una empanada y una porción de puré):
  - empanada: 120 g;
  - puré: 150 g;
  - un flan pedido que no estaba en la foto: lo devolvió como `null`.
- Falta probarlo con fotos reales en el iPhone.
