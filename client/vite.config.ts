import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000' //! The proxy is important meaning any request from the frontend using '/api/..' gets forwarded to the backend automatically. no CORS issues during development
    }
  }
})
