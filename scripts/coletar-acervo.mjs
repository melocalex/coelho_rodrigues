// Lê as fichas do site da ADVC, uma a uma, e grava um arquivo fora do repositório. Rode só com a permissão da ADVC.
//   node scripts/coletar-acervo.mjs --saida=../acervo-advc/fichas.jsonl
// Opções: --de=N e --ate=N (faixa de números), --fonte=ARQUIVO --numero=N (lê uma página salva e mostra o resultado).
// Pode parar e rodar de novo: ele continua de onde parou.
// O arquivo tem dados de pessoas vivas. Ele fica só nesta máquina, com acesso só do dono: nunca no repositório.
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const SITE = 'https://www.coelhorodrigues.ong.br/familia.asp?numPessoa=';
const WORKERS = 2;
const PAUSE_MS = 300;
const MAX_FAILURES = 8;

const ENTITIES = { nbsp: ' ', quot: '"', amp: '&', lt: '<', gt: '>', ndash: '–', mdash: '—', bull: '•' };
const plain = (html) =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (whole, name) => ENTITIES[name] ?? whole)
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
const line = (html) => plain(html).replace(/\s+/g, ' ');

const EVENTS = { Nascimento: 'birth', Batismo: 'baptism', Falecimento: 'death', Sepultamento: 'burial', Casamento: 'marriage', Separação: 'separation', Divórcio: 'divorce' };

