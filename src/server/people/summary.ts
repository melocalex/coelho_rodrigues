import type { PersonSummary } from '../../shared/contracts.js';
import type { Prisma } from '../generated/prisma/client.js';

export const summarySelect = {
  id: true,
  name: true,
  nickname: true,
  sex: true,
  living: true,
  sample: true,
  birthDate: true,
  birthYear: true,
  birthLabel: true,
  birthPlace: true,
  deathDate: true,
  deathYear: true,
  deathLabel: true,
  _count: { select: { childrenAsFather: true, childrenAsMother: true } },
} satisfies Prisma.PersonSelect;

export type SummaryRow = Prisma.PersonGetPayload<{ select: typeof summarySelect }>;

/** “1680” pede “em”; “entre 1745 e 1746” e “cerca de 1630” não. */
const when = (date: string): string => (/^\d/.test(date) ? `em ${date}` : date);

function lifespan(row: SummaryRow): string | null {
  const birth = row.birthLabel ?? row.birthYear?.toString();
  const death = row.deathLabel ?? row.deathYear?.toString();
  if (birth && death) return `${birth} – ${death}`;
  if (birth) return `nasceu ${when(birth)}`;
  return death ? `faleceu ${when(death)}` : null;
}

/** Única porta de saída de uma pessoa. É aqui que os dados de quem está vivo ficam ocultos. */
export function toSummary(row: SummaryRow): PersonSummary {
  return {
    id: row.id,
    name: row.name,
    nickname: row.nickname,
    sex: row.sex,
    living: row.living,
    sample: row.sample,
    lifespan: row.living ? null : lifespan(row),
    birthYear: row.living ? null : row.birthYear,
    birthPlace: row.living ? null : row.birthPlace,
    childCount: row._count.childrenAsFather + row._count.childrenAsMother,
  };
}

/**
 * Ordem entre irmãos: a ordem do acervo, depois o ano, depois o número.
 * Quem está vivo vem no fim, por nome: a posição entre irmãos revelaria a idade.
 */
export const siblingOrder = [
  { living: 'asc' },
  { birthOrder: { sort: 'asc', nulls: 'last' } },
  { birthYear: { sort: 'asc', nulls: 'last' } },
  { id: 'asc' },
] satisfies Prisma.PersonOrderByWithRelationInput[];

export function hideLivingOrder<T extends { living: boolean; name: string }>(rows: T[]): T[] {
  const living = rows.filter((row) => row.living).toSorted((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return [...rows.filter((row) => !row.living), ...living];
}

/** Registro ligado a alguém vivo não aparece em lugar nenhum: o texto traria data e lugar dessa pessoa. */
export const noLivingPeople = { people: { none: { person: { living: true } } } } as const;
