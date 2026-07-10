import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'ArthurKanban',
        short_name: 'ArthurKanban',
        description: '一个类似 Trello 的简单看板应用',
        theme_color: '#6366f1',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        // Cache tRPC API responses (stale-while-revalidate) so previously-loaded
        // task data is available offline (read-only).
        runtimeCaching: [
          {
            urlPattern: /\/trpc\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'trpc-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
              networkTimeoutSeconds: 3,
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 9877,
    proxy: {
      '/trpc': 'http://localhost:3001',
    },
  },
});
