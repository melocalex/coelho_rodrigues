import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/web',
  plugins: [react()],
  build: { outDir: '../../dist/web', emptyOutDir: true },
  server: { port: 5173, proxy: { '/v1': 'http://127.0.0.1:3000', '/familia.asp': 'http://127.0.0.1:3000' } },
});
