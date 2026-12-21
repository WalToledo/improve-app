import { expect, test } from "@playwright/test";
import { USUARIO_TEST } from "./helpers";

test.describe("sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("una ruta protegida redirige a /login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("login fallido muestra el error genérico", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(USUARIO_TEST.email);
    await page.getByLabel("Contraseña").fill("incorrecta-123");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("Email o contraseña incorrectos")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("con un usuario ya creado, el registro falla aunque se llame a la API", async ({ request, baseURL }) => {
    const res = await request.post("/api/auth/sign-up/email", {
      headers: { origin: baseURL! },
      data: { email: "otro@improve.local", password: "otra-clave-123", name: "otro" },
    });
    expect(res.ok()).toBe(false);
  });

  test("un endpoint /api sin sesión devuelve 401", async ({ request }) => {
    const res = await request.get("/api/cualquiera");
    expect(res.status()).toBe(401);
  });
});

test("con sesión se ve la home", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(`Hola, ${USUARIO_TEST.email}`)).toBeVisible();
});

test.describe("logout", () => {
  // Sesión propia: Salir borra la sesión en la DB y no queremos romper la compartida.
  test.use({ storageState: { cookies: [], origins: [] } });

  test("Salir desde Perfil cierra la sesión y vuelve a /login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(USUARIO_TEST.email);
    await page.getByLabel("Contraseña").fill(USUARIO_TEST.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/perfil");
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });
});
