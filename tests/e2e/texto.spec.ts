import { expect, test } from "@playwright/test";
import { fechaDelDia, sumarDias } from "../../src/lib/fecha";

// Con AI_PROVIDER=mock: cualquier texto devuelve tests/fixtures/ai/texto.json (milanesa 200 g + puré 150 g).
// Se carga dos días atrás para no chocar con los totales de registro.spec.ts.
const fecha = sumarDias(fechaDelDia(), -2);

test("texto → revisión → editar gramos → guardar → el día muestra el total", async ({ page }) => {
  await page.goto(`/agregar?fecha=${fecha}&comida=cena`);
  await page.getByLabel("¿Qué comiste?").fill("una milanesa con puré");
  await page.getByRole("button", { name: "Analizar" }).click();

  const items = page.getByRole("list", { name: "Ítems a guardar" }).getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).getByLabel("Alimento")).toHaveValue("Milanesa de carne");
  await expect(page.getByLabel("Total a guardar")).toHaveText("665 kcal"); // 500 + 165

  await items.nth(1).getByLabel("Gramos").fill("300");
  await expect(page.getByLabel("Total a guardar")).toHaveText("830 kcal"); // 500 + 330
  await page.getByRole("button", { name: "Guardar" }).click();

  const cena = page.getByRole("region", { name: "Cena" });
  await expect(cena.getByRole("button", { name: /milanesa de carne/i })).toBeVisible();
  await expect(cena.getByText("830", { exact: true })).toBeVisible();
});

test("un texto que no es comida avisa y no abre la revisión", async ({ page }) => {
  await page.goto("/agregar");
  await page.getByLabel("¿Qué comiste?").fill("no-comida");
  await page.getByRole("button", { name: "Analizar" }).click();
  await expect(page.getByText("No reconocí comida en el texto. Probá describirlo distinto.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Revisión" })).toHaveCount(0);
});

test("con la cuota agotada se ve el aviso y el acceso a Buscar", async ({ page }) => {
  await page.goto("/agregar");
  await page.getByLabel("¿Qué comiste?").fill("cuota");
  await page.getByRole("button", { name: "Analizar" }).click();
  await expect(page.getByText("Se agotó la cuota gratis de la IA por ahora.")).toBeVisible();
  await page.getByRole("link", { name: "Buscar alimento" }).click();
  await expect(page.getByRole("link", { name: "Buscar", exact: true })).toHaveAttribute("aria-current", "page");
});

test.describe("sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("el endpoint devuelve 401", async ({ request }) => {
    const res = await request.post("/api/analizar/texto", { data: { texto: "milanesa" } });
    expect(res.status()).toBe(401);
  });
});
