import { Body, Controller, Delete, Get, Inject, Param, Put, UseGuards } from '@nestjs/common';
import { contentSchema, isSectionId, SECTION_IDS, sectionOf, type AnyContent, type SectionId } from '../../shared/texts.js';
import { VolunteerGuard } from '../access/access.guard.js';
import { notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';

@Controller('v1/texts')
export class TextsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** Todas as seções: a editada, se houver, ou a de fábrica. */
  @Get()
  async all() {
    const rows = await this.prisma.siteText.findMany({ take: SECTION_IDS.length * 2 });
    const saved = new Map(rows.map((row) => [row.section, row.content]));
    const entries = SECTION_IDS.map((id): [SectionId, AnyContent] => {
      // Uma versão nova do site pode mudar os campos. O texto salvo que não serve mais dá lugar ao de fábrica.
      const stored = contentSchema(id).safeParse(saved.get(id));
      return [id, stored.success ? stored.data : sectionOf(id).defaults];
    });
    return Object.fromEntries(entries);
  }

  @Put(':section')
  @UseGuards(VolunteerGuard)
  async save(@Param('section') section: string, @Body() body: unknown) {
    const id = known(section);
    const content = parse(contentSchema(id), body);
    await this.prisma.siteText.upsert({ where: { section: id }, create: { section: id, content }, update: { content } });
    return { done: true };
  }

  /** Volta ao texto de fábrica. */
  @Delete(':section')
  @UseGuards(VolunteerGuard)
  async reset(@Param('section') section: string) {
    await this.prisma.siteText.deleteMany({ where: { section: known(section) } });
    return { done: true };
  }
}

function known(section: string): SectionId {
  if (!isSectionId(section)) throw notFound('Este texto');
  return section;
}
