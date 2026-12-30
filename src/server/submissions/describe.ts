import { CONTACT_SUBJECTS, CORRECTION_FIELDS } from '../../shared/contracts.js';

interface Line {
  label: string;
  value: string;
}

const LABELS: Record<string, string> = {
  field: 'O que corrigir', suggestion: 'Informação correta',
  relation: 'Parentesco', person: 'Pessoa', name: 'Nome', sex: 'Sexo', living: 'Está viva', birth: 'Nascimento', birthPlace: 'Local de nascimento',
  death: 'Falecimento', deathPlace: 'Local de falecimento', occupation: 'Profissão', nickname: 'Apelido', marriedName: 'Nome de casada ou casado', baptism: 'Batismo', baptismPlace: 'Local do batismo',
  burial: 'Sepultamento', burialPlace: 'Local do sepultamento', familySearchId: 'Código no FamilySearch', notes: 'Notas',
  spouseName: 'Cônjuge', marriage: 'Casamento', marriagePlace: 'Local do casamento', ending: 'Fim da união', endingDate: 'Data da separação', children: 'Filho', source: 'Fonte',
  city: 'Cidade', state: 'Estado ou país', family: 'Ligação com a família', subject: 'Assunto', message: 'Mensagem',
};
/** O Postgres guarda o JSON sem a ordem do formulário. A ordem de leitura é a de LABELS. */
const ORDER = Object.keys(LABELS);
const place = (key: string): number => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);
const VALUES: Record<string, Record<string, string>> = {
  relation: { filho: 'Filho ou filha', conjuge: 'Cônjuge', pai: 'Pai', mae: 'Mãe', irmao: 'Irmão ou irmã' },
  sex: { M: 'Masculino', F: 'Feminino' },
  ending: { separacao: 'Separação', divorcio: 'Divórcio' },
  precision: { exata: '', ano: '', cerca: 'cerca de ', desconhecida: '' },
  field: CORRECTION_FIELDS,
  subject: CONTACT_SUBJECTS,
};
/** Já aparecem em outro lugar da tela, ou são sempre iguais. */
const SKIP = new Set(['kind', 'contact', 'consent', 'personId', 'relatedPersonId']);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Transforma o envio em linhas de leitura. Percorre o que estiver gravado, sem exigir o contrato atual:
 * um envio antigo continua legível depois que o formulário muda.
 */
export function describe(payload: unknown, prefix = ''): Line[] {
  if (!isRecord(payload)) return [];
  const entries = Object.entries(payload).toSorted(([a], [b]) => place(a) - place(b));
  return entries.flatMap(([key, value]): Line[] => {
    if (SKIP.has(key)) return [];
    const label = prefix + (LABELS[key] ?? key);
    if (Array.isArray(value)) return value.flatMap((item, i) => describe(item, `${label} ${i + 1}: `));
    if (isRecord(value)) {
      if (typeof value.precision !== 'string') return describe(value, `${label}: `);
      const date = typeof value.value === 'string' ? value.value.split('-').toReversed().join('/') : '';
      return date ? [{ label, value: (VALUES.precision?.[value.precision] ?? '') + date }] : [];
    }
    if (typeof value === 'boolean') return [{ label, value: value ? 'Sim' : 'Não' }];
    if (typeof value !== 'string' || !value) return [];
    return [{ label, value: VALUES[key]?.[value] ?? value }];
  });
}

export function contactOf(payload: unknown): { name: string; email: string; phone: string } {
  const contact = isRecord(payload) && isRecord(payload.contact) ? payload.contact : {};
  const text = (key: string): string => (typeof contact[key] === 'string' ? contact[key] : '');
  return { name: text('name'), email: text('email'), phone: text('phone') };
}

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');

/** O nome de quem a família quer incluir, para procurar repetidos no acervo. */
export function proposedName(payload: unknown): string {
  return isRecord(payload) && payload.kind === 'familia' && isRecord(payload.person) ? textOf(payload.person.name) : '';
}

export const correctedField = (payload: unknown): string => (isRecord(payload) && payload.kind === 'correcao' ? textOf(payload.field) : '');

const GIST_MAX = 110;
/** Uma linha que diz o que o envio pede, sem abrir. */
export function gistOf(payload: unknown, personName: string): string {
  if (!isRecord(payload)) return '';
  const known = (key: string): string => VALUES[key]?.[textOf(payload[key])] ?? textOf(payload[key]);
  const gist = {
    familia: `${proposedName(payload)}, ${known('relation').toLowerCase()} de ${personName}`,
    correcao: `${known('field')} de ${personName}: ${textOf(payload.suggestion)}`,
    associacao: `Quer se associar. ${textOf(payload.city)}, ${textOf(payload.state)}`,
    contato: `${known('subject')}: ${textOf(payload.message)}`,
  }[textOf(payload.kind)] ?? '';
  return gist.length > GIST_MAX ? `${gist.slice(0, GIST_MAX).trimEnd()}…` : gist;
}
