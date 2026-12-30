import { Body, Controller, Delete, Get, Header, Inject, Param, ParseUUIDPipe, Patch, Query, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { activityQuerySchema, inboxQuerySchema, sheetQuerySchema, submissionChangeSchema, SUBMISSION_KINDS, type Action } from '../../shared/contracts.js';
import { VolunteerGuard } from '../access/access.guard.js';
import { notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';
import { InboxService } from './inbox.service.js';

/** Os envios trazem nome, e-mail e telefone. Toda rota daqui exige a sessão do voluntário. */
@Controller('v1/inbox')
@UseGuards(VolunteerGuard)
export class InboxController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(InboxService) private readonly inbox: InboxService,
  ) {}

  @Get()
  @Header('cache-control', 'no-store')
  list(@Query() query: unknown) {
    return this.inbox.list(parse(inboxQuerySchema, query));
  }

  @Get('summary')
  @Header('cache-control', 'no-store')
  summary() {
    return this.inbox.summary();
  }

  @Get('activity')
  @Header('cache-control', 'no-store')
  activity(@Query() query: unknown) {
    return this.inbox.activity(parse(activityQuerySchema, query).cursor);
  }

  /** Planilha com contato. A saída fica anotada no histórico. */
  @Get('planilha')
  async sheet(@Query() query: unknown, @Res() reply: FastifyReply) {
    const { kind } = parse(sheetQuerySchema, query);
    const sheet = await this.inbox.sheet(kind);
    await this.prisma.activity.create({ data: { action: 'planilha-baixada', subject: SUBMISSION_KINDS[kind] } });
    return reply
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', `attachment; filename="${kind}.csv"`)
      .header('cache-control', 'no-store')
      .send(sheet);
  }

  @Get(':id')
  @Header('cache-control', 'no-store')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.inbox.detail(id);
  }

  @Get(':id/photo')
  async photo(@Param('id', ParseUUIDPipe) id: string, @Res() reply: FastifyReply) {
    const row = await this.prisma.submission.findUnique({ where: { id }, select: { photo: true } });
    if (!row?.photo) throw notFound('Esta foto');
    return reply.header('content-type', 'image/jpeg').header('cache-control', 'no-store').send(Buffer.from(row.photo));
  }

  @Patch(':id')
  async change(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const data = parse(submissionChangeSchema, body);
    const { protocol } = await this.find(id);
    const actions: Action[] = [...(data.status ? [data.status] : []), ...(data.note === undefined ? [] : ['anotacao' as const])];
    await this.prisma.$transaction([
      this.prisma.submission.update({ where: { id }, data }),
      this.prisma.activity.createMany({ data: actions.map((action) => ({ action, subject: protocol, submissionId: id })) }),
    ]);
    return { done: true };
  }

  /** Apaga de vez, com contato e foto. Serve para lixo e para quem pede a exclusão dos seus dados. O histórico guarda só o protocolo. */
  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    const { protocol } = await this.find(id);
    await this.prisma.$transaction([
      this.prisma.submission.delete({ where: { id } }),
      this.prisma.activity.create({ data: { action: 'apagado', subject: protocol } }),
    ]);
    return { done: true };
  }

  private async find(id: string) {
    const row = await this.prisma.submission.findUnique({ where: { id }, select: { protocol: true } });
    if (!row) throw notFound('Este envio');
    return row;
  }
}
