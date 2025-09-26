import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true, // Allow external connections
    https: process.env.NODE_ENV === 'production' ? {
      key: process.env.SSL_KEY_PATH || '/etc/ssl/private/evo.tr.key',
      cert: process.env.SSL_CERT_PATH || '/etc/ssl/certs/evo.tr.crt'
    } : false,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'evo.tr',
      '.evo.tr' // Allow subdomains
    ],
    proxy: {
      '/api': {
        target: process.env.NODE_ENV === 'production'
          ? 'https://evo.tr:5000'
          : 'http://localhost:5000',
        changeOrigin: true,
        secure: process.env.NODE_ENV === 'production'
      }
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
