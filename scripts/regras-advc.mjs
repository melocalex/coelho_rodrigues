// Regras para ler as datas da ADVC e para dizer quem com certeza já faleceu.

/** Ninguém nascido até este ano está vivo. */
export const LAST_DEAD_YEAR = new Date().getFullYear() - 110;
const YEARS = { married: 12, parent: 12, motherAtMost: 60, fatherAtMost: 90 };

/** “31-12-1890” é um dia; “1783”, um ano; “ENTRE 1745 E 1746” fica como está, em minúsculas. */
export function readDate(source) {
  const text = source?.replace(/\s+/g, ' ').trim();
  // “Sim” só diz que aconteceu.
  if (!text || /^sim$/i.test(text)) return {};
  const [, day, month, year] = text.match(/^(\d{2})-(\d{2})-(\d{4})$/) ?? [];
  if (day) {
    const date = `${year}-${month}-${day}`;
    const real = new Date(`${date}T00:00:00Z`);
    if (!Number.isNaN(real.getTime()) && real.toISOString().startsWith(date)) return { date, year: Number(year), text: `${day}/${month}/${year}` };
  }
  if (/^\d{4}$/.test(text)) return { year: Number(text), text };
  const label = text.toLowerCase().replace(/^(aprox\.?|aproximadamente|c\.|ca\.|por volta de) /, 'cerca de ');
  const found = Number(text.match(/\b\d{4}\b/)?.[0]) || undefined;
  return { year: found, label, text: label, odd: !/^(entre \d{4} e \d{4}|(antes|depois|cerca) de \d{4})$/.test(label) };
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
    const year = readDate(person.birth?.date).year ?? readDate(person.baptism?.date).year;
    if (year) own.set(id, year);
  }
  for (const [id, person] of people) limit(id, readDate(person.death?.date).year ?? readDate(person.burial?.date).year);
  for (const { pair, marriage } of unions) for (const id of pair) limit(id, readDate(marriage?.date).year - YEARS.married);
  const bound = (id) => own.get(id) ?? latest.get(id);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [id, person] of people) {
      for (const [parent, atMost] of [[person.mother, YEARS.motherAtMost], [person.father, YEARS.fatherAtMost]]) {
        if (!parent) continue;
        if (bound(id) && limit(parent, bound(id) - YEARS.parent)) changed = true;
        if (bound(parent) && limit(id, bound(parent) + atMost)) changed = true;
        const parentDeath = readDate(people.get(parent)?.death?.date).year;
        if (parentDeath && limit(id, parentDeath + 1)) changed = true;
      }
    }
  }
  const dead = new Set();
  for (const [id, person] of people) if (person.death || person.burial || bound(id) <= LAST_DEAD_YEAR) dead.add(id);
  return dead;
}
