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

test('links do site antigo continuam funcionando', async ({ request }) => {
  for (const path of ['/familia.asp?numPessoa=760', '/descend.asp?numPessoa=760&ng=3', '/ped5ger.asp?numPessoa=760']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe('/pessoa/760');
  }
  const odd = await request.get('/familia.asp?numPessoa=//evil.example', { maxRedirects: 0 });
  expect(odd.headers().location).toBe('/buscar');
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
