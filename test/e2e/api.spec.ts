import { execFile, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

test.describe('privacidade de quem está vivo', () => {
  test('a página da pessoa só traz nome e vínculos', async ({ request }) => {
    const person = await (await request.get('/v1/people/900018')).json();
    expect(person).toMatchObject({ living: true, name: 'Marcos Moura Coelho', birthYear: null, birthPlace: null, lifespan: null, notes: null, facts: [], hints: [] });
  });

  test('a busca por lugar não revela quem está vivo', async ({ request }) => {
    const { items } = await (await request.get('/v1/people?q=Paulistana&field=lugar&limit=50')).json();
    expect(items.length).toBeGreaterThan(5);
    expect(items.filter((person: { living: boolean }) => person.living)).toEqual([]);
  });

  test('o GEDCOM sai sem ninguém vivo, nem o nome', async ({ request }, info) => {
    const text = await (await request.get('/v1/people/900015/gedcom')).text();
    await info.attach('ramo.ged', { body: text });
    expect(text).toContain('0 @I900015@ INDI');
    expect(text).toContain('2 DATE 3 SEP 1713');
    expect(text).toContain('2 DATE BET 1750 AND 1752');
    for (const name of ['Marcos', 'Helena', 'Teresa Moura', 'Clara']) expect(text).not.toContain(name);
    expect((await request.get('/v1/people/900020/gedcom')).status()).toBe(200);
  });

  test('o aviso de datas não entrega a idade de um parente vivo', async ({ request }) => {
    const response = await request.post('/v1/submissions', { data: family({ relatedPersonId: 900018, birth: { precision: 'ano', value: '1950' } }) });
    expect(response.status()).toBe(201);
    expect((await response.json()).warnings).toEqual([]);
  });
});

test.describe('quem está vivo não aparece por caminhos laterais', () => {
  test('irmãos vivos vêm por nome, depois dos falecidos', async ({ request }) => {
    const { items } = await (await request.get('/v1/people/900015/children')).json();
    const living = items.filter((person: { living: boolean }) => person.living).map((person: { name: string }) => person.name);
    expect(living.length).toBeGreaterThan(1);
    expect(living).toEqual(living.toSorted((a: string, b: string) => a.localeCompare(b, 'pt-BR')));
    expect(items.slice(-living.length).every((person: { living: boolean }) => person.living)).toBe(true);
  });

  test('registro de falecido com alguém vivo não sai por nenhuma rota', async ({ request }) => {
    const person = await (await request.get('/v1/people/900015')).json();
    expect(person.records).toEqual([]);
    expect((await request.get('/v1/records/900001')).status()).toBe(404);
    const list = await (await request.get('/v1/records?q=inventado')).text();
    expect(list).not.toMatch(/Teresa|Lugar fictício/);
  });

  test('casamento com alguém vivo não sai na página do falecido', async ({ request }) => {
    const body = await (await request.get('/v1/people/900015')).text();
    expect(body).not.toMatch(/1968|Lugar fictício/);
  });

  test('a lista de lugares não conta quem está vivo', async ({ request }) => {
    const { items } = await (await request.get('/v1/places?limit=100')).json();
    for (const place of items.slice(0, 5)) {
      const found = await (await request.get(`/v1/people?field=lugar&limit=50&q=${encodeURIComponent(place.name)}`)).json();
      expect(found.items.length).toBeGreaterThanOrEqual(Math.min(place.people, 50));
      expect(found.items.some((person: { living: boolean }) => person.living)).toBe(false);
    }
  });
});

const link = (endereco: string) => ({ fields: {}, items: [{ nome: 'Teste', texto: 'Teste', endereco }] });

test.describe('área dos voluntários', () => {
  const upload = '/v1/files?title=Invasao&description=&fileName=a.pdf';
  const data = Buffer.from('%PDF-1.4');
  const headers = { 'content-type': 'application/octet-stream' };
  const ANY_ID = '00000000-0000-4000-8000-000000000000';

  test('sem sessão, ninguém envia, muda ou apaga', async ({ request }) => {
    const answers = [
      await request.post(upload, { headers, data }),
      await request.patch('/v1/files/1', { data: { published: false } }),
      await request.delete('/v1/files/1'),
      await request.get('/v1/inbox'),
      await request.get('/v1/inbox/summary'),
      await request.get('/v1/inbox/activity'),
      await request.get('/v1/inbox/planilha?kind=associacao'),
      await request.get('/v1/audit'),
      await request.get(`/v1/inbox/${ANY_ID}`),
      await request.get(`/v1/inbox/${ANY_ID}/photo`),
      await request.patch(`/v1/inbox/${ANY_ID}`, { data: { status: 'resolvido' } }),
      await request.delete(`/v1/inbox/${ANY_ID}`),
      await request.put('/v1/texts/links', { data: { fields: {}, items: [] } }),
      await request.delete('/v1/texts/links'),
      await request.put('/v1/texts/livro', { data: { fields: {}, items: [] } }),
    ];
    for (const answer of answers) {
      expect(answer.status()).toBe(401);
      expect((await answer.json()).error.code).toBe('ACCESS_DENIED');
    }
  });

  test('texto com link perigoso, campo a mais ou seção desconhecida é recusado', async ({ request }) => {
    await request.post('/v1/session', { data: { key: process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes' } });
    for (const address of ['javascript:alert(1)', 'http://example.com', '//example.com', 'data:text/html,x'])
      expect((await request.put('/v1/texts/links', { data: link(address) })).status(), address).toBe(400);
    expect((await request.put('/v1/texts/links', { data: { ...link('https://example.com'), pix: '1' } })).status()).toBe(400);
    expect((await request.put('/v1/texts/historia', { data: { fields: { abertura: 'x' }, items: [] } })).status()).toBe(400);
    for (const section of ['pix', '__proto__', 'constructor']) expect((await request.put(`/v1/texts/${section}`, { data: {} })).status(), section).toBe(404);
  });

  test('o quadro de doações não muda pelo painel', async ({ request }) => {
    await request.post('/v1/session', { data: { key: process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes' } });
    const texts = await (await request.get('/v1/texts')).json();
    const { fields, items } = texts.associacao;
    expect((await request.put('/v1/texts/associacao', { data: { fields: { ...fields, doacao: 'PIX novo' }, items } })).status()).toBe(400);
  });

  test('o painel protege quem está vivo, e apagar um envio não deixa nome nem contato no histórico', async ({ request }) => {
    await request.post('/v1/session', { data: { key: process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes' } });
    const contact = { name: 'Nome Que Some', email: 'some@example.com', phone: '89988887777' };
    const correction = { kind: 'correcao', personId: 900_016, field: 'nascimento', suggestion: 'Texto que some', source: '', contact, consent: true };
    const { protocol } = await (await request.post('/v1/submissions', { data: correction })).json();
    const { items } = await (await request.get(`/v1/inbox?q=${protocol}`)).json();
    expect(items).toHaveLength(1);
    const path = `/v1/inbox/${items[0].id}`;
    const detail = await (await request.get(path)).json();
    expect(detail.person.living).toBe(true);
    expect(detail.person.now.map((line: { field: string }) => line.field)).not.toContain('nascimento');
    await request.patch(path, { data: { status: 'andamento', note: 'Anotação que some' } });
    expect((await (await request.get(path)).json()).history.map((event: { action: string }) => event.action)).toEqual(['andamento', 'anotacao']);
    expect((await request.delete(path)).status()).toBe(200);
    const log = await (await request.get('/v1/inbox/activity')).text();
    expect(log).toContain(protocol);
    expect(log).not.toMatch(/some@|Nome Que|que some|89988887777/i);
    expect((await (await request.get(`/v1/inbox?q=${encodeURIComponent('%')}`)).json()).items, 'coringa é texto comum').toEqual([]);
  });

  test('cookie inventado ou vencido não abre a área', async ({ request }) => {
    const past = String(Date.now() - 1000);
    const future = String(Date.now() + 1e9);
    for (const cookie of ['voluntario=', 'voluntario=1', `voluntario=${future}.`, `voluntario=${future}.${'0'.repeat(64)}`, `voluntario=${past}.${'0'.repeat(64)}`]) {
      expect((await request.post(upload, { headers: { ...headers, cookie }, data })).status(), cookie).toBe(401);
      expect((await (await request.get('/v1/session', { headers: { cookie } })).json()).volunteer).toBe(false);
    }
  });

  test('a sessão é HttpOnly e Strict, e o conteúdo falso é recusado', async ({ request }) => {
    const enter = await request.post('/v1/session', { data: { key: process.env.ACCESS_KEY ?? 'chave-usada-so-nos-testes' } });
    expect(enter.headers()['set-cookie']).toMatch(/HttpOnly; SameSite=Strict; Max-Age=28800/);
    const html = Buffer.from('<script>alert(1)</script>');
    expect((await request.post(upload, { headers, data: html })).status()).toBe(400);
    expect((await request.post('/v1/files?title=Teste&fileName=a.html', { headers, data: html })).status()).toBe(400);
    const gone = await request.delete('/v1/session', { headers: { 'x-forwarded-proto': 'https' } });
    if (!process.env.E2E_URL) expect(gone.headers()['set-cookie'], 'sem proxy, o cabeçalho é ignorado').not.toMatch(/Secure/);
  });
});

test('links do site antigo continuam funcionando', async ({ request }) => {
  for (const path of ['/familia.asp?numPessoa=760', '/descend.asp?numPessoa=760&ng=3', '/ped5ger.asp?numPessoa=760']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe('/pessoa/760');
  }
  for (const [path, target] of [
    ['/locais.asp?loc=3', '/locais'],
    ['/arquivos.asp', '/arquivos'],
    ['/falecomigo.asp', '/contato'],
    ['/ajuda.asp', '/ajuda'],
    ['/pesquisa.asp', '/buscar'],
    ['/surname.asp?pesquisa=padre&op=3', '/buscar?q=padre&campo=profissao'],
    ['/surname.asp?pesquisa=%3CDN%3E', '/aniversarios'],
    ['/surname.asp?pesquisa=31-12&op=10', '/aniversarios?dia=12-31'],
    ['/surname.asp?pesquisa=//evil.example&op=1', '/buscar?q=%2F%2Fevil.example'],
    ['/surname.asp?pesquisa=a&op=constructor', '/buscar?q=a'],
    ['/surname.asp?pesquisa=a&pesquisa=b', '/buscar'],
    ['/soueu.asp?numMemorizar=1&numVinculo=760', '/parentesco?de=1&para=760'],
    ['/parente.asp?numPessoa=760', '/parentesco'],
    ['/mailcorrigir.asp?numPessoa=760', '/participar/corrigir/760'],
  ] as const) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(301);
    expect(response.headers().location, path).toBe(target);
  }
  const odd = await request.get('/familia.asp?numPessoa=//evil.example', { maxRedirects: 0 });
  expect(odd.headers().location).toBe('/buscar');
});

test('buscas novas, idade e dia não revelam quem está vivo', async ({ request }) => {
  const names = async (q: string, field: string): Promise<string[]> =>
    (await (await request.get(`/v1/people?${new URLSearchParams({ q, field })}`)).json()).items.map((item: { name: string }) => item.name);
  expect(await names('valerio coelho', 'inicio')).toEqual(['Valério Coelho Rodrigues', 'Valério Coelho Rodrigues Filho']);
  expect(await names('coelho', 'inicio')).toEqual([]);
  expect(await names('MARANHÃO', 'notas')).toEqual(['Domiciana Vieira de Carvalho']);
  const age = async (id: number) => (await (await request.get(`/v1/people/${id}`)).json()).age;
  expect(await age(11_855)).toBe('53 anos');
  expect(await age(900_015)).toBe('cerca de 77 anos');
  expect(await age(1), 'morte com duas datas').toBeNull();
  expect(await age(900_016), 'pessoa viva').toBeNull();
  const day = await (await request.get('/v1/anniversaries?month=9&day=3')).json();
  expect(day.items.map((item: { person: { id: number } }) => item.person.id)).toEqual([1]);
  expect(day.days).toContain(3);
  const month = await (await request.get('/v1/anniversaries?month=12')).json();
  const [first] = month.items;
  const date = `${first.year}-12-${String(first.day).padStart(2, '0')}`;
  const rest = await (await request.get(`/v1/anniversaries?month=12&cursor=${date}_${first.kind}_${first.person.id}`)).json();
  expect(rest.items, 'a página seguinte começa logo depois do cursor').toEqual(month.items.slice(1));
  for (const bad of ['month=9&day=40', 'month=9&cursor=1']) expect((await request.get(`/v1/anniversaries?${bad}`)).status(), bad).toBe(400);
});

test('parentescos têm o nome certo', async ({ request }) => {
  const cases: [number, number, string][] = [
    [900019, 900015, 'Helena Moura Coelho é filha de Antônio Alves Coelho.'],
    [900015, 900020, 'Antônio Alves Coelho é avô de Clara Coelho Duarte.'],
    [900016, 900019, 'Lúcia Alves Coelho é tia de Helena Moura Coelho.'],
    [900019, 900016, 'Helena Moura Coelho é sobrinha de Lúcia Alves Coelho.'],
    [900016, 900020, 'Lúcia Alves Coelho é tia-avó de Clara Coelho Duarte.'],
    [900018, 900020, 'Marcos Moura Coelho é tio de Clara Coelho Duarte.'],
    [900003, 900030, 'Belarmino Coelho do Umbuzeiro é primo de 1º grau, com 1 geração de diferença, de Joaquim de Santana Veredas.'],
    [2, 1, 'Domiciana Vieira de Carvalho é esposa de Valério Coelho Rodrigues.'],
    [900020, 1, 'Clara Coelho Duarte é 8ª neta de Valério Coelho Rodrigues.'],
  ];
  const got = await Promise.all(cases.map(async ([from, to]) => (await (await request.get(`/v1/kinship?from=${from}&to=${to}`)).json()).sentence));
  expect(got).toEqual(cases.map(([, , sentence]) => sentence));
  expect((await (await request.get('/v1/kinship?from=900017&to=900037')).json()).sentence).toBeNull();
});

test('o servidor recusa envio inválido por conta própria', async ({ request }) => {
  const reject = async (change: Record<string, unknown>, status: number, code: string) => {
    const response = await request.post('/v1/submissions', { data: family(change) });
    expect(response.status(), JSON.stringify(change)).toBe(status);
    expect((await response.json()).error.code).toBe(code);
  };
  await reject({ consent: false }, 400, 'VALIDATION_FAILED');
  await reject({ birth: { precision: 'exata', value: '1990-02-31' } }, 400, 'VALIDATION_FAILED');
  await reject({ photo: `data:image/jpeg;base64,${Buffer.from('<svg>').toString('base64')}` }, 400, 'VALIDATION_FAILED');
  await reject({ relatedPersonId: 123_456 }, 404, 'NOT_FOUND');
  await reject({ relatedPersonId: 900015, birth: { precision: 'ano', value: '1920' } }, 422, 'IMPOSSIBLE_DATES');
});

function family({ birth = { precision: 'ano', value: '1970' }, ...change }: Record<string, unknown> = {}) {
  return {
    kind: 'familia',
    relatedPersonId: 900015,
    relation: 'filho',
    person: { name: 'Pessoa de Teste', sex: 'M', living: true, birth, birthPlace: '', death: { precision: 'desconhecida', value: '' }, deathPlace: '', occupation: '' },
    spouseName: '',
    children: [],
    source: '',
    photo: null,
    contact: { name: 'Quem Testa', email: 'teste@example.com', phone: '' },
    consent: true,
    ...change,
  };
}

test('mapa: só quem já faleceu, um ponto por município e a linha de uma pessoa', async ({ request }) => {
  const all = await (await request.get('/v1/places/map')).json();
  const names = all.points.map((point: { name: string }) => point.name);
  expect(names).toContain('Paulistana, Piauí, Brasil');
  expect(names).toContain('Paço de Sousa, Penafiel, Porto, Portugal');
  expect(JSON.stringify(all), 'lugar de pessoa viva').not.toContain('reservado');
  expect(all.routes).toContainEqual({ from: 'paco de sousa|portugal', to: 'paulistana|piaui', people: expect.any(Number) });
  const line = await (await request.get('/v1/places/map?person=11853')).json();
  expect(line.points.map((point: { key: string }) => point.key)).toEqual(['paco de sousa|portugal']);
  expect((await request.get('/v1/places/map?person=123456')).status()).toBe(404);
  expect((await request.get('/v1/places/map?person=x')).status()).toBe(400);
});

test('ataques comuns recebem recusa, nunca erro interno', async ({ request }) => {
  const evil = ["' OR 1=1--", "'; DROP TABLE \"Person\";--", '%00', '../../../../etc/passwd', '{{7*7}}', '<script>alert(1)</script>', '\\', '%', '_'.repeat(80)];
  const paths = ['people?q=', 'people?field=lugar&q=', 'people?field=notas&q=', 'people?cursor=', 'people/similar?name=', 'people/', 'places?q=', 'places/map?person=', 'records?q=', 'records?place=', 'kinship?from=1&to=', 'anniversaries?month=', 'anniversaries?month=1&cursor=', 'files/', 'texts/'];
  const answers = await Promise.all(paths.flatMap((path) => evil.map(async (text) => ({ at: path + text, status: (await request.get(`/v1/${path}${encodeURIComponent(text)}`)).status() }))));
  expect(answers.filter(({ status }) => status >= 500)).toEqual([]);
  for (const path of ['/..%2f..%2f..%2fetc%2fpasswd', '/assets/..%2f..%2f..%2f.env', '/.env', '/v1/files/1%2f..%2f..%2f.env/content']) {
    const text = await (await request.get(path)).text();
    expect(text, path).not.toMatch(/root:|DATABASE_URL/);
  }
  const polluted = await request.post('/v1/submissions', { headers: { 'content-type': 'application/json' }, data: Buffer.from('{"__proto__":{"admin":true},"constructor":{"prototype":{"x":1}},"kind":"contato"}') });
  expect(polluted.status()).toBe(400);
  expect((await request.post('/v1/submissions', { headers: { 'content-type': 'application/json' }, data: Buffer.alloc(4 * 1024 * 1024, 32) })).status()).toBe(413);
  if (!process.env.E2E_URL) expect((await request.get('/', { headers: { 'x-forwarded-proto': 'https' } })).headers()['strict-transport-security'], 'sem proxy, o cabeçalho é ignorado').toBeUndefined();
});

test('calendário para assinar: um evento por dia, sem pessoa viva', async ({ request }) => {
  const response = await request.get('/v1/anniversaries.ics');
  expect(response.headers()['content-type']).toContain('text/calendar');
  expect(response.headers()['cache-control'], 'os links dependem do pedido').toContain('private');
  const text = await response.text();
  expect(text.split('\r\n').every((line) => Buffer.byteLength(line) <= 75), 'linhas curtas').toBe(true);
  const plain = text.replaceAll('\r\n ', '');
  expect(plain).toContain('DTSTART;VALUE=DATE:20240903');
  expect(plain).toContain('Valério Coelho Rodrigues nasceu em 1713');
  expect(plain).toMatch(/aniversarios\?dia=9-3/);
  expect(plain).not.toContain('Helena Moura');
});

test('aviso de envio novo leva só a quantidade', async () => {
  test.skip(Boolean(process.env.E2E_URL), 'precisa abrir o próprio servidor');
  test.setTimeout(30_000);
  const heard = new Promise<string>((resolve) => {
    const server = createServer((request, reply) => {
      let body = '';
      request.on('data', (chunk: Buffer) => (body += chunk.toString()));
      request.on('end', () => {
        reply.end();
        server.close();
        resolve(body);
      });
    }).listen(3198);
  });
  const site = spawn('node', ['--env-file=.env', 'dist/src/server/main.js'], { env: { ...process.env, PORT: '3199', NOTIFY_URL: 'http://127.0.0.1:3198/aviso' }, stdio: 'ignore' });
  try {
    await expect.poll(() => fetch('http://127.0.0.1:3199/v1/session').then((r) => r.status, () => 0), { timeout: 10_000 }).toBe(200);
    const sent = await fetch('http://127.0.0.1:3199/v1/submissions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(family()) });
    expect(sent.status).toBe(201);
    expect(await heard).toMatch(/^Site da família: \d+ envios? novos? no painel\.( \d+ esperando há uma semana ou mais\.)?$/);
  } finally {
    site.kill();
  }
});

test('fichas do site antigo: vínculos, datas e quem está vivo', async ({ request: _request }, info) => {
  const folder = info.outputPath('acervo');
  // O site antigo não usa UTF-8.
  await mkdir(`${folder}/paginas/800`, { recursive: true });
  for (const [id, page] of [[800_001, 'ficha-antiga'], [800_003, 'filha-antiga']])
    await writeFile(`${folder}/paginas/800/${id}.html.gz`, gzipSync(Buffer.from(await readFile(`test/e2e/${page}.html`, 'utf8'), 'latin1')));
  const { stdout } = await promisify(execFile)('node', ['scripts/importar-acervo.mjs', `--pasta=${folder}`]);
  expect(stdout, 'texto de fora nunca vai solto no comando').not.toContain('Fict');
  const [people, couples] = [...stdout.matchAll(/decode\('([^']+)'/g)].map(([, text]): unknown => JSON.parse(Buffer.from(text ?? '', 'base64').toString()));
  expect(people).toMatchObject([
    { id: 800_001, name: 'Fulano Fictício', nickname: 'Lano', sex: 'M', living: false, birthDate: '1883-02-14', birthPlace: 'Jaicós, Piauí, Brasil', occupation: 'Vaqueiro' },
    // Casou em 1910: já faleceu, mesmo sem data. A foto não diz o sexo; o casamento diz.
    { id: 800_002, sex: 'F', living: false, photo: 'f800002.jpg', notes: "Nome com 'aspas'; DROP TABLE." },
    { id: 800_003, sex: 'F', living: true, birthDate: '1950-02-01', fatherId: 800_001, motherId: 800_002, birthOrder: 1, birthName: 'Sigilosa de Batismo', searchName: 'sicrana ficticia' },
  ]);
  expect(couples).toEqual([{ aId: 800_001, bId: 800_002, label: '1910' }]);

  // Data aberta ou faixa larga não prova que alguém já faleceu.
  const child = await readFile('test/e2e/filha-antiga.html', 'utf8');
  for (const [text, living] of [['DEPOIS DE 1890', true], ['ENTRE 1910 E 1930', true], ['APROX 1912', true], ['ENTRE 1880 E 1890', false]] as const) {
    await writeFile(`${folder}/paginas/800/800003.html.gz`, gzipSync(Buffer.from(child.replace('01-02-1950', text), 'latin1')));
    const again = await promisify(execFile)('node', ['scripts/importar-acervo.mjs', `--pasta=${folder}`]);
    const rows: unknown = JSON.parse(Buffer.from(again.stdout.match(/decode\('([^']+)'/)?.[1] ?? '', 'base64').toString());
    expect(rows, text).toMatchObject([{}, {}, { id: 800_003, living }]);
  }
});

test('aniversários do site antigo: quem pode estar vivo não sai do script', async ({ request: _request }, info) => {
  const { stdout, stderr } = await promisify(execFile)('node', ['scripts/importar-aniversarios.mjs', '--de=12-31', '--fonte=test/e2e/aniversarios-antigo.html']);
  expect(stderr).toContain('2 pessoas falecidas. 1 sem falecimento registrado ficaram de fora.');
  expect(stdout, 'quem perdeu o falecimento sai do banco').toMatch(/DELETE FROM "OldSiteAnniversary"\n.*'12-31'.* OR id IN \(0, 990002\);/);
  const rows: unknown = JSON.parse(Buffer.from(stdout.match(/decode\('([^']+)'/)?.[1] ?? '', 'base64').toString());
  expect(rows).toEqual([
    { id: 990_001, name: "Falecida (d'Invencao)", lifespan: '1890–1962', birthDate: '1890-12-31', deathDate: '1962-04-05' },
    { id: 990_003, name: 'Sem Data', lifespan: 'nasceu em 1901', birthDate: '1901-12-31', deathDate: null },
  ]);
  // Página que mudou de formato: o script para, sem mandar apagar nada.
  const page = await readFile('test/e2e/aniversarios-antigo.html', 'utf8');
  const changed = info.outputPath('mudou.html');
  await writeFile(changed, page.replaceAll('small m-0', 'outra-classe'));
  const failure = await promisify(execFile)('node', ['scripts/importar-aniversarios.mjs', `--fonte=${changed}`]).catch((error: { stdout: string; stderr: string }) => error);
  expect(failure.stderr).toContain('Nada foi gravado');
  expect(failure.stdout).toBe('');
});
