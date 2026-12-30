export interface GedcomPerson {
  id: number;
  name: string;
  sex: 'M' | 'F';
  birthDate: string | null;
  birthYear: number | null;
  birthLabel: string | null;
  birthPlace: string | null;
  deathDate: string | null;
  deathYear: number | null;
  deathLabel: string | null;
  deathPlace: string | null;
  fatherId: number | null;
  motherId: number | null;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Data exata, intervalo ou ano, na gramática do GEDCOM 5.5.1. */
function gedcomDate(date: string | null, year: number | null, label: string | null): string | null {
  if (date) {
    const [y, m, d] = date.split('-').map(Number);
    return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
  }
  const range = label?.match(/entre (\d{4}) e (\d{4})/);
  if (range) return `BET ${range[1]} AND ${range[2]}`;
  if (year === null) return null;
  return label?.startsWith('cerca') ? `ABT ${year}` : String(year);
}

function event(tag: 'BIRT' | 'DEAT', date: string | null, place: string | null): string[] {
  if (!date && !place) return [];
  return [`1 ${tag}`, ...(date ? [`2 DATE ${date}`] : []), ...(place ? [`2 PLAC ${place}`] : [])];
}

function gedcomName(name: string): string {
  const words = name.split(' ');
  return words.length > 1 ? `${words.slice(0, -1).join(' ')} /${words.at(-1)}/` : name;
}

/** Recebe só pessoas falecidas. Vínculo com quem ficou de fora é descartado. */
export function toGedcom(people: GedcomPerson[]): string {
  const known = new Set(people.map((person) => person.id));
  const families = new Map<string, { father: number | null; mother: number | null; children: number[] }>();
  for (const person of people) {
    const father = person.fatherId && known.has(person.fatherId) ? person.fatherId : null;
    const mother = person.motherId && known.has(person.motherId) ? person.motherId : null;
    if (!father && !mother) continue;
    const key = `F${father ?? 0}_${mother ?? 0}`;
    const family = families.get(key) ?? { father, mother, children: [] };
    family.children.push(person.id);
    families.set(key, family);
  }
  const asSpouse = Map.groupBy(
    [...families].flatMap(([key, family]) => [family.father, family.mother].flatMap((id) => (id ? [{ id, key }] : []))),
    (item) => item.id,
  );
  const asChild = new Map([...families].flatMap(([key, family]) => family.children.map((id) => [id, key] as const)));

  const lines = ['0 HEAD', '1 SOUR COELHO_RODRIGUES', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8', '1 SUBM @S1@', '0 @S1@ SUBM', '1 NAME Família Coelho Rodrigues'];
  for (const p of people) {
    lines.push(`0 @I${p.id}@ INDI`, `1 NAME ${gedcomName(p.name)}`, `1 SEX ${p.sex}`);
    lines.push(...event('BIRT', gedcomDate(p.birthDate, p.birthYear, p.birthLabel), p.birthPlace));
    lines.push(...event('DEAT', gedcomDate(p.deathDate, p.deathYear, p.deathLabel), p.deathPlace));
    const childOf = asChild.get(p.id);
    if (childOf) lines.push(`1 FAMC @${childOf}@`);
    for (const { key } of asSpouse.get(p.id) ?? []) lines.push(`1 FAMS @${key}@`);
  }
  for (const [key, family] of families) {
    lines.push(`0 @${key}@ FAM`);
    if (family.father) lines.push(`1 HUSB @I${family.father}@`);
    if (family.mother) lines.push(`1 WIFE @I${family.mother}@`);
    for (const id of family.children) lines.push(`1 CHIL @I${id}@`);
  }
  return `${[...lines, '0 TRLR'].join('\r\n')}\r\n`;
}
