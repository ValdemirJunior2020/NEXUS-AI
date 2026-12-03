import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.{test,spec}.{ts,tsx,js,jsx}'],
    exclude: ['vendor/**', '**/node_modules/**', '**/.next/**'],
    testTimeout: 10000,
    hookTimeout: 10000,
  },
});
