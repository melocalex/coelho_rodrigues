import { Inject, Injectable, Logger } from '@nestjs/common';
import { InboxService } from './inbox.service.js';

/** Junta os envios que chegam quase juntos em um aviso só. */
const WAIT_MS = 5000;
const TIMEOUT_MS = 8000;

/**
 * Avisa os voluntários de que há envio novo. Faz um POST de texto simples para `NOTIFY_URL`, no formato do ntfy.
 * Leva só quantidades: nome e contato nunca saem do site. O endereço funciona como senha e não vai para o log.
 */
@Injectable()
export class NoticeService {
  private readonly log = new Logger('Aviso');
  private readonly url = process.env.NOTIFY_URL ?? '';
  private timer: NodeJS.Timeout | null = null;

  constructor(@Inject(InboxService) private readonly inbox: InboxService) {}

  /** Não espera nem falha: o envio de quem usa o site já está gravado. */
  soon(): void {
    if (!this.url || this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.send().catch(() => this.log.warn('O aviso de envio novo não saiu. Confira NOTIFY_URL.'));
    }, WAIT_MS);
    this.timer.unref();
  }

  private async send(): Promise<void> {
    const { counts, late } = await this.inbox.summary();
    const text = `Site da família: ${counts.novo} ${counts.novo === 1 ? 'envio novo' : 'envios novos'} no painel.${late > 0 ? ` ${late} esperando há uma semana ou mais.` : ''}`;
    const response = await fetch(this.url, { method: 'POST', body: text, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Resposta ${response.status}`);
  }
}
