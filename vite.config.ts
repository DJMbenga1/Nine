/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the built game plays from any folder: GitHub Pages serves it under /Nine/.
  base: './',
  server: { proxy: { '/api/analytics': 'http://127.0.0.1:8787', "/api/standings": "http://127.0.0.1:8787" } },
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
