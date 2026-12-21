import { defineConfig, devices } from "@playwright/test";
import { CRON_SECRET_TEST, SESION, TEST_DATABASE_URL } from "./tests/e2e/helpers";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL, ...devices["Pixel 7"] },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 7"], storageState: SESION },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `${baseURL}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      AI_PROVIDER: "mock",
      // Puerto cerrado: los E2E nunca llaman al Open Food Facts real (y así se prueba el caso "no disponible").
      OFF_SEARCH_URL: "http://127.0.0.1:9/search",
      DATABASE_URL: TEST_DATABASE_URL,
      CRON_SECRET: CRON_SECRET_TEST,
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "secreto-solo-para-tests-e2e-0123456789",
      // El setup crea el usuario con la DB vacía; después la regla "ya hay usuario" cierra el registro.
      SIGNUP_ENABLED: "true",
    },
  },
});
