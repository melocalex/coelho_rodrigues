import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

/*
 * Modelo de ameaça da área dos voluntários.
 * - Adivinhar a chave: ela é sorteada na instalação (144 bits) e a entrada aceita poucas tentativas por minuto.
 * - Roubar a sessão pela tela: o cookie é HttpOnly e nunca contém a chave.
 * - Usar a sessão a partir de outro site: SameSite=Strict, e as rotas de escrita exigem tipos que o navegador
 *   não envia para outra origem sem permissão.
 * - Sessão esquecida: vale 8 horas. Trocar a chave derruba todas.
 * - Limite aceito: há uma chave só, sem nome de quem entrou. Contas pessoais exigem outra etapa.
 */
const SESSION_MS = 8 * 60 * 60_000;
const COOKIE = 'voluntario';
export const MIN_KEY_LENGTH = 20;

const digest = (text: string): Buffer => createHash('sha256').update(text).digest();
const same = (a: string, b: string): boolean => timingSafeEqual(digest(a), digest(b));

@Injectable()
export class AccessService {
  /** Sem chave, ou com chave curta, a área fica fechada. */
  private readonly key = readKey();

  matches(attempt: string): boolean {
    return this.key !== null && same(attempt, this.key);
  }

  cookie(request: FastifyRequest): string {
    const expires = String(Date.now() + SESSION_MS);
    return this.write(`${expires}.${this.sign(expires)}`, SESSION_MS / 1000, request);
  }

  clear(request: FastifyRequest): string {
    return this.write('', 0, request);
  }

  isVolunteer(request: FastifyRequest): boolean {
    if (this.key === null) return false;
    const value = (request.headers.cookie ?? '')
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1);
    const [expires, signature] = value?.split('.') ?? [];
    if (!expires || !signature || !same(signature, this.sign(expires))) return false;
    return Number(expires) > Date.now();
  }

  private sign(expires: string): string {
    return createHmac('sha256', digest(`sessao:${this.key}`)).update(expires).digest('hex');
  }

  private write(value: string, seconds: number, request: FastifyRequest): string {
    const secure = request.protocol === 'https' ? '; Secure' : '';
    return `${COOKIE}=${value}; Path=/v1; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure}`;
  }
}

function readKey(): string | null {
  const file = process.env.ACCESS_KEY_FILE;
  const key = (process.env.ACCESS_KEY ?? (file && existsSync(file) ? readFileSync(file, 'utf8') : '')).trim();
  return key.length >= MIN_KEY_LENGTH ? key : null;
}
