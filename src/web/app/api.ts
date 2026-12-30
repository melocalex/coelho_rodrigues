import type { z } from 'zod';
import {
  anniversariesSchema,
  doneSchema,
  errorSchema,
  kinshipSchema,
  libraryFileSchema,
  libraryListSchema,
  pedigreeSchema,
  peopleListSchema,
  personDetailSchema,
  placesSchema,
  recordDetailSchema,
  recordListSchema,
  searchResultSchema,
  sessionSchema,
  submissionReceiptSchema,
  type ErrorCode,
  type Submission,
} from '../../shared/contracts';

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}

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
  anniversaries: (month: number) => call(`anniversaries?${params({ month })}`, anniversariesSchema),
  records: (q: string, place: string, cursor?: number) =>
    call(`records?${params({ q, place, cursor })}`, recordListSchema),
  record: (id: number) => call(`records/${id}`, recordDetailSchema),
  places: (q: string) => call(`places?${params({ q })}`, placesSchema),
  submit: (submission: Submission) => call('submissions', submissionReceiptSchema, json('POST', submission)),
  files: () => call('files', libraryListSchema),
  upload: ({ file, title, description }: { file: File; title: string; description: string }) =>
    call(`files?${params({ title, description, fileName: file.name })}`, libraryFileSchema, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: file,
    }),
  publishFile: ({ id, published }: { id: number; published: boolean }) => call(`files/${id}`, libraryFileSchema, json('PATCH', { published })),
  removeFile: (id: number) => call(`files/${id}`, doneSchema, { method: 'DELETE' }),
  session: () => call('session', sessionSchema),
  enter: (key: string) => call('session', sessionSchema, json('POST', { key })),
  leave: () => call('session', sessionSchema, { method: 'DELETE' }),
};
