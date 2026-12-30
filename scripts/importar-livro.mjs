// Traz o texto completo do livro, do site da ADVC para este site. Rode só com a autorização da ADVC.
//   docker compose exec -T site cat /data/chave-voluntarios | node scripts/importar-livro.mjs http://127.0.0.1:8080
// Opções: --conferir (só conta, não grava), --com-nomes-dna, --fonte=ARQUIVO_OU_ENDERECO
import { readFile } from 'node:fs/promises';
import { stdin } from 'node:process';
import { text as readAll } from 'node:stream/consumers';
import { BOOK_ANCHORS, BOOK_SOURCE } from '../src/shared/book.ts';

const args = process.argv.slice(2);
const site = args.find((arg) => !arg.startsWith('--'))?.replace(/\/$/, '');
const source = args.find((arg) => arg.startsWith('--fonte='))?.slice(8) ?? BOOK_SOURCE;
const onlyCheck = args.includes('--conferir');
const withDnaNames = args.includes('--com-nomes-dna');
if (!site && !onlyCheck) throw new Error('Diga o endereço do site. Exemplo: http://127.0.0.1:8080');

/** Fotos de documento viram o registro que já existe aqui. */
const PHOTOS = { 'valerio-no-brasil.png': 3, 'batismo-domiciana.jpg': 2 };
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', ldquo: '“', rdquo: '”', ordm: 'º', ordf: 'ª' };

async function load() {
  if (!/^https?:/.test(source)) return readFile(source);
  const response = await fetch(source, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`O site da ADVC respondeu ${response.status}.`);
  return Buffer.from(await response.arrayBuffer());
}
function decode(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
    .replace(/[\s\u0080-\u009f]+/g, ' ')
    .replace(/ ([.,;:!?)])/g, '$1')
    .trim();

/** Uma marca por bloco: título, citação, item, foto ou parágrafo. Veja `blocksOf` em `src/shared/book.ts`. */
function convert(html) {
  const blocks = [];
  const add = (piece, tag) => {
    for (const [, file] of piece.matchAll(/<img\b[^>]*src="[^"]*?([^"/]+)"/gi)) if (PHOTOS[file]) blocks.push(`[registro ${PHOTOS[file]}]`);
    const words = plain(piece);
    if (!words) return;
    const bold = plain([...piece.matchAll(/<b>([\s\S]*?)<\/b>/gi)].map((match) => match[1]).join(' '));
    if (/^<li/i.test(tag) && !words.endsWith(':')) {
      if (blocks.at(-1)?.startsWith('- ')) blocks[blocks.length - 1] += `\n- ${words}`;
      else blocks.push(`- ${words}`);
    } else if (bold && bold.length >= words.length - 1 && words.length < 120)
      // Negrito com reticências é a abertura de um documento citado, não um título.
      blocks.push(`${/(\.\.\.|…)$/.test(words) ? '>' : '##'} ${words}`);
    else if (/fst-italic|ms-5/.test(tag)) blocks.push(`> ${words}`);
    else blocks.push(words);
  };
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|button)\b[\s\S]*?<\/\1>/gi, '');
  // Uma quebra dupla também separa parágrafos no HTML antigo.
  let tag = '';
  for (const piece of body.split(/(?=<(?:p|li|ol|ul|div)\b)|<\/(?:p|li|ol|ul|div)>|<br\s*\/?>\s*<br\s*\/?>/i)) {
    if (!piece) continue;
    const opening = piece.match(/^<(?:p|li|ol|ul|div)\b[^>]*>/i)?.[0];
    if (opening) tag = opening;
    add(piece, tag);
    if (!opening) tag = '';
  }
  return blocks;
}

const html = decode(await load());
const chapters = BOOK_ANCHORS.map((anchor, i) => {
  const start = html.search(new RegExp(`id="${anchor}"`));
  if (start < 0) throw new Error(`Não achei o capítulo “${anchor}”. O site da ADVC mudou?`);
  const next = BOOK_ANCHORS[i + 1];
  const section = html.slice(start, next ? html.search(new RegExp(`id="${next}"`)) : undefined);
  const title = plain(section.match(/<h5>([\s\S]*?)<\/h5>/i)?.[1] ?? '');
  // O botão “Fechar Tópico” encerra cada capítulo.
  const body = section.slice(section.indexOf('</h5>') + 5).split(/<div class="text-end d-print-none">/)[0];
  let blocks = convert(body.slice(body.indexOf('card-body')).replace(/^[^>]*>/, ''));
  if (anchor === 'dna' && !withDnaNames) {
    // Resultado de DNA de pessoa viva é dado sensível na LGPD. A lista só entra se a ADVC pedir.
    const names = blocks.findIndex((block) => block.startsWith('Vamos apresentar a seguir'));
    if (names < 0) throw new Error('Não achei onde começa a lista de nomes do DNA. Nada foi gravado.');
    blocks = blocks.slice(0, names);
  }
  if (!title || blocks.length === 0) throw new Error(`O capítulo “${anchor}” veio vazio. Nada foi gravado.`);
  return { title, text: blocks.join('\n\n') };
});
for (const [i, { title, text }] of chapters.entries()) console.log(`${i + 1}. ${title}: ${text.length} letras`);
if (onlyCheck) process.exit(0);

const key = (process.env.ACCESS_KEY ?? (await readAll(stdin))).trim();
const send = async (path, init) => {
  const response = await fetch(`${site}/v1/${path}`, init);
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  return response;
};
const json = { 'content-type': 'application/json' };
const enter = await send('session', { method: 'POST', headers: json, body: JSON.stringify({ key }) });
const cookie = enter.headers.get('set-cookie').split(';')[0];
const current = await (await send('texts/livro')).json();
// Os resumos ficam: podem ter sido editados no painel. Só entra o título e o texto.
const items = chapters.map(({ title, text }, i) => ({ titulo: title, resumo: current.items[i]?.resumo || title, texto: text }));
await send('texts/livro', { method: 'PUT', headers: { ...json, cookie }, body: JSON.stringify({ fields: current.fields, items }) });
console.log('Livro gravado. Veja em /livro.');
