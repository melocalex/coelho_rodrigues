// Põe no banco as fichas guardadas por `coletar-acervo.mjs`. Rode só com a permissão da ADVC.
//   node scripts/importar-acervo.mjs --pasta=../acervo-advc | docker compose exec -T site psql -q -h /tmp coelho_rodrigues
// Pode rodar de novo: a ficha nova substitui a anterior, com o mesmo número. As pessoas fictícias saem.
// O número da pessoa é o do site antigo, então os endereços que já circulam continuam valendo.
// Todos os dados entram, também os de quem está vivo. Quem os esconde do público é o servidor, pela coluna `living`.
import { join } from 'node:path';
import { readPage, savedPages } from './ficha-advc.mjs';
import { isDead, LAST_DEAD_YEAR, placeText, readDate } from './regras-advc.mjs';
import { normalize } from '../src/shared/text.ts';

const root = process.argv.find((arg) => arg.startsWith('--pasta='))?.slice(8);
if (!root) throw new Error('Diga a pasta: --pasta=../acervo-advc');
const say = (text) => console.error(text);

const people = new Map();
/** Quem só foi citado como pai, mãe ou filho em página ainda não lida. */
const cited = new Set();
const unions = new Map();
const order = new Map();
const unread = [];
const keep = (person) => people.set(person.id, { ...people.get(person.id), ...person });

for (const { id, html } of savedPages(join(root, 'paginas'))) {
  let page;
  try {
    page = readPage(html, id);
  } catch (error) {
    unread.push(`${id} (${error.message})`);
    continue;
  }
  if (page.empty) continue;
  keep(page.person);
  for (const family of page.spouses) {
    keep(family.person);
    const pair = [id, family.person.id].sort((a, b) => a - b);
    const { marriage, separation, divorce } = family;
    unions.set(pair.join('-'), { ...unions.get(pair.join('-')), pair, ...(marriage && { marriage }), ...(separation && { separation }), ...(divorce && { divorce }) });
  }
  for (const list of [page.children ?? [], ...page.spouses.map((family) => family.children)]) list.forEach((child, at) => order.set(child, at + 1));
}
if (unread.length > 0) throw new Error(`Nada foi gravado. Fichas que o leitor não entendeu: ${unread.slice(0, 20).join(', ')}`);

// Vínculo com alguém que não veio quebraria a árvore: ele fica de fora e é contado.
for (const person of people.values())
  for (const parent of ['father', 'mother'])
    if (person[parent] && !people.has(person[parent])) {
      cited.add(person[parent]);
      delete person[parent];
    }

// A foto toma o lugar da imagem que diz o sexo. O papel na família, e depois o primeiro nome, dizem o resto.
let guessed = 0;
for (const person of people.values()) {
  if (person.father) people.get(person.father).sex ??= 'M';
  if (person.mother) people.get(person.mother).sex ??= 'F';
}
for (const { pair } of unions.values())
  for (const [one, other] of [pair, pair.toReversed()]) people.get(one).sex ??= { M: 'F', F: 'M' }[people.get(other).sex];
const firstName = (person) => normalize(person.name).split(' ')[0];
const names = new Map();
for (const person of people.values()) if (person.sex) names.set(firstName(person), (names.get(firstName(person)) ?? 0) + (person.sex === 'M' ? 1 : -1));
for (const person of people.values())
  if (!person.sex) {
    const score = names.get(firstName(person)) ?? 0;
    person.sex = score === 0 ? (/a$/.test(firstName(person)) ? 'F' : 'M') : score > 0 ? 'M' : 'F';
    guessed += 1;
  }

const dead = isDead(people, unions.values());
const odd = new Map();
const date = (event) => {
  const found = readDate(event?.date);
  if (found.odd) odd.set(event.date, (odd.get(event.date) ?? 0) + 1);
  return found;
};
const search = (...parts) => normalize(parts.filter(Boolean).join(' | '));

const rows = [...people.values()].map((person) => {
  const birth = date(person.birth);
  const death = date(person.death);
  const birthPlace = placeText(person.birth?.place);
  const deathPlace = placeText(person.death?.place);
  return {
    id: person.id, name: person.name, nickname: person.nickname, birthName: person.birthName, sex: person.sex, living: !dead.has(person.id),
    birthDate: birth.date, birthYear: birth.year, birthLabel: birth.label, birthPlace,
    deathDate: death.date, deathYear: death.year, deathLabel: death.label, deathPlace,
    baptism: date(person.baptism).text, baptismPlace: placeText(person.baptism?.place), burial: date(person.burial).text, burialPlace: placeText(person.burial?.place),
    occupation: person.occupation, notes: person.notes, familySearchId: person.familySearchId?.toUpperCase(), photo: person.photo,
    fatherId: person.father, motherId: person.mother, birthOrder: order.get(person.id),
    searchName: normalize(`${person.name} ${person.nickname ?? ''} ${(dead.has(person.id) && person.birthName) || ''}`), searchPlace: search(birthPlace, deathPlace),
    searchOccupation: search(person.occupation), searchNotes: search(person.notes),
  };
});
const endingOf = (name, event) => event && [`${name}${readDate(event.date).text ? ` em ${readDate(event.date).text}` : ''}`, placeText(event.place)].filter(Boolean).join(', ');
const couples = [...unions.values()].map(({ pair: [aId, bId], marriage, separation, divorce }) => ({
  aId, bId, label: date(marriage).text, place: placeText(marriage?.place),
  ending: [endingOf('separação', separation), endingOf('divórcio', divorce)].filter(Boolean).join('; ') || undefined,
}));

