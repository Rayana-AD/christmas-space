import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    middlewareMode: true,
    allowedHosts: true
  },
  appType: 'spa',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
