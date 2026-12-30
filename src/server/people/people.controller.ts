import { Controller, Get, Header, Inject, Param, ParseIntPipe, Query, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { anniversaryQuerySchema, matchQuerySchema, searchQuerySchema } from '../../shared/contracts.js';
import { notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { AncestryService } from './ancestry.service.js';
import { AnniversariesService } from './anniversaries.service.js';
import { toCalendar } from './calendar.js';
import { PeopleService } from './people.service.js';

/** Avós, bisavós, trisavós e tetravós, como na árvore do site antigo. */
const PEDIGREE_GENERATIONS = 5;

@Controller('v1')
export class PeopleController {
  constructor(
    @Inject(PeopleService) private readonly people: PeopleService,
    @Inject(AncestryService) private readonly ancestry: AncestryService,
    @Inject(AnniversariesService) private readonly anniversaries: AnniversariesService,
  ) {}

  @Get('people')
  search(@Query() query: unknown) {
    return this.people.search(parse(searchQuerySchema, query));
  }

  @Get('people/similar')
  async similar(@Query() query: unknown) {
    return { items: await this.people.similar(parse(matchQuerySchema, query).name) };
  }

  @Get('people/:id')
  detail(@Param('id', ParseIntPipe) id: number) {
    return this.people.detail(id);
  }

  @Get('people/:id/children')
  async children(@Param('id', ParseIntPipe) id: number) {
    return { items: await this.people.children(id) };
  }

  @Get('people/:id/pedigree')
  async pedigree(@Param('id', ParseIntPipe) id: number) {
    const tree = await this.ancestry.pedigree(id, PEDIGREE_GENERATIONS);
    if (!tree) throw notFound('Esta pessoa');
    return tree;
  }

  /** O aplicativo de calendário busca este endereço sozinho. Os links usam o endereço do pedido, então nenhum cache dividido pode guardar a resposta. */
  @Get('anniversaries.ics')
  @Header('content-type', 'text/calendar; charset=utf-8')
  @Header('cache-control', 'private, max-age=3600')
  async calendar(@Req() request: FastifyRequest) {
    return toCalendar(await this.anniversaries.year(), `${request.protocol}://${request.host}`);
  }

  @Get('anniversaries')
  anniversariesOf(@Query() query: unknown) {
    return this.anniversaries.find(parse(anniversaryQuerySchema, query));
  }
}
