// Guarda as fichas do site da ADVC, uma a uma, em uma pasta fora do repositório. Rode só com a permissão da ADVC.
//   node scripts/coletar-acervo.mjs --pasta=../acervo-advc              começa, ou continua de onde parou
//   node scripts/coletar-acervo.mjs --pasta=../acervo-advc --situacao   mostra o andamento
//   node scripts/coletar-acervo.mjs --pasta=../acervo-advc --parar      para depois da página atual
// Guarda a página original inteira: se faltar um campo no importador, basta ler do disco de novo.
// A pasta tem dados de pessoas vivas. Ela fica só nesta máquina, com acesso só do dono: nunca no repositório.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { gzipSync } from 'node:zlib';
import { decode, readPage, savedPages } from './ficha-advc.mjs';

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const SITE = 'https://www.coelhorodrigues.ong.br/familia.asp?numPessoa=';
const LAST = 77_000;
/** O servidor deles atende uma página por vez. Pedir em paralelo trava o site para todo mundo. */
const PAUSE_MS = 150;
const SLOW_MS = 5000;
const REST_MS = 10_000;
/** Às vezes a resposta deles nunca chega. A ficha normal leva menos de 5 s. */
const TIMEOUT_MS = 30_000;
const MAX_WAIT_MS = 10 * 60_000;

const root = option('pasta');
if (!root) throw new Error('Diga a pasta: --pasta=../acervo-advc');
process.umask(0o077);
const pages = join(root, 'paginas');
const lock = join(root, 'rodando.pid');
const stopFile = join(root, 'PARAR');
const journal = join(root, 'diario.log');
mkdirSync(pages, { recursive: true });

const fileOf = (id) => join(pages, String(Math.floor(id / 1000)), `${id}.html.gz`);
const running = () => {
  try {
    const pid = Number(readFileSync(lock, 'utf8'));
    process.kill(pid, 0);
    return pid;
  } catch {
    return null;
  }
};
const say = (text) => {
  const line = `${new Date().toLocaleString('pt-BR')} ${text}`;
  console.log(line);
  appendFileSync(journal, `${line}\n`);
};

if (process.argv.includes('--situacao')) {
  const total = readdirSync(pages).reduce((sum, group) => sum + readdirSync(join(pages, group)).filter((name) => name.endsWith('.gz')).length, 0);
  console.log(running() ? 'Coletando agora.' : 'Parado. Rode sem --situacao para continuar.', `${total} páginas guardadas.`);
  if (existsSync(journal)) console.log(readFileSync(journal, 'utf8').trim().split('\n').slice(-3).join('\n'));
} else if (process.argv.includes('--parar')) {
  if (running()) writeFileSync(stopFile, '');
  console.log(running() ? 'Vai parar depois da página atual.' : 'Já está parado.');
} else await collect();

async function collect() {
  if (running()) throw new Error('A coleta já está rodando.');
  writeFileSync(lock, String(process.pid));
  rmSync(stopFile, { force: true });
  let stopping = false;
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => (stopping = true));
  const mustStop = () => stopping || existsSync(stopFile);

  const saved = new Set();
  /** Quem já veio inteiro na página do cônjuge. */
  const covered = new Set();
  const note = (id, html) => {
    saved.add(id);
    try {
      for (const { person } of readPage(html, id).spouses ?? []) covered.add(person.id);
    } catch (error) {
      // A página está guardada: dá para ajustar o leitor depois, sem baixar de novo.
      say(`${id}: guardada, mas o leitor não entendeu (${error.message}).`);
    }
  };
  for (const { id, html } of savedPages(pages)) note(id, html);
  say(`Começando com ${saved.size} páginas guardadas.`);

  const started = Date.now();
  let read = 0;
  // Primeiro, quem ainda não apareceu. Depois, os cônjuges, para conferir outros casamentos deles.
  for (const pass of [1, 2]) {
    for (let id = 1; id <= LAST; id += 1) {
      if (saved.has(id) || (pass === 1 && covered.has(id))) continue;
      const began = Date.now();
      const bytes = await download(id, mustStop);
      if (!bytes) {
        say(`Parado a pedido, antes da ficha ${id}. ${saved.size} páginas guardadas.`);
        rmSync(lock);
        return;
      }
      mkdirSync(join(pages, String(Math.floor(id / 1000))), { recursive: true });
      // Grava ao lado e troca o nome: uma queda no meio nunca deixa página pela metade.
      writeFileSync(`${fileOf(id)}.parcial`, gzipSync(bytes, { level: 9 }));
      renameSync(`${fileOf(id)}.parcial`, fileOf(id));
      note(id, decode(bytes));
      read += 1;
      if (read % 500 === 0) say(`Passada ${pass}, ficha ${id}: ${read} páginas em ${Math.round((Date.now() - started) / 60_000)} min. ${covered.size} vieram como cônjuge.`);
      // Site lento quer dizer gente usando, ou servidor cansado: a coleta espera.
      await pause(Date.now() - began > SLOW_MS ? REST_MS : PAUSE_MS);
    }
    say(`Passada ${pass} completa. ${saved.size} páginas guardadas.`);
  }
  rmSync(lock);
}

/** Insiste até conseguir, com espera crescente. Devolve nulo se pediram para parar. */
async function download(id, mustStop) {
  for (let failures = 0; !mustStop(); ) {
    try {
      const response = await fetch(SITE + id, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!response.ok) throw new Error(`resposta ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      const html = decode(bytes);
      const whole = html.includes('</html>') && (html.includes(`familia.asp?numPessoa=${id}#familia">`) || !html.includes('id="navbarFamilia"')) && html.includes('id="inicioCorpo"');
      if (!whole) throw new Error('página incompleta');
      return bytes;
    } catch (error) {
      failures += 1;
      const wait = Math.min(5000 * 2 ** (failures - 1), MAX_WAIT_MS);
      say(`${id}: ${error.message}. Nova tentativa em ${wait / 1000} s.`);
      for (let waited = 0; waited < wait && !mustStop(); waited += 1000) await pause(1000);
    }
  }
  return null;
}
