import { Inject, Injectable } from '@nestjs/common';
import { LATE_DAYS, SUBMISSION_STATUS, type InboxQuery, type PersonDetail, type SubmissionKind } from '../../shared/contracts.js';
import { normalize } from '../../shared/text.js';
import { notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { PeopleService } from '../people/people.service.js';
import { contactOf, correctedField, describe, gistOf, proposedName } from './describe.js';
import { toSheet } from './sheet.js';

const PAGE = 30;
const FOUND = 60;
const SHEET_ROWS = 5000;
const FORTALEZA_MS = -3 * 60 * 60_000;
/** Dia/mês/ano à mão: o Node do contêiner só conhece o formato americano. O Piauí não tem horário de verão. */
const localTime = (date: Date): string =>
  new Date(date.getTime() + FORTALEZA_MS).toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+:\d+).*$/, '$3/$2/$1 $4');
const DAY_MS = 86_400_000;
const rowSelect = { id: true, protocol: true, kind: true, status: true, payload: true, personId: true, warnings: true, createdAt: true } as const;

@Injectable()
export class InboxService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PeopleService) private readonly people: PeopleService,
  ) {}

  /** O que espera resposta: por tipo, com o mais antigo. A tela consulta de minuto em minuto. */
  async summary() {
    const waiting = { in: ['novo', 'andamento'] as ('novo' | 'andamento')[] };
    const [groups, late] = await Promise.all([
      this.prisma.submission.groupBy({ by: ['kind', 'status'], _count: true, _min: { createdAt: true } }),
      this.prisma.submission.count({ where: { status: waiting, createdAt: { lt: new Date(Date.now() - LATE_DAYS * DAY_MS) } } }),
    ]);
    const total = (status: string): number => groups.filter((group) => group.status === status).reduce((sum, group) => sum + group._count, 0);
    return {
      counts: { novo: total('novo'), andamento: total('andamento'), resolvido: total('resolvido') },
      late,
      kinds: groups
        .filter((group) => group.status === 'novo')
        // Os nomes `_count` e `_min` são do Prisma.
        // oxlint-disable-next-line no-underscore-dangle
        .map((group) => ({ kind: group.kind, count: group._count, oldest: (group._min.createdAt ?? new Date()).toISOString() }))
        .toSorted((a, b) => a.oldest.localeCompare(b.oldest)),
    };
  }

  /** A fila começa pelo mais antigo, para ninguém ficar esquecido. O que já foi resolvido começa pelo mais novo. */
  async list({ status, kind, q, cursor }: InboxQuery) {
    const order = status === 'resolvido' || q ? 'desc' : 'asc';
    const rows = await this.prisma.submission.findMany({
      // A busca olha todas as situações: quem procura um protocolo não sabe em qual ele está.
      where: { ...(q ? { id: { in: await this.matching(q) } } : { status }), ...(kind && { kind }) },
      orderBy: [{ createdAt: order }, { id: 'asc' }],
      take: PAGE + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      select: rowSelect,
    });
    const page = rows.slice(0, PAGE);
    const ids = page.map((row) => row.id);
    const [people, photos] = await Promise.all([
      this.prisma.person.findMany({ where: { id: { in: page.flatMap((row) => row.personId ?? []) } }, select: { id: true, name: true } }),
      this.prisma.submission.findMany({ where: { id: { in: ids }, photo: { not: null } }, select: { id: true } }),
    ]);
    const names = new Map(people.map((person) => [person.id, person.name]));
    const withPhoto = new Set(photos.map((photo) => photo.id));
    return {
      items: page.map(({ payload, personId, warnings, createdAt, ...row }) => ({
        ...row,
        name: contactOf(payload).name,
        gist: gistOf(payload, personId === null ? '' : (names.get(personId) ?? '')),
        warnings: warnings.length,
        hasPhoto: withPhoto.has(row.id),
        createdAt: createdAt.toISOString(),
      })),
      next: rows.length > PAGE ? (page.at(-1)?.id ?? null) : null,
    };
  }

  async detail(id: string) {
    const row = await this.prisma.submission.findUnique({ where: { id }, omit: { photo: true } });
    if (!row) throw notFound('Este envio');
    const { payload, createdAt, personId, ...rest } = row;
    const contact = contactOf(payload);
    const name = proposedName(payload);
    const [person, withPhoto, similar, others, history, next] = await Promise.all([
      this.current(personId),
      this.prisma.submission.count({ where: { id, photo: { not: null } } }),
      name.length < 3 ? [] : this.people.similar(name),
      this.others(id, personId, contact.email),
      this.prisma.activity.findMany({ where: { submissionId: id }, orderBy: { id: 'asc' }, take: 50, select: { id: true, action: true, createdAt: true } }),
      this.prisma.submission.findFirst({ where: { status: 'novo', id: { not: id } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { id: true } }),
    ]);
    return {
      ...rest,
      createdAt: createdAt.toISOString(),
      contact,
      lines: describe(payload),
      field: correctedField(payload),
      person: person && { id: person.id, name: person.name, living: person.living, now: currentLines(person) },
      hasPhoto: withPhoto > 0,
      similar,
      others,
      history: history.map((event) => ({ ...event, createdAt: event.createdAt.toISOString() })),
      next: next?.id ?? null,
    };
  }

  /** Uma linha por envio, do mais novo para o mais antigo, com os mesmos nomes de campo do painel. */
  async sheet(kind: SubmissionKind): Promise<string> {
    const rows = await this.prisma.submission.findMany({
      where: { kind },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: SHEET_ROWS,
      select: { protocol: true, status: true, payload: true, personId: true, note: true, createdAt: true },
    });
    return toSheet(
      rows.map(({ protocol, status, payload, personId, note, createdAt }) => {
        const { name, email, phone } = contactOf(payload);
        return {
          Protocolo: protocol,
          Recebido: localTime(createdAt),
          Situação: SUBMISSION_STATUS[status],
          'Quem enviou': name,
          'E-mail': email,
          Telefone: phone,
          'Número no acervo': personId === null ? '' : String(personId),
          ...Object.fromEntries(describe(payload).map(({ label, value }) => [label, value])),
          Anotação: note,
        };
      }),
    );
  }

  async activity(cursor: number | undefined) {
    const rows = await this.prisma.activity.findMany({
      orderBy: { id: 'desc' },
      take: PAGE + 1,
      ...(cursor && { where: { id: { lt: cursor } } }),
    });
    const page = rows.slice(0, PAGE);
    return {
      items: page.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
      next: rows.length > PAGE ? (page.at(-1)?.id ?? null) : null,
    };
  }

  /** Passa pela mesma regra da página pública: o painel não abre dado de pessoa viva. Quem saiu do acervo vira `null`. */
  private async current(personId: number | null) {
    if (personId === null || (await this.prisma.person.count({ where: { id: personId } })) === 0) return null;
    return this.people.detail(personId);
  }

  /** Protocolo, nome ou e-mail. São poucos milhares de linhas: medido, não pede índice. */
  private async matching(q: string): Promise<string[]> {
    const like = `%${normalize(q).replace(/[\\%_]/g, String.raw`\$&`)}%`;
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Submission"
      WHERE lower(unaccent(concat_ws(' ', protocol, payload->'contact'->>'name', payload->'contact'->>'email'))) LIKE ${like}
      ORDER BY "createdAt" DESC LIMIT ${FOUND}`;
    return rows.map((row) => row.id);
  }

  /** Outros envios da mesma pessoa ou sobre a mesma pessoa. É assim que se acha o repetido. */
  private async others(id: string, personId: number | null, email: string) {
    const rows = await this.prisma.submission.findMany({
      where: { id: { not: id }, OR: [...(personId === null ? [] : [{ personId }]), { payload: { path: ['contact', 'email'], equals: email } }] },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, protocol: true, kind: true, status: true, createdAt: true, payload: true },
    });
    return rows.map(({ payload, createdAt, ...row }) => ({ ...row, name: contactOf(payload).name, createdAt: createdAt.toISOString() }));
  }
}

/** Como a pessoa está no acervo hoje. `field` é a chave de `CORRECTION_FIELDS`, para a tela destacar a linha em questão. */
function currentLines(person: PersonDetail) {
  const spouses = person.families.flatMap((family) => (family.spouse ? [[family.spouse.name, family.label].filter(Boolean).join(', ')] : []));
  const lines = [
    { field: 'nome', label: 'Nome', value: person.name },
    ...person.facts.map((fact) => ({ field: fact.field, label: fact.label, value: [fact.value, fact.place].filter(Boolean).join(', ') })),
    { field: 'pais', label: 'Pai e mãe', value: [person.father?.name, person.mother?.name].filter(Boolean).join(' e ') },
    { field: 'casamento', label: 'Casamento', value: spouses.join('\n') },
    { field: 'filhos', label: 'Filhos', value: person.families.flatMap((family) => family.children.map((child) => child.name)).join('\n') },
  ];
  return lines.filter((line) => line.value);
}
