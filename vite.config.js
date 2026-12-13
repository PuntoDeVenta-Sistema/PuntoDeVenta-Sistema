import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/PuntoDeVenta-Sistema/', // Si usas un dominio propio o .github.io, usa '/'
})