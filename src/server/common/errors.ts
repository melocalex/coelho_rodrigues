import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import type { ErrorCode } from '../../shared/contracts.js';

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what: string): AppError => new AppError(404, 'NOT_FOUND', `${what} não existe no acervo.`);

const HTTP_CODES: Record<number, { code: ErrorCode; message: string }> = {
  401: { code: 'ACCESS_DENIED', message: 'Sua sessão acabou. Abra o painel em outra aba, entre com a chave e tente de novo.' },
  404: { code: 'NOT_FOUND', message: 'Este endereço não existe.' },
  429: { code: 'RATE_LIMITED', message: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.' },
};

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('ErrorFilter');

  catch(error: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    if (error instanceof AppError) {
      reply.status(error.status).send({ error: { code: error.code, message: error.message } });
      return;
    }
    const status = httpStatus(error);
    if (status < 500) {
      const known = HTTP_CODES[status] ?? { code: 'VALIDATION_FAILED' as const, message: 'Pedido inválido.' };
      reply.status(status).send({ error: known });
      return;
    }
    // Só o tipo e a pilha: o corpo do pedido pode ter dado de contato.
    this.logger.error(error instanceof Error ? (error.stack ?? error.name) : 'erro desconhecido');
    reply.status(500).send({ error: { code: 'INTERNAL', message: 'Algo falhou do nosso lado. Tente de novo.' } });
  }
}

/** O Fastify lança erros próprios (corpo grande demais, JSON inválido) com `statusCode`. */
function httpStatus(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();
  if (error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number') return error.statusCode;
  return 500;
}
