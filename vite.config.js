import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['localhost', '127.0.0.1', '0.0.0.0', '8328-iwztnvmj0kyxpi1bovi06-d10df235.us5.manus.computer'],
    port: 3000,
    strictPort: true
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: ['localhost', '127.0.0.1', '0.0.0.0', '8328-iwztnvmj0kyxpi1bovi06-d10df235.us5.manus.computer'],
    port: 3000,
    strictPort: true
  }
});
