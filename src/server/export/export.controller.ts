import { Controller, Get, Header, Inject, Param, ParseIntPipe } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { toGedcom, type GedcomPerson } from './gedcom.js';

@Controller('v1/people')
export class ExportController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** Ancestrais e descendentes da pessoa, com os outros pais dos descendentes. Ninguém vivo entra. */
  @Get(':id/gedcom')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('content-type', 'text/plain; charset=utf-8')
  @Header('content-disposition', 'attachment; filename="familia-coelho-rodrigues.ged"')
  async gedcom(@Param('id', ParseIntPipe) id: number): Promise<string> {
    const people = await this.prisma.$queryRaw<GedcomPerson[]>`
      WITH RECURSIVE up AS (
        SELECT id, "fatherId", "motherId", 0 AS depth FROM "Person" WHERE id = ${id}
        UNION
        SELECT p.id, p."fatherId", p."motherId", up.depth + 1
        FROM up JOIN "Person" p ON p.id IN (up."fatherId", up."motherId") WHERE up.depth < 25
      ), down AS (
        SELECT id, "fatherId", "motherId", 0 AS depth FROM "Person" WHERE id = ${id}
        UNION
        SELECT p.id, p."fatherId", p."motherId", down.depth + 1
        FROM down JOIN "Person" p ON down.id IN (p."fatherId", p."motherId") WHERE down.depth < 25
      ), wanted AS (
        SELECT id FROM up UNION SELECT id FROM down
        UNION SELECT "fatherId" FROM down WHERE depth > 0 UNION SELECT "motherId" FROM down WHERE depth > 0
      )
      SELECT p.id, p.name, p.sex::text AS sex, p."birthDate", p."birthYear", p."birthLabel", p."birthPlace",
             p."deathDate", p."deathYear", p."deathLabel", p."deathPlace", p."fatherId", p."motherId"
      FROM "Person" p JOIN wanted w ON w.id = p.id
      WHERE NOT p.living ORDER BY p.id LIMIT 5000`;
    if (people.length === 0) throw notFound('Esta exportação');
    return toGedcom(people);
  }
}
