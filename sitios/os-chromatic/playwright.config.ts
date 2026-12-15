import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de extremo a extremo contra un servidor ya construido.
 * Local: `npm run build && npm run start` y luego `npm run test:e2e`.
 * Otra dirección: BASE_URL=https://... npm run test:e2e
 */
const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
/** Ruta opcional a un Chrome/Chromium ya instalado (si no coincide con la versión de Playwright). */
const executablePath = process.env.PW_CHROMIUM_PATH;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL, trace: 'off', screenshot: 'only-on-failure', launchOptions: executablePath ? { executablePath } : {} },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: 'npm run start', url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
