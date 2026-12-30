import { expect, test } from '@playwright/test';
import { shot } from './shot.js';

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('achar um parente, dizer “sou eu” e ver o parentesco', async ({ page }, info) => {
  await page.goto('/');
  await shot(page, info, 'inicio');
  // Sem acento e só com parte do nome, como as pessoas digitam.
  await page.getByLabel('Nome, apelido ou número').fill('antonio alves');
  await page.getByRole('link', { name: /Antônio Alves Coelho/ }).click();
  await page.getByRole('link', { name: /Helena Moura Coelho/ }).click();
  await expect(page.getByText('Esta pessoa está viva')).toBeVisible();
  await page.getByRole('button', { name: 'Sou eu' }).click();
  await page.goto('/pessoa/1');
  await expect(page.getByText('Helena Moura Coelho é 7ª neta de Valério Coelho Rodrigues.')).toBeVisible();
  await expect(page.getByText('As fontes não concordam.')).toBeVisible();
  await shot(page, info, 'pessoa');
  await page.getByRole('link', { name: 'Ver o caminho' }).click();
  await expect(page.getByRole('heading', { name: 'Ancestral', exact: true })).toBeVisible();
  await shot(page, info, 'parentesco');
});

test('andar pela árvore nos dois sentidos', async ({ page }, info) => {
  await page.goto('/arvore/1');
  await page.getByRole('checkbox', { name: 'Ver como lista' }).check();
  await page.getByRole('button', { name: 'Abrir os filhos de José Rodrigues Coelho' }).click();
  await page.getByRole('button', { name: 'Abrir os filhos de Raimundo Coelho do Umbuzeiro' }).click();
  await expect(page.getByRole('link', { name: /Belarmino/ })).toBeVisible();
  await shot(page, info, 'arvore-descendentes');
  await page.getByRole('radio', { name: 'Pais e avós' }).check();
  await expect(page.getByRole('link', { name: /Pai de Valério Domingos Coelho/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Mãe de Bento Maria Antonia/ })).toBeAttached();
  await shot(page, info, 'arvore-ancestrais');
});

test('achar uma pessoa escravizada pelo texto do registro', async ({ page }, info) => {
  await page.goto('/registros');
  await page.getByLabel('Palavra ou nome').fill('theodozia');
  await expect(page.getByRole('listitem').filter({ hasText: 'Theodozia' })).toHaveCount(1);
  await shot(page, info, 'registros');
  await page.getByRole('link', { name: /Batismo de Florêncio/ }).click();
  await expect(page.getByRole('blockquote')).toContainText('filho de Theodozia mulata solteira escrava');
  await shot(page, info, 'registro');
});

test('buscar por ocupação e guardar a busca no endereço', async ({ page }, info) => {
  await page.goto('/buscar');
  await page.getByRole('radio', { name: 'Profissão' }).check();
  await page.getByLabel('O que você procura?').fill('parteira');
  await expect(page.getByRole('link', { name: /Rita Coelho da Serra/ })).toBeVisible();
  await expect(page).toHaveURL(/q=parteira&campo=profissao/);
  await page.reload();
  await expect(page.getByRole('link', { name: /Rita Coelho da Serra/ })).toBeVisible();
  await shot(page, info, 'busca');
  await page.getByLabel('O que você procura?').fill('astronauta');
  await expect(page.getByText('Ninguém encontrado')).toBeVisible();
});

