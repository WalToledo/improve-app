import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { fechaDelDia, sumarDias } from "../../src/lib/fecha";
import { TEST_DATABASE_URL, USUARIO_TEST } from "./helpers";

const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
const hoy = fechaDelDia();
const ayer = sumarDias(hoy, -1);

async function sembrar(fecha: string, comida: string, nombre: string, gramos: number, kcal100: number) {
  await sql`
    insert into registro (user_id, fecha, comida, nombre, gramos, kcal_100, proteina_100, carbos_100, grasa_100, fuente)
    select id, ${fecha}, ${comida}, ${nombre}, ${gramos}, ${kcal100}, 10, 20, 5, 'texto' from "user" where email = ${USUARIO_TEST.email}`;
}

const nombreDia = (f: string) =>
  new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${f}T00:00:00Z`));
const semana = (page: Page) => page.getByRole("navigation", { name: "Semana" });

const resumen = (page: Page) => page.getByRole("region", { name: "Resumen del día" });

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  // Solo lo propio: los otros specs corren en paralelo sobre la misma DB.
  await sql`delete from registro where fecha in (${hoy}, ${ayer})`;
  await sql`delete from alimento_propio where nombre like 'pan%'`;
  await sembrar(hoy, "almuerzo", "arroz blanco", 100, 130);
  await sembrar(ayer, "cena", "milanesa", 200, 250);
  await sembrar(ayer, "cena", "ensalada", 100, 40);
});

test.afterAll(() => sql.end());

test("editar los gramos de un ítem cambia los totales del día", async ({ page }) => {
  await page.goto("/");
  await expect(resumen(page).getByText("130", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /arroz blanco/ }).click();
  const hoja = page.getByRole("dialog", { name: "Editar arroz blanco" });
  await hoja.getByLabel("Gramos").fill("250");
  await expect(hoja.getByText("325", { exact: true })).toBeVisible();
  // Macros del ítem recalculados con los gramos nuevos (10 / 20 / 5 por 100 g).
  for (const [macro, valor] of [["Proteína", "25 g"], ["Carbos", "50 g"], ["Grasas", "13 g"]]) {
    await expect(hoja.getByRole("definition").filter({ hasText: valor })).toBeVisible();
    await expect(hoja.getByRole("term").filter({ hasText: macro })).toBeVisible();
  }
  await hoja.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(hoja).toBeHidden();
  await expect(resumen(page).getByText("325", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Almuerzo" }).getByText("250 g")).toBeVisible();
});

test("la tira semanal marca los días con comidas y lleva al día tocado", async ({ page }) => {
  await page.goto("/");
  const dia = sumarDias(hoy, -5); // sin ítems sembrados
  await expect(semana(page).getByRole("link", { name: `${nombreDia(hoy)}, con comidas` })).toHaveAttribute("aria-current", "date");
  await expect(semana(page).getByRole("link", { name: nombreDia(dia), exact: true })).toBeAttached();
  await semana(page).getByRole("link", { name: nombreDia(dia), exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`fecha=${dia}`));
  await expect(semana(page).getByRole("link", { name: nombreDia(dia), exact: true })).toHaveAttribute("aria-current", "date");
});

test("en el día anterior, borrar un ítem lo saca y baja el total", async ({ page }) => {
  await page.goto("/");
  await semana(page).getByRole("link", { name: `${nombreDia(ayer)}, con comidas` }).click();
  await expect(page.getByRole("heading", { name: "Ayer" })).toBeVisible();
  await expect(resumen(page).getByText("540", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /ensalada/ }).click();
  await page.getByRole("dialog", { name: "Editar ensalada" }).getByRole("button", { name: "Borrar" }).click();

  await expect(page.getByRole("button", { name: /ensalada/ })).toHaveCount(0);
  await expect(resumen(page).getByText("500", { exact: true })).toBeVisible();
});

test("guardar desde Agregar lo suma a la comida y a Mis alimentos sin duplicar", async ({ page }) => {
  for (const gramos of ["50", "80"]) {
    await page.goto(`/agregar?fecha=${ayer}&comida=merienda`);
    await page.getByRole("button", { name: "O cargalo a mano" }).click();
    await page.getByLabel("Alimento").fill("Pan Lactal ");
    await page.getByLabel("Gramos").fill(gramos);
    await page.getByLabel("Kcal").fill("250");
    await page.getByLabel("Proteína (g)").fill("8,5");
    await page.getByLabel("Carbos (g)").fill("45");
    await page.getByLabel("Grasas (g)").fill("4");
    await expect(page.getByLabel("Total a guardar")).toHaveText(`${(Number(gramos) * 2.5).toFixed(0)} kcal`);
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("heading", { name: "Ayer" })).toBeVisible();
  }

  await expect(page.getByRole("region", { name: "Merienda" }).getByRole("button", { name: /pan lactal/i })).toHaveCount(2);
  const propios = await sql`select nombre, usos, gramos_habituales::float as g from alimento_propio where nombre like 'pan%'`;
  expect(propios).toEqual([{ nombre: "pan lactal", usos: 2, g: 80 }]);
});
