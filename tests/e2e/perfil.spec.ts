import { expect, test } from "@playwright/test";
import { calcularMeta, type DatosPerfil } from "../../src/lib/meta/calculo";
import { fechaDelDia } from "../../src/lib/fecha";

const DATOS: DatosPerfil = {
  sexo: "hombre",
  fechaNacimiento: "1995-06-10",
  alturaCm: 180,
  actividad: "moderado",
  ritmoKgSemana: 0.5,
};
const kcal = (kg: number) => calcularMeta(DATOS, kg, fechaDelDia()).kcal.toLocaleString("es-AR");

test.describe.configure({ mode: "serial" });

test("perfil + peso calculan la meta, y un peso nuevo la recalcula", async ({ page }) => {
  await page.goto("/perfil");
  await expect(page.getByText("Completá tus datos y registrá tu peso")).toBeVisible();

  await page.getByText("Hombre", { exact: true }).click();
  await page.getByLabel("Fecha de nacimiento").fill(DATOS.fechaNacimiento);
  await page.getByLabel("Altura (cm)").fill("180");
  await page.getByLabel("Actividad").selectOption("moderado");
  await page.getByText("0,5 kg", { exact: true }).click();
  await page.getByRole("button", { name: "Guardar datos" }).click();
  await expect(page.getByText("Datos guardados.")).toBeVisible();

  await page.getByLabel("Peso (kg)").fill("90");
  await page.getByRole("button", { name: "Registrar peso" }).click();
  await expect(page.getByText(kcal(90), { exact: true })).toBeVisible();

  // Mismo día: reemplaza el registro anterior.
  await page.getByLabel("Peso (kg)").fill("85,5");
  await page.getByRole("button", { name: "Registrar peso" }).click();
  await expect(page.getByText(kcal(85.5), { exact: true })).toBeVisible();
  await expect(page.getByRole("list", { name: "Historial de peso" }).getByRole("listitem")).toHaveCount(1);
});

test("un ajuste manual reemplaza la meta y 'Volver al cálculo' lo limpia", async ({ page }) => {
  await page.goto("/perfil");
  await page.getByText("Ajustar a mano").click();
  await page.getByLabel("Kcal").fill("2000");
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(page.getByText("2.000", { exact: true })).toBeVisible();
  await expect(page.getByText("ajustado a mano")).toBeVisible();

  await page.getByRole("button", { name: "Volver al cálculo" }).click();
  await expect(page.getByText(kcal(85.5), { exact: true })).toBeVisible();
  await expect(page.getByText("ajustado a mano")).toHaveCount(0);
});
