import { defineConfig } from 'vitest/config';

// One config file for both Vite (the dev server and build) and Vitest (the tests).
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
