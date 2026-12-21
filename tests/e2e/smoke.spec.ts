import { expect, test } from "@playwright/test";

test("el manifest está disponible sin sesión", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  expect((await res.json()).display).toBe("standalone");
});
