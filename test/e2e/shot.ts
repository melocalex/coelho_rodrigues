import { expect, type Page, type TestInfo } from '@playwright/test';

/** Guarda a captura e confere que a tela não rola para o lado. */
export async function shot(page: Page, info: TestInfo, name: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `test-results/telas/${info.project.name}-${name}.png`, fullPage: true });
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, `${name} rola para o lado`).toBeLessThanOrEqual(0);
}
