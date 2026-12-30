import { Inject, Injectable } from '@nestjs/common';
import type { z } from 'zod';
import {
  ROOT_PERSON_ID,
  type Evidence,
  type PersonDetail,
  type PersonSummary,
  type searchQuerySchema,
} from '../../shared/contracts.js';
import { normalize } from '../../shared/text.js';
import { notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AncestryService, pathDown } from './ancestry.service.js';
import { hideLivingOrder, noLivingPeople, siblingOrder, summarySelect, toSummary } from './summary.js';

type SearchQuery = z.output<typeof searchQuerySchema>;

const detailInclude = {
  _count: summarySelect._count,
  father: { select: summarySelect },
  mother: { select: summarySelect },
  evidence: { orderBy: { id: 'asc' } },
  records: { where: { record: noLivingPeople }, include: { record: true }, orderBy: { record: { year: 'asc' } } },
  unionsA: { include: { b: { select: summarySelect } } },
  unionsB: { include: { a: { select: summarySelect } } },
} satisfies Prisma.PersonInclude;
type DetailRow = Prisma.PersonGetPayload<{ include: typeof detailInclude }>;

@Injectable()
export class PeopleService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AncestryService) private readonly ancestry: AncestryService,
  ) {}

  async search(query: SearchQuery): Promise<{ items: PersonSummary[]; nextCursor: number | null }> {
    const rows = await this.prisma.person.findMany({
      where: searchWhere(query),
      select: summarySelect,
      orderBy: [{ searchName: 'asc' }, { id: 'asc' }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });
    const page = rows.slice(0, query.limit);
    return { items: page.map(toSummary), nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null };
  }

  /** Quem já está no acervo com nome parecido, para evitar cadastro repetido. */
  async similar(name: string): Promise<PersonSummary[]> {
    const target = normalize(name);
    const found = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT id FROM "Person"
      WHERE similarity("searchName", ${target}) > 0.55
      ORDER BY similarity("searchName", ${target}) DESC, id LIMIT 3`;
    const people = await this.ancestry.summaries(found.map((row) => row.id));
    return found.flatMap((row) => people.get(row.id) ?? []);
  }

  async children(personId: number): Promise<PersonSummary[]> {
    const rows = await this.prisma.person.findMany({
      where: { OR: [{ fatherId: personId }, { motherId: personId }] },
      select: summarySelect,
      orderBy: siblingOrder,
      take: 60,
    });
    return hideLivingOrder(rows).map(toSummary);
  }

  /** Datas do mês, só de quem já faleceu. */
  async anniversaries(month: number) {
    const like = `-${String(month).padStart(2, '0')}-`;
    const rows = await this.prisma.person.findMany({
      where: { living: false, OR: [{ birthDate: { contains: like } }, { deathDate: { contains: like } }] },
      select: summarySelect,
      take: 100,
    });
    const items = rows.flatMap((row) =>
      (['nascimento', 'falecimento'] as const).flatMap((kind) => {
        const date = kind === 'nascimento' ? row.birthDate : row.deathDate;
        if (!date?.includes(like)) return [];
        return [{ person: toSummary(row), kind, day: Number(date.slice(8)), year: Number(date.slice(0, 4)) }];
      }),
    );
    return { items: items.toSorted((a, b) => a.day - b.day || a.year - b.year) };
  }

  async detail(personId: number): Promise<PersonDetail> {
    const row = await this.prisma.person.findUnique({ where: { id: personId }, include: detailInclude });
    if (!row) throw notFound('Esta pessoa');
    const [siblings, families, steps] = await Promise.all([
      this.siblings(row),
      this.families(row),
      this.ancestry.ancestorsOf(personId),
    ]);
    const lineageIds = steps.has(ROOT_PERSON_ID) ? pathDown(steps, ROOT_PERSON_ID) : [];
    const lineage = await this.ancestry.summaries(lineageIds);
    return {
      ...toSummary(row),
      familySearchId: row.living ? null : row.familySearchId,
      notes: row.living ? null : row.notes,
      facts: row.living ? [] : facts(row),
      father: row.father && toSummary(row.father),
      mother: row.mother && toSummary(row.mother),
      siblings,
      families,
      lineage: lineageIds.flatMap((id) => lineage.get(id) ?? []),
      hints: row.living ? [] : hints(row),
      records: (row.living ? [] : row.records).map(({ role, record }) => ({
        role,
        id: record.id,
        title: record.title,
        kind: record.kind,
        year: record.year,
        place: record.place,
        summary: record.summary,
      })),
    };
  }

  private async siblings(row: DetailRow): Promise<PersonSummary[]> {
    const parents: Prisma.PersonWhereInput[] = [];
    if (row.fatherId) parents.push({ fatherId: row.fatherId });
    if (row.motherId) parents.push({ motherId: row.motherId });
    if (parents.length === 0) return [];
    const rows = await this.prisma.person.findMany({
      where: { id: { not: row.id }, OR: parents },
      select: summarySelect,
      orderBy: siblingOrder,
      take: 60,
    });
    return hideLivingOrder(rows).map(toSummary);
  }

  /** Uma família por cônjuge, com os filhos daquele casal. */
  private async families(row: DetailRow): Promise<PersonDetail['families']> {
    const children = await this.prisma.person.findMany({
      where: { OR: [{ fatherId: row.id }, { motherId: row.id }] },
      select: { ...summarySelect, fatherId: true, motherId: true },
      orderBy: siblingOrder,
      take: 60,
    });
    const groups = new Map<number | null, PersonDetail['families'][number]>();
    const unions = [
      ...row.unionsA.map((union) => ({ union, spouse: union.b })),
      ...row.unionsB.map((union) => ({ union, spouse: union.a })),
    ];
    for (const { union, spouse } of unions) {
      const hidden = row.living || spouse.living;
      const label = [union.label, union.place].filter(Boolean).join(', ');
      groups.set(spouse.id, { spouse: toSummary(spouse), label: hidden ? null : label || null, children: [] });
    }
    for (const child of hideLivingOrder(children)) {
      const otherId = child.fatherId === row.id ? child.motherId : child.fatherId;
      const key = groups.has(otherId) ? otherId : null;
      const group = groups.get(key) ?? { spouse: null, label: null, children: [] };
      group.children.push(toSummary(child));
      groups.set(key, group);
    }
    return [...groups.values()];
  }
}

function searchWhere({ q, field }: SearchQuery): Prisma.PersonWhereInput {
  if (field === 'nome') {
    // Número que não cabe em `int4` não existe no acervo; vira busca por nome e não acha ninguém.
    if (/^#?\d{1,9}$/.test(q)) return { id: Number(q.replace('#', '')) };
    return { AND: normalize(q).split(' ').map((word) => ({ searchName: { contains: word } })) };
  }
  // Fora do nome, a busca ignora quem está vivo: achar alguém pelo lugar já revelaria o lugar.
  const contains = { contains: q, mode: 'insensitive' as const };
  if (field === 'lugar') return { living: false, searchPlace: { contains: normalize(q) } };
  if (field === 'profissao') return { living: false, occupation: contains };
  return { living: false, familySearchId: { equals: q, mode: 'insensitive' } };
}

function formatDate(date: string | null): string | null {
  return date && date.split('-').toReversed().join('/');
}

function facts(row: DetailRow): PersonDetail['facts'] {
  const all = [
    {
      field: 'nascimento',
      label: 'Nascimento',
      value: formatDate(row.birthDate) ?? row.birthLabel ?? row.birthYear?.toString() ?? null,
      place: row.birthPlace,
    },
    {
      field: 'falecimento',
      label: 'Falecimento',
      value: formatDate(row.deathDate) ?? row.deathLabel ?? row.deathYear?.toString() ?? null,
      place: row.deathPlace,
    },
    { field: 'pais', label: 'Pais', value: null, place: null },
    { field: 'casamento', label: 'Casamento', value: null, place: null },
    { field: 'profissao', label: 'Ocupação', value: row.occupation, place: null },
  ];
  // A data do casamento também é do cônjuge: se ele está vivo, ela não sai.
  const spouseLives = row.unionsA.some((union) => union.b.living) || row.unionsB.some((union) => union.a.living);
  return all
    .filter((fact) => fact.field !== 'casamento' || !spouseLives)
    .map((fact) => ({ ...fact, evidence: evidenceFor(row, fact.field) }))
    .filter((fact) => fact.value || fact.place || fact.evidence.length > 0);
}

function evidenceFor(row: DetailRow, field: string): Evidence[] {
  return row.evidence
    .filter((item) => item.field === field)
    .map(({ value, source, confidence, note }) => ({ value, source, confidence, note }));
}

function hints(row: DetailRow): PersonDetail['hints'] {
  const first = row.name.split(' ')[0];
  const born = row.sex === 'F' ? 'nascida' : 'nascido';
  const missing: [boolean, string, string][] = [
    row.birthPlace
      ? [!row.birthDate, 'nascimento', `Você sabe o dia em que ${first} nasceu?`]
      : [true, 'nascimento', `Onde e quando ${first} foi ${born}?`],
    [!row.deathYear, 'falecimento', `Quando ${first} faleceu?`],
    [!row.fatherId || !row.motherId, 'pais', `Quem eram o pai e a mãe de ${first}?`],
  ];
  return missing.filter(([isMissing]) => isMissing).map(([, field, question]) => ({ field, question })).slice(0, 2);
}
