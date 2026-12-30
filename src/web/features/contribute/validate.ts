import type { z } from 'zod';

/** Mensagem por campo, com o caminho do contrato como chave: `person.name`, `contact.email`. */
export type Errors = Record<string, string>;

export function errorsOf(schema: z.ZodType, value: unknown): Errors {
  const result = schema.safeParse(value);
  if (result.success) return {};
  const errors: Errors = {};
  for (const issue of result.error.issues) errors[issue.path.join('.')] ??= issue.message;
  return errors;
}

/** Leva a pessoa até o primeiro campo com problema. */
export function focusFirstError(): void {
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>('[aria-invalid="true"], .field-error');
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  });
}
