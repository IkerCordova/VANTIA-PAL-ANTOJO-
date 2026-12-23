import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Estas pruebas crean cuentas y borran solicitudes: jamás contra la base real.
const base = process.env.SUPABASE_URL ?? "";
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base)) {
  throw new Error("Las pruebas e2e solo corren contra un Supabase local. Levántalo con `npx supabase start` y apunta .env.local a él (ver README).");
}

export default defineConfig({
  testDir: "pruebas/e2e",
  outputDir: "pruebas/resultados",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 3,
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:3000", locale: "es-MX", timezoneId: "America/Mazatlan", screenshot: "only-on-failure" },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "chromium" }, testMatch: /(formulario|panel)\.spec/, grep: /@movil/ },
    { name: "android", use: devices["Pixel 7"], testMatch: /formulario\.spec/, grep: /@movil/ },
    { name: "tableta", use: { ...devices["iPad (gen 7)"], browserName: "chromium" }, testMatch: /formulario\.spec/, grep: /@movil/ },
  ],
  webServer: [
    { command: "node pruebas/e2e/resend-falso.mjs", url: "http://127.0.0.1:4010/recibidos", reuseExistingServer: true },
    // La versión de producción, no la de desarrollo: es la que verán los prospectos.
    { command: "npx next build && npx next start -p 3000", url: "http://127.0.0.1:3000", reuseExistingServer: true, timeout: 180_000 },
  ],
});
