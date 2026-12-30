import type { Action, SubmissionStatus } from '../../../shared/contracts';

export const STATUS: Record<SubmissionStatus, string> = { novo: 'Novo', andamento: 'Em andamento', resolvido: 'Resolvido' };
export const ACTIONS: Record<Action, string> = {
  novo: 'Voltou para novos',
  andamento: 'Em andamento',
  resolvido: 'Resolvido',
  anotacao: 'Anotação mudada',
  apagado: 'Envio apagado',
  'texto-publicado': 'Texto publicado',
  'texto-de-fabrica': 'Texto voltou ao de fábrica',
  'arquivo-enviado': 'Arquivo enviado',
  'arquivo-mudado': 'Arquivo mudado',
  'arquivo-apagado': 'Arquivo apagado',
  'planilha-baixada': 'Planilha baixada',
};
