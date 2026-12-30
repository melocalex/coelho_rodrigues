import './zod-setup.js';
import { z } from 'zod';

/** Os contratos de `/v1`. O servidor valida a entrada e a web valida a resposta com os mesmos schemas. */

export const ROOT_PERSON_ID = 1;

const id = z.coerce.number().int().positive();

export const personSummarySchema = z.object({
  id: z.number(),
  name: z.string(),
  nickname: z.string().nullable(),
  sex: z.enum(['M', 'F']),
  living: z.boolean(),
  sample: z.boolean(),
  lifespan: z.string().nullable(),
  birthYear: z.number().nullable(),
  birthPlace: z.string().nullable(),
  childCount: z.number(),
});
export type PersonSummary = z.infer<typeof personSummarySchema>;

export const recordSummarySchema = z.object({
  id: z.number(),
  title: z.string(),
  kind: z.string(),
  year: z.number(),
  place: z.string(),
  summary: z.string(),
});
export type RecordSummary = z.infer<typeof recordSummarySchema>;

const evidenceSchema = z.object({
  value: z.string(),
  source: z.string(),
  confidence: z.enum(['CONFIRMADO', 'PROVAVEL', 'INCERTO']),
  note: z.string().nullable(),
});
export type Evidence = z.infer<typeof evidenceSchema>;

export const personDetailSchema = personSummarySchema.extend({
  familySearchId: z.string().nullable(),
  /** “69 anos” ou “cerca de 53 anos”. Só de quem já faleceu. */
  age: z.string().nullable(),
  notes: z.string().nullable(),
  facts: z.array(
    z.object({
      field: z.string(),
      label: z.string(),
      value: z.string().nullable(),
      place: z.string().nullable(),
      evidence: z.array(evidenceSchema),
    }),
  ),
  father: personSummarySchema.nullable(),
  mother: personSummarySchema.nullable(),
  siblings: z.array(personSummarySchema),
  families: z.array(
    z.object({
      spouse: personSummarySchema.nullable(),
      label: z.string().nullable(),
      children: z.array(personSummarySchema),
    }),
  ),
  /** De Valério até a pessoa. Vazio quando ela não descende dele. */
  lineage: z.array(personSummarySchema),
  hints: z.array(z.object({ field: z.string(), question: z.string() })),
  records: z.array(recordSummarySchema.extend({ role: z.string() })),
});
export type PersonDetail = z.infer<typeof personDetailSchema>;

export const SEARCH_FIELDS = { nome: 'Nome ou número', inicio: 'Início do nome', lugar: 'Lugar', profissao: 'Profissão', notas: 'Notas', familysearch: 'FamilySearch' } as const;
export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
  field: z.enum(['nome', 'inicio', 'lugar', 'profissao', 'notas', 'familysearch']).default('nome'),
  cursor: id.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export const searchResultSchema = z.object({ items: z.array(personSummarySchema), nextCursor: z.number().nullable() });

export const matchQuerySchema = z.object({ name: z.string().trim().min(3).max(120) });
export const peopleListSchema = z.object({ items: z.array(personSummarySchema) });

export interface PedigreeNode {
  person: PersonSummary;
  father: PedigreeNode | null;
  mother: PedigreeNode | null;
}
export const pedigreeSchema: z.ZodType<PedigreeNode> = z.lazy(() =>
  z.object({ person: personSummarySchema, father: pedigreeSchema.nullable(), mother: pedigreeSchema.nullable() }),
);

export const kinshipQuerySchema = z.object({ from: id, to: id });
export const kinshipSchema = z.object({
  from: personSummarySchema,
  to: personSummarySchema,
  /** “João é bisneto de Valério”. Nulo quando não há ligação no acervo. */
  sentence: z.string().nullable(),
  ancestors: z.array(personSummarySchema),
  /** Do ancestral comum até cada ponta, sem repetir o ancestral. */
  fromPath: z.array(personSummarySchema),
  toPath: z.array(personSummarySchema),
});
export type Kinship = z.infer<typeof kinshipSchema>;

