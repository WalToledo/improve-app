import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { fechaDelDia, sumarDias } from "../../src/lib/fecha";
import { TEST_DATABASE_URL, USUARIO_TEST } from "./helpers";

// Cuatro días atrás y nombres "zz…" para no chocar con los otros specs (comparten la DB).
const fecha = sumarDias(fechaDelDia(), -4);
const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });

test.beforeAll(async () => {
  await sql`delete from alimento_propio where nombre like 'zz%'`;
  for (const [nombre, usos] of [["zz yogur", 1], ["zz avena", 5], ["zz banana", 3]] as const) {
    await sql`
      insert into alimento_propio (user_id, nombre, kcal_100, proteina_100, carbos_100, grasa_100, gramos_habituales, usos)
      select id, ${nombre}, 100, 5, 15, 2, 50, ${usos} from "user" where email = ${USUARIO_TEST.email}`;
  }
});
test.afterAll(() => sql.end());

test("con el buscador vacío, Mis alimentos muestra los más usados primero", async ({ page }) => {
  await page.goto("/agregar?via=buscar");
  const nombres = page.getByRole("region", { name: "Mis alimentos" }).getByRole("listitem").filter({ hasText: /^zz/i });
  await expect(nombres).toHaveText([/zz avena/i, /zz banana/i, /zz yogur/i]);
});

test("elegir uno de Mis alimentos y uno de OFF → revisión → guardar con la fuente de cada uno", async ({ page }) => {
  await page.route("**/api/alimentos/buscar?*", (r) =>
    r.fulfill({
      json: {
        offDisponible: true,
        items: [{ nombre: "Zz granola (marca)", gramos: 40, kcal100: 450, proteina100: 10, carbos100: 60, grasa100: 15, incompleto: true }],
      },
    }),
  );
  await page.goto(`/agregar?fecha=${fecha}&comida=desayuno&via=buscar`);
  await page.getByLabel("Buscar alimento").fill("zz");

  const off = page.getByRole("region", { name: "Open Food Facts" });
  await expect(off.getByText("Dato incompleto")).toBeVisible();
  await off.getByLabel(/zz granola/i).check();
  await page.getByRole("region", { name: "Mis alimentos" }).getByRole("checkbox", { name: /zz avena/i }).check();
  await page.getByRole("button", { name: "Revisar (2)" }).click();

  const items = page.getByRole("list", { name: "Ítems a guardar" }).getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(page.getByLabel("Total a guardar")).toHaveText("230 kcal"); // granola 40 g = 180 + avena 50 g = 50
  await page.getByRole("button", { name: "Guardar" }).click();

  await expect(page.getByRole("region", { name: "Desayuno" }).getByRole("button")).toHaveCount(2);
  const filas = await sql`select nombre, fuente from registro where fecha = ${fecha} and comida = 'desayuno' order by nombre`;
  expect(filas.map((f) => [f.nombre, f.fuente])).toEqual([
    ["zz avena", "mis_alimentos"],
    ["Zz granola (marca)", "off"],
  ]);
});

test("si Open Food Facts no responde se avisa y Mis alimentos sigue andando", async ({ page }) => {
  // El servidor de test apunta OFF a un puerto cerrado.
  await page.goto("/agregar?via=buscar");
  await page.getByLabel("Buscar alimento").fill("zz banana");
  await expect(page.getByText("Open Food Facts no está disponible ahora.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Mis alimentos" }).getByText(/zz banana/i)).toBeVisible();
});

test.describe("sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("los endpoints devuelven 401", async ({ request }) => {
    expect((await request.get("/api/alimentos/buscar?q=leche")).status()).toBe(401);
    expect((await request.get("/api/alimentos/propios?q=leche")).status()).toBe(401);
    expect((await request.post("/api/analizar/porciones")).status()).toBe(401);
  });
});

test("el corazón manda un alimento a Favoritos y lo saca", async ({ page }) => {
  // Otro prefijo ("fav…") para no alterar la lista "zz…" del primer test.
  await sql`delete from alimento_propio where nombre like 'fav%'`;
  await sql`
    insert into alimento_propio (user_id, nombre, kcal_100, proteina_100, carbos_100, grasa_100, gramos_habituales)
    select id, 'fav budín de mamá', 280, 8, 38, 10, 90 from "user" where email = ${USUARIO_TEST.email}`;
  try {
    await page.goto("/agregar?via=buscar");
    const favoritos = page.getByRole("region", { name: "Favoritos" });
    await page.getByRole("button", { name: "Agregar fav budín de mamá a favoritos" }).click();
    await expect(favoritos.getByText(/fav budín de mamá/i)).toBeVisible();

    await page.reload();
    await expect(favoritos.getByRole("button", { name: "Quitar fav budín de mamá de favoritos" })).toHaveAttribute("aria-pressed", "true");
    await favoritos.getByRole("checkbox", { name: /fav budín de mamá/i }).check();
    await page.getByRole("button", { name: "Revisar (1)" }).click();
    await expect(page.getByRole("list", { name: "Ítems a guardar" }).getByLabel("Alimento")).toHaveValue(/fav budín de mamá/i);

    await page.getByRole("button", { name: "← Volver a buscar" }).click();
    await page.getByRole("button", { name: "Quitar fav budín de mamá de favoritos" }).click();
    await page.reload();
    await expect(page.getByRole("region", { name: "Mis alimentos" }).getByText(/fav budín de mamá/i)).toBeVisible();
    await expect(page.getByRole("region", { name: "Favoritos" })).toHaveCount(0);
  } finally {
    await sql`delete from alimento_propio where nombre like 'fav%'`;
  }
});

