import { expect, test } from "@playwright/test";

test("la home carga", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Improve" })).toBeVisible();
});

test("el manifest está disponible", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  expect((await res.json()).display).toBe("standalone");
});
