import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot.js';

const KEY = process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');

async function enter(page: Page, path: string) {
  await page.goto(path);
  await page.getByLabel('Chave dos voluntários').fill(KEY);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible();
}

test('envio chega ao painel, muda de situação, recebe anotação e é apagado', async ({ page }, info) => {
  const name = `Maria ${info.project.name === 'celular' ? 'Celeste' : 'Clemente'} Teste`;
  const family = {
    kind: 'familia', relatedPersonId: 900015, relation: 'filho',
    person: { name, sex: 'F', living: false, birth: { precision: 'exata', value: '1965-02-03' }, birthPlace: 'Oeiras', death: { precision: 'cerca', value: '2001' }, deathPlace: '', occupation: '',
      nickname: 'Cecé', marriedName: 'Maria Silva', baptism: { precision: 'ano', value: '1966' }, baptismPlace: 'Igreja Matriz', burial: { precision: 'ano', value: '2002' }, burialPlace: 'Cemitério Velho',
      familySearchId: 'ABCD-123', notes: 'Nota de teste' },
    spouseName: 'Caio Teste', marriage: { precision: 'ano', value: '1988' }, marriagePlace: 'Picos', ending: 'divorcio', endingDate: { precision: 'ano', value: '1995' },
    children: [{ name: 'João Teste Silva', sex: 'M', birth: { precision: 'ano', value: '1990' } }], source: '<b>Certidão</b>', photo: null,
    contact: { name, email: 'teste@example.com', phone: '(89) 99999-0000' }, consent: true,
  };
  const sent = await page.request.post('/v1/submissions', { data: family });
  expect(sent.status(), await sent.text()).toBe(201);
  const { protocol } = await sent.json();
  await enter(page, '/admin');
  await shot(page, info, 'painel-envios');
  // A fila começa pelo mais antigo: com muitos envios, este não está na primeira página.
  await page.getByLabel('Achar um envio').fill(protocol);
  await page.getByRole('link', { name: new RegExp(protocol) }).click();
  await expect(page.getByText('03/02/1965')).toBeVisible();
  await expect(page.getByText('cerca de 2001')).toBeVisible();
  await expect(page.getByText('João Teste Silva')).toBeVisible();
  await expect(page.getByText('<b>Certidão</b>')).toBeVisible();
  await expect(page.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', new RegExp(`^https://wa.me/5589999990000\\?text=.*${protocol}`));
  // Todo campo da ficha chega com nome legível.
  for (const label of ['Pessoa: Apelido', 'Pessoa: Nome de casada ou casado', 'Pessoa: Batismo', 'Pessoa: Local do batismo', 'Pessoa: Sepultamento', 'Pessoa: Local do sepultamento', 'Pessoa: Código no FamilySearch', 'Pessoa: Notas', 'Casamento', 'Local do casamento', 'Fim da união', 'Data da separação', 'Filho 1: Sexo'])
    await expect(page.getByText(label, { exact: true }).first(), label).toBeVisible();
  await page.getByLabel('Anotação dos voluntários').fill('Conferir na paróquia.');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();
  await expect(page.getByRole('button', { name: 'Salvar anotação' })).toBeDisabled();
  await page.getByRole('radio', { name: 'Resolvido' }).check();
  await expect(page.getByRole('radio', { name: 'Resolvido' })).toBeChecked();
  await shot(page, info, 'painel-envio');
  await page.goto('/admin?situacao=resolvido');
  await page.getByRole('link', { name: new RegExp(protocol) }).click();
  await expect(page.getByLabel('Anotação dos voluntários')).toHaveValue('Conferir na paróquia.');
  await page.getByRole('button', { name: 'Apagar envio' }).click();
  await page.getByRole('button', { name: 'Apagar de vez, com contato e foto' }).click();
  await expect(page.getByRole('heading', { name: 'Envios dos formulários' })).toBeVisible();
  await page.goto('/admin?situacao=resolvido');
  await expect(page.getByRole('radio', { name: /Resolvidos \(\d+\)/ })).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(protocol) })).toHaveCount(0);
});

