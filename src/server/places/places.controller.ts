import { Controller, Get, Inject, Query } from '@nestjs/common';
import { placesQuerySchema } from '../../shared/contracts.js';
import { normalize } from '../../shared/text.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';

interface Place {
  name: string;
  people: number;
  search: string;
}

const REFRESH_MS = 5 * 60_000;

/**
 * Lista de lugares do acervo. São poucos milhares de nomes e mudam raramente.
 * Por isso ficam na memória, e a busca a cada letra não vai ao banco.
 */
@Controller('v1/places')
export class PlacesController {
  private cache: { at: number; places: Promise<Place[]> } | null = null;

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query() input: unknown) {
    const { q, limit } = parse(placesQuerySchema, input);
    const words = normalize(q).split(' ').filter(Boolean);
    const found = (await this.places()).filter((place) => words.every((word) => place.search.includes(word)));
    // Quem digita “pic” quer Picos antes de “Sítio X, Picos”.
    const first = words[0];
    const ordered = first ? found.toSorted((a, b) => Number(b.search.startsWith(first)) - Number(a.search.startsWith(first))) : found;
    return { items: ordered.slice(0, limit).map(({ name, people }) => ({ name, people })), total: found.length };
  }

  private places(): Promise<Place[]> {
    if (this.cache && Date.now() - this.cache.at < REFRESH_MS) return this.cache.places;
    const places = this.load();
    this.cache = { at: Date.now(), places };
    // Uma falha não pode ficar guardada por cinco minutos.
    places.catch(() => (this.cache = null));
    return places;
  }

  private async load(): Promise<Place[]> {
    const rows = await this.prisma.$queryRaw<{ name: string; people: number }[]>`
      SELECT place AS name, count(DISTINCT id)::int AS people
      FROM "Person", LATERAL (VALUES ("birthPlace"), ("deathPlace")) AS spots(place)
      WHERE NOT living AND place IS NOT NULL
      GROUP BY place ORDER BY people DESC, place LIMIT 20000`;
    return rows.map((row) => ({ ...row, search: normalize(row.name) }));
  }
}