test("editar: renombrar, pasar a Mis recetas, nombre repetido y borrar", async ({ page }) => {
  for (const nombre of ["rec tortilla de avena", "rec otro"])
    await sql`
      insert into alimento_propio (user_id, nombre, kcal_100, proteina_100, carbos_100, grasa_100, gramos_habituales)
      select id, ${nombre}, 250, 9, 30, 9, 80 from "user" where email = ${USUARIO_TEST.email}`;
  try {
    await page.goto("/agregar?via=buscar");
    await page.getByRole("button", { name: "Editar rec tortilla de avena" }).click();
    let panel = page.getByRole("dialog", { name: "Editar rec tortilla de avena" });
    await panel.getByLabel("Nombre").fill("Rec Budín de mamá");
    await panel.getByLabel(/Es una receta/).check();
    await panel.getByRole("button", { name: "Guardar cambios" }).click();
    const recetas = page.getByRole("region", { name: "Mis recetas" });
    await expect(recetas.getByRole("checkbox", { name: /rec budín de mamá/i })).toBeVisible();

    // Nombre repetido: avisa y no cambia nada.
    await page.getByRole("button", { name: "Editar rec otro" }).click();
    panel = page.getByRole("dialog", { name: "Editar rec otro" });
    await panel.getByLabel("Nombre").fill("rec budín de mamá");
    await panel.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(panel.getByRole("alert")).toHaveText("Ya tenés un alimento con ese nombre");
    await panel.getByRole("button", { name: "Borrar" }).click();
    await expect(page.getByRole("checkbox", { name: /rec otro/i })).toHaveCount(0);

    await page.reload();
    await expect(recetas.getByRole("checkbox", { name: /rec budín de mamá/i })).toBeVisible();
    await page.getByRole("button", { name: "Editar rec budín de mamá" }).click();
    panel = page.getByRole("dialog", { name: "Editar rec budín de mamá" });
    await panel.getByLabel(/Es una receta/).uncheck();
    await panel.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByRole("region", { name: "Mis alimentos" }).getByRole("checkbox", { name: /rec budín de mamá/i })).toBeVisible();
    await expect(page.getByRole("region", { name: "Mis recetas" })).toHaveCount(0);
  } finally {
    await sql`delete from alimento_propio where nombre like 'rec %'`;
  }
});

test("cantidades con foto: la IA solo completa los gramos de lo elegido", async ({ page }) => {
  for (const nombre of ["porc fideos con tuco", "porc queso ausente"])
    await sql`
      insert into alimento_propio (user_id, nombre, kcal_100, proteina_100, carbos_100, grasa_100, gramos_habituales)
      select id, ${nombre}, 160, 6, 28, 3, 80 from "user" where email = ${USUARIO_TEST.email}`;
  try {
    await page.goto("/agregar?via=buscar");
    await page.getByRole("checkbox", { name: /porc fideos con tuco/i }).check();
    await page.getByRole("checkbox", { name: /porc queso ausente/i }).check();
    await page.getByRole("button", { name: "Revisar (2)" }).click();

    // El mock devuelve 150 g de cada uno, salvo lo que tiene "ausente" en el nombre.
    await page.getByLabel("Foto del plato").setInputFiles("tests/fixtures/plato.jpg");
    await expect(page.getByRole("region", { name: "Revisión" }).getByRole("alert")).toHaveText(/No vi en la foto: porc queso ausente/);
    const filas = page.getByRole("list", { name: "Ítems a guardar" }).getByRole("listitem");
    await expect(filas).toHaveCount(2);
    await expect(filas.nth(0).getByLabel("Alimento")).toHaveValue("porc fideos con tuco");
    await expect(filas.nth(0).getByLabel("Gramos")).toHaveValue("150");
    await expect(filas.nth(0).getByLabel("Kcal")).toHaveValue("160");
    await expect(filas.nth(1).getByLabel("Gramos")).toHaveValue("80");
  } finally {
    await sql`delete from alimento_propio where nombre like 'porc %'`;
  }
});

test("el endpoint de porciones valida los alimentos", async ({ request }) => {
  const imagen = { name: "plato.jpg", mimeType: "image/jpeg", buffer: await import("node:fs/promises").then((f) => f.readFile("tests/fixtures/plato.jpg")) };
  const sinAlimentos = await request.post("/api/analizar/porciones", { multipart: { imagen, alimentos: "[]" } });
  expect(sinAlimentos.status()).toBe(400);
});
