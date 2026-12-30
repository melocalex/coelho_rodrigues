import { Inject, Injectable } from '@nestjs/common';
import type { AnniversaryQuery } from '../../shared/contracts.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../common/prisma.service.js';
import { remember } from '../common/remember.js';
import type { CalendarDay } from './calendar.js';
import { AncestryService } from './ancestry.service.js';

const PAGE = 50;
const twoDigits = (part: number): string => String(part).padStart(2, '0');

interface Row {
  id: number;
  kind: 'nascimento' | 'falecimento';
  date: string;
  name: string;
  lifespan: string;
}

/** Acervo mais o que veio do site da ADVC. Quem já está no acervo vale pelo acervo. */
const dates = (prefix: string): Prisma.Sql => Prisma.sql`
  SELECT id, 'nascimento' AS kind, "birthDate" AS date, name, '' AS lifespan FROM "Person" WHERE NOT living AND substr("birthDate", 6, 5) LIKE ${prefix}
  UNION ALL
  SELECT id, 'falecimento', "deathDate", name, '' FROM "Person" WHERE NOT living AND substr("deathDate", 6, 5) LIKE ${prefix}
  UNION ALL
  SELECT id, 'nascimento', "birthDate", name, lifespan FROM "OldSiteAnniversary" o
    WHERE substr("birthDate", 6, 5) LIKE ${prefix} AND NOT EXISTS (SELECT 1 FROM "Person" p WHERE p.id = o.id)
  UNION ALL
  SELECT id, 'falecimento', "deathDate", name, lifespan FROM "OldSiteAnniversary" o
    WHERE substr("deathDate", 6, 5) LIKE ${prefix} AND NOT EXISTS (SELECT 1 FROM "Person" p WHERE p.id = o.id)`;

@Injectable()
export class AnniversariesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AncestryService) private readonly ancestry: AncestryService,
  ) {}

  /** Todo o ano, um resumo por dia. São no máximo 366 linhas. */
  readonly year = remember(
    (): Promise<CalendarDay[]> => this.prisma.$queryRaw`
      SELECT substr(date, 6, 5) AS day, count(*)::int AS total,
        (array_agg(name || CASE kind WHEN 'nascimento' THEN ' nasceu em ' ELSE ' faleceu em ' END || left(date, 4) ORDER BY date, id))[1:4] AS names
      FROM (${dates('%')}) found GROUP BY 1 ORDER BY 1`,
  );

  /** Datas do mês ou do dia, só de quem já faleceu. Os índices de aniversário usam a mesma expressão, `substr(data, 6, 5)`. */
  async find({ month, day, cursor }: AnniversaryQuery) {
    const start = `${twoDigits(month)}-`;
    const prefix = `${start}${day ? twoDigits(day) : ''}%`;
    const [afterDate = '', afterKind = '', afterId = '0'] = cursor?.split('_') ?? [];
    const [rows, days] = await Promise.all([
      this.prisma.$queryRaw<Row[]>`
        SELECT id, kind, date, name, lifespan FROM (${dates(prefix)}) found
        WHERE (substr(date, 6, 5), date, kind, id) > (${afterDate.slice(5)}, ${afterDate}, ${afterKind}, ${Number(afterId)})
        ORDER BY substr(date, 6, 5), date, kind, id LIMIT ${PAGE + 1}`,
      this.prisma.$queryRaw<{ day: number }[]>`
        SELECT DISTINCT substr(date, 9, 2)::int AS day FROM (${dates(`${start}%`)}) found ORDER BY day`,
    ]);
    const page = rows.slice(0, PAGE);
    const people = await this.ancestry.summaries(page.map((row) => row.id));
    const last = page.at(-1);
    return {
      items: page.map(({ date, ...row }) => ({ ...row, person: people.get(row.id) ?? null, day: Number(date.slice(8)), year: Number(date.slice(0, 4)) })),
      days: days.map((row) => row.day),
      next: rows.length > PAGE && last ? `${last.date}_${last.kind}_${last.id}` : null,
    };
  }
}
