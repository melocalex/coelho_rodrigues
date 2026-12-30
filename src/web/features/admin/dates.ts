import { LATE_DAYS } from '../../../shared/contracts';

const DAY_MS = 86_400_000;
export const dayAndTime = (iso: string): string => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const daysSince = (iso: string): number => Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS);
export const isLate = (iso: string): boolean => daysSince(iso) >= LATE_DAYS;
export function waiting(iso: string): string {
  const days = daysSince(iso);
  if (days < 1) return 'chegou hoje';
  return days === 1 ? 'espera há 1 dia' : `espera há ${days} dias`;
}
