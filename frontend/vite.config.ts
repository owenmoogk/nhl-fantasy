import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import eslint from 'vite-plugin-eslint';

// The Django dev server (`yarn dev:backend`). These paths are proxied so dev runs on
// one origin: no CORS, and the Django admin works at http://localhost:3000/admin/.
// The Host header is kept (localhost:3000), so Django's CSRF origin check and the
// admin's redirects see the address in the browser.
const BACKEND = { target: 'http://localhost:8791', changeOrigin: false };

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'automatic',
    }),
    eslint({
      include: ['src/**/*.ts', 'src/**/*.tsx'],
      emitWarning: true,
      emitError: false,
      failOnWarning: false,
      failOnError: false,
    }),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api': BACKEND,
      '/admin': BACKEND,
      '/static': BACKEND,
    },
  },
  base: '/nhl-fantasy/',
  // Yarn hoists every package to the root node_modules, so frontend/ has none and Vite
  // would otherwise put its dependency cache in frontend/.vite.
  cacheDir: path.resolve(import.meta.dirname, '../node_modules/.vite'),
  resolve: {
    alias: {
      '@components': path.resolve(import.meta.dirname, './src/components'),
      '@pages': path.resolve(import.meta.dirname, './src/pages'),
      '@api': path.resolve(import.meta.dirname, './src/api'),
      '@global': path.resolve(import.meta.dirname, './src/global'),
    },
  },
});
