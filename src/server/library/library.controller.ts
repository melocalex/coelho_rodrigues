import { Readable } from 'node:stream';
import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { fileChangeSchema, fileUploadSchema, type Action, type LibraryFile } from '../../shared/contracts.js';
import { VolunteerGuard } from '../access/access.guard.js';
import { AccessService } from '../access/access.service.js';
import { AppError, notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';
import type { LibraryFile as FileRow } from '../generated/prisma/client.js';
import { FileStore, typeOf } from './file-store.js';

/** O navegador mostra estes na aba nova. Os outros são baixados. */
const INLINE: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' };

@Controller('v1/files')
export class LibraryController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(FileStore) private readonly store: FileStore,
    @Inject(AccessService) private readonly access: AccessService,
  ) {}

  /** O voluntário vê também os ocultos. */
  @Get()
  async list(@Req() request: FastifyRequest) {
    const rows = await this.prisma.libraryFile.findMany({
      where: this.access.isVolunteer(request) ? {} : { published: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 200,
    });
    return { items: rows.map(toFile) };
  }

  @Get(':id/content')
  async content(@Param('id', ParseIntPipe) id: number, @Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    const row = await this.prisma.libraryFile.findUnique({ where: { id } });
    if (!row?.storedAs || (!row.published && !this.access.isVolunteer(request))) throw notFound('Este arquivo');
    const inline = INLINE[typeOf(row.fileName)];
    return reply
      .header('content-type', inline ?? 'application/octet-stream')
      .header('content-length', row.size)
      .header('cache-control', 'private, no-cache')
      .header('content-disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeName(row.fileName)}`)
      .send(this.store.read(row.storedAs));
  }

  /** O corpo do pedido é o próprio arquivo, gravado no disco enquanto chega. */
  @Post()
  @UseGuards(VolunteerGuard)
  async upload(@Query() query: unknown, @Req() request: FastifyRequest) {
    const input = parse(fileUploadSchema, query);
    if (!(request.body instanceof Readable)) throw new AppError(400, 'VALIDATION_FAILED', 'Escolha um arquivo.');
    const saved = await this.store.save(input.fileName, request.body);
    const [row] = await this.prisma.$transaction([
      this.prisma.libraryFile.create({ data: { ...input, ...saved } }),
      this.log('arquivo-enviado', input.title),
    ]);
    return toFile(row);
  }

  @Patch(':id')
  @UseGuards(VolunteerGuard)
  async change(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const data = parse(fileChangeSchema, body);
    const { title } = await this.find(id);
    const [row] = await this.prisma.$transaction([this.prisma.libraryFile.update({ where: { id }, data }), this.log('arquivo-mudado', data.title ?? title)]);
    return toFile(row);
  }

  @Delete(':id')
  @UseGuards(VolunteerGuard)
  async remove(@Param('id', ParseIntPipe) id: number) {
    const { storedAs, title } = await this.find(id);
    await this.prisma.$transaction([this.prisma.libraryFile.delete({ where: { id } }), this.log('arquivo-apagado', title)]);
    if (storedAs) await this.store.remove(storedAs);
    return { done: true };
  }

  private log(action: Action, subject: string) {
    return this.prisma.activity.create({ data: { action, subject } });
  }

  private async find(id: number): Promise<FileRow> {
    const row = await this.prisma.libraryFile.findUnique({ where: { id } });
    if (!row) throw notFound('Este arquivo');
    return row;
  }
}

/** `encodeURIComponent` deixa passar aspas simples e parênteses, que este cabeçalho não aceita. */
const encodeName = (name: string): string =>
  encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

const toFile = (row: FileRow): LibraryFile => ({
  id: row.id,
  title: row.title,
  description: row.description,
  type: typeOf(row.fileName),
  size: row.size,
  href: row.url ?? `/v1/files/${row.id}/content`,
  published: row.published,
  createdAt: row.createdAt.toISOString(),
});
