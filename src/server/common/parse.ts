import type { z } from 'zod';
import { AppError } from './errors.js';

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const where = issue?.path.join('.');
  throw new AppError(400, 'VALIDATION_FAILED', `${where ? `${where}: ` : ''}${issue?.message ?? 'Pedido inválido.'}`);
}
