import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://localhost:7295',
        changeOrigin: true,
        secure: false,
      },
      // Profile pictures are uploaded to the API and served back from its
      // wwwroot/images. Proxy them as well, otherwise the browser loads them
      // straight from the backend and the self-signed dev certificate blocks
      // them while every proxied API call keeps working.
      '/images': {
        target: 'https://localhost:7295',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
