import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@scribe.js/canvas': fileURLToPath(new URL('./canvas-stub.js', import.meta.url)),
    },
  },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['scribe.js-ocr'] },
})
