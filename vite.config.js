import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,       // 👈 Tambahkan ini (biar listen ke Network IP)
    port: 5173,       // Port default
    strictPort: true, // Biar dia konsisten di port ini
    hmr: {
      clientPort: 5173 // Memaksa websocket connect ke port yang benar
    }
  }
})