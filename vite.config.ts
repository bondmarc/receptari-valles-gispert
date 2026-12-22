/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { servidorLocal } from './servidor/servidorLocal.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    servidorLocal(),
    VitePWA({
      // El service worker s'actualitza sol quan hi ha una versió nova.
      registerType: 'autoUpdate',
      // El registre i la recàrrega els fa src/actualitzacio.ts.
      injectRegister: false,
      // Sense això, la versió nova quedaria esperant que es tanquessin totes les finestres.
      workbox: { skipWaiting: true, clientsClaim: true },
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Receptari Vallès Gispert',
        short_name: 'Receptari',
        description: 'Receptari familiar Vallès Gispert',
        lang: 'ca',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#fff8ef',
        theme_color: '#b5462b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
