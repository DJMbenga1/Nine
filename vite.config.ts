/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the built game plays from any folder: GitHub Pages serves it under /Nine/.
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        painted: 'painted.html',
        engraved: 'engraved.html',
        bible: 'bible.html',
        press: 'press.html',
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
