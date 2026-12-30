import { Controller, Get, Inject, Query } from '@nestjs/common';
import { kinshipQuerySchema } from '../../shared/contracts.js';
import { parse } from '../common/parse.js';
import { KinshipService } from './kinship.service.js';

@Controller('v1/kinship')
export class KinshipController {
  constructor(@Inject(KinshipService) private readonly kinship: KinshipService) {}

  @Get()
  between(@Query() query: unknown) {
    const { from, to } = parse(kinshipQuerySchema, query);
    return this.kinship.between(from, to);
  }
}
