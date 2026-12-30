import { expect, test } from '@playwright/test';
import { shot } from './shot.js';

const KEY = process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');

test('ler a história em capítulos, a partir da capa', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tudo começa com Valério' })).toBeVisible();
  await page.locator('.flags').getByRole('button', { name: 'Ver original' }).click();
  await expect(page.locator('.flags img')).toHaveAttribute('src', '/imagens/bandeiras-original.jpg');
  await page.locator('.flags').getByRole('button', { name: 'Ver imagem nova' }).click();
  await page.locator('.patriarch').getByRole('button', { name: 'Ver original' }).click();
  await expect(page.locator('.patriarch .restored img')).toHaveAttribute('src', '/imagens/valerio-original.jpg');
  await page.getByRole('link', { name: 'Ler a história' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Valério Coelho Rodrigues' })).toBeVisible();
  await shot(page, info, 'historia');
  await page.getByRole('link', { name: 'Ler o registro de 1735' }).click();
  await expect(page.getByRole('img', { name: /Foto do livro/ })).toHaveAttribute('src', '/imagens/batismo-1735.jpg');
  await shot(page, info, 'registro-foto');
  await page.getByRole('button', { name: 'Ver original' }).click();
  await expect(page.getByRole('img', { name: /Foto do livro/ })).toHaveAttribute('src', '/imagens/batismo-1735-original.jpg');
});

test('árvore desenhada: abrir, fechar, aproximar e ver ancestrais', async ({ page }, info) => {
  await page.goto('/arvore/1');
  const cards = page.locator('.card');
  await expect(cards).toHaveCount(17);
  await page.getByRole('button', { name: 'Abrir os filhos de José Rodrigues Coelho' }).click();
  await expect(cards).toHaveCount(18);
  await page.getByRole('button', { name: 'Abrir os filhos de Raimundo Coelho do Umbuzeiro' }).click();
  await expect(cards).toHaveCount(20);
  await shot(page, info, 'arvore-desenho');
  // Nenhum cartão fica por cima de outro.
  const overlaps = await cards.evaluateAll((items) => {
    const boxes = items.map((item) => item.getBoundingClientRect());
    return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)).length;
  });
  expect(overlaps).toBe(0);
  await page.getByRole('button', { name: 'Fechar os filhos de José Rodrigues Coelho' }).click();
  await expect(cards).toHaveCount(17);
  await page.getByRole('button', { name: 'Ver tudo' }).click();
  await shot(page, info, 'arvore-inteira');
  await page.getByRole('radio', { name: 'Pais e avós' }).check();
  await expect(page.locator('.card', { hasText: 'Domingos Coelho' }).first()).toBeVisible();
  await shot(page, info, 'arvore-ancestrais-desenho');
});

test('doações, doadores, notícias e links abrem em aba nova', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/associacao');
  await expect(page.getByText('41.246.426/0001-07')).toBeVisible();
  await expect(page.getByText('36589-0')).toBeVisible();
  await page.getByRole('button', { name: 'Copiar chave PIX' }).click();
  await expect(page.getByText('Chave PIX: copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('41246426000107');
  const outside = page.locator('main a[href^="http"]');
  expect(await outside.count()).toBeGreaterThan(15);
  expect(await outside.evaluateAll((links) => links.filter((link) => link.getAttribute('target') !== '_blank').length)).toBe(0);
  await shot(page, info, 'associacao');
});

test('achar um lugar digitando, sem acento', async ({ page }, info) => {
  await page.goto('/locais');
  await page.getByLabel('Cidade, fazenda ou estado').fill('paco de sousa');
  await page.getByRole('link', { name: /Paço de Sousa/ }).first().click();
  await expect(page.getByRole('link', { name: /Valério Coelho Rodrigues/ })).toBeVisible();
  await page.goto('/locais');
  await expect(page.getByRole('link', { name: /Oeiras/ }).first()).toBeVisible();
  await shot(page, info, 'locais');
});

test('fale conosco valida e envia; ajuda e mais abrem', async ({ page }, info) => {
  await page.goto('/contato?assunto=patrocinio');
  await expect(page.getByRole('radio', { name: 'Patrocinar o site' })).toBeChecked();
  await page.getByRole('button', { name: 'Enviar mensagem' }).click();
  await expect(page.getByText('Escreva sua mensagem.')).toBeVisible();
  await shot(page, info, 'contato');
  await page.getByLabel('Sua mensagem').fill('Quero patrocinar o encontro.');
  await expect(page.getByText('Escreva sua mensagem.')).toHaveCount(0);
  await page.getByLabel('Seu nome').fill('Quem Testa');
  await page.getByLabel('Seu e-mail').fill('teste@example.com');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enviar mensagem' }).click();
  await expect(page.getByRole('heading', { name: 'Mensagem recebida' })).toBeVisible();
  for (const [path, name] of [['/ajuda', 'Ajuda'], ['/mais', 'Mais']] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await shot(page, info, path.slice(1));
  }
});

test('voluntário envia, oculta e apaga um arquivo', async ({ page, browser, baseURL }, info) => {
  const title = `Teste ${info.project.name} ${Date.now()}`;
  await page.goto('/voluntarios');
  await page.getByLabel('Chave dos voluntários').fill('chave errada');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('A chave não confere.')).toBeVisible();
  await page.getByLabel('Chave dos voluntários').fill(KEY);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await page.getByLabel('Arquivo', { exact: true }).setInputFiles({ name: 'nota.exe', mimeType: 'application/octet-stream', buffer: PDF });
  await page.getByLabel('Título').fill(title);
  await page.getByRole('button', { name: 'Enviar e publicar' }).click();
  await expect(page.getByText('Este tipo não é aceito.')).toBeVisible();
  await page.getByRole('button', { name: 'Trocar' }).click();
  await page.getByLabel('Arquivo', { exact: true }).setInputFiles({ name: 'ação & "nota" (1).pdf', mimeType: 'application/pdf', buffer: PDF });
  await page.getByRole('button', { name: 'Enviar e publicar' }).click();
  await expect(page.getByText('Arquivo publicado.')).toBeVisible();
  await shot(page, info, 'voluntarios');

  const visitor = await (await browser.newContext({ baseURL: baseURL! })).newPage();
  await visitor.goto('/arquivos');
  const link = visitor.getByRole('link', { name: new RegExp(title) });
  await expect(link).toHaveAttribute('target', '_blank');
  await shot(visitor, info, 'arquivos');
  const href = (await link.getAttribute('href'))!;
  const file = await visitor.request.get(href);
  expect(file.headers()['content-type']).toBe('application/pdf');
  expect(file.headers()['x-content-type-options']).toBe('nosniff');
  expect(await file.body()).toEqual(PDF);

  const row = page.getByRole('listitem').filter({ hasText: title });
  await row.getByRole('button', { name: 'Ocultar' }).click();
  await expect(row.getByText('Oculto')).toBeVisible();
  expect((await visitor.request.get(href)).status()).toBe(404);
  await visitor.reload();
  await expect(visitor.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(visitor.getByText(title)).toHaveCount(0);

  await row.getByRole('button', { name: 'Apagar' }).click();
  await row.getByRole('button', { name: 'Apagar para sempre' }).click();
  await expect(row).toHaveCount(0);
  expect((await page.request.get(href)).status()).toBe(404);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByLabel('Chave dos voluntários')).toBeVisible();
});
