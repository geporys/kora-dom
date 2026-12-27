import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The output keeps the layout of the old build (build/ with hashed files in static/), so
// cloud/deploy-site.sh and the caching rules in the bucket work as before.
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: {
    outDir: 'build',
    assetsDir: 'static',
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 800,
    target: 'es2020',
    copyPublicDir: !isSsrBuild,
  },
  server: { port: 5173, host: true },
}));
