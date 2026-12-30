import { Inject, Injectable } from '@nestjs/common';
import { normalize } from '../../shared/text.js';
import { notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { AncestryService } from '../people/ancestry.service.js';
import { geocode, type Spot } from './geocode.js';

interface Place {
  name: string;
  people: number;
  search: string;
}
interface Pair {
  origin: string | null;
  target: string | null;
  people: number;
  since: number | null;
}

const REFRESH_MS = 5 * 60_000;
const MAX_POINTS = 400;
const MAX_ROUTES = 150;

/** Guarda o resultado por cinco minutos. Os lugares mudam raramente. */
function remember<T>(load: () => Promise<T>): () => Promise<T> {
  let kept: { at: number; value: Promise<T> } | null = null;
  return () => {
    if (kept && Date.now() - kept.at < REFRESH_MS) return kept.value;
    const value = load();
    kept = { at: Date.now(), value };
    // Uma falha não pode ficar guardada por cinco minutos.
    value.catch(() => (kept = null));
    return value;
  };
}

@Injectable()
export class PlacesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AncestryService) private readonly ancestry: AncestryService,
  ) {}

  /** São poucos milhares de nomes. Ficam na memória, e a busca a cada letra não vai ao banco. */
  readonly list = remember(() => this.load());
  private readonly everyone = remember(() => this.draw(Prisma.sql`TRUE`));

  /** O mapa de todos, ou só o de uma pessoa e dos seus ancestrais. */
  async map(personId: number | undefined) {
    if (!personId) return this.everyone();
    const line = [...(await this.ancestry.ancestorsOf(personId)).keys()];
    if (line.length === 0) throw notFound('Esta pessoa');
    return this.draw(Prisma.sql`p.id IN (${Prisma.join(line)})`);
  }

  private async load(): Promise<Place[]> {
    const rows = await this.prisma.$queryRaw<{ name: string; people: number }[]>`
      SELECT place AS name, count(DISTINCT id)::int AS people
      FROM "Person", LATERAL (VALUES ("birthPlace"), ("deathPlace")) AS spots(place)
      WHERE NOT living AND place IS NOT NULL
      GROUP BY place ORDER BY people DESC, place LIMIT 20000`;
    return rows.map((row) => ({ ...row, search: normalize(row.name) }));
  }

  /** Só entra quem já faleceu, dos dois lados de cada caminho. */
  private async draw(who: Prisma.Sql) {
    const [lives, families] = await Promise.all([
      this.prisma.$queryRaw<Pair[]>`
        SELECT p."birthPlace" AS origin, p."deathPlace" AS target, count(*)::int AS people, min(coalesce(p."birthYear", p."deathYear"))::int AS since
        FROM "Person" p WHERE NOT p.living AND (p."birthPlace" IS NOT NULL OR p."deathPlace" IS NOT NULL) AND ${who}
        GROUP BY 1, 2`,
      this.prisma.$queryRaw<Pair[]>`
        SELECT parent."birthPlace" AS origin, p."birthPlace" AS target, count(DISTINCT p.id)::int AS people, NULL::int AS since
        FROM "Person" p JOIN "Person" parent ON parent.id IN (p."fatherId", p."motherId")
        WHERE NOT p.living AND NOT parent.living AND parent."birthPlace" <> p."birthPlace" AND ${who}
        GROUP BY 1, 2`,
    ]);
    const known = new Map<string, Spot | null>();
    const find = (place: string | null): Spot | null => {
      if (!place) return null;
      const spot = known.get(place) ?? geocode(place);
      known.set(place, spot);
      return spot;
    };
    const points = new Map<string, Spot & { people: number; since: number | null }>();
    const routes = new Map<string, { from: string; to: string; people: number }>();
    for (const { origin, target, people, since } of lives) {
      // Quem nasceu e faleceu no mesmo município conta uma vez.
      for (const spot of new Map([find(origin), find(target)].flatMap((one) => (one ? [[one.key, one]] : []))).values()) {
        const point = points.get(spot.key) ?? { ...spot, people: 0, since: null };
        const years = [point.since, since].filter((year) => year !== null);
        points.set(spot.key, { ...point, people: point.people + people, since: years.length > 0 ? Math.min(...years) : null });
      }
    }
    for (const { origin, target, people } of [...lives, ...families]) {
      const from = find(origin);
      const to = find(target);
      if (!from || !to || from.key === to.key) continue;
      const key = `${from.key}>${to.key}`;
      routes.set(key, { from: from.key, to: to.key, people: (routes.get(key)?.people ?? 0) + people });
    }
    const shown = [...points.values()].toSorted((a, b) => b.people - a.people).slice(0, MAX_POINTS);
    const keys = new Set(shown.map((point) => point.key));
    return {
      points: shown,
      routes: [...routes.values()].filter(({ from, to }) => keys.has(from) && keys.has(to)).toSorted((a, b) => b.people - a.people).slice(0, MAX_ROUTES),
      /** Lugares que não dizem o município. */
      missing: [...known.values()].filter((spot) => spot === null).length,
    };
  }
}