const living = rows.filter((row) => row.living).length;
say(`${rows.length} pessoas: ${rows.length - living} falecidas, ${living} tratadas como vivas. ${couples.length} casais.`);
say(`Sexo deduzido pelo nome: ${guessed}. Pais citados e ainda não coletados: ${cited.size}.`);
if (odd.size > 0) say(`Datas guardadas como texto: ${[...odd].slice(0, 30).map(([text, count]) => `“${text}” ×${count}`).join(', ')}`);

const PERSON = { id: 'int', name: 'text', nickname: 'text', birthName: 'text', sex: 'text', living: 'boolean', birthDate: 'text', birthYear: 'int', birthLabel: 'text', birthPlace: 'text', deathDate: 'text', deathYear: 'int', deathLabel: 'text', deathPlace: 'text', baptism: 'text', baptismPlace: 'text', burial: 'text', burialPlace: 'text', occupation: 'text', notes: 'text', familySearchId: 'text', photo: 'text', fatherId: 'int', motherId: 'int', birthOrder: 'int', searchName: 'text', searchPlace: 'text', searchOccupation: 'text', searchNotes: 'text' };
const UNION = { aId: 'int', bId: 'int', label: 'text', place: 'text', ending: 'text' };
const CHUNK = 2000;
function table(name, columns, items) {
  const list = Object.entries(columns).map(([key, type]) => `"${key}" ${type}`).join(', ');
  console.log(`CREATE TEMP TABLE ${name} (${list}) ON COMMIT DROP;`);
  // O texto vem de fora e vai em base64: nenhum nome consegue virar comando do banco.
  for (let at = 0; at < items.length; at += CHUNK)
    console.log(`INSERT INTO ${name} SELECT * FROM jsonb_to_recordset(convert_from(decode('${Buffer.from(JSON.stringify(items.slice(at, at + CHUNK))).toString('base64')}', 'base64'), 'UTF8')::jsonb) AS new(${list});`);
}
console.log('\\set ON_ERROR_STOP on\nBEGIN;');
table('ficha', PERSON, rows);
table('casal', UNION, couples);
const columns = Object.keys(PERSON);
// Data com fonte anotada no acervo vale mais que a ficha: ela já compara as versões. Profissão e notas só trocam se a ficha tiver.
const sourced = { birthDate: 'nascimento', birthYear: 'nascimento', birthLabel: 'nascimento', deathDate: 'falecimento', deathYear: 'falecimento', deathLabel: 'falecimento' };
const update = columns.filter((key) => key !== 'id').map((key) => {
  if (sourced[key]) return `"${key}" = CASE WHEN EXISTS (SELECT 1 FROM "Evidence" e WHERE e."personId" = old.id AND e.field = '${sourced[key]}') OR excluded."${key.slice(0, 5)}Year" IS NULL THEN old."${key}" ELSE excluded."${key}" END`;
  // Sem data na ficha, vale a do histórico já conferido, do século XVIII. A folga evita confiar em data imprecisa.
  // O nome de nascimento de quem está vivo não entra na busca: achar por ele já o revelaria.
  // Se a ADVC tirou um falecimento lançado por engano, a pessoa volta a ficar protegida.
  if (key === 'living') return `living = excluded.living AND (excluded."birthYear" IS NOT NULL OR COALESCE(old."birthYear", 9999) > ${LAST_DEAD_YEAR - 50})`;
  return `"${key}" = ${key === 'name' || key === 'sex' || key.startsWith('search') ? `excluded."${key}"` : `COALESCE(excluded."${key}", old."${key}")`}`;
});
console.log(`
DELETE FROM "Union" USING "Person" p WHERE p.sample AND p.id IN ("aId", "bId");
UPDATE "Person" SET "fatherId" = NULL, "motherId" = NULL WHERE sample;
DELETE FROM "RecordPerson" USING "Person" p WHERE p.sample AND p.id = "personId";
DELETE FROM "Evidence" USING "Person" p WHERE p.sample AND p.id = "personId";
DELETE FROM "Person" WHERE sample;
INSERT INTO "Person" AS old (${columns.map((key) => `"${key}"`).join(', ')})
SELECT ${columns.map((key) => (key === 'sex' ? 'sex::"Sex"' : `"${key}"`)).join(', ')} FROM ficha
ON CONFLICT (id) DO UPDATE SET ${update.join(', ')};
INSERT INTO "Union" AS old ("aId", "bId", label, place, ending)
SELECT CASE WHEN turned THEN "bId" ELSE "aId" END, CASE WHEN turned THEN "aId" ELSE "bId" END, label, place, ending
FROM (SELECT c.*, EXISTS (SELECT 1 FROM "Union" u WHERE u."aId" = c."bId" AND u."bId" = c."aId") AS turned FROM casal c) c
ON CONFLICT ("aId", "bId") DO UPDATE SET label = COALESCE(old.label, excluded.label), place = COALESCE(excluded.place, old.place), ending = excluded.ending;
-- Quem veio na ficha completa não precisa mais da lista provisória de aniversários.
DELETE FROM "OldSiteAnniversary" o USING "Person" p WHERE p.id = o.id;
COMMIT;
ANALYZE "Person";
ANALYZE "Union";`);
