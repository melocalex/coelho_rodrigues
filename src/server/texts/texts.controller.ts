import { Body, Controller, Delete, Get, Inject, Param, Put, UseGuards } from '@nestjs/common';
import { bookIndex, contentSchema, isSectionId, LIGHT_IDS, sectionOf, type AnyContent, type SectionId, type Texts } from '../../shared/texts.js';
import { VolunteerGuard } from '../access/access.guard.js';
import { notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';

@Controller('v1/texts')
export class TextsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** As seções leves: a editada, se houver, ou a de fábrica. */
  @Get()
  async all() {
    const rows = await this.prisma.siteText.findMany({ where: { section: { in: LIGHT_IDS } } });
    const saved = new Map(rows.map((row) => [row.section, row.content]));
    return Object.fromEntries(LIGHT_IDS.map((id) => [id, usable(id, saved.get(id))]));
  }

  /** Títulos, resumos e tempo de leitura do livro, sem o texto. */
  @Get('livro/indice')
  async index() {
    const { items } = await this.one('livro');
    // `usable` já conferiu os campos com o contrato da seção.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return bookIndex(items as Texts['livro']['items']);
  }

  @Get(':section')
  async one(@Param('section') section: string): Promise<AnyContent> {
    const id = known(section);
    const row = await this.prisma.siteText.findUnique({ where: { section: id } });
    return usable(id, row?.content);
  }

  @Put(':section')
  @UseGuards(VolunteerGuard)
  async save(@Param('section') section: string, @Body() body: unknown) {
    const id = known(section);
    const content = parse(contentSchema(id), body);
    await this.prisma.$transaction([
      this.prisma.siteText.upsert({ where: { section: id }, create: { section: id, content }, update: { content } }),
      this.prisma.activity.create({ data: { action: 'texto-publicado', subject: id } }),
    ]);
    return { done: true };
  }

  /** Volta ao texto de fábrica. */
  @Delete(':section')
  @UseGuards(VolunteerGuard)
  async reset(@Param('section') section: string) {
    const id = known(section);
    await this.prisma.$transaction([
      this.prisma.siteText.deleteMany({ where: { section: id } }),
      this.prisma.activity.create({ data: { action: 'texto-de-fabrica', subject: id } }),
    ]);
    return { done: true };
  }
}

/** Uma versão nova do site pode mudar os campos. O texto salvo que não serve mais dá lugar ao de fábrica. */
function usable(id: SectionId, saved: unknown): AnyContent {
  const stored = contentSchema(id).safeParse(saved);
  return stored.success ? stored.data : sectionOf(id).defaults;
}

function known(section: string): SectionId {
  if (!isSectionId(section)) throw notFound('Este texto');
  return section;
}
