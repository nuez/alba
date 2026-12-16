import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // when this version was built: the parents' corner shows it, to tell which version is running
  define: { __BUILD__: JSON.stringify(new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' })) },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      // src/update.ts registers the service worker itself and reloads onto a new version
      injectRegister: false,
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      workbox: {
        // a new version takes over at once (src/update.ts then reloads at a safe moment); without
        // the plugin's own registration it would otherwise wait until every window is closed
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,mp3,woff,woff2,svg,png}'],
        globIgnores: ['**/manifest.json'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: 'Provincias de España',
        short_name: 'Provincias',
        lang: 'es',
        description: 'Comunidades y provincias de España, de memoria.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f4efe4',
        theme_color: '#2f4858',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
    }),
  ],
  test: { environment: 'happy-dom' },
} as any);
