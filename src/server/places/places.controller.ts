import { Controller, Get, Inject, Query } from '@nestjs/common';
import { mapQuerySchema, placesQuerySchema } from '../../shared/contracts.js';
import { normalize } from '../../shared/text.js';
import { parse } from '../common/parse.js';
import { PlacesService } from './places.service.js';

@Controller('v1/places')
export class PlacesController {
  constructor(@Inject(PlacesService) private readonly places: PlacesService) {}

  @Get()
  async list(@Query() input: unknown) {
    const { q, limit } = parse(placesQuerySchema, input);
    const words = normalize(q).split(' ').filter(Boolean);
    const found = (await this.places.list()).filter((place) => words.every((word) => place.search.includes(word)));
    // Quem digita “pic” quer Picos antes de “Sítio X, Picos”.
    const first = words[0];
    const ordered = first ? found.toSorted((a, b) => Number(b.search.startsWith(first)) - Number(a.search.startsWith(first))) : found;
    return { items: ordered.slice(0, limit).map(({ name, people }) => ({ name, people })), total: found.length };
  }

  @Get('map')
  map(@Query() input: unknown) {
    return this.places.map(parse(mapQuerySchema, input).person);
  }
}