function readPerson(block, picture) {
  const [, id, title] = block.match(/<h4[^>]*><a href="familia\.asp\?numPessoa=(\d+)#familia">([\s\S]*?)<\/a><\/h4>/) ?? [];
  if (!id) throw new Error('bloco sem nome');
  const nickname = title.match(/<i>\s*\(([\s\S]*?)\)\s*<\/i>/)?.[1];
  const person = { id: Number(id), name: line(title.replace(/<i>[\s\S]*?<\/i>/, '')) };
  if (!person.name) throw new Error('nome vazio');
  if (nickname) person.nickname = line(nickname);
  const file = picture.match(/src="fotos\/([^"]+)"/)?.[1];
  // Sem foto, a imagem padrão diz o sexo.
  if (file === 'f9999991.jpg') person.sex = 'M';
  else if (file === 'f9999990.jpg') person.sex = 'F';
  else if (file) person.photo = file;
  const occupation = line(block.match(/<\/h4>[\s\S]*?<span>([\s\S]*?)<\/span>\s*<\/div>/)?.[1] ?? '');
  if (occupation) person.occupation = occupation;
  const familySearchId = block.match(/tree\/person\/details\/([\w-]+)/)?.[1];
  if (familySearchId) person.familySearchId = familySearchId;

  // Cada linha da ficha tem um rótulo em negrito e o valor na coluna ao lado.
  for (const [, label, value] of block.matchAll(/p-0 fw-bold">\s*([^<]+?):\s*<\/div>\s*(?:<\/div>\s*<div class="row">\s*)?<div class="col([\s\S]*?)(?=<div class="row|<div class="text-end|$)/g)) {
    const body = value.slice(value.indexOf('>') + 1);
    if (EVENTS[label]) {
      const parts = [...body.matchAll(/<div>([\s\S]*?)<\/div>/g)].map(([, part]) => ({ text: line(part), place: part.includes('maps.google') }));
      const place = parts.find((part) => part.place)?.text;
      const date = parts.find((part) => !part.place && part.text)?.text;
      person[EVENTS[label]] = { ...(date && { date }), ...(place && { place }) };
    } else if (label === 'Pai' || label === 'Mãe') {
      const parent = body.match(/numPessoa=(\d+)/)?.[1];
      if (parent) person[label === 'Pai' ? 'father' : 'mother'] = Number(parent);
    } else if (label === 'N. Nascimento') {
      person.birthName = line(body);
    } else if (label === 'Notas') {
      person.notes = plain(body.replace(/<span class="text-success[\s\S]*/, ''));
    } else throw new Error(`rótulo desconhecido: ${label}`);
  }
  return person;
}

export function readPage(html, id) {
  const start = html.indexOf('</nav>', html.indexOf('id="navbarFamilia"'));
  const end = html.indexOf('Para inclusão de novas');
  if (!html.includes('</html>')) throw new Error('página cortada');
  if (!html.includes('id="navbarFamilia"')) {
    if (!html.includes('id="inicioCorpo"') || html.includes('error \'')) throw new Error('página de erro');
    return { page: id, empty: true };
  }
  if (end < start) throw new Error('página sem o fim esperado');
  const blocks = html.slice(start, end).split(/(?=<h4 class="pt-0)/);
  // A foto vem antes do nome: ela está no fim do pedaço anterior.
  const pictures = blocks.map((block) => block.match(/<img class="img-fluid[^>]*src="[^"]*"[^>]*>(?![\s\S]*<img class="img-fluid)/)?.[0] ?? '');
  const families = blocks.slice(1).map((block, at) => {
    const [card, ...children] = block.split(/(?=<div class="text-filho)/);
    const person = readPerson(card, pictures[at]);
    return { person, children: children.map((child) => Number(child.match(/numPessoa=(\d+)/)?.[1])) };
  });
  const [main, ...spouses] = families;
  if (main?.person.id !== id) throw new Error(`a ficha é de outra pessoa: ${main?.person.id}`);
  return {
    page: id,
    person: main.person,
    // Filho sem cônjuge anotado aparece logo depois da própria pessoa.
    ...(main.children.length > 0 && { children: main.children }),
    spouses: spouses.map(({ person: { marriage, separation, divorce, ...person }, children }) => ({ person, marriage, separation, divorce, children })),
  };
}

const decoder = new TextDecoder('windows-1252');

if (option('fonte')) {
  console.log(JSON.stringify(readPage(decoder.decode(readFileSync(option('fonte'))), Number(option('numero'))), null, 1));
} else if (option('saida')) await collect(option('saida'), Number(option('de') ?? 1), Number(option('ate') ?? 77_000));

async function collect(output, first, last) {
  mkdirSync(dirname(output), { recursive: true, mode: 0o700 });
  const done = new Set();
  if (existsSync(output)) for (const row of readFileSync(output, 'utf8').split('\n')) if (row) done.add(JSON.parse(row).page);
  console.log(`${done.size} páginas já lidas.`);

  const started = Date.now();
  let next = first;
  let failures = 0;
  let read = 0;
  let stopped = false;
  const refused = [];

  async function fetchPage(id) {
    const response = await fetch(SITE + id, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`resposta ${response.status}`);
    return decoder.decode(await response.arrayBuffer());
  }

  async function worker() {
    while (!stopped && next <= last) {
      const id = next;
      next += 1;
      if (done.has(id)) continue;
      const began = Date.now();
      for (;;) {
        let html;
        try {
          html = await fetchPage(id);
          failures = 0;
        } catch (error) {
          failures += 1;
          console.log(`${id}: ${error.message}. Falha ${failures} seguida.`);
          if (failures >= MAX_FAILURES) stopped = true;
          if (stopped) return;
          await pause(15_000 * failures);
          continue;
        }
        try {
          const result = readPage(html, id);
          appendFileSync(output, `${JSON.stringify(result)}\n`, { mode: 0o600 });
          done.add(id);
        } catch (error) {
          refused.push(id);
          console.log(`${id}: não entendi (${error.message}).`);
          // Muitas recusas seguidas querem dizer que o site mudou, e não que uma ficha é estranha.
          if (refused.length > 200) stopped = true;
        }
        break;
      }
      read += 1;
      if (read % 500 === 0) console.log(`${id}: ${read} páginas em ${Math.round((Date.now() - started) / 60_000)} min, ${refused.length} recusadas.`);
      // Se o servidor deles ficar lento, o intervalo cresce junto.
      await pause(Math.max(PAUSE_MS, (Date.now() - began) / 2));
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
  chmodSync(output, 0o600);
  console.log(`${stopped ? 'PAROU ANTES DO FIM' : 'Fim'}: ${done.size} páginas. Recusadas: ${refused.join(' ') || 'nenhuma'}`);
  if (stopped) process.exitCode = 1;
}
