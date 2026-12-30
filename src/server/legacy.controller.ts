import { Controller, Get, Query, Redirect } from '@nestjs/common';

/** Opção de busca do site antigo e o campo equivalente daqui. As outras caem na busca por nome. */
const FIELDS = new Map([['2', 'inicio'], ['3', 'profissao'], ['5', 'notas'], ['6', 'lugar'], ['8', 'lugar'], ['12', 'familysearch'], ['26', 'lugar'], ['28', 'lugar']]);

const idOf = (text: unknown): string | null => (typeof text === 'string' && /^\d{1,9}$/.test(text) ? text : null);

/** Endereços do site antigo, que já circulam em mensagens e publicações. */
@Controller()
export class LegacyController {
  @Get(['familia.asp', 'descend.asp', 'ped5ger.asp', 'pedigree.asp', 'ancestral.asp'])
  @Redirect('/', 301)
  person(@Query('numPessoa') id?: string) {
    return { url: idOf(id) ? `/pessoa/${id}` : '/buscar' };
  }

  @Get('mailcorrigir.asp')
  @Redirect('/', 301)
  correct(@Query('numPessoa') id?: string) {
    return { url: idOf(id) ? `/participar/corrigir/${id}` : '/contato' };
  }

  @Get(['soueu.asp', 'parente.asp'])
  @Redirect('/', 301)
  kinship(@Query('numMemorizar') from?: string, @Query('numVinculo') to?: string) {
    return { url: idOf(from) && idOf(to) ? `/parentesco?de=${from}&para=${to}` : '/parentesco' };
  }

  @Get(['surname.asp', 'pesquisa.asp'])
  @Redirect('/', 301)
  search(@Query('pesquisa') text?: unknown, @Query('op') option?: unknown) {
    if (typeof text !== 'string' || !text) return { url: '/buscar' };
    const [, day, month] = text.match(/^(\d{2})-(\d{2})$/) ?? [];
    if (day && month && (option === '10' || option === '11')) return { url: `/aniversarios?dia=${Number(month)}-${Number(day)}` };
    if (/^<D[NF]>$/.test(text) || option === '10' || option === '11') return { url: '/aniversarios' };
    const field = typeof option === 'string' ? FIELDS.get(option) : undefined;
    return { url: `/buscar?${new URLSearchParams({ q: text.slice(0, 80), ...(field && { campo: field }) })}` };
  }

  @Get('locais.asp')
  @Redirect('/locais', 301)
  places(): void {}

  @Get('arquivos.asp')
  @Redirect('/arquivos', 301)
  files(): void {}

  @Get('falecomigo.asp')
  @Redirect('/contato', 301)
  contact(): void {}

  @Get('ajuda.asp')
  @Redirect('/ajuda', 301)
  help(): void {}

  @Get('default.asp')
  @Redirect('/', 301)
  home(): void {}
}
