import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      // 'server-only' falla fuera de React Server Components; en pruebas es un módulo vacío.
      'server-only': path.resolve(__dirname, 'src/test/empty.ts'),
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
