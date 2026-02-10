// fbdraw - Vite Configuration
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/index.html'
    }
  },
  server: {
    port: 5173,
    strictPort: true
  },
  test: {
    root: '.',
    include: ['tests/**/*.test.js'],
    environment: 'node'
  }
});
