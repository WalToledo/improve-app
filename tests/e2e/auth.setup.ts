import { test as setup, expect } from "@playwright/test";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { SESION, TEST_DATABASE_URL, USUARIO_TEST } from "./helpers";

// Prepara la DB de test (migraciones + tablas vacías), siembra el usuario y guarda la sesión.
setup("sembrar usuario y loguearse", async ({ page, request, baseURL }) => {
  const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
  await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  await sql`truncate table "user", session, account, verification cascade`;
  await sql.end();

  const res = await request.post("/api/auth/sign-up/email", {
    headers: { origin: baseURL! },
    data: { ...USUARIO_TEST, name: USUARIO_TEST.email },
  });
  expect(res.ok()).toBe(true);

  await page.goto("/login");
  await page.getByLabel("Email").fill(USUARIO_TEST.email);
  await page.getByLabel("Contraseña").fill(USUARIO_TEST.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText(`Hola, ${USUARIO_TEST.email}`)).toBeVisible();
  await page.context().storageState({ path: SESION });
});
