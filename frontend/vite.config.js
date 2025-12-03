import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Necessário para o Docker expor a porta
    port: 3000, 
    watch: {
      usePolling: true // Necessário para funcionar bem no Windows
    }
  }
})