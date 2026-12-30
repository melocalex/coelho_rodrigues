import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
/** Com E2E_URL, os mesmos testes rodam contra um site já no ar, como o contêiner. */
const external = process.env.E2E_URL;
/** O site limita os envios por endereço. As telas usam um segundo servidor, atrás de um proxy de mentira, e cada projeto tem o seu endereço. */
const from = (address: string) => ({ baseURL: external ?? `http://127.0.0.1:${PORT + 1}`, extraHTTPHeaders: { 'x-forwarded-for': address } });
const server = (port: number, proxy: string) => ({
  command: 'node --env-file=.env dist/src/server/main.js',
  env: { PORT: String(port), TRUST_PROXY: proxy, ACCESS_KEY: 'chave-usada-so-nos-testes', FILES_DIR: 'test-results/arquivos' },
  url: `http://127.0.0.1:${port}/v1/people/1`,
});

export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  timeout: 20_000,
  expect: { timeout: 4_000 },
  workers: 4,
  reporter: 'line',
  use: { baseURL: external ?? `http://127.0.0.1:${PORT}`, locale: 'pt-BR', trace: 'retain-on-failure', actionTimeout: 4_000 },
  projects: [
    { name: 'api', testMatch: 'api.spec.ts' },
    { name: 'celular', testMatch: ['book.spec.ts', 'screens.spec.ts', 'more.spec.ts', 'admin.spec.ts'], use: { ...from('192.0.2.2'), ...devices['Pixel 7'], viewport: { width: 375, height: 812 } } },
    { name: 'computador', testMatch: ['book.spec.ts', 'screens.spec.ts', 'more.spec.ts', 'admin.spec.ts'], use: { ...from('192.0.2.3'), ...devices['Desktop Chrome'] } },
  ],
  ...(external ? {} : { webServer: [server(PORT, '0'), server(PORT + 1, '1')] }),
});
