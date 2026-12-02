/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves under /<repo>/; the workflow sets BASE_PATH. Locally it is '/'.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'Kochbuch',
        short_name: 'Kochbuch',
        description: 'Kochbuch mit Wochenplaner und Einkaufsliste, offline.',
        lang: 'de',
        // Relative: works at / and under a sub-path (GitHub Pages).
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#151515',
        theme_color: '#151515',
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico,woff2,wasm}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // Focuses the app when a timer notification is tapped.
        importScripts: ['sw-notify.js'],
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
