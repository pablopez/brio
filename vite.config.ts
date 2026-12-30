import { BRAND_NAME } from './src/shared/config/brand'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { version } from './package.json'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { __BRIO_VERSION__: JSON.stringify(version) },
  plugins: [
    { name: 'brand-name', transformIndexHtml: html => html.replaceAll('{{BRAND_NAME}}', BRAND_NAME) },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: {
        // The plugin adds manifest icons, the manifest and includeAssets separately.
        globPatterns: ['**/*.{html,js,css,woff,woff2}', 'brio.svg', 'workouts/defaults.json'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
      manifest: {
        name: `${BRAND_NAME} · Entrenamientos HIIT`,
        short_name: BRAND_NAME,
        description: 'Crea y practica entrenamientos por intervalos sin conexión.',
        lang: 'es',
        start_url: './',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#000000',
        background_color: '#000000',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './test/setup.ts',
    restoreMocks: true,
  },
})
