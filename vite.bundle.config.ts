import { defineConfig } from 'vite';

/**
 * Junta o servidor já compilado e as dependências em poucos arquivos, para o contêiner não levar `node_modules`.
 * Rode depois de `pnpm build:server`.
 */
export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: true,
    target: 'node24',
    outDir: 'dist/bundle',
    rolldownOptions: {
      input: { main: 'dist/src/server/main.js', seed: 'dist/src/server/seed/seed.js' },
      // Pacotes opcionais do Nest e do pg. O código só os procura se forem usados.
      external: [/^@nestjs\/(microservices|websockets)/, /^class-(validator|transformer)/, '@fastify/view', 'pg-native'],
    },
  },
});
