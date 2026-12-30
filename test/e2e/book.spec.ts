import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { shot } from './shot.js';

const KEY = process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes';

test('o índice do livro está na capa e cada capítulo tem resumo', async ({ page }, info) => {
  await page.goto('/');
  const index = page.locator('.book-index');
  await expect(index.getByRole('listitem')).toHaveCount(10);
  await index.scrollIntoViewIfNeeded();
  await shot(page, info, 'capa-livro');
  await index.getByRole('link', { name: /Homenagem/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Homenagem' })).toBeVisible();
  await expect(page.getByText('quando tudo dependia de papel e viagem')).toBeVisible();
  await page.getByRole('link', { name: /Próximo: Pesquisadores/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Pesquisadores' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'Continuar no capítulo 9' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Pesquisadores' })).toBeVisible();
  await page.goto('/livro/99');
  await expect(page.getByRole('heading', { name: 'Este capítulo não existe' })).toBeVisible();
});

test('o texto do site antigo entra no livro, com busca e sem nomes de DNA', async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== 'celular', 'Os dois projetos usam o mesmo banco.');
  const { stdout } = await promisify(execFile)('node', ['scripts/importar-livro.mjs', baseURL!, '--fonte=test/e2e/livro-antigo.html'], { env: { ...process.env, ACCESS_KEY: KEY } });
  expect(stdout).toContain('Livro gravado');
  try {
    await page.goto('/livro/3');
    await expect(page.getByRole('heading', { level: 2, name: 'O Sertão Inventado' })).toBeVisible();
    await expect(page.locator('blockquote')).toHaveText(['Citação inventada de um livro velho.', 'Aos tantos dias do mês inventado...']);
    await expect(page.getByText('Segunda parte & fim.', { exact: true })).toBeVisible();
    await expect(page.getByText('Fazenda Dois')).toBeVisible();
    await expect(page.getByRole('img', { name: /Foto do livro/ })).toHaveAttribute('src', '/imagens/batismo-1735.jpg');
    await shot(page, info, 'livro-capitulo');
    await page.goto('/livro');
    await page.getByLabel('Procurar no livro').fill('zambujal');
    await expect(page.getByText('1 trecho', { exact: true })).toBeVisible();
    await shot(page, info, 'livro-busca');
    await page.getByRole('link', { name: /Zambujal/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: /O Patriarca/ })).toBeVisible();
    const book = await (await page.request.get('/v1/texts/livro')).text();
    expect(book).toContain('Explicação inventada sobre DNA.');
    expect(book).not.toMatch(/Sigilosa|alert\(1\)|Fechar Tópico/);
    expect(await (await page.request.get('/v1/texts')).text(), 'a abertura do site não carrega o livro').not.toContain('Zambujal');
  } finally {
    await page.request.post('/v1/session', { data: { key: KEY } });
    await page.request.delete('/v1/texts/livro');
  }
});

test('aniversários por dia', async ({ page }, info) => {
  await page.goto('/aniversarios?dia=9-2');
  await page.getByRole('button', { name: 'Dia seguinte' }).click();
  await expect(page.getByRole('heading', { name: '3 de setembro' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Nasceu em 1713 Valério Coelho Rodrigues/ })).toBeVisible();
  await page.getByLabel('Ir para o mês').selectOption('dezembro');
  await page.getByRole('button', { name: '9', exact: true }).click();
  await expect(page.getByRole('link', { name: /Faleceu em 1700 Domingas de Azevedo/ })).toBeVisible();
  await shot(page, info, 'aniversarios');
});
