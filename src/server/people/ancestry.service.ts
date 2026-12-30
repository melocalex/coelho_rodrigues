import { Inject, Injectable } from '@nestjs/common';
import type { PedigreeNode, PersonSummary } from '../../shared/contracts.js';
import { PrismaService } from '../common/prisma.service.js';
import { summarySelect, toSummary } from './summary.js';

export interface AncestorStep {
  depth: number;
  /** O descendente por onde se chegou a este ancestral. */
  viaId: number | null;
}

/** Teto das consultas recursivas. De Valério até hoje são cerca de dez gerações. */
const MAX_DEPTH = 25;

@Injectable()
export class AncestryService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** Todos os ancestrais, pelo caminho mais curto. Inclui a própria pessoa com profundidade 0. */
  async ancestorsOf(personId: number, maxDepth = MAX_DEPTH): Promise<Map<number, AncestorStep>> {
    const rows = await this.prisma.$queryRaw<{ id: number; depth: number; viaId: number | null }[]>`
      WITH RECURSIVE up AS (
        SELECT p.id, 0 AS depth, NULL::int AS "viaId" FROM "Person" p WHERE p.id = ${personId}
        UNION
        SELECT parent.id, up.depth + 1, up.id
        FROM up
        JOIN "Person" child ON child.id = up.id
        JOIN "Person" parent ON parent.id IN (child."fatherId", child."motherId")
        WHERE up.depth < ${maxDepth}
      )
      SELECT DISTINCT ON (id) id, depth, "viaId" FROM up ORDER BY id, depth, "viaId"`;
    return new Map(rows.map((row) => [row.id, { depth: row.depth, viaId: row.viaId }]));
  }

  async summaries(ids: number[]): Promise<Map<number, PersonSummary>> {
    const rows = await this.prisma.person.findMany({ where: { id: { in: ids } }, select: summarySelect });
    return new Map(rows.map((row) => [row.id, toSummary(row)]));
  }

  async pedigree(personId: number, generations: number): Promise<PedigreeNode | null> {
    const ids = [...(await this.ancestorsOf(personId, generations)).keys()];
    const [people, parents] = await Promise.all([
      this.summaries(ids),
      this.prisma.person.findMany({ where: { id: { in: ids } }, select: { id: true, fatherId: true, motherId: true } }),
    ]);
    const parentsOf = new Map(parents.map((row) => [row.id, row]));
    const build = (id: number | null | undefined, left: number): PedigreeNode | null => {
      const person = id ? people.get(id) : undefined;
      if (!person || left < 0) return null;
      const links = parentsOf.get(person.id);
      return { person, father: build(links?.fatherId, left - 1), mother: build(links?.motherId, left - 1) };
    };
    return build(personId, generations);
  }
}

/** Caminho do ancestral (primeiro) até a pessoa de origem (última). */
export function pathDown(steps: Map<number, AncestorStep>, ancestorId: number): number[] {
  const path: number[] = [];
  let current: number | null | undefined = ancestorId;
  while (current) {
    path.push(current);
    current = steps.get(current)?.viaId;
  }
  return path;
}
