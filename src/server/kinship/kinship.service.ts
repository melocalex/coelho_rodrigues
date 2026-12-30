import { Inject, Injectable } from '@nestjs/common';
import type { Kinship, PersonSummary } from '../../shared/contracts.js';
import { notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { AncestryService, pathDown, type AncestorStep } from '../people/ancestry.service.js';
import { kinshipName } from './kinship-name.js';

@Injectable()
export class KinshipService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AncestryService) private readonly ancestry: AncestryService,
  ) {}

  async between(fromId: number, toId: number): Promise<Kinship> {
    const [fromSteps, toSteps, married] = await Promise.all([
      this.ancestry.ancestorsOf(fromId),
      this.ancestry.ancestorsOf(toId),
      this.areMarried(fromId, toId),
    ]);
    const shared = nearestShared(fromSteps, toSteps);
    const ancestorId = shared[0];
    const fromPath = ancestorId ? pathDown(fromSteps, ancestorId) : [];
    const toPath = ancestorId ? pathDown(toSteps, ancestorId) : [];
    const people = await this.ancestry.summaries([...new Set([fromId, toId, ...shared, ...fromPath, ...toPath])]);
    const from = people.get(fromId);
    const to = people.get(toId);
    if (!from || !to) throw notFound('Uma das pessoas');
    const list = (ids: number[]): PersonSummary[] => ids.flatMap((id) => people.get(id) ?? []);

    const names: string[] = [];
    if (fromId === toId) names.push('a mesma pessoa');
    if (married) names.push(from.sex === 'M' ? 'marido' : 'esposa');
    if (ancestorId && fromId !== toId)
      names.push(kinshipName(fromPath.length - 1, toPath.length - 1, from.sex, shared.length === 1));
    return {
      from,
      to,
      sentence: names.length > 0 ? `${from.name} é ${names.join(' e também ')} de ${to.name}.` : null,
      ancestors: list(shared),
      fromPath: list(fromPath.slice(1)),
      toPath: list(toPath.slice(1)),
    };
  }

  private async areMarried(a: number, b: number): Promise<boolean> {
    const union = await this.prisma.union.findFirst({
      where: { OR: [{ aId: a, bId: b }, { aId: b, bId: a }] },
      select: { aId: true },
    });
    return union !== null;
  }
}

/** Os ancestrais comuns mais próximos: em geral um casal, às vezes só um dos dois. */
function nearestShared(from: Map<number, AncestorStep>, to: Map<number, AncestorStep>): number[] {
  const common = [...from].flatMap(([id, step]) => {
    const other = to.get(id);
    return other ? [{ id, up: step.depth, down: other.depth }] : [];
  });
  const best = common.toSorted((a, b) => a.up + a.down - (b.up + b.down) || a.id - b.id)[0];
  return best ? common.filter((c) => c.up === best.up && c.down === best.down).map((c) => c.id).toSorted((a, b) => a - b).slice(0, 2) : [];
}
