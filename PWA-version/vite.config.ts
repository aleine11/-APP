import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { resolve } from 'path'

const isElectron = process.env.ELEC === '1'

export default defineConfig({
  plugins: [
    vue(),
    !isElectron && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: '黑马记账',
        short_name: '黑马记账',
        description: '个人桌面记账应用',
        theme_color: '#1a1a2e',
        background_color: '#f5f6fa',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'logo-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'logo-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}']
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  base: isElectron ? './' : '/',
  build: {
    outDir: isElectron ? './electron-version/resources/app/dist' : 'dist'
  },
  server: {
    port: 5173,
    open: true
  }
})
