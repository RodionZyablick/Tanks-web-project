import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
  resolve: {
    alias: [
      // Пакет намеренно падает вне серверной сборки Next.js, в тестах он не нужен.
      { find: 'server-only', replacement: at('./tests/empty.ts') },
      { find: /^@\//, replacement: at('./') },
    ],
  },
});