export const anniversariesSchema = z.object({
  items: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      lifespan: z.string(),
      /** Nulo quando a pessoa só está no site da ADVC. */
      person: personSummarySchema.nullable(),
      day: z.number(),
      kind: z.enum(['nascimento', 'falecimento']),
      year: z.number(),
    }),
  ),
  /** Os dias do mês que têm alguém. */
  days: z.array(z.number()),
  next: z.string().nullable(),
});
export type Anniversary = z.infer<typeof anniversariesSchema>['items'][number];
export const anniversaryQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  day: z.coerce.number().int().min(1).max(31).optional(),
  cursor: z.string().regex(/^\d{4}-\d{2}-\d{2}_(nascimento|falecimento)_\d{1,9}$/).optional(),
});
export type AnniversaryQuery = z.infer<typeof anniversaryQuerySchema>;

export const recordQuerySchema = z.object({
  q: z.string().trim().max(80).default(''),
  place: z.string().trim().max(80).default(''),
  cursor: id.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export const recordListSchema = z.object({
  items: z.array(recordSummarySchema.extend({ excerpt: z.string().nullable() })),
  places: z.array(z.string()),
  nextCursor: z.number().nullable(),
});
export const recordDetailSchema = recordSummarySchema.extend({
  transcription: z.string(),
  source: z.string(),
  people: z.array(z.object({ role: z.string(), person: personSummarySchema })),
});

// ---------- Envios ----------

const isRealDate = (value: string): boolean => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};
const year = z.string().regex(/^1[5-9]\d\d$|^20\d\d$/, 'Digite o ano com 4 números, como 1890.');

export const partialDateSchema = z.discriminatedUnion('precision', [
  z.object({
    precision: z.literal('exata'),
    value: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Digite dia, mês e ano.').refine(isRealDate, 'Esta data não existe.'),
  }),
  z.object({ precision: z.literal('ano'), value: year }),
  z.object({ precision: z.literal('cerca'), value: year }),
  z.object({ precision: z.literal('desconhecida'), value: z.literal('') }),
]);
export type PartialDate = z.infer<typeof partialDateSchema>;
export const UNKNOWN_DATE: PartialDate = { precision: 'desconhecida', value: '' };
const familySearchId = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^$|^[A-Z0-9]{4}-[A-Z0-9]{3,4}$/, 'O código tem este formato: LJRP-L7R.');

const personName = z.string().trim().min(3, 'Digite o nome completo.').max(120);
const shortText = z.string().trim().max(160);

const contactSchema = z.object({
  name: personName,
  email: z.email('Confira o e-mail. Exemplo: nome@email.com'),
  phone: z.string().trim().max(30),
});
const consent = z.literal(true, 'Marque esta opção para enviar.');

export const PHOTO_MAX_CHARS = 2_800_000;

export const RELATIONS = {
  filho: 'Filho ou filha',
  conjuge: 'Marido ou esposa',
  pai: 'Pai',
  mae: 'Mãe',
  irmao: 'Irmão ou irmã',
} as const;

export const familySubmissionSchema = z.object({
  kind: z.literal('familia'),
  relatedPersonId: id,
  relation: z.enum(['filho', 'conjuge', 'pai', 'mae', 'irmao']),
  person: z.object({
    name: personName,
    sex: z.enum(['M', 'F'], 'Escolha uma opção.'),
    living: z.boolean(),
    birth: partialDateSchema,
    birthPlace: shortText,
    death: partialDateSchema,
    deathPlace: shortText,
    occupation: shortText,
    // Daqui para baixo, campos da ficha em Word da ADVC. Têm valor padrão porque são opcionais.
    nickname: shortText.default(''),
    marriedName: shortText.default(''),
    baptism: partialDateSchema.default(UNKNOWN_DATE),
    baptismPlace: shortText.default(''),
    burial: partialDateSchema.default(UNKNOWN_DATE),
    burialPlace: shortText.default(''),
    familySearchId: familySearchId.default(''),
    notes: z.string().trim().max(2000).default(''),
  }),
  spouseName: shortText,
  marriage: partialDateSchema.default(UNKNOWN_DATE),
  marriagePlace: shortText.default(''),
  ending: z.enum(['', 'separacao', 'divorcio']).default(''),
  endingDate: partialDateSchema.default(UNKNOWN_DATE),
  children: z.array(z.object({ name: personName, sex: z.enum(['', 'M', 'F']).default(''), birth: partialDateSchema })).max(25),
  source: z.string().trim().max(1000),
  /** JPEG em data URL, já reduzido no aparelho. */
  photo: z.string().startsWith('data:image/jpeg;base64,').max(PHOTO_MAX_CHARS).nullable(),
  contact: contactSchema,
  consent,
});

