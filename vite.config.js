import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    proxy: {
      '/msforms-api': {
        target: 'https://forms.guest.usercontent.microsoft',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/msforms-api/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('origin', 'https://forms.cloud.microsoft')
            proxyReq.setHeader('referer', 'https://forms.cloud.microsoft/')
          })
        },
      },
    },
  },
})
