import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { fechaDelDia, sumarDias } from "../../src/lib/fecha";
import { TEST_DATABASE_URL } from "./helpers";

// Con AI_PROVIDER=mock la foto devuelve tests/fixtures/ai/imagen.json (empanada de carne 90 g, 290 kcal/100 g).
// Tres días atrás para no chocar con los totales de los otros specs.
const fecha = sumarDias(fechaDelDia(), -3);
const PLATO = "tests/fixtures/plato.jpg"; // 2400×1600, ~1,1 MB

/** Elige la foto; reintenta porque antes de hidratar el input todavía no tiene el onChange de React. */
async function elegirFoto(page: Page) {
  await expect(async () => {
    await page.getByLabel("Elegir de la galería").setInputFiles([]);
    await page.getByLabel("Elegir de la galería").setInputFiles(PLATO);
    await expect(page.getByRole("img", { name: "Foto a analizar" })).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("foto → se comprime → revisión → guardar → aparece en el día con fuente foto", async ({ page }) => {
  // Anota el tamaño de la imagen que sale en el FormData (Chromium no reporta bodies con blobs).
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) => {
      const imagen = init?.body instanceof FormData ? init.body.get("imagen") : null;
      if (imagen instanceof Blob) (window as unknown as { bytesEnviados: number }).bytesEnviados = imagen.size;
      return original(input, init);
    };
  });
  await page.goto(`/agregar?fecha=${fecha}&comida=almuerzo&via=foto`);
  await elegirFoto(page);

  const preview = page.getByRole("img", { name: "Foto a analizar" });
  await expect(preview).toBeVisible();
  const lados = await preview.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(lados).toEqual([1024, 683]);

  await page.getByRole("button", { name: "Analizar" }).click();
  const bytes = await page.evaluate(() => (window as unknown as { bytesEnviados: number }).bytesEnviados);
  expect(bytes).toBeGreaterThan(10 * 1024);
  expect(bytes).toBeLessThan(300 * 1024);

  const items = page.getByRole("list", { name: "Ítems a guardar" }).getByRole("listitem");
  await expect(items).toHaveCount(1);
  await expect(items.getByLabel("Alimento")).toHaveValue("Empanada de carne");
  await page.getByRole("button", { name: "Guardar" }).click();

  await expect(page.getByRole("region", { name: "Almuerzo" }).getByRole("button", { name: /empanada de carne/i })).toBeVisible();
  const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
  const filas = await sql`select fuente from registro where fecha = ${fecha} and nombre = 'Empanada de carne'`;
  await sql.end();
  expect(filas.map((f) => f.fuente)).toEqual(["foto"]);
});

test("una foto que no es comida avisa y ofrece pasar a Texto", async ({ page }) => {
  await page.route("**/api/analizar/foto", (r) => r.fulfill({ status: 422, json: { error: "no_es_comida" } }));
  await page.goto("/agregar?via=foto");
  await elegirFoto(page);
  await page.getByRole("button", { name: "Analizar" }).click();
  await expect(page.getByText("No reconocí comida en la foto.")).toBeVisible();
  await page.getByRole("link", { name: "Describirlo en texto" }).click();
  await expect(page.getByLabel("¿Qué comiste?")).toBeVisible();
});

test("el endpoint rechaza lo que no es imagen y lo que pesa más de 2 MB", async ({ request }) => {
  const pdf = await request.post("/api/analizar/foto", {
    multipart: { imagen: { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") } },
  });
  expect(pdf.status()).toBe(400);
  expect((await pdf.json()).error).toMatch(/JPEG, PNG o WebP/);

  const grande = await request.post("/api/analizar/foto", {
    multipart: { imagen: { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(2 * 1024 * 1024 + 1) } },
  });
  expect(grande.status()).toBe(400);
  expect((await grande.json()).error).toMatch(/2 MB/);
});

test.describe("sin sesión", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("el endpoint devuelve 401", async ({ request }) => {
    const res = await request.post("/api/analizar/foto", {
      multipart: { imagen: { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") } },
    });
    expect(res.status()).toBe(401);
  });
});

test("varias fotos: se suman, se quitan y van todas juntas al análisis", async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) => {
      if (init?.body instanceof FormData && init.body.has("imagen"))
        (window as unknown as { fotosEnviadas: number }).fotosEnviadas = init.body.getAll("imagen").length;
      return original(input, init);
    };
  });
  await page.goto("/agregar?via=foto");
  await elegirFoto(page);
  await page.getByLabel("Elegir de la galería").setInputFiles([PLATO, PLATO]);
  const fotos = page.getByRole("list", { name: "Fotos" }).getByRole("listitem");
  await expect(fotos).toHaveCount(3);

  await page.getByRole("button", { name: "Quitar foto 3" }).click();
  await expect(fotos).toHaveCount(2);
  await page.getByRole("button", { name: "Analizar 2 fotos" }).click();
  await expect(page.getByRole("list", { name: "Ítems a guardar" }).getByRole("listitem")).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { fotosEnviadas: number }).fotosEnviadas)).toBe(2);
});

test("foto + descripción: una preparación casera vuelve como un solo ítem", async ({ page }) => {
  // El mock devuelve tests/fixtures/ai/casero.json cuando llega una descripción.
  await page.goto("/agregar?via=foto");
  await elegirFoto(page);
  await expect(page.getByRole("button", { name: "Contarlo con la voz" })).toBeVisible();
  await page.getByLabel("Contame qué tiene (opcional)").fill("budín casero de avena, huevo y frutos rojos");
  await page.getByRole("button", { name: "Analizar" }).click();
  const items = page.getByRole("list", { name: "Ítems a guardar" }).getByRole("listitem");
  await expect(items).toHaveCount(1);
  await expect(items.getByLabel("Alimento")).toHaveValue("Budín casero de avena y frutos rojos");
  await expect(items.getByLabel("Kcal")).toBeVisible(); // valores por 100 g a la vista
});

test("el endpoint de voz valida el audio y devuelve el texto", async ({ request }) => {
  const malo = await request.post("/api/transcribir", {
    multipart: { audio: { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") } },
  });
  expect(malo.status()).toBe(400);
  const bien = await request.post("/api/transcribir", {
    multipart: { audio: { name: "voz", mimeType: "audio/webm;codecs=opus", buffer: Buffer.from("audio") } },
  });
  expect(bien.status()).toBe(200);
  expect(await bien.json()).toEqual({ texto: "budín casero de avena, huevo y frutos rojos" });
});
