# 003 — Perfil y meta

**Estado**: hecha (falta verificar en iPhone)
**Depende de**: 002

## Objetivo

Cargar mis datos y mi peso, y que la app calcule sola la meta diaria de calorías y macros para bajar de peso a un ritmo elegido, con la opción de pisar los valores a mano.

## Alcance

**Incluye**
- Perfil: sexo, fecha de nacimiento, altura, nivel de actividad, ritmo de bajada.
- Historial de peso con fecha.
- Cálculo de meta (kcal, proteína, carbohidratos, grasas) con el último peso.
- Override manual de cualquiera de los cuatro valores.

**No incluye**
- Gráfico de peso (spec futura), meta de mantenimiento o subida, ajuste adaptativo por progreso real.

## Diseño

**Tablas (Drizzle)**

`perfil` (una fila por usuario)
| Campo | Tipo |
|---|---|
| `userId` | FK usuario, PK |
| `sexo` | enum `hombre` / `mujer` |
| `fechaNacimiento` | date |
| `alturaCm` | integer |
| `actividad` | enum `sedentario` / `ligero` / `moderado` / `activo` / `muy_activo` |
| `ritmoKgSemana` | numeric, uno de 0.25 / 0.5 / 0.75 |
| `overrideKcal`, `overrideProteina`, `overrideCarbos`, `overrideGrasa` | numeric nullable |

`peso`
| Campo | Tipo |
|---|---|
| `id` | PK |
| `userId` | FK |
| `fecha` | date (día AR) |
| `kg` | numeric |
| único (`userId`, `fecha`) — cargar dos veces el mismo día reemplaza |

**Cálculo** (función pura `calcularMeta(perfil, pesoKg, hoy)`)
1. Edad a partir de `fechaNacimiento` y `hoy`.
2. TMB (Mifflin-St Jeor): `10·kg + 6.25·cm − 5·edad + (hombre ? 5 : −161)`.
3. TDEE = TMB × factor: sedentario 1.2, ligero 1.375, moderado 1.55, activo 1.725, muy activo 1.9.
4. Déficit diario = `ritmoKgSemana × 7700 / 7`.
5. kcal = `max(TDEE − déficit, piso)`, piso 1500 hombre / 1200 mujer. Si se aplicó el piso, avisarlo en la UI.
6. Proteína = 1.8 g × kg. Grasa = 25 % de kcal / 9. Carbos = (kcal − prot·4 − grasa·9) / 4, mínimo 0.
7. Redondear kcal a 10 y gramos a enteros.
8. Cada override no nulo reemplaza su valor calculado.

`obtenerMetaActual(userId)` usa el último registro de `peso`; si no hay perfil o peso, devuelve `null` y la UI pide completarlo.

**UI — `/perfil`**
- Formulario de datos personales.
- Bloque "Tu meta": kcal y macros calculados, aviso de piso si aplica, campos de override con botón "Volver al cálculo".
- "Registrar peso": input kg + fecha (default hoy) y lista de los últimos registros.
- Botón "Salir".

## Criterios de aceptación

1. Guardar el perfil + un peso muestra la meta calculada al instante.
2. Cargar un peso nuevo recalcula la meta con ese peso.
3. Un ritmo agresivo que baja de 1500/1200 queda en el piso y muestra el aviso.
4. Un override reemplaza solo ese valor; "Volver al cálculo" lo limpia.
5. Dos pesos en la misma fecha dejan un solo registro (el último).
6. Sin perfil o sin peso, la app indica que hay que completar el perfil.

## Tests

- **Vitest** `calcularMeta`: caso hombre y mujer con valores conocidos calculados a mano; piso aplicado; carbos nunca negativos; overrides; edad cumpliendo años el mismo día.
- **Playwright**: completar perfil + peso → ver la meta; cargar otro peso → la meta cambia.

## Tareas

- [x] Tablas `perfil` y `peso` + migración.
- [x] `calcularMeta` pura + tests.
- [x] `obtenerMetaActual(userId)`.
- [x] Server actions: guardar perfil, guardar peso, guardar/limpiar override (con sesión).
- [x] Pantalla `/perfil`.
- [x] E2E.
