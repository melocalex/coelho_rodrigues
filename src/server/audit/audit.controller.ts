import { Controller, Get, Header, Inject, UseGuards } from '@nestjs/common';
import { VolunteerGuard } from '../access/access.guard.js';
import { AuditService } from './audit.service.js';

@Controller('v1/audit')
@UseGuards(VolunteerGuard)
export class AuditController {
  constructor(@Inject(AuditService) private readonly audit: AuditService) {}

  @Get()
  @Header('cache-control', 'no-store')
  report() {
    return this.audit.report();
  }
}
