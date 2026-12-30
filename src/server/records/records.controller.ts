import { Controller, Get, Inject, Param, ParseIntPipe, Query } from '@nestjs/common';
import { recordQuerySchema } from '../../shared/contracts.js';
import { normalize } from '../../shared/text.js';
import { notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';
import { summarySelect, toSummary } from '../people/summary.js';

/** Registro ligado a alguém vivo não aparece: o texto traria data e lugar dessa pessoa. */
const visible = { people: { none: { person: { living: true } } } } as const;
const listSelect = { id: true, title: true, kind: true, year: true, place: true, summary: true } as const;

@Controller('v1/records')
export class RecordsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** Busca dentro do texto dos registros, não só no título. */
  @Get()
  async list(@Query() input: unknown) {
    const query = parse(recordQuerySchema, input);
    const words = normalize(query.q).split(' ').filter(Boolean);
    const [rows, places] = await Promise.all([
      this.prisma.record.findMany({
        where: {
          ...visible,
          AND: words.map((word) => ({ searchText: { contains: word } })),
          ...(query.place ? { place: query.place } : {}),
        },
        select: { ...listSelect, transcription: true },
        orderBy: [{ year: 'asc' }, { id: 'asc' }],
        take: query.limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      }),
      this.prisma.record.findMany({ where: visible, distinct: ['place'], select: { place: true }, orderBy: { place: 'asc' }, take: 50 }),
    ]);
    const page = rows.slice(0, query.limit);
    return {
      items: page.map(({ transcription, ...row }) => ({ ...row, excerpt: excerpt(transcription, words) })),
      places: places.map((row) => row.place),
      nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
    };
  }

  @Get(':id')
  async detail(@Param('id', ParseIntPipe) id: number) {
    const row = await this.prisma.record.findFirst({
      where: { id, ...visible },
      select: {
        ...listSelect,
        transcription: true,
        source: true,
        people: { select: { role: true, person: { select: summarySelect } }, orderBy: { personId: 'asc' } },
      },
    });
    if (!row) throw notFound('Este registro');
    return { ...row, people: row.people.map(({ role, person }) => ({ role, person: toSummary(person) })) };
  }
}

/** Trecho em volta da primeira palavra encontrada. */
function excerpt(text: string, words: string[]): string | null {
  const first = words[0];
  if (!first) return null;
  const tokens = text.split(/\s+/);
  const hit = tokens.findIndex((token) => normalize(token).includes(first));
  if (hit < 0) return null;
  const start = Math.max(0, hit - 8);
  const end = Math.min(tokens.length, hit + 12);
  return `${start > 0 ? '… ' : ''}${tokens.slice(start, end).join(' ')}${end < tokens.length ? ' …' : ''}`;
}
