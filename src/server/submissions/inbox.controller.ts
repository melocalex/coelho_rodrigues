import { Body, Controller, Delete, Get, Header, Inject, Param, ParseUUIDPipe, Patch, Query, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { inboxQuerySchema, submissionChangeSchema } from '../../shared/contracts.js';
import { VolunteerGuard } from '../access/access.guard.js';
import { notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';
import { contactOf, describe } from './describe.js';

const PAGE = 30;

/** Os envios trazem nome, e-mail e telefone. Toda rota daqui exige a sessão do voluntário. */
@Controller('v1/inbox')
@UseGuards(VolunteerGuard)
export class InboxController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @Header('cache-control', 'no-store')
  async list(@Query() query: unknown) {
    const { status, cursor } = parse(inboxQuerySchema, query);
    const [rows, groups] = await Promise.all([
      this.prisma.submission.findMany({
        where: { status },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: PAGE + 1,
        ...(cursor && { cursor: { id: cursor }, skip: 1 }),
        select: { id: true, protocol: true, kind: true, status: true, payload: true, createdAt: true },
      }),
      this.prisma.submission.groupBy({ by: ['status'], _count: true }),
    ]);
    const count = (name: string): number => groups.find((group) => group.status === name)?._count ?? 0;
    const items = rows.slice(0, PAGE).map(({ payload, createdAt, ...row }) => ({ ...row, name: contactOf(payload).name, createdAt: createdAt.toISOString() }));
    return {
      items,
      next: rows.length > PAGE ? (items.at(-1)?.id ?? null) : null,
      counts: { novo: count('novo'), andamento: count('andamento'), resolvido: count('resolvido') },
    };
  }

  @Get(':id')
  @Header('cache-control', 'no-store')
  async detail(@Param('id', ParseUUIDPipe) id: string) {
    const row = await this.prisma.submission.findUnique({ where: { id }, omit: { photo: true } });
    if (!row) throw notFound('Este envio');
    const [person, withPhoto] = await Promise.all([
      row.personId === null ? null : this.prisma.person.findUnique({ where: { id: row.personId }, select: { id: true, name: true } }),
      this.prisma.submission.count({ where: { id, photo: { not: null } } }),
    ]);
    const { payload, createdAt, personId: _personId, ...rest } = row;
    return { ...rest, createdAt: createdAt.toISOString(), contact: contactOf(payload), lines: describe(payload), person, hasPhoto: withPhoto > 0 };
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
    const { count } = await this.prisma.submission.updateMany({ where: { id }, data });
    if (count === 0) throw notFound('Este envio');
    return { done: true };
  }

  /** Apaga de vez, com contato e foto. Serve para lixo e para quem pede a exclusão dos seus dados. */
  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    const { count } = await this.prisma.submission.deleteMany({ where: { id } });
    if (count === 0) throw notFound('Este envio');
    return { done: true };
  }
}
