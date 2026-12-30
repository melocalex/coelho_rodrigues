import { Inject, Injectable } from '@nestjs/common';
import type { AnniversaryQuery } from '../../shared/contracts.js';
import { PrismaService } from '../common/prisma.service.js';
import { AncestryService } from './ancestry.service.js';

const PAGE = 50;
const twoDigits = (part: number): string => String(part).padStart(2, '0');

interface Row {
  id: number;
  kind: 'nascimento' | 'falecimento';
  date: string;
}

@Injectable()
export class AnniversariesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AncestryService) private readonly ancestry: AncestryService,
  ) {}

  /** Datas do mês ou do dia, só de quem já faleceu. Os índices de aniversário usam a mesma expressão, `substr(data, 6, 5)`. */
  async find({ month, day, cursor }: AnniversaryQuery) {
    const start = `${twoDigits(month)}-`;
    const prefix = `${start}${day ? twoDigits(day) : ''}%`;
    const [afterDate = '', afterKind = '', afterId = '0'] = cursor?.split('_') ?? [];
    const [rows, days] = await Promise.all([
      this.prisma.$queryRaw<Row[]>`
        SELECT id, kind, date FROM (
          SELECT id, 'nascimento' AS kind, "birthDate" AS date FROM "Person" WHERE NOT living AND substr("birthDate", 6, 5) LIKE ${prefix}
          UNION ALL
          SELECT id, 'falecimento', "deathDate" FROM "Person" WHERE NOT living AND substr("deathDate", 6, 5) LIKE ${prefix}
        ) found
        WHERE (substr(date, 6, 5), date, kind, id) > (${afterDate.slice(5)}, ${afterDate}, ${afterKind}, ${Number(afterId)})
        ORDER BY substr(date, 6, 5), date, kind, id LIMIT ${PAGE + 1}`,
      this.prisma.$queryRaw<{ day: number }[]>`
        SELECT DISTINCT substr(md, 4, 2)::int AS day FROM (
          SELECT substr("birthDate", 6, 5) AS md FROM "Person" WHERE NOT living AND substr("birthDate", 6, 5) LIKE ${`${start}%`}
          UNION ALL
          SELECT substr("deathDate", 6, 5) FROM "Person" WHERE NOT living AND substr("deathDate", 6, 5) LIKE ${`${start}%`}
        ) dates ORDER BY day`,
    ]);
    const page = rows.slice(0, PAGE);
    const people = await this.ancestry.summaries(page.map((row) => row.id));
    const last = page.at(-1);
    return {
      items: page.flatMap(({ id, kind, date }) => {
        const person = people.get(id);
        return person ? [{ person, kind, day: Number(date.slice(8)), year: Number(date.slice(0, 4)) }] : [];
      }),
      days: days.map((row) => row.day),
      next: rows.length > PAGE && last ? `${last.date}_${last.kind}_${last.id}` : null,
    };
  }
}
