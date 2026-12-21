import { expect, test } from "@playwright/test";

test("el manifest está disponible sin sesión", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  expect((await res.json()).display).toBe("standalone");
});

test.describe("sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("los íconos se sirven sin redirigir al login", async ({ page, request }) => {
    await page.goto("/login");
    const links = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((ls) =>
      ls.map((l) => (l as HTMLLinkElement).getAttribute("href")!),
    );
    expect(links.some((h) => h.startsWith("/apple-icon.png"))).toBe(true);
    expect(links.some((h) => h.startsWith("/icon.svg"))).toBe(true);
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    for (const href of [...links, ...manifest.icons.map((i: { src: string }) => i.src)]) {
      const res = await request.get(href, { maxRedirects: 0 });
      expect(res.status(), href).toBe(200);
      expect(res.headers()["content-type"], href).toMatch(/^image\//);
    }
  });
});
