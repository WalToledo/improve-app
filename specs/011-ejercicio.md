# 011 — Ejercicio extra

**Estado**: pendiente
**Depende de**: 003, 004, 010

## Objetivo

Registrar el ejercicio que no es la rutina habitual (ya contada en el nivel de actividad), como "2 horas corriendo" o un partido de fútbol, y que agrande la meta de ese día.

## Alcance

- Sección **Ejercicio** en Hoy, debajo de las comidas, con "+ Agregar ejercicio".
- Carga por texto o voz (micrófono de la 010). La IA interpreta la actividad, la duración y el MET; las kcal las calcula el código.
- Opción de poner las kcal a mano (las que marca el reloj o Strava): manda sobre el cálculo.
- Editar y borrar como los ítems de comida.

**No incluye**: Apple Salud o Strava conectados (Apple no deja que una app web lea Salud).

## Diseño

- **Cálculo**: `kcal = MET × peso (último registrado) × horas`, con los MET del Compendio de Actividad Física. La IA devuelve `{ actividad, minutos, met }` y el código hace la cuenta (es determinística y se puede testear).
- **Meta del día**: suma el **50 %** de las kcal quemadas, y esas kcal extra van todas a **carbohidratos** (÷ 4 → gramos). Las kcal completas quemadas quedan a la vista.
  - El anillo muestra "de 2.440 + 575 kcal".
- **Tabla** `ejercicio`: id, userId, fecha, nombre, minutos, met (puede ser null si se cargó a mano), kcal, creado_en.
- **Endpoint** `POST /api/analizar/ejercicio` (texto ≤ 500, con sesión) que devuelve la propuesta. Se revisa y se guarda con una server action.

## Criterios de aceptación

1. "2 horas corriendo" propone "Correr · 120 min" con kcal = MET × peso × 2.
2. Guardarlo suma el 50 % a la meta del día y los carbohidratos extra; el día muestra el ejercicio con sus kcal.
3. Poner las kcal a mano las respeta.
4. Editar o borrar actualiza la meta.
5. Se ve bien en claro y en oscuro.

## Tests

- **Vitest**: cálculo de kcal y del ajuste de meta (50 %, carbohidratos).
- **Playwright** con mock: texto → revisión → guardar → la meta sube.

## Tareas

- [ ] Tabla + migración.
- [ ] Cálculo y ajuste de meta + tests.
- [ ] Endpoint con IA (mock) + prompt con MET.
- [ ] Sección Ejercicio en Hoy + carga y edición.
- [ ] E2E, capturas y prueba con Gemini real.
