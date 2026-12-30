import { type CanActivate, type ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { AccessService } from './access.service.js';

@Injectable()
export class VolunteerGuard implements CanActivate {
  constructor(@Inject(AccessService) private readonly access: AccessService) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.access.isVolunteer(context.switchToHttp().getRequest<FastifyRequest>())) return true;
    throw new UnauthorizedException();
  }
}
