import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_PORT = 3000;

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true
      }
    }
  }
});


