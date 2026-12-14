import { defineConfig } from 'vite';

// The licensed art lives in assets/pvgames (gitignored) and is served as static files.
export default defineConfig({
  publicDir: 'assets',
  server: { port: 5180 },
  build: { chunkSizeWarningLimit: 2000 },
});
