import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The frontend calls the API on relative paths (/api for requests, /images for
// uploaded profile pictures), so both the dev server and `npm run preview` need
// the same proxy. Without it a built bundle has no backend and every API call
// and every avatar 404s.
const backendProxy = () => ({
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
})

export default defineConfig({
  plugins: [react()],
  server: { proxy: backendProxy() },
  preview: { proxy: backendProxy() },
})
