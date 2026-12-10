import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { settingsPlugin } from './vite/settingsPlugin.ts'

export default defineConfig({
  plugins: [react(), settingsPlugin()],
  server: {
    port: 5173,
    strictPort: true,
  },
})
