// Lê uma ficha (`familia.asp`) do site da ADVC. Usado pelo coletor e pelo importador.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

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
export const decode = (bytes) => decoder.decode(bytes);

/** As páginas guardadas pelo coletor, na ordem dos números. */
export function* savedPages(folder) {
  for (const group of readdirSync(folder).filter((name) => /^\d+$/.test(name)).sort((a, b) => a - b))
    for (const file of readdirSync(join(folder, group)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)))
      if (file.endsWith('.html.gz')) yield { id: parseInt(file, 10), html: decode(gunzipSync(readFileSync(join(folder, group, file)))) };
}
