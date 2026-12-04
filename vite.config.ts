import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Quitaí',
        short_name: 'Quitaí',
        description: 'Controle das faturas do cartão.',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#12151B',
        theme_color: '#0F1115',
        icons: [
          { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Endereços do login do Firebase não podem cair na página do app.
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
  build: {
    // O Firestore é grande, mas vai num arquivo separado, só para quem usa conta.
    chunkSizeWarningLimit: 600,
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    passWithNoTests: true,
  },
})
