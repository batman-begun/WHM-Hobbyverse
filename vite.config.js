import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/hobbyverse.svg', 'icons/hobbyverse-192.png', 'icons/hobbyverse-512.png'],
      manifest: {
        id: '/',
        name: 'Digital Hobbyverse',
        short_name: 'Hobbyverse',
        description: 'A mobile-first digital scale-model workshop.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#171b19',
        theme_color: '#171b19',
        orientation: 'any',
        icons: [
          {
            src: '/icons/hobbyverse.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: '/icons/hobbyverse-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/icons/hobbyverse-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          }
        ]
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        cleanupOutdatedCaches: true
      }
    })
  ]
});
