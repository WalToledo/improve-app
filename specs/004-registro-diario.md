# 004 — Registro diario

**Estado**: hecha
**Depende de**: 003

## Objetivo

El corazón de la app: ver lo que comí cada día contra la meta, y tener la pantalla de revisión/edición que después usan texto, foto y búsqueda para guardar alimentos.

## Alcance

**Incluye**
- Modelo de ítems de comida por día y comida.
- Pantalla Hoy: anillo de kcal vs meta, barras de macros, lista por comida.
- Navegación entre días y edición/borrado en cualquier día.
- Componente compartido de revisión (lista editable de ítems).
- "Mis alimentos": se guardan automáticamente los ítems confirmados.
- Botón "+" que abre Agregar (las pestañas se llenan en 005–007).

**No incluye**
- Las fuentes de carga (texto, foto, búsqueda): 005, 006, 007.

## Diseño

**Tablas (Drizzle)**

`registro` (un alimento comido)
| Campo | Tipo |
|---|---|
| `id` | PK |
| `userId` | FK |
| `fecha` | date (día AR) |
| `comida` | enum `desayuno` / `almuerzo` / `merienda` / `cena` / `snack` |
| `nombre` | text |
| `gramos` | numeric |
| `kcal100`, `proteina100`, `carbos100`, `grasa100` | numeric (por 100 g) |
| `fuente` | enum `foto` / `texto` / `off` / `mis_alimentos` |
| `creadoEn` | timestamp |

Los valores totales (kcal, macros del ítem) se calculan con `gramos × valor100 / 100`, no se guardan: así editar gramos nunca deja datos inconsistentes.

`alimento_propio` ("Mis alimentos")
| Campo | Tipo |
|---|---|
| `id` | PK |
| `userId` | FK |
| `nombre` | text, único por usuario (normalizado a minúsculas) |
| `kcal100`, `proteina100`, `carbos100`, `grasa100` | numeric |
| `gramosHabituales` | numeric (últimos gramos usados) |
| `usos`, `ultimoUso` | para ordenar sugerencias |

Al confirmar ítems se hace upsert por nombre.

**Lógica pura**
- `macrosItem(item)` y `totalesDia(items)`.
- `comidaSugerida(hora)`: <11 desayuno, <15 almuerzo, <18 merienda, <22 cena, resto snack (hora AR).

**Componente `RevisionItems`**
- Entrada: lista de ítems propuestos `{ nombre, gramos, kcal100, ... }` + comida + fecha.
- Por ítem: nombre editable, gramos editable (recalcula al tipear), valores por 100 g editables en un "ver más", borrar ítem.
- "Agregar ítem" vacío, selector de comida (default sugerida), total en vivo, botón "Guardar".
- Guardar → server action que inserta los `registro` y hace upsert en `alimento_propio`.

**UI**
- `/` = Hoy (o `/?fecha=YYYY-MM-DD`): flechas ← → y selector de fecha; anillo kcal consumidas / meta; barras proteína, carbos, grasa; secciones por comida con sus ítems y subtotal.
- Tocar un ítem → editar gramos/comida o borrarlo.
- Botón flotante "+" → `/agregar?fecha=…&comida=…` con pestañas Foto / Texto / Buscar (vacías hasta 005–007).

## Criterios de aceptación

1. Hoy muestra la fecha argentina actual y los totales coinciden con la suma de los ítems.
2. Sin meta cargada, se muestran los totales y un link a completar el perfil.
3. Se puede navegar a cualquier día pasado y agregar, editar o borrar ítems ahí.
4. En revisión, cambiar gramos recalcula kcal y macros del ítem y el total al instante.
5. Al guardar, los ítems aparecen en la comida elegida del día elegido.
6. Un ítem confirmado queda en Mis alimentos; repetirlo actualiza ese registro, no lo duplica.
7. La comida propuesta por defecto corresponde a la hora AR.

## Tests

- **Vitest**: `macrosItem`, `totalesDia`, `comidaSugerida` (bordes de horario), normalización de nombre para el upsert.
- **Playwright**: editar gramos de un ítem sembrado → los totales del día cambian.
- **Playwright**: ir al día anterior, borrar un ítem → desaparece y el total baja.

## Tareas

- [x] Tablas `registro` y `alimento_propio` + migración.
- [x] Funciones puras + tests.
- [x] Server actions: guardar ítems, editar, borrar (con sesión y chequeo de dueño).
- [x] Componente `RevisionItems`.
- [x] Pantalla Hoy con navegación por fecha.
- [x] Pantalla `/agregar` con pestañas vacías.
- [x] E2E.

## Desvíos

- `/agregar`: la pestaña **Texto** ya trae `RevisionItems` vacío para cargar a mano (fuente `texto`), así se puede guardar y probar el circuito antes de la 005; la 005 suma la descripción con IA arriba. Foto y Buscar muestran "muy pronto". La pestaña activa va en `?via=`.
- Editar un ítem en Hoy abre una hoja (`<dialog>`) con gramos, comida y Borrar; no se editan nombre ni valores por 100 g ahí.
- El "+" de la barra lleva la fecha que se está viendo; cada comida vacía tiene su propio "+ Agregar a …" con `fecha` y `comida`.
- No se puede navegar a días futuros (la flecha → se apaga en hoy; una fecha futura en la URL cae en hoy).
- Si una misma carga trae dos ítems con el mismo nombre, en Mis alimentos queda el último (cuenta un uso).
- Se agregó un E2E extra: guardar dos veces el mismo alimento desde Agregar → aparece dos veces en el día y una sola vez en `alimento_propio` con `usos = 2`.
- `Field` ahora tiene `w-full min-w-0` en el input (se desbordaba en filas angostas).
