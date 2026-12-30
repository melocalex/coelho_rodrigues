import { useQuery } from '@tanstack/react-query';
import { api } from '../../app/api';

const EVERY_MS = 60_000;

/** Quantos envios esperam. Consulta de minuto em minuto, também com a aba atrás de outra: é o número no título que avisa. */
export const useInboxSummary = () =>
  useQuery({ queryKey: ['inbox', 'resumo'], queryFn: api.inboxSummary, staleTime: 0, refetchInterval: EVERY_MS, refetchIntervalInBackground: true });
