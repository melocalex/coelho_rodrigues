import { Body, Controller, Delete, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { loginSchema } from '../../shared/contracts.js';
import { AppError } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { AccessService } from './access.service.js';

@Controller('v1/session')
export class AccessController {
  constructor(@Inject(AccessService) private readonly access: AccessService) {}

  @Get()
  current(@Req() request: FastifyRequest) {
    return { volunteer: this.access.isVolunteer(request) };
  }

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  enter(@Body() body: unknown, @Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    if (!this.access.matches(parse(loginSchema, body).key.trim()))
      throw new AppError(401, 'ACCESS_DENIED', 'A chave não confere. Copie e cole a chave inteira.');
    reply.header('set-cookie', this.access.cookie(request));
    return { volunteer: true };
  }

  @Delete()
  leave(@Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    reply.header('set-cookie', this.access.clear(request));
    return { volunteer: false };
  }
}
