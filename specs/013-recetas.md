# 013 — Mis recetas

**Estado**: hecha
**Depende de**: 007, 012

## Objetivo

Ordenar Mis alimentos: separar las recetas caseras (el budín de mamá) y poder ponerles el nombre que yo quiera.

## Alcance

- Pestaña Buscar con tres secciones cuando el buscador está vacío: **Favoritos**, **Mis recetas** y **Mis alimentos**. Lo que es favorito aparece solo en Favoritos, para no repetirlo. Al buscar, todo junto, como antes.
- Cada alimento propio tiene un botón de editar, al lado del corazón, que abre un panel desde abajo con:
  - **Nombre**: se puede cambiar. Si ya existe otro alimento con ese nombre, avisa y no guarda.
  - **"Es una receta"**: prendido, el alimento está en Mis recetas; apagado, en Mis alimentos.
  - **Borrar**: lo saca de Mis alimentos.
- Lo ya registrado en días anteriores no cambia.

**No incluye**: recetas con ingredientes (la receta es una etiqueta, con los mismos valores cada 100 g que cualquier alimento).

## Diseño

- Columna `receta boolean not null default false` en `alimento_propio`.
- `buscarAlimentosPropios` devuelve `receta` y ordena por favoritos, después recetas, después usos.
- Server actions `editarAlimento({ id, nombre, receta })` y `borrarAlimento(id)` con chequeo de dueño. El nombre se normaliza igual que al guardar; un choque con el `unique (user_id, nombre)` devuelve "Ya tenés un alimento con ese nombre".
- Si la IA vuelve a nombrarlo distinto, se guarda como un alimento nuevo: para cargar la receta conviene hacerlo desde Buscar.

## Criterios de aceptación

1. Marcar "Es una receta" la pasa a Mis recetas; desmarcarlo la devuelve a Mis alimentos.
2. Cambiar el nombre se ve en la lista y, al elegirlo y guardarlo, la comida queda con el nombre nuevo.
3. Un nombre repetido muestra el aviso y no cambia nada.
4. Borrar lo saca de la lista.
5. Se ve bien en claro y en oscuro.

## Tareas

- [x] Columna y migración (aplicada en Neon antes del merge)
- [x] Acciones `editarAlimento` y `borrarAlimento`
- [x] Secciones y panel de edición en Buscar
- [x] E2E y capturas en claro y oscuro

## Desvíos

- El panel se titula "Editar alimento" sin repetir el nombre, que ya está en el campo. Si cada fila lo repetía, los tests encontraban el nombre dos veces.
- Las kcal/100 g pasaron a una segunda línea debajo del nombre (también en Open Food Facts), porque con el lápiz y el corazón los nombres largos se cortaban en muchas líneas.
- "Dato incompleto" va en esa misma línea.
