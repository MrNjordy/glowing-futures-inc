import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

// The purchased pack stays outside public/ and dist/. Only local development
// may request it. A production build uses the game's built-in placeholders.
export default defineConfig(({ command }) => ({
  // Everything by relative address: the website serves the game from /bunker/.
  base: './',
  publicDir: 'public',
  define: {
    __LOCAL_PACK__: command === 'serve' && existsSync('assets/pvgames'),
    // The fishing test (src/fishing/on.ts): only while developing and with `npm run build:fishing`. Any other build leaves it out.
    __FISHING__: command === 'serve' || process.env.FISHING === '1',
  },
  // The Lobby door and creator use the company badge from the website.
  server: { port: 5180, fs: { allow: ['.', '../website/assets/logo.webp', '../website/assets/radio.mp3'] } },
  build: {
    rollupOptions: { input: { game: 'index.html', creator: 'creator.html' } },
    chunkSizeWarningLimit: 2000,
  },
}));
