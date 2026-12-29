import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: { include: ['tests/unidad/**/*.test.ts'], environment: 'node', env: { TZ: 'America/Mazatlan' } },
});
