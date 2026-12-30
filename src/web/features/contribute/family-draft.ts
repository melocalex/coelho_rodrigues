import { z } from 'zod';
import { familySubmissionSchema, personSummarySchema, UNKNOWN_DATE } from '../../../shared/contracts';
import { createStore } from '../../app/stored';
import { emptyContact, type Contact } from './contact';
import { errorsOf, type Errors } from './validate';

/** Como o `PartialDate`, mas aceita data ainda pela metade. */
const date = z.discriminatedUnion('precision', [
  z.object({ precision: z.enum(['exata', 'ano', 'cerca']), value: z.string() }),
  z.object({ precision: z.literal('desconhecida'), value: z.literal('') }),
]);

/** O que fica guardado no aparelho. Foto, contato e autorização não entram. */
const draftSchema = z.object({
  step: z.number().int().min(0).max(4),
  relative: personSummarySchema.nullable(),
  relation: z.enum(['', 'filho', 'conjuge', 'pai', 'mae', 'irmao']),
  person: z.object({
    name: z.string(),
    sex: z.enum(['', 'M', 'F']),
    living: z.enum(['', 'sim', 'nao']),
    birth: date,
    birthPlace: z.string(),
    death: date,
    deathPlace: z.string(),
    occupation: z.string(),
    // Com valor padrão, o rascunho guardado antes destes campos continua valendo.
    nickname: z.string().default(''),
    marriedName: z.string().default(''),
    baptism: date.default(UNKNOWN_DATE),
    baptismPlace: z.string().default(''),
    burial: date.default(UNKNOWN_DATE),
    burialPlace: z.string().default(''),
    familySearchId: z.string().default(''),
    notes: z.string().default(''),
  }),
  spouseName: z.string(),
  marriage: date.default(UNKNOWN_DATE),
  marriagePlace: z.string().default(''),
  ending: z.enum(['', 'separacao', 'divorcio']).default(''),
  endingDate: date.default(UNKNOWN_DATE),
  children: z.array(z.object({ key: z.string(), name: z.string(), sex: z.enum(['', 'M', 'F']).default(''), birth: date })),
  source: z.string(),
});
export type Draft = z.infer<typeof draftSchema>;

export const emptyDraft: Draft = {
  step: 0,
  relative: null,
  relation: '',
  person: { name: '', sex: '', living: '', birth: { precision: 'exata', value: '' }, birthPlace: '', death: UNKNOWN_DATE, deathPlace: '', occupation: '',
    nickname: '', marriedName: '', baptism: UNKNOWN_DATE, baptismPlace: '', burial: UNKNOWN_DATE, burialPlace: '', familySearchId: '', notes: '' },
  spouseName: '',
  marriage: UNKNOWN_DATE,
  marriagePlace: '',
  ending: '',
  endingDate: UNKNOWN_DATE,
  children: [],
  source: '',
};

const store = createStore('cr.rascunho-familia', draftSchema);
export const loadDraft = store.read;
export const saveDraft = store.write;

export interface Private {
  photo: string | null;
  contact: Contact;
  consent: boolean;
}
export const emptyPrivate: Private = { photo: null, contact: emptyContact, consent: false };

export function toSubmission(draft: Draft, extra: Private): unknown {
  const { living, ...person } = draft.person;
  const alive = living === 'sim';
  return {
    kind: 'familia',
    relatedPersonId: draft.relative?.id,
    relation: draft.relation,
    person: { ...person, living: alive, ...(alive && { death: UNKNOWN_DATE, deathPlace: '', burial: UNKNOWN_DATE, burialPlace: '' }) },
    spouseName: draft.spouseName,
    // Casamento sem cônjuge não se mostra na tela, então também não segue no envio.
    ...(draft.spouseName.trim() && {
      marriage: draft.marriage,
      marriagePlace: draft.marriagePlace,
      ending: draft.ending,
      endingDate: draft.ending ? draft.endingDate : UNKNOWN_DATE,
    }),
    children: draft.children.map(({ name, sex, birth }) => ({ name, sex, birth })),
    source: draft.source,
    ...extra,
  };
}

/** Quais campos do contrato pertencem a cada passo. */
const STEP_FIELDS = [
  ['relatedPersonId', 'relation'],
  ['person'],
  ['spouseName', 'marriage', 'marriagePlace', 'ending', 'endingDate', 'children'],
  ['source', 'photo'],
  ['contact', 'consent'],
];

export function stepErrors(step: number, draft: Draft, extra: Private): Errors {
  const fields = STEP_FIELDS[step] ?? [];
  const all = errorsOf(familySubmissionSchema, toSubmission(draft, extra));
  const mine = Object.entries(all).filter(([path]) => fields.includes(path.split('.')[0] ?? ''));
  const errors: Errors = Object.fromEntries(mine);
  if (errors.relatedPersonId) errors.relatedPersonId = 'Escolha alguém que já está no acervo.';
  if (errors.relation) errors.relation = 'Escolha o parentesco.';
  if (step === 1 && draft.person.living === '') errors['person.living'] = 'Escolha uma opção.';
  return errors;
}

export type SetDraft = (change: Partial<Draft>) => void;