export const CORRECTION_FIELDS = {
  nome: 'Nome',
  nascimento: 'Nascimento',
  falecimento: 'Falecimento',
  pais: 'Pai ou mãe',
  casamento: 'Casamento',
  filhos: 'Filhos',
  profissao: 'Profissão',
  outro: 'Outro assunto',
} as const;

export const correctionSubmissionSchema = z.object({
  kind: z.literal('correcao'),
  personId: id,
  field: z.enum(['nome', 'nascimento', 'falecimento', 'pais', 'casamento', 'filhos', 'profissao', 'outro']),
  suggestion: z.string().trim().min(3, 'Escreva a informação correta.').max(1000),
  source: z.string().trim().max(1000),
  contact: contactSchema,
  consent,
});

export const membershipSubmissionSchema = z.object({
  kind: z.literal('associacao'),
  city: z.string().trim().min(2, 'Digite a cidade.').max(80),
  state: z.string().trim().min(2, 'Digite o estado ou país.').max(40),
  family: z.string().trim().max(1000).default(''),
  relatedPersonId: id.nullable(),
  contact: contactSchema,
  consent,
});

export const CONTACT_SUBJECTS = {
  duvida: 'Dúvida',
  pesquisa: 'Pesquisa da família',
  patrocinio: 'Patrocinar o site',
  outro: 'Outro assunto',
} as const;

export const contactSubmissionSchema = z.object({
  kind: z.literal('contato'),
  subject: z.enum(['duvida', 'pesquisa', 'patrocinio', 'outro'], 'Escolha o assunto.'),
  message: z.string().trim().min(10, 'Escreva sua mensagem.').max(2000),
  contact: contactSchema,
  consent,
});

export const submissionSchema = z.discriminatedUnion('kind', [
  familySubmissionSchema,
  correctionSubmissionSchema,
  membershipSubmissionSchema,
  contactSubmissionSchema,
]);
export type Submission = z.infer<typeof submissionSchema>;
export type FamilySubmission = z.infer<typeof familySubmissionSchema>;

export const submissionReceiptSchema = z.object({ protocol: z.string(), warnings: z.array(z.string()) });

// ---------- Painel: envios ----------

export const SUBMISSION_STATUS = { novo: 'Novos', andamento: 'Em andamento', resolvido: 'Resolvidos' } as const;
export const SUBMISSION_KINDS = { familia: 'Família nova', correcao: 'Correção', associacao: 'Associação', contato: 'Contato' } as const;
const submissionStatus = z.enum(['novo', 'andamento', 'resolvido']);
export type SubmissionStatus = z.infer<typeof submissionStatus>;

const submissionKind = z.enum(['familia', 'correcao', 'associacao', 'contato']);
export type SubmissionKind = z.infer<typeof submissionKind>;
/** Depois destes dias sem resposta, o envio aparece como atrasado. */
export const LATE_DAYS = 7;

export const inboxQuerySchema = z.object({
  status: submissionStatus.default('novo'),
  kind: submissionKind.optional(),
  q: z.string().trim().max(80).default(''),
  cursor: z.uuid().optional(),
});
export type InboxQuery = z.infer<typeof inboxQuerySchema>;
export const sheetQuerySchema = z.object({ kind: submissionKind });
export const submissionChangeSchema = z.object({ status: submissionStatus, note: z.string().trim().max(2000) }).partial();
const inboxItemSchema = z.object({
  id: z.string(),
  protocol: z.string(),
  kind: submissionKind,
  status: submissionStatus,
  name: z.string(),
  createdAt: z.string(),
});
export const inboxSchema = z.object({
  /** `gist` diz em uma linha o que o envio pede. */
  items: z.array(inboxItemSchema.extend({ gist: z.string(), warnings: z.number(), hasPhoto: z.boolean() })),
  next: z.string().nullable(),
});
export const inboxSummarySchema = z.object({
  counts: z.object({ novo: z.number(), andamento: z.number(), resolvido: z.number() }),
  late: z.number(),
  /** Só os novos, a partir do tipo que espera há mais tempo. */
  kinds: z.array(z.object({ kind: submissionKind, count: z.number(), oldest: z.string() })),
});
export type InboxSummary = z.infer<typeof inboxSummarySchema>;

