import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { env } from 'node:process'

export default defineConfig({
  plugins: [react()],
  define: {
    __PROJECT_STORAGE__: JSON.stringify(env.PROJECT_STORAGE_MODE ?? 'http'),
  },
  server: {
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${env.API_PORT ?? '3001'}`,
        changeOrigin: true,
      },
    },
  },
  resolve: {
    preserveSymlinks: true,
  },
})
