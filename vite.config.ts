import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Deixa uma cópia `.br` ao lado de cada texto. O servidor entrega a cópia, sem comprimir a cada visita. */
const compress: Plugin = {
  name: 'comprimir',
  apply: 'build',
  writeBundle({ dir = '' }) {
    for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' }))
      if (/\.(js|css|html|svg)$/.test(file)) writeFileSync(join(dir, `${file}.br`), brotliCompressSync(readFileSync(join(dir, file))));
  },
};

export default defineConfig({
  root: 'src/web',
  plugins: [react(), compress],
  build: { outDir: '../../dist/web', emptyOutDir: true },
  server: { port: 5173, proxy: { '/v1': 'http://127.0.0.1:3000', '/familia.asp': 'http://127.0.0.1:3000' } },
});
