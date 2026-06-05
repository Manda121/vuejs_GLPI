import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    proxy: {
      // Dès que Vue verra '/api-glpi', il le remplacera par l'URL de GLPI
      '/api-glpi': {
        target: 'http://localhost/glpi',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-glpi/, '')
      }
    }
  }
})