import { defineConfig, mergeConfig } from 'vite';
import solo from './vite.config';

// The shared bunker, for trying on this machine only (world/README.md): the same page,
// started by src/net/boot.ts instead of src/main.ts, into a folder Git doesn't see. The
// website is built from vite.config.ts, which knows nothing of this.
export default defineConfig((env) => mergeConfig(typeof solo === 'function' ? solo(env) as object : solo as object, {
  plugins: [{
    name: 'shared-bunker',
    transformIndexHtml: { order: 'pre' as const, handler: (html: string, { path }: { path: string }) => {
      if (!path.endsWith('index.html')) return html;
      if (!html.includes('/src/main.ts')) throw new Error('index.html no longer starts from src/main.ts');
      return html.replace('/src/main.ts', '/src/net/boot.ts');
    } },
  }],
  define: { __FISHING__: false }, // (a solo test: src/fishing/on.ts)
  build: { outDir: '../.runtime/world-build', emptyOutDir: true },
}));
