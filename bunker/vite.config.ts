import { defineConfig, type Plugin } from 'vite';
import { cpSync, existsSync } from 'node:fs';

// public/ holds our own files (posters). The licensed PVGames art lives in
// assets/pvgames/ (gitignored): the dev server serves it straight from the project,
// and a build copies it into dist/ only if it is present on this machine.
const copyPack = (): Plugin => ({
  name: 'copy-pvgames',
  apply: 'build',
  closeBundle() {
    if (existsSync('assets/pvgames')) cpSync('assets/pvgames', 'dist/assets/pvgames', { recursive: true });
  },
});

export default defineConfig({
  publicDir: 'public',
  // The Lobby door wears the company badge from the website (website/assets/logo.webp),
  // imported from there rather than copied: let the dev server read that one file.
  server: { port: 5180, fs: { allow: ['.', '../website/assets/logo.webp'] } },
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [copyPack()],
});
