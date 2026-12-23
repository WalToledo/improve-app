# 011 — Ejercicio extra

**Estado**: hecha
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

- [x] Tabla + migración.
- [x] Cálculo y ajuste de meta + tests.
- [x] Endpoint con IA (mock) + prompt con MET.
- [x] Sección Ejercicio en Hoy + carga y edición.
- [x] E2E, capturas y prueba con Gemini real.

## Desvíos

- **Pantalla aparte** `/ejercicio`, a la que se llega desde "+ Agregar ejercicio" en Hoy. No es una pestaña de Agregar.
- **Varias actividades** en un texto ("1 h de bici y media de pesas"): una fila por cada una.
- **Kcal y minutos**: al cambiar los minutos, las kcal se recalculan con el MET (y en la edición desde Hoy se escalan en proporción). Si se tocan las kcal, quedan como "a mano".
- **Peso**: el endpoint analiza primero y después pide el peso; si no hay peso registrado, avisa que hay que registrarlo en Perfil.
- **Gemini real** (con un peso de prueba):
  - correr tranqui 2 h: MET 7, 1.337 kcal;
  - bici fuerte 1 h: MET 10; pesas 30 min: MET 5;
  - fútbol: MET 10;
  - "fui al cine": no lo toma como ejercicio.
- **Meta**: el anillo muestra "de 2.440 + 669 kcal" con el extra en verde, y los carbohidratos suben con el extra ÷ 4.
- **E2E**: la pantalla usa una respuesta fija del endpoint; sembrar peso o perfil rompería perfil.spec, que espera arrancar sin perfil.
- **Ajuste posterior** (kcal netas):
  - La fórmula ahora es (MET − 1) × kg × horas, porque el MET 1 (estar quieto) ya está en la meta.
  - Los deportes se toman como recreativos salvo que digan "torneo" o "competitivo"; el prompt trae MET de referencia.
  - Un partido de fútbol 5 sin duración se toma como 60 minutos.
  - Fútbol 5 de una hora (mismo peso de prueba): antes 955 kcal, ahora 573.
