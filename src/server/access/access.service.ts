import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { Injectable } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

/*
 * Modelo de ameaça do painel dos voluntários.
 * O que a chave abre: nome, e-mail, telefone e foto de quem enviou formulários; a exclusão deles; os arquivos
 * públicos; os textos do site; e a planilha, que leva todos os contatos de uma vez. A saída dela fica no histórico. O quadro de doações fica de fora. Ainda assim, quem tem
 * a chave pode escrever um pedido falso em outra seção: trocar a chave e voltar ao texto de fábrica resolvem.
 * - Adivinhar a chave: ela é sorteada na instalação (144 bits) e a entrada aceita poucas tentativas por minuto.
 * - Roubar a sessão pela tela: o cookie é HttpOnly e nunca contém a chave.
 * - Usar a sessão a partir de outro site: SameSite=Strict, e as rotas de escrita exigem tipos que o navegador
 *   não envia para outra origem sem permissão.
 * - Sessão esquecida: vale 8 horas. Trocar a chave derruba todas.
 * - Texto malicioso: a tela nunca interpreta HTML, e link salvo no painel só pode ser https.
 * - Limite aceito: há uma chave só. O histórico diz o que mudou e quando, mas não quem. Contas pessoais exigem outra etapa.
 * - Dado de pessoa viva: o painel mostra o acervo com a mesma proteção do site. O histórico não guarda nome nem contato.
 *   A auditoria mostra só o nome, mas o título da verificação pode sugerir a idade de alguém vivo. Aceito: só voluntário vê.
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
