import { z } from 'zod';
import {
  activitySchema,
  anniversariesSchema,
  auditSchema,
  doneSchema,
  errorSchema,
  inboxDetailSchema,
  inboxSchema,
  inboxSummarySchema,
  kinshipSchema,
  libraryFileSchema,
  libraryListSchema,
  pedigreeSchema,
  peopleListSchema,
  mapSchema,
  personDetailSchema,
  placesSchema,
  recordDetailSchema,
  recordListSchema,
  searchResultSchema,
  sessionSchema,
  submissionReceiptSchema,
  type ErrorCode,
  type FileChange,
  type Submission,
  type SubmissionKind,
  type SubmissionStatus,
} from '../../shared/contracts';
import { bookIndexSchema, type AnyContent, type LightSection, type SectionId, type Texts } from '../../shared/texts';

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** O que dizer quando uma ação falha. */
export const messageOf = (error: Error): string => (error instanceof ApiError ? error.message : 'Não deu certo. Confira sua internet e tente de novo.');

async function call<T extends z.ZodType>(path: string, schema: T, init?: RequestInit): Promise<z.output<T>> {
  const response = await fetch(`/v1/${path}`, init);
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return schema.parse(body);
  const failure = errorSchema.safeParse(body);
  if (failure.success) throw new ApiError(failure.data.error.code, failure.data.error.message);
  throw new Error('Sem resposta do servidor.');
}

function params(values: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== '') query.set(key, String(value));
  return query.toString();
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  search: (q: string, field: string, cursor?: number, limit?: number) =>
    call(`people?${params({ q, field, cursor, limit })}`, searchResultSchema),
  similar: (name: string) => call(`people/similar?${params({ name })}`, peopleListSchema),
  person: (id: number) => call(`people/${id}`, personDetailSchema),
  children: (id: number) => call(`people/${id}/children`, peopleListSchema),
  pedigree: (id: number) => call(`people/${id}/pedigree`, pedigreeSchema),
  kinship: (from: number, to: number) => call(`kinship?${params({ from, to })}`, kinshipSchema),
  anniversaries: (month: number, day?: number, cursor?: string) => call(`anniversaries?${params({ month, day, cursor })}`, anniversariesSchema),
  records: (q: string, place: string, cursor?: number) =>
    call(`records?${params({ q, place, cursor })}`, recordListSchema),
  record: (id: number) => call(`records/${id}`, recordDetailSchema),
  places: (q: string) => call(`places?${params({ q })}`, placesSchema),
  map: (person: number | undefined) => call(`places/map?${params({ person })}`, mapSchema),
  audit: () => call('audit', auditSchema),
  submit: (submission: Submission) => call('submissions', submissionReceiptSchema, json('POST', submission)),
  files: () => call('files', libraryListSchema),
  upload: ({ file, title, description }: { file: File; title: string; description: string }) =>
    call(`files?${params({ title, description, fileName: file.name })}`, libraryFileSchema, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: file,
    }),
  changeFile: ({ id, ...change }: FileChange & { id: number }) => call(`files/${id}`, libraryFileSchema, json('PATCH', change)),
  removeFile: (id: number) => call(`files/${id}`, doneSchema, { method: 'DELETE' }),
  inbox: (query: { status: SubmissionStatus; kind: SubmissionKind | undefined; q: string; cursor: string }) => call(`inbox?${params(query)}`, inboxSchema),
  inboxSummary: () => call('inbox/summary', inboxSummarySchema),
  activity: (cursor: number) => call(`inbox/activity?${params({ cursor: cursor || undefined })}`, activitySchema),
  submission: (id: string) => call(`inbox/${id}`, inboxDetailSchema),
  changeSubmission: ({ id, ...change }: { id: string; status?: SubmissionStatus; note?: string }) => call(`inbox/${id}`, doneSchema, json('PATCH', change)),
  removeSubmission: (id: string) => call(`inbox/${id}`, doneSchema, { method: 'DELETE' }),
  text: (id: SectionId) => call(`texts/${id}`, z.object({ fields: z.record(z.string(), z.string()), items: z.array(z.record(z.string(), z.string())) })),
  book: async (): Promise<Texts['livro']> => {
    const book = await api.text('livro');
    // O servidor já conferiu os campos com `contentSchema`.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return book as Texts['livro'];
  },
  bookIndex: () => call('texts/livro/indice', bookIndexSchema),
  texts: async (): Promise<Pick<Texts, LightSection>> => {
    const texts = await call('texts', z.record(z.string(), z.unknown()));
    // O servidor já conferiu cada seção com `contentSchema`. Repetir aqui custaria tempo na abertura do site.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return texts as unknown as Pick<Texts, LightSection>;
  },
  saveText: ({ id, content }: { id: SectionId; content: AnyContent }) => call(`texts/${id}`, doneSchema, json('PUT', content)),
  resetText: (id: SectionId) => call(`texts/${id}`, doneSchema, { method: 'DELETE' }),
  session: () => call('session', sessionSchema),
  enter: (key: string) => call('session', sessionSchema, json('POST', { key })),
  leave: () => call('session', sessionSchema, { method: 'DELETE' }),
};
