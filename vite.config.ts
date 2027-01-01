import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const { env } = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process;

export default defineConfig({
  // The end-to-end checks run several servers at once, each with its own cache (scripts/e2e.mjs).
  cacheDir: env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  plugins: [react()],
  build: {
    // three.js is ~130 kB gzip on its own; split it from the app code. Only the landing gallery loads it, on demand (GalleryCanvas).
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined) },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    // Many tests simulate hundreds of 80-year lives; shared CI runners are
    // several times slower than a laptop, so the 5 s default is too tight.
    testTimeout: 30_000,
  },
});