test('correção mostra o acervo de hoje ao lado do que foi enviado, e a fila diz o que falta', async ({ page }, info) => {
  const mail = `${info.project.name}@example.com`;
  const contact = { name: 'Fátima Conferência', email: mail, phone: '' };
  const send = async (data: object): Promise<string> => (await (await page.request.post('/v1/submissions', { data: { ...data, contact, consent: true } })).json()).protocol;
  const first = await send({ kind: 'correcao', personId: 11_855, field: 'nascimento', suggestion: 'Nasceu em 3 de março.', source: 'Livro inventado' });
  const second = await send({ kind: 'contato', subject: 'duvida', message: 'Mandei uma correção e quero saber dela.' });
  await enter(page, '/admin');
  await expect(page).toHaveTitle(/^\(\d+\) Painel/);
  await page.getByLabel('Achar um envio').fill(mail);
  await page.getByRole('button', { name: 'Correção', exact: true }).click();
  await expect(page.getByRole('link', { name: new RegExp(first) })).toContainText('Nascimento de');
  await expect(page.getByRole('link', { name: new RegExp(second) })).toHaveCount(0);
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  await page.getByLabel('Achar um envio').fill('FATIMA conferencia');
  await expect(page.getByText('Resultado em todas as situações.')).toBeVisible();
  await expect(page.locator('.inbox').getByRole('link').filter({ hasNotText: 'Fátima' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: new RegExp(second) })).toBeVisible();
  await shot(page, info, 'painel-fila');
  await page.getByRole('link', { name: new RegExp(first) }).click();
  await expect(page.getByRole('heading', { name: 'No acervo hoje' })).toBeVisible();
  await expect(page.locator('.compare .asked')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Contato, de Fátima Conferência' }).first()).toBeVisible();
  await page.getByRole('radio', { name: 'Em andamento' }).check();
  await expect(page.locator('.log').last().getByText('Em andamento', { exact: true })).toBeVisible();
  await shot(page, info, 'painel-estudo');
  await page.goto('/admin/historico');
  await expect(page.getByRole('link', { name: first })).toBeVisible();
  await shot(page, info, 'painel-historico');
});

test('texto editado no painel aparece no site e volta ao de fábrica', async ({ page, browser, baseURL }, info) => {
  // Cada projeto mexe em uma seção: os dois rodam ao mesmo tempo no mesmo banco.
  const phone = info.project.name === 'celular';
  const [section, path, add, field, original] = phone
    ? (['ajuda', '/ajuda', 'Incluir pergunta', 'Pergunta', 'Como acho um parente?'] as const)
    : (['links', '/associacao', 'Incluir link', 'Nome', 'Página da ADVC no Facebook'] as const);
  await enter(page, '/admin/textos');
  await shot(page, info, 'painel-textos');
  await page.goto(`/admin/textos/${section}`);
  await page.getByRole('button', { name: add }).click();
  // Tecla por tecla: o item não pode fechar enquanto a pessoa escreve.
  await page.getByLabel(field, { exact: true }).first().pressSequentially('Item de teste');
  await expect(page.getByLabel(field, { exact: true }).first()).toHaveValue('Item de teste');
  await page.getByRole('button', { name: 'Salvar e publicar' }).click();
  await expect(page.getByText('Preencha este campo.').first()).toBeVisible();
  if (phone) await page.getByLabel('Resposta').first().fill('Primeiro parágrafo.\n\nSegundo parágrafo.');
  else {
    await page.getByLabel('Descrição').first().fill('Descrição do teste');
    await page.getByLabel('Endereço').first().fill('javascript:alert(1)');
    await expect(page.getByText('Cole o endereço completo, com https://.')).toBeVisible();
    await page.getByLabel('Endereço').first().fill('https://example.com/teste');
  }
  await shot(page, info, 'painel-editor');
  await page.getByRole('link', { name: 'Arquivos', exact: true }).first().click();
  await expect(page.getByText('Você ainda não salvou.')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar editando' }).click();
  await page.getByRole('button', { name: 'Salvar e publicar' }).click();
  await expect(page.getByText('Publicado. O site já mostra este texto.')).toBeVisible();

  const visitor = await (await browser.newContext({ baseURL: baseURL! })).newPage();
  await visitor.goto(path);
  await expect(visitor.getByText('Item de teste')).toBeVisible();
  await expect(visitor.getByText(original)).toBeVisible();

  await page.getByRole('button', { name: 'Voltar ao texto de fábrica' }).click();
  await page.getByRole('button', { name: 'Trocar tudo desta seção pelo texto de fábrica' }).click();
  await expect(page.getByText('Publicado. O site já mostra este texto.')).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText(original)).toBeVisible();
  await expect(visitor.getByText('Item de teste')).toHaveCount(0);
});

test('voluntário envia, oculta e apaga um arquivo', async ({ page, browser, baseURL }, info) => {
  const title = `Teste ${info.project.name} ${Date.now()}`;
  await page.goto('/voluntarios');
  await expect(page).toHaveURL('/admin');
  await page.getByLabel('Chave dos voluntários').fill('chave errada');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('A chave não confere.')).toBeVisible();
  await page.getByLabel('Chave dos voluntários').fill(KEY);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('navigation', { name: 'Painel' }).getByRole('link', { name: 'Arquivos' }).click();

  await page.getByLabel('Arquivo', { exact: true }).setInputFiles({ name: 'nota.exe', mimeType: 'application/octet-stream', buffer: PDF });
  await page.getByLabel('Título', { exact: true }).fill(title);
  await page.getByRole('button', { name: 'Enviar e publicar' }).click();
  await expect(page.getByText('Este tipo não é aceito.')).toBeVisible();
  await page.getByRole('button', { name: 'Trocar' }).click();
  await page.getByLabel('Arquivo', { exact: true }).setInputFiles({ name: 'ação & "nota" (1).pdf', mimeType: 'application/pdf', buffer: PDF });
  await page.getByRole('button', { name: 'Enviar e publicar' }).click();
  await expect(page.getByText('Arquivo publicado.')).toBeVisible();
  await shot(page, info, 'painel-arquivos');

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

  const row = page.locator('.manage li').filter({ hasText: title });
  await row.getByRole('button', { name: 'Editar' }).click();
  await row.getByLabel('Nova descrição').fill('Descrição corrigida');
  await row.getByRole('button', { name: 'Salvar' }).click();
  await expect(row.getByLabel('Nova descrição')).toHaveCount(0);
  await visitor.reload();
  await expect(visitor.getByText('Descrição corrigida').first()).toBeVisible();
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

test('auditoria aponta o que conferir, e a planilha sai sem fórmula', async ({ page }, info) => {
  const mail = `planilha-${info.project.name}@example.com`;
  const sent = await page.request.post('/v1/submissions', {
    data: { kind: 'associacao', city: '=1+1', state: 'Piauí', family: 'Neta de João; "Zeca",\n =2+2; -3', relatedPersonId: 1, contact: { name: 'Planilha Teste', email: mail, phone: '+55 89 99999-0000' }, consent: true },
  });
  const { protocol } = await sent.json();
  await enter(page, '/admin/auditoria');
  await expect(page.getByRole('heading', { name: 'Pessoas: 74' })).toBeVisible();
  // O acervo de demonstração passa em tudo.
  await page.getByText(/^\d+ conferências sem problema$/).click();
  await expect(page.getByText('Pais sem casamento anotado')).toBeVisible();
  await expect(page.getByText('Faleceu antes de nascer')).toBeVisible();
  await shot(page, info, 'painel-auditoria');
  await page.goto('/admin?tipo=associacao');
  const waiting = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Baixar planilha: Associação' }).click();
  const text = await readFile(await (await waiting).path(), 'utf8');
  expect(text.startsWith('\uFEFF"Protocolo";"Recebido"')).toBe(true);
  const line = text.split('\r\n').find((row) => row.includes(protocol)) ?? '';
  expect(line, 'dia antes do mês').toMatch(new RegExp(`"${new Date(Date.now() - 3 * 60 * 60_000).toISOString().slice(0, 10).split('-').toReversed().join('/')} \\d\\d:\\d\\d"`));
  expect(line).toContain(`"${mail}";"'+55 89 99999-0000"`);
  expect(line).toContain(`"'=1+1"`);
  expect(line).toContain(`Neta de João; ""Zeca"", '=2+2; '-3`);
  await page.goto('/admin/historico');
  await expect(page.getByText('Planilha baixada: Associação').first()).toBeVisible();
});