const action = z.enum(['novo', 'andamento', 'resolvido', 'anotacao', 'apagado', 'texto-publicado', 'texto-de-fabrica', 'arquivo-enviado', 'arquivo-mudado', 'arquivo-apagado', 'planilha-baixada']);
export type Action = z.infer<typeof action>;
export const activityQuerySchema = z.object({ cursor: id.optional() });
export const activitySchema = z.object({
  items: z.array(z.object({ id: z.number(), action, subject: z.string(), submissionId: z.string().nullable(), createdAt: z.string() })),
  next: z.number().nullable(),
});
export const inboxDetailSchema = inboxItemSchema.omit({ name: true }).extend({
  contact: z.object({ name: z.string(), email: z.string(), phone: z.string() }),
  lines: z.array(z.object({ label: z.string(), value: z.string() })),
  warnings: z.array(z.string()),
  /** `now` é o que o site mostra hoje sobre a pessoa, com a mesma proteção de quem está vivo. */
  person: z
    .object({ id: z.number(), name: z.string(), living: z.boolean(), now: z.array(z.object({ field: z.string(), label: z.string(), value: z.string() })) })
    .nullable(),
  /** O campo que a correção quer mudar, uma chave de `CORRECTION_FIELDS`. Vazio nos outros tipos. */
  field: z.string(),
  similar: z.array(personSummarySchema),
  others: z.array(inboxItemSchema),
  history: z.array(z.object({ id: z.number(), action, createdAt: z.string() })),
  /** O envio novo mais antigo, fora este. */
  next: z.string().nullable(),
  hasPhoto: z.boolean(),
  note: z.string(),
});
export type InboxDetail = z.infer<typeof inboxDetailSchema>;

// ---------- Lugares ----------

export const placesQuerySchema = z.object({
  q: z.string().trim().max(80).default(''),
  limit: z.coerce.number().int().min(1).max(100).default(60),
});
export const placesSchema = z.object({
  items: z.array(z.object({ name: z.string(), people: z.number() })),
  /** Quantos lugares combinam com a busca, além dos que vieram na lista. */
  total: z.number(),
});

export const mapQuerySchema = z.object({ person: id.optional() });
export const mapSchema = z.object({
  points: z.array(z.object({ key: z.string(), name: z.string(), lat: z.number(), lon: z.number(), people: z.number(), since: z.number().nullable() })),
  /** Do nascimento à morte da mesma pessoa, ou do nascimento do pai ou da mãe ao do filho. */
  routes: z.array(z.object({ from: z.string(), to: z.string(), people: z.number() })),
  missing: z.number(),
});
export type FamilyMap = z.infer<typeof mapSchema>;

// ---------- Painel: auditoria do acervo ----------

export const auditSchema = z.object({
  types: z.array(z.object({ name: z.string(), total: z.number(), fields: z.array(z.object({ label: z.string(), filled: z.number(), of: z.number() })) })),
  checks: z.array(z.object({ label: z.string(), help: z.string(), count: z.number(), examples: z.array(z.object({ name: z.string(), path: z.string() })) })),
});

// ---------- Arquivos ----------

export const FILE_MAX_BYTES = 60 * 1024 * 1024;
export const FILE_TYPES = ['pdf', 'doc', 'docx', 'docm', 'dotx', 'xls', 'xlsx', 'odt', 'ods', 'jpg', 'png', 'zip'] as const;

export const fileUploadSchema = z.object({
  title: z.string().trim().min(3, 'Digite o título.').max(160),
  description: z.string().trim().max(400).default(''),
  fileName: z.string().trim().min(3).max(200),
});
export const fileChangeSchema = z
  .object({ published: z.boolean(), title: fileUploadSchema.shape.title, description: z.string().trim().max(400) })
  .partial();
export type FileChange = z.infer<typeof fileChangeSchema>;
export const libraryFileSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  /** Extensão em minúsculas, como `pdf`. */
  type: z.string(),
  size: z.number(),
  href: z.string(),
  published: z.boolean(),
  createdAt: z.string(),
});
export type LibraryFile = z.infer<typeof libraryFileSchema>;
export const libraryListSchema = z.object({ items: z.array(libraryFileSchema) });

export const loginSchema = z.object({ key: z.string().min(1, 'Digite a chave.').max(200) });
export const sessionSchema = z.object({ volunteer: z.boolean() });
export const doneSchema = z.object({ done: z.literal(true) });

export const errorSchema = z.object({
  error: z.object({
    code: z.enum(['VALIDATION_FAILED', 'NOT_FOUND', 'IMPOSSIBLE_DATES', 'RATE_LIMITED', 'ACCESS_DENIED', 'INTERNAL']),
    message: z.string(),
  }),
});
export type ErrorCode = z.infer<typeof errorSchema>['error']['code'];
