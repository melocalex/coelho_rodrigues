import { Controller, Get, Query, Redirect } from '@nestjs/common';

/** Endereços do site antigo, que já circulam em mensagens e publicações. */
@Controller()
export class LegacyController {
  @Get(['familia.asp', 'descend.asp', 'ped5ger.asp', 'pedigree.asp', 'ancestral.asp'])
  @Redirect('/', 301)
  person(@Query('numPessoa') id?: string) {
    return { url: id && /^\d{1,9}$/.test(id) ? `/pessoa/${id}` : '/buscar' };
  }

  @Get('default.asp')
  @Redirect('/', 301)
  home(): void {}
}
