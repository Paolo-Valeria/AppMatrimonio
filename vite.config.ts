import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = import.meta.dirname

// Multi-page build: each page is a real HTML file in dist/, so deep links
// (e.g. the /galleria/ QR code) work on GitHub Pages without SPA routing hacks,
// and secondary pages never download the splash/invitation code.
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        main: resolve(root, 'index.html'),
        galleria: resolve(root, 'galleria/index.html'),
        donazioni: resolve(root, 'donazioni/index.html'),
        prenotazioni: resolve(root, 'prenotazioni/index.html'),
        admin: resolve(root, 'AppAdmin/index.html'),
      },
    },
  },
})
