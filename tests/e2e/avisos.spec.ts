import { expect, test } from "@playwright/test";
import { CRON_SECRET_TEST } from "./helpers";

test.describe("cron de avisos sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("rechaza pedidos sin Authorization o con un bearer incorrecto", async ({ request }) => {
    const sinAuthorization = await request.get("/api/avisos", { maxRedirects: 0 });
    expect(sinAuthorization.status()).toBe(401);

    const bearerIncorrecto = await request.get("/api/avisos", {
      headers: { Authorization: "Bearer secreto-incorrecto" },
      maxRedirects: 0,
    });
    expect(bearerIncorrecto.status()).toBe(401);
  });

  test("con el bearer correcto devuelve la cantidad de envíos", async ({ request }) => {
    const respuesta = await request.get("/api/avisos", {
      headers: { Authorization: `Bearer ${CRON_SECRET_TEST}` },
      maxRedirects: 0,
    });
    expect(respuesta.status()).toBe(200);
    expect(await respuesta.json()).toEqual({ enviados: expect.any(Number) });
  });
});

test("Perfil muestra Avisos y cómo activarlos", async ({ page }) => {
  await page.goto("/perfil");

  const titulo = page.getByRole("heading", { name: "Avisos", exact: true });
  const seccion = page.locator("section").filter({ has: titulo });
  await expect(titulo).toBeVisible();
  await expect(
    seccion
      .getByRole("button", { name: "Activar avisos" })
      .or(seccion.getByText("Para recibir avisos, agregá la app"))
      // Chromium headless deja las notificaciones denegadas aunque se otorgue el permiso.
      .or(seccion.getByText("Los avisos están bloqueados")),
  ).toBeVisible();
});
