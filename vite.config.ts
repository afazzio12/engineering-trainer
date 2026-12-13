import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative paths, so the built app works whether it is hosted at the top of a site or in a folder
  // (GitHub Pages serves it from /<repository-name>/).
  base: './',
  plugins: [react(), tailwindcss()],
  server: { host: true, port: 5173 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
