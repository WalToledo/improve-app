import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { fechaDelDia, sumarDias } from "../../src/lib/fecha";
import { TEST_DATABASE_URL, USUARIO_TEST } from "./helpers";

// Seis días atrás para no chocar con los otros specs. El mock propone "Correr · 120 min · MET 8".
const fecha = sumarDias(fechaDelDia(), -6);
const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });

// La pantalla usa una respuesta fija del endpoint (80 kg): sembrar peso o perfil acá rompería perfil.spec.
const PROPUESTA = { kg: 80, items: [{ nombre: "Correr", minutos: 120, met: 8, kcal: 1120 }] };

test.beforeAll(async () => {
  await sql`delete from ejercicio where fecha = ${fecha}`;
});
test.afterAll(async () => {
  await sql`delete from ejercicio where fecha = ${fecha}`;
  await sql.end();
});

test("texto → actividad con kcal por MET → guardar → suma a la meta → borrar", async ({ page }) => {
  await page.route("**/api/analizar/ejercicio", (r) => r.fulfill({ json: PROPUESTA }));
  await page.goto(`/ejercicio?fecha=${fecha}`);
  await page.getByLabel("¿Qué ejercicio hiciste?").fill("2 horas corriendo");
  await page.getByRole("button", { name: "Calcular" }).click();

  const actividad = page.getByRole("list", { name: "Actividades" }).getByRole("listitem");
  await expect(actividad.getByLabel("Actividad")).toHaveValue("Correr");
  await expect(actividad.getByLabel("Minutos")).toHaveValue("120");
  await expect(actividad.getByText(/Calculado con MET 8/)).toBeVisible();
  await expect(actividad.getByLabel("Kcal quemadas")).toHaveValue("1120");

  // (MET 8 − 1) × 80 kg × 1 h = 560.
  await actividad.getByLabel("Minutos").fill("60");
  await expect(actividad.getByLabel("Kcal quemadas")).toHaveValue("560");
  await expect(page.getByLabel("Suma a la meta")).toHaveText("+280 kcal");
  await page.getByRole("button", { name: "Guardar" }).click();

  await expect(page).toHaveURL(new RegExp(`fecha=${fecha}`));
  const seccion = page.getByRole("region", { name: "Ejercicio" });
  await expect(seccion.getByRole("button", { name: /correr/i })).toBeVisible();
  await expect(seccion.getByRole("button", { name: /correr.*560 kcal/i })).toBeVisible();

  await seccion.getByRole("button", { name: /correr/i }).click();
  await page.getByRole("dialog", { name: "Editar Correr" }).getByRole("button", { name: "Borrar" }).click();
  await expect(seccion.getByRole("button", { name: /correr/i })).toHaveCount(0);
});

test("las kcal cargadas a mano se respetan", async ({ page }) => {
  await page.goto(`/ejercicio?fecha=${fecha}`);
  await page.getByRole("button", { name: /O cargalo a mano/ }).click();
  const actividad = page.getByRole("list", { name: "Actividades" }).getByRole("listitem");
  await actividad.getByLabel("Actividad").fill("Pádel");
  await actividad.getByLabel("Minutos").fill("90");
  await actividad.getByLabel("Kcal quemadas").fill("640");
  await expect(page.getByLabel("Suma a la meta")).toHaveText("+320 kcal");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("region", { name: "Ejercicio" }).getByRole("button", { name: /pádel.*640 kcal/i })).toBeVisible();
});

test("el endpoint rechaza lo que no es ejercicio o texto inválido", async ({ request }) => {
  expect((await request.post("/api/analizar/ejercicio", { data: { texto: "no-ejercicio" } })).status()).toBe(422);
  expect((await request.post("/api/analizar/ejercicio", { data: { texto: "" } })).status()).toBe(400);
});

test.describe("sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("el endpoint devuelve 401", async ({ request }) => {
    expect((await request.post("/api/analizar/ejercicio", { data: { texto: "correr" } })).status()).toBe(401);
  });
});
