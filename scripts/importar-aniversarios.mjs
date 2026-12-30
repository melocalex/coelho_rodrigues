// Traz os aniversários do site da ADVC para este site. Rode só com a autorização da ADVC.
//   node scripts/importar-aniversarios.mjs --dias=7 | docker compose exec -T site psql -q -h /tmp coelho_rodrigues
// Opções: --dias=N a partir de hoje (padrão 1), --de=MM-DD, --fonte=ARQUIVO (para teste).
// Só entra quem tem falecimento registrado. Sem ele, a pessoa pode estar viva: fica de fora e só é contada.
import { readFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const SITE = 'https://www.coelhorodrigues.ong.br/surname.asp';
const DAY_MS = 86_400_000;
const PAUSE_MS = 1000;
const file = option('fonte');
const days = Number(option('dias') ?? 1);
if (!Number.isInteger(days) || days < 1 || days > 366) throw new Error('--dias vai de 1 a 366.');

const two = (part) => String(part).padStart(2, '0');
const now = new Date();
const [month, day] = (option('de') ?? `${now.getMonth() + 1}-${now.getDate()}`).split('-').map(Number);
// Ano bissexto: 29 de fevereiro também entra.
const first = Date.UTC(2024, month - 1, day);
if (Number.isNaN(first)) throw new Error('--de usa mês e dia. Exemplo: --de=12-31');

const decoder = new TextDecoder('windows-1252');
async function load(date, kind) {
  if (file) return decoder.decode(await readFile(file));
  const response = await fetch(`${SITE}?pesquisa=${two(date.getUTCDate())}-${two(date.getUTCMonth() + 1)}&op=${kind}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`O site da ADVC respondeu ${response.status}. Nada foi gravado.`);
  await pause(PAUSE_MS);
  return decoder.decode(await response.arrayBuffer());
}

const plain = (html) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
    .replace(/[\s\u0080-\u009f]+/g, ' ')
    .trim();
/** “31-12-1890” vira “1890-12-31”. Só o ano, ou “Sim”, não tem dia. */
const isoOf = (text) => text.match(/^(\d{2})-(\d{2})-(\d{4})$/)?.slice(1).toReversed().join('-') ?? null;
const yearOf = (text) => text.match(/\d{4}$/)?.[0] ?? '';

const found = new Map();
const skipped = new Set();
function collect(html) {
  for (const [row] of html.matchAll(/<tr>(?:(?!<\/tr>)[\s\S])*?numPessoa=\d+#familia[\s\S]*?<\/tr>/g)) {
    const id = Number(row.match(/numPessoa=(\d{1,9})#familia/)[1]);
    const name = plain(row.match(/#familia>([\s\S]*?)<\/a>/)?.[1] ?? '');
    const dates = plain(row.match(/<div class="small m-0">([\s\S]*?)<\/div>/)?.[1] ?? '');
    // “✭nascimento – ✟falecimento”
    const birth = dates.match(/✭([\w-]*)/)?.[1] ?? '';
    const death = dates.match(/✟([\w-]*)/)?.[1] ?? '';
    if (!death || !name) {
      skipped.add(id);
      found.delete(id);
      continue;
    }
    const years = [yearOf(birth), yearOf(death)];
    const lifespan = years[0] && years[1] ? years.join('–') : years[0] ? `nasceu em ${years[0]}` : years[1] ? `faleceu em ${years[1]}` : '';
    found.set(id, { id, name, lifespan, birthDate: isoOf(birth), deathDate: isoOf(death) });
  }
}
for (let i = 0; i < days; i += 1) {
  const date = new Date(first + i * DAY_MS);
  // 10 é nascimento e 11 é falecimento na busca do site antigo.
  for (const kind of file ? [10] : [10, 11]) collect(await load(date, kind));
  if (days > 1) console.error(`${two(date.getUTCDate())}/${two(date.getUTCMonth() + 1)}: ${found.size} pessoas até aqui`);
}
if (found.size + skipped.size === 0) throw new Error('Nenhuma pessoa lida. O site da ADVC mudou? Nada foi gravado.');
console.error(`${found.size} pessoas falecidas. ${skipped.size} sem falecimento registrado ficaram de fora.`);

// O texto vem de fora e vai em base64: nenhum nome consegue virar comando do banco.
console.log('BEGIN;');
const data = Buffer.from(JSON.stringify([...found.values()])).toString('base64');
// Se a ADVC tirou um falecimento lançado por engano, a pessoa pode estar viva: ela sai daqui na mesma transação.
if (skipped.size > 0) console.log(`DELETE FROM "OldSiteAnniversary" WHERE id IN (${[...skipped].join(', ')});`);
console.log(`INSERT INTO "OldSiteAnniversary" (id, name, lifespan, "birthDate", "deathDate")
SELECT id, name, lifespan, "birthDate", "deathDate"
FROM jsonb_to_recordset(convert_from(decode('${data}', 'base64'), 'UTF8')::jsonb) AS new(id int, name text, lifespan text, "birthDate" text, "deathDate" text)
ON CONFLICT (id) DO UPDATE SET name = excluded.name, lifespan = excluded.lifespan, "birthDate" = excluded."birthDate", "deathDate" = excluded."deathDate";
COMMIT;`);