test('incluir uma família, com erro de data, rascunho e foto', async ({ page }, info) => {
  await page.goto('/participar/familia');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Escolha alguém que já está no acervo.')).toBeVisible();
  await page.getByLabel('Parente que já está no acervo').fill('antonio alves');
  await page.getByRole('button', { name: /Antônio Alves Coelho/ }).click();
  await page.getByRole('radio', { name: 'Filho ou filha' }).check();
  await page.getByRole('button', { name: 'Continuar' }).click();

  const name = page.getByLabel('Nome completo');
  await name.fill('JOSÉ DE MOURA COELHO');
  await name.blur();
  await expect(name).toHaveValue('José de Moura Coelho');
  await page.getByRole('radio', { name: 'Masculino' }).check();
  await page.getByLabel('Nascimento', { exact: true }).fill('05031930');
  await page.getByRole('radio', { name: 'Não', exact: true }).check();
  await page.getByText('Apelido, batismo, notas e mais').click();
  await page.getByLabel('Apelido').fill('Zeca');
  await page.getByLabel('Código no FamilySearch').fill('errado');
  await expect(page.getByRole('alert')).toContainText('mais velho que o próprio pai');
  await shot(page, info, 'formulario-data-impossivel');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: /A pessoa/ })).toBeVisible();
  await page.getByLabel('Nascimento', { exact: true }).fill('05031968');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('O código tem este formato')).toBeVisible();
  await page.getByLabel('Código no FamilySearch').fill('ljrp-l7r');
  await expect(page.getByRole('alert')).toHaveCount(0);

  // O rascunho sobrevive a fechar a página.
  await page.reload();
  await expect(page.getByLabel('Nome completo')).toHaveValue('José de Moura Coelho');
  await expect(page.getByLabel('Nascimento', { exact: true })).toHaveValue('05/03/1968');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByText('Onde se casaram')).toHaveCount(0);
  await page.getByLabel('Marido ou esposa').fill('rita de souza');
  await page.getByLabel('Onde se casaram').fill('Paulistana, Piauí');
  await page.getByRole('radio', { name: 'Divórcio' }).check();
  await page.getByLabel('Quando se separaram: o que você sabe').selectOption('Só o ano');
  await page.getByLabel('Quando se separaram', { exact: true }).fill('1999');
  await page.getByRole('button', { name: 'Adicionar filho ou filha' }).click();
  await page.getByRole('radio', { name: 'Feminino' }).check();
  await page.getByLabel('Nome', { exact: true }).fill('ana de moura');
  await page.getByLabel('Nascimento', { exact: true }).fill('1995');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByLabel('Como você sabe disso?').fill('Certidão de nascimento.');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.getByLabel(/Foto da pessoa/).setInputFiles({ name: 'avo.png', mimeType: 'image/png', buffer: png });
  await page.getByLabel('Contraste').fill('30');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByText('uma foto')).toBeVisible();
  await expect(page.getByText('apelido, FamilySearch')).toBeVisible();
  await expect(page.getByText('Ana de Moura')).toBeVisible();
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByText('Marque esta opção para enviar.')).toBeVisible();
  await page.getByLabel('Seu nome').fill('Quem Testa');
  await page.getByLabel('Seu e-mail').fill('teste@example.com');
  await page.getByRole('checkbox').check();
  await expect(page.locator('.field-error')).toHaveCount(0);
  await shot(page, info, 'formulario-conferir');
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  expect(saved).not.toContain('teste@example.com');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByText(/^CR-[2-9A-Z]{8}$/)).toBeVisible();
  await shot(page, info, 'formulario-recibo');
  expect(await page.evaluate(() => localStorage.getItem('cr.rascunho-familia'))).toBeNull();
});

test('corrigir a partir de uma pergunta da página', async ({ page }, info) => {
  await page.goto('/pessoa/760');
  await page.getByRole('link', { name: 'Quando José faleceu?' }).click();
  await expect(page.getByRole('radio', { name: 'Falecimento' })).toBeChecked();
  await page.getByLabel('Qual é a informação certa?').fill('Faleceu em 1820.');
  await page.getByLabel('Seu nome').fill('Quem Testa');
  await page.getByLabel('Seu e-mail').fill('sem-arroba');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enviar correção' }).click();
  await expect(page.getByText('Confira o e-mail.')).toBeVisible();
  await shot(page, info, 'correcao');
  await page.getByLabel('Seu e-mail').fill('teste@example.com');
  await page.getByRole('button', { name: 'Enviar correção' }).click();
  await expect(page.getByRole('heading', { name: 'Obrigado pela correção' })).toBeVisible();
});

test('participar, associar e endereço inexistente', async ({ page }, info) => {
  for (const [path, heading, name] of [
    ['/participar', 'Participar', 'participar'],
    ['/participar/associar', 'Associar-se à ADVC', 'associar'],
    ['/nada-aqui', 'Esta página não existe', 'inexistente'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await shot(page, info, name);
  }
});

test('nenhuma página pede o que a política de segurança proíbe', async ({ page }) => {
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (event) => console.log(`bloqueado: ${event.violatedDirective} ${event.blockedURI}`)));
  const blocked: string[] = [];
  page.on('console', (message) => message.text().startsWith('bloqueado:') && blocked.push(`${page.url()} ${message.text()}`));
  for (const path of ['/', '/pessoa/1', '/locais', '/participar/familia', '/admin']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(blocked).toEqual([]);
});
