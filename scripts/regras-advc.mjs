// Regras para ler as datas da ADVC e para dizer quem com certeza já faleceu.

/** Ninguém nascido até este ano está vivo. */
export const LAST_DEAD_YEAR = new Date().getFullYear() - 110;
const YEARS = { about: 10, married: 12, parent: 12, motherAtMost: 60, fatherAtMost: 90 };

/**
 * `latest` é o ano mais tarde que a data permite. “Depois de 1890” não tem esse teto.
 * “31-12-1890” é um dia; “1783”, um ano; “ENTRE 1745 E 1746” fica como está, em minúsculas.
 */
export function readDate(source) {
  const text = source?.replace(/\s+/g, ' ').trim();
  // “Sim” só diz que aconteceu.
  if (!text || /^sim$/i.test(text)) return {};
  const [, day, month, year] = text.match(/^(\d{2})-(\d{2})-(\d{4})$/) ?? [];
  if (day) {
    const date = `${year}-${month}-${day}`;
    const real = new Date(`${date}T00:00:00Z`);
    if (!Number.isNaN(real.getTime()) && real.toISOString().startsWith(date)) return { date, year: Number(year), latest: Number(year), text: `${day}/${month}/${year}` };
  }
  if (/^\d{4}$/.test(text)) return { year: Number(text), latest: Number(text), text };
  const label = text.toLowerCase().replace(/^(aprox\.?|aproximadamente|c\.|ca\.|por volta de) /, 'cerca de ');
  const years = [...text.matchAll(/\b\d{4}\b/g)].map(([year]) => Number(year));
  const exact = /^(entre \d{4} e|antes de) \d{4}$/.test(label);
  const latest = exact ? Math.max(...years) : /^cerca de \d{4}$/.test(label) ? years[0] + YEARS.about : undefined;
  return { year: years[0], latest, label, text: label, odd: !/^(entre \d{4} e \d{4}|(antes|depois|cerca) de \d{4})$/.test(label) };
}

export const placeText = (text) => text?.replace(/\s+/g, ' ').trim() || undefined;

/**
 * Quem tem falecimento, ou não poderia estar vivo pela própria data, pela dos filhos ou pela dos pais.
 * Quem tem data própria recente e nenhum falecimento fica como vivo, digam o que disserem os parentes.
 */
export function isDead(people, unions) {
  const own = new Map();
  /** O ano mais tarde em que a pessoa pode ter nascido. */
  const latest = new Map();
  const limit = (id, year) => {
    if (!year || !people.has(id) || own.has(id) || (latest.get(id) ?? Infinity) <= year) return false;
    latest.set(id, year);
    return true;
  };
  for (const [id, person] of people) {
    const birth = readDate(person.birth?.date);
    const { year, latest: last } = birth.year ? birth : readDate(person.baptism?.date);
    // Data aberta e antiga não decide sozinha: os parentes podem decidir.
    if (last || year > LAST_DEAD_YEAR) own.set(id, last ?? Infinity);
  }
  for (const [id, person] of people) limit(id, readDate(person.death?.date).latest ?? readDate(person.burial?.date).latest);
  for (const { pair, marriage } of unions) for (const id of pair) limit(id, readDate(marriage?.date).latest - YEARS.married);
  const bound = (id) => own.get(id) ?? latest.get(id);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [id, person] of people) {
      for (const [parent, atMost] of [[person.mother, YEARS.motherAtMost], [person.father, YEARS.fatherAtMost]]) {
        if (!parent) continue;
        if (bound(id) && limit(parent, bound(id) - YEARS.parent)) changed = true;
        if (bound(parent) && limit(id, bound(parent) + atMost)) changed = true;
        const parentDeath = readDate(people.get(parent)?.death?.date).latest;
        if (parentDeath && limit(id, parentDeath + 1)) changed = true;
      }
    }
  }
  const dead = new Set();
  for (const [id, person] of people) if (person.death || person.burial || bound(id) <= LAST_DEAD_YEAR) dead.add(id);
  return dead;
}
