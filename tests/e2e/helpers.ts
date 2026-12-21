// Usuario de prueba: solo existe en la DB local de tests.
export const USUARIO_TEST = { email: "test@improve.local", password: "clave-de-test-123" };
export const SESION = "tests/e2e/.auth/sesion.json";
export const CRON_SECRET_TEST = "secreto-cron-test";
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://improve:improve@localhost:5433/improve_test";
