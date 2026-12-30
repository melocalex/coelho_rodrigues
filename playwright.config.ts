import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
/** Com E2E_URL, os mesmos testes rodam contra um site já no ar, como o contêiner. */
const external = process.env.E2E_URL;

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
    { name: 'celular', testMatch: ['book.spec.ts', 'screens.spec.ts', 'more.spec.ts', 'admin.spec.ts'], use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } } },
    { name: 'computador', testMatch: ['book.spec.ts', 'screens.spec.ts', 'more.spec.ts', 'admin.spec.ts'], use: { ...devices['Desktop Chrome'] } },
  ],
  ...(external ? {} : { webServer: {
    command: 'node --env-file=.env dist/src/server/main.js',
    env: { PORT: String(PORT), ACCESS_KEY: 'chave-usada-so-nos-testes', FILES_DIR: 'test-results/arquivos' },
    url: `http://127.0.0.1:${PORT}/v1/people/1`,
  } }),
});
