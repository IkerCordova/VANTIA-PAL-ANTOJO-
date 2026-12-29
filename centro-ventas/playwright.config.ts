import { defineConfig, devices } from '@playwright/test';

/** Necesita `npm run build` antes. La prueba de nube se salta si no hay un Supabase de pruebas (ver README). */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 45_000,
  expect: { timeout: 6_000 },
  reporter: 'line',
  use: { baseURL: 'http://localhost:4173', locale: 'es-MX', timezoneId: 'America/Mazatlan', trace: 'off', actionTimeout: 8_000 },
  webServer: { command: 'python3 -m http.server 4173 -d out', url: 'http://localhost:4173', reuseExistingServer: true, stdout: 'ignore', stderr: 'ignore' },
  projects: [
    { name: 'computadora', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel: undefined } },
    { name: 'celular', use: { ...devices['iPhone 15'], defaultBrowserType: 'chromium' } },
  ],
});
