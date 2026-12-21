# 008 — Semana en Hoy

**Estado**: hecha
**Depende de**: 004

## Objetivo

Moverse entre días como en las apps de nutrición conocidas: una tira con la semana arriba de Hoy, en lugar de las flechas, y ver de un vistazo cuánto aportó cada comida. El anillo de kcal y las barras de macros quedan como están.

## Alcance

**Incluye**
- Encabezado "Hoy ▾" (o "Ayer ▾" / la fecha) que abre el selector de fecha nativo.
- Tira semanal lunes a domingo debajo del encabezado.
- Deslizar con el dedo para ir a semanas anteriores.
- Puntito en los días que tienen comida cargada.
- Título de cada comida con sus kcal y P / C / G.

**No incluye**
- Cambios al anillo, las barras de macros o el resto del diseño de Hoy.
- Días futuros (siguen sin poder elegirse).

## Diseño

**Tira semanal**
- Cada día: inicial (L M M J V S D) y número. El día elegido va en un círculo berenjena; hoy, con el número en berenjena si no está elegido; los días futuros, apagados y no tocables.
- Debajo del número, un puntito si ese día tiene ítems.
- Tocar un día → `/?fecha=YYYY-MM-DD` (hoy → `/`).
- Semanas como páginas horizontales con `scroll-snap` (deslizamiento nativo, sin librerías). Se muestran hasta 6 semanas antes de la elegida y hasta la semana actual; al abrir, queda visible la semana del día elegido.
- Días con registros: una consulta de fechas distintas en el rango visible.

**Encabezado**
- A la izquierda el título del día con "▾"; tocarlo abre el selector de fecha nativo (como ahora). Se quitan las flechas.

**Comidas**
- Título: nombre a la izquierda; a la derecha "442 kcal · 27 P · 29 C · 23 F" cuando tiene ítems.

**Lógica pura**
- `inicioSemana(fecha)`: lunes de la semana de una fecha YYYY-MM-DD.

## Criterios de aceptación

1. Hoy muestra la semana actual con el día de hoy elegido.
2. Tocar un día pasado de la tira muestra ese día.
3. Deslizar lleva a la semana anterior; los días futuros no se pueden tocar.
4. Los días con comida cargada tienen puntito; los vacíos no.
5. Cada comida con ítems muestra sus kcal y macros en el título.
6. Se ve bien en claro y en oscuro.

## Tests

- **Vitest**: `inicioSemana` (lunes, domingo, cambio de mes y de año).
- **Playwright**: tocar un día de la tira cambia el día mostrado; el día con ítems tiene puntito.

## Tareas

- [x] `inicioSemana` + test.
- [x] Consulta de días con registros.
- [x] Tira semanal con scroll-snap.
- [x] Encabezado "Hoy ▾" sin flechas.
- [x] Totales por comida.
- [x] E2E y capturas en claro y oscuro.

## Desvíos

- La semana visible se guarda al deslizar y se restaura con un `ResizeObserver` si cambia el ancho (rotar el teléfono): el `scroll-snap` solo no vuelve a la misma semana.
- El puntito también figura en el nombre accesible del día ("…, con comidas"); el E2E lo usa.
- Se quitaron las flechas ← →; el selector de fecha nativo sigue en el título.
