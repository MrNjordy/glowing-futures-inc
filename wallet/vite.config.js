import { defineConfig } from 'vite'

// Builds src/wallet.js into ../website/assets/wallet (entry wallet.js plus lazily loaded chunks).
export default defineConfig({
  build: {
    outDir: '../website/assets/wallet',
    emptyOutDir: true,
    lib: { entry: 'src/wallet.js', formats: ['es'], fileName: () => 'wallet.js' },
    rollupOptions: { output: { chunkFileNames: 'wallet-[hash].js' } },
    target: 'es2020',
    minify: true,
  },
  define: { 'process.env.NODE_ENV': '"production"' },
})
